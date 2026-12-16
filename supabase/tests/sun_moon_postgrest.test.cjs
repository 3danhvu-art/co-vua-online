// Starts a temporary PostgreSQL and real PostgREST HTTP process, both bound to
// loopback. Only test identities and HS256 JWTs. Never connects to live Supabase.
const assert=require('node:assert/strict');
const {randomUUID,randomBytes,createHmac}=require('node:crypto');
const {readFileSync,readdirSync}=require('node:fs');
const {mkdtemp,rm}=require('node:fs/promises');
const {createServer}=require('node:net');
const {createServer:createHttpServer}=require('node:http');
const {Chess}=require('chess.js');
const {io}=require('socket.io-client');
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
test('real HTTP/RPC: JWT, ranked Socket.IO settlement, concurrent spend and closeout', {timeout:90000},async t=>{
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
  let started=false, owner, http, backend, relay, browser, web, logs='';
  const clients=[];
  t.after(async()=>{
    try {
      for(const c of clients)c.close();
      if(browser)await browser.close();
      if(web&&web.exitCode===null) {
        const ended=new Promise(r=>web.once('exit',r));web.kill();await Promise.race([ended,sleep(2000)]);
      }
      if(backend&&backend.exitCode===null) {
        const ended=new Promise(r=>backend.once('exit',r));backend.kill();await Promise.race([ended,sleep(2000)]);
      }
      if(relay)await new Promise(r=>relay.close(r));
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
   grant anon,authenticated,service_role to authenticator;
   create schema auth;
   create table auth.users (id uuid primary key,raw_user_meta_data jsonb default '{}',email text);
   create function auth.uid() returns uuid language sql stable as $$
     select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid $$;
  `);
  await owner.query('grant usage on schema auth to anon, authenticated; create publication supabase_realtime');
  for(const m of readdirSync(join(__dirname,'../migrations')).filter(x=>x.endsWith('.sql')).sort()){
    await owner.query(readFileSync(join(__dirname,'../migrations',m),'utf8'));
  }
  const a=randomUUID(),b=randomUUID(),spectator=randomUUID();
  await owner.query(`insert into auth.users(id,email,raw_user_meta_data) values
      ($1,'a@example.test','{"display_name":"QA One"}'),($2,'b@example.test','{"display_name":"QA Two"}'),
      ($3,'spectator@example.test','{"display_name":"QA Spectator"}')`,[a,b,spectator]);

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
  // Only Auth GoTrue is replaced here. The running app backend, SDK,
  // Socket.IO, PostgREST, record_game, and reward RPC are real.
  const outsider=jwt(secret,'authenticated',spectator), service=jwt(secret,'service_role');
  const qaUsers=new Map([[one,a],[two,b],[outsider,spectator]]);
  const browserPort=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?await port():null;
  const webOrigin=browserPort?'http://127.0.0.1:'+browserPort:null;
  relay=createHttpServer(async (req,res)=>{
    if (webOrigin&&req.headers.origin===webOrigin) {
      res.setHeader('Access-Control-Allow-Origin',webOrigin);
      res.setHeader('Access-Control-Allow-Headers','*');
      res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
      if(req.method==='OPTIONS')return res.writeHead(204).end();
    }
    try {
      const raw=req.headers.authorization??'';
      const id=qaUsers.get(raw.replace(/^Bearer /,''));
      if(req.url==='/auth/v1/user') {
        res.writeHead(id?200:401,{'Content-Type':'application/json'});
        return res.end(JSON.stringify(id?{id,aud:'authenticated',role:'authenticated'}:{message:'Not signed in'}));
      }
      if(!req.url?.startsWith('/rest/v1/')) {res.writeHead(404);return res.end();}
      const content=[];
      for await (const chunk of req)content.push(chunk);
      const upstream=await fetch(origin+req.url.slice('/rest/v1'.length),{
        method:req.method,body:content.length?Buffer.concat(content):undefined,
        headers:Object.fromEntries(Object.entries(req.headers).filter(([k])=>['authorization','accept','content-type','prefer'].includes(k))),
        signal:AbortSignal.timeout(10_000),
      });
      res.writeHead(upstream.status,{'Content-Type':upstream.headers.get('content-type')??'application/json'});
      res.end(await upstream.text());
    }catch{res.writeHead(502).end();}
  });
  await new Promise((r,j)=>relay.once('error',j).listen(0,'127.0.0.1',r));
  const relayUrl='http://127.0.0.1:'+relay.address().port, serverPort=await port();
  const cwd=join(__dirname,'../..');
  let serverLog='';
  backend=spawn(process.execPath,['--import','tsx','server/src/main.ts'],{cwd,env:{
    PATH:process.env.PATH,HOME:root,PORT:String(serverPort),SUPABASE_URL:relayUrl,
    SUPABASE_PUBLISHABLE_KEY:'qa-publishable',SUPABASE_SECRET_KEY:service,WEB_ORIGIN:relayUrl,
  },stdio:['ignore','pipe','pipe']});
  for(const stream of [backend.stdout,backend.stderr])stream.on('data',x=>{serverLog=(serverLog+x.toString()).slice(-3000);});
  async function until(fn,detail) {
    for(let i=0;i<150;i++) { if(await fn())return; await sleep(35);}
    assert.fail(detail+' '+serverLog);
  }
  const backendUrl='http://127.0.0.1:'+serverPort;
  await until(async()=>{try{return (await fetch(backendUrl+'/health')).ok;}catch{return false;}},'ranked backend unavailable');
  async function socket(token) {
    const sock=io(backendUrl,{auth:{token},reconnection:false,transports:['websocket']});
    clients.push(sock);
    const states=[];
    sock.on('game:state',(game,you)=>states.push({game,you}));
    await new Promise((resolve,reject)=>{sock.once('connect',resolve);sock.once('connect_error',reject);});
    return {sock,last:()=>states.at(-1)};
  }
  const [aa,bb]=await Promise.all([socket(one),socket(two)]);
  for(const c of [aa,bb])c.sock.emit('queue:join',{mode:'ranked'});
  await until(()=>aa.last()&&bb.last(),'both ranked players have a game');
  const gameId=aa.last().game.id;
  assert.equal(bb.last().game.id,gameId);
  const white=aa.last().you==='w'?aa:bb, black=white===aa?bb:aa;
  const line=('e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 '
    +'h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#').split(' ');
  const chess=new Chess();
  for(const [index,san] of line.entries()){
    const move=chess.move(san);
    (index%2?black:white).sock.emit('game:move',{gameId,from:move.from,to:move.to});
    await until(()=>aa.last().game.moves.length===index+1&&bb.last().game.moves.length===index+1,'ply '+(index+1));
  }
  assert.equal(chess.isCheckmate(),true);
  assert.equal(aa.last().game.result.reason,'checkmate');
  await until(async()=>((await owner.query('select count(*)::int n from public.games where id=$1',[gameId])).rows[0].n)===1,'one persisted ranked game');
  const saved=(await owner.query('select rated,reason,cardinality(moves) plies from public.games where id=$1',[gameId])).rows[0];
  assert.deepEqual(saved,{rated:true,reason:'checkmate',plies:45});
  assert.equal((await state(one)).online.find(x=>x.id===gameId)?.id,gameId);
  assert.equal((await action('online',outsider,randomUUID(),'moon',gameId)).data.code,'invalid_match');
  const matchKey=randomUUID(),settlement=await action('online',one,matchKey,'moon',gameId);
  assert.equal(settlement.data.ok,true);
  assert.equal(settlement.data.result.amount,15);
  assert.equal(settlement.data.state.activity,30);
  assert.equal((await action('online',one,matchKey,'moon',gameId)).data.replayed,true);
  assert.equal((await action('online',one,randomUUID(),'sun',gameId)).data.code,'invalid_match');
  assert.equal((await action('online',two,randomUUID(),'sun',gameId)).data.ok,true);
  assert.equal((await state(two)).wallet.sun.marks,15);
  console.log('Ranked: 45 plies, checkmate, one recorded game, both users settle once, outsider rejected.');
  if(browserPort) {
    const webCwd=join(cwd,'web');
    web=spawn(process.execPath,[join(cwd,'node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port',String(browserPort),'--strictPort'],{
      cwd:webCwd,env:{PATH:process.env.PATH,HOME:root,VITE_SUPABASE_URL:relayUrl,VITE_SUPABASE_PUBLISHABLE_KEY:'qa-publishable',VITE_SUN_MOON_ACCOUNT_EVENT:'true',VITE_SERVER_URL:backendUrl},
      stdio:['ignore','ignore','ignore'],
    });
    await until(async()=>{try{return (await fetch(webOrigin+'/events/sun-moon-launch')).ok;}catch{return false;}},'isolated web unavailable');
    const {chromium}=require('playwright');
    browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox']});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    const hostname=new URL(relayUrl).hostname.split('.')[0];
    await page.addInitScript(({hostname,token,user})=>{
      localStorage.setItem('wc-locale','vi');
      localStorage.setItem('wc-settings',JSON.stringify({motion:'reduce'}));
      if(!localStorage.getItem('sb-'+hostname+'-auth-token'))localStorage.setItem('sb-'+hostname+'-auth-token',JSON.stringify({
        access_token:token,refresh_token:'disposable-test-only',expires_at:Math.floor(Date.now()/1000)+3600,
        user:{id:user,email:'spectator@example.test'},
      }));
    },{hostname,token:outsider,user:spectator});
    await page.goto(webOrigin+'/events/sun-moon-launch');
    const panel=page.locator('#nhat-nguyet-live');
    await panel.waitFor({state:'visible',timeout:10000});
    const board=panel.getByRole('grid',{name:'Bàn cờ thử thách'});
    await board.locator('[data-sq=f3]').click();
    await board.locator('[data-sq=h3]').click();
    await panel.locator('[data-balance=sun]').getByText('30 Ấn · 0 Sao').waitFor({state:'visible',timeout:10000});
    await page.reload();
    await panel.locator('[data-balance=sun]').getByText('30 Ấn · 0 Sao').waitFor({state:'visible',timeout:10000});
    assert.equal((await state(outsider)).activity,15);
    assert.deepEqual((await state(outsider)).solved,['sm-v1-sun-01']);
    console.log('Browser: 390px official event UI sent the real RPC and persisted the authenticated user’s puzzle after reload.');
  }
  await owner.query(`with t as(select clock_timestamp() n) update sun_moon_private.seasons set earn_ends_at=t.n-interval '1 minute',
    spend_ends_at=t.n+interval '23 hours 59 minutes' from t`);
  assert.equal((await state(one)).phase,'spend');
  assert.equal((await action('checkin',two)).data.code,'spend');
  assert.equal((await action('exchange',one,randomUUID(),'sun')).data.code,'insufficient_marks');
});
