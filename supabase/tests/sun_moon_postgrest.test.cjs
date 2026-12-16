// Starts a temporary PostgreSQL and real PostgREST HTTP process, both bound to
// loopback. Only test identities and HS256 JWTs. Never connects to live Supabase.
const assert=require('node:assert/strict');
const {randomUUID,randomBytes,createHmac}=require('node:crypto');
const {readFileSync,readdirSync}=require('node:fs');
const {mkdtemp,rm}=require('node:fs/promises');
const {createServer}=require('node:net');
const {spawn}=require('node:child_process');
const {tmpdir}=require('node:os');
const {join,isAbsolute}=require('node:path');
const {pathToFileURL}=require('node:url');
const {test}=require('node:test');
const {setTimeout:sleep}=require('node:timers/promises');
async function port(){
  const s=createServer();await new Promise((r,j)=>s.once('error',j).listen(0,'127.0.0.1',r));
  const {port}=s.address();await new Promise(r=>s.close(r));return port;
}
function jwt(secret,role,sub){
  const encode=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
  const payload=encode({alg:'HS256',typ:'JWT'})+'.'+encode({role,sub,exp:Math.floor(Date.now()/1000)+3600});
  return payload+'.'+createHmac('sha256',secret).update(payload).digest('base64url');
}
test('real HTTP/RPC: JWT boundaries, concurrent spend, replay, enabled and closed states', {timeout:90000},async t=>{
  const deps=process.env.EVENT_TEST_POSTGRES_DEPS,binary=process.env.EVENT_TEST_POSTGREST;
  assert.ok(deps&&isAbsolute(deps)&&binary&&isAbsolute(binary),'Set absolute temp dependency and PostgREST binary paths.');
  const {default:EmbeddedPostgres}=await import(pathToFileURL(require.resolve('embedded-postgres',{paths:[deps]})).href);
  const root=await mkdtemp(join(tmpdir(),'sm-postgrest-'));
  const dbPort=await port(), httpPort=await port(), secret=randomBytes(32).toString('hex'), password=randomUUID();
  const cluster=new EmbeddedPostgres({
    databaseDir:join(root,'data'),port:dbPort,user:'postgres',password,persistent:true,
    postgresFlags:['-c','listen_addresses=127.0.0.1','-c','unix_socket_directories='],
    autoRehydrateSymlinks:true,onLog:()=>{},
  });
  let started=false, owner, http, logs='';
  t.after(async()=>{
    try {
      if(http&&http.exitCode===null) {
        const exited=new Promise(r=>http.once('exit',r));
        http.kill();await Promise.race([exited,sleep(2000)]);
      }
      if(owner)await owner.end();
      if(started)await cluster.stop();
    } finally {
      await rm(root,{recursive:true,force:true});
    }
  });
  await cluster.initialise();await cluster.start();started=true;
  owner=cluster.getPgClient();await owner.connect();
  await owner.query(`
   create role anon;
   create role authenticated;
   create role service_role bypassrls;
   create role authenticator with login noinherit password '${password}';
   grant anon,authenticated to authenticator;
   create schema auth;
   create table auth.users (id uuid primary key,raw_user_meta_data jsonb default '{}',email text);
   create function auth.uid() returns uuid language sql stable as $$
     select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
  `);
  await owner.query('grant usage on schema auth to anon, authenticated; create publication supabase_realtime');
  for(const m of readdirSync(join(__dirname,'../migrations')).filter(x=>x.endsWith('.sql')).sort()){
    await owner.query(readFileSync(join(__dirname,'../migrations',m),'utf8'));
  }
  const a=randomUUID(),b=randomUUID();
  await owner.query(`insert into auth.users(id,email,raw_user_meta_data) values
      ($1,'a@example.test','{"display_name":"QA One"}'),($2,'b@example.test','{"display_name":"QA Two"}')`,[a,b]);

  const origin='http://127.0.0.1:'+httpPort;
  http=spawn(binary,[],{env:{PATH:process.env.PATH,HOME:root,
    PGRST_DB_URI:'postgresql://authenticator:'+password+'@127.0.0.1:'+dbPort+'/postgres',
    PGRST_DB_SCHEMAS:'public',PGRST_DB_ANON_ROLE:'anon',PGRST_JWT_SECRET:secret,
    PGRST_SERVER_HOST:'127.0.0.1',PGRST_SERVER_PORT:String(httpPort)},stdio:['ignore','pipe','pipe']});
  for(const stream of [http.stdout,http.stderr]) stream.on('data',data=>{logs=(logs+data.toString()).slice(-5000);});
  http.on('error',error=>{logs=String(error);});
  let ready=false;
  for(let i=0;i<60;i++){
    try {
      const r=await fetch(origin+'/rpc/sun_moon_progress',{signal:AbortSignal.timeout(800)});
      if(r.ok){ready=true;break;}
    } catch { /* wait for local process */ }
    await sleep(100);
  }
  assert.ok(ready,logs);
  const one=jwt(secret,'authenticated',a),two=jwt(secret,'authenticated',b);
  async function call(name,body={},auth){
    const headers={'Content-Type':'application/json'};
    if(auth) headers.Authorization='Bearer '+auth;
    const r=await fetch(origin+'/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
    return {status:r.status,data:await r.json()};
  }
  const state=async token=>(await call('sun_moon_progress',{},token)).data;
  const action=(verb,token,request=randomUUID(),banner=null,target=null,moves=null)=>call('sun_moon_action',{
    p_season:'sm-launch-v1',p_request:request,p_action:verb,p_banner:banner,p_target:target,p_moves:moves,
  },token);
  assert.equal((await state()).phase,'preview');
  assert.equal((await state(one)).signedIn,true);
  assert.ok((await action('checkin')).status>=400);
  assert.equal((await action('checkin',one)).data.code,'preview');
  assert.equal((await action('checkin',one.slice(0,-10)+'bad-token')).status,401);
  await owner.query(readFileSync(join(__dirname,'fixtures/sun_moon_stage_seed.sql'),'utf8'));
  assert.equal((await state()).signedIn,false);
  assert.equal((await state(one)).phase,'earning');
  const entry=randomUUID();
  const claims=await Promise.all([action('checkin',one,entry),action('checkin',one,entry)]);
  assert.ok(claims.every(x=>x.status===200 && x.data.ok));
  assert.equal(claims.filter(x=>x.data.replayed).length,1);
  assert.equal((await state(one)).wallet.moon.stars,1);
  assert.equal((await state(two)).wallet.moon.stars,0);
  const draw=await Promise.all([action('draw',one,randomUUID(),'moon'),action('draw',one,randomUUID(),'moon')]);
  assert.deepEqual(draw.map(r=>r.data.code).sort(),['insufficient_stars','ok']);
  assert.equal((await state(one)).wallet.moon.pulls,1);
  assert.equal((await state(one)).wallet.sun.pulls,0);
  assert.equal((await action('solve',one,randomUUID(),null,'sm-v1-sun-01',['f3h3'])).data.ok,true);
  assert.equal((await state(one)).wallet.sun.marks,30);
  assert.equal((await state(two)).wallet.sun.marks,0);
  assert.equal((await action('online',two,randomUUID(),'sun',randomUUID())).data.code,'invalid_match');
  await owner.query(`with t as(select clock_timestamp() n) update sun_moon_private.seasons set earn_ends_at=t.n-interval '1 minute',
    spend_ends_at=t.n+interval '23 hours 59 minutes' from t`);
  assert.equal((await state(one)).phase,'spend');
  assert.equal((await action('checkin',two)).data.code,'spend');
  assert.equal((await action('exchange',one,randomUUID(),'sun')).data.code,'insufficient_marks');
});
