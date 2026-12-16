// Runs all repo migrations in a fresh local WASM DB; never uses a URL or secrets.
const {PGlite}=require(process.env.EVENT_TEST_PGLITE_PATH || '@electric-sql/pglite');
const {readdirSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const {randomUUID}=require('node:crypto');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const season='sm-launch-v1', a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
 c='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const migrations=join(__dirname,'../migrations');
const boot=`
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}',email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  grant usage on schema auth to anon,authenticated,service_role;
  create publication supabase_realtime;`;
async function aid(db,u){await db.exec('reset role; set role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[u]);}
async function rpc(db,verb,banner=null,target=null,moves=null,request=randomUUID()){
  return (await db.query('select public.sun_moon_action($1,$2,$3,$4,$5,$6) as value',[season,request,verb,banner,target,moves])).rows[0].value;
}
async function progress(db){return (await db.query('select public.sun_moon_progress() as value')).rows[0].value;}
test('account-scoped season: real payouts, puzzle version, online authority, offline frame, replay, spend-only',async t=>{
  const db=new PGlite(); t.after(()=>db.close());
  await db.exec(boot);
  for(const m of readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort()){
    try { await db.exec(readFileSync(join(migrations,m),'utf8')); }
    catch(e){throw new Error('Applying '+m,{cause:e});}
  }
  await db.query(`insert into auth.users(id,email,raw_user_meta_data) values
    ($1,'a@local.test','{"display_name":"Player A"}'),
    ($2,'b@local.test','{"display_name":"Player B"}'),
    ($3,'c@local.test','{"display_name":"Player C"}')`,[a,b,c]);
  await db.exec('set role anon');
  assert.equal((await progress(db)).phase,'preview');
  await assert.rejects(rpc(db,'checkin'),{code:'42501'});
  await aid(db,a); assert.equal((await rpc(db,'checkin')).code,'preview');
  await assert.rejects(db.exec('select * from sun_moon_private.accounts'),{code:'42501'});
  await assert.rejects(db.exec("select public.set_profile_look('auto','event-sun-moon')"),{code:'42501'});

  await db.exec('reset role'); await db.exec(readFileSync(join(__dirname,'fixtures/sun_moon_stage_seed.sql'),'utf8'));
  // A hosted rehearsal can open only for individually admitted test accounts.
  await db.query("update sun_moon_private.seasons set tester_gate=true where id=$1",[season]);
  await db.query("insert into sun_moon_private.testers values ($1,$2)",[season,a]);
  await db.exec("set role anon; select set_config('request.jwt.claim.sub','',false)");
  assert.equal(await progress(db),null);
  assert.equal((await db.query('select public.sun_moon_public() as value')).rows[0].value,null);
  await aid(db,b);
  assert.equal(await progress(db),null);
  assert.equal((await rpc(db,'checkin')).code,'preview');
  await db.exec('reset role');
  assert.equal((await db.query('select count(*)::int as n from sun_moon_private.accounts')).rows[0].n,0);
  await aid(db,a);
  assert.equal((await progress(db)).phase,'earning');
  assert.equal((await db.query('select public.sun_moon_public() as value')).rows[0].value.phase,'earning');
  await assert.rejects(db.exec('select * from sun_moon_private.testers'),{code:'42501'});
  await db.exec('reset role');
  await db.query("update sun_moon_private.seasons set tester_gate=false where id=$1",[season]);
  await aid(db,a);
  assert.equal((await progress(db)).phase,'earning');
  assert.equal((await rpc(db,'solve',null,'sun1',['e1e8'])).code,'unknown_puzzle');
  assert.equal((await rpc(db,'solve',null,'sm-v1-sun-01',['e1e8'])).code,'wrong_solution');
  assert.equal((await rpc(db,'solve',null,'sm-v1-sun-06',['e4f6','g8h8','d7h7'])).code,'wrong_solution');
  assert.equal((await rpc(db,'solve',null,'sm-v1-sun-06',['e4f6','d7h7'])).ok,true);
  const key=randomUUID();
  const first=await rpc(db,'checkin',null,null,null,key);
  const again=await rpc(db,'checkin',null,null,null,key);
  assert.equal(first.state.wallet.moon.stars,1);
  assert.equal(again.replayed,true);
  assert.equal((await rpc(db,'free','moon',null,null,key)).code,'request_conflict');
  assert.equal((await rpc(db,'checkin')).code,'already_claimed');

  await db.exec('reset role');
  const puzzles=(await db.query("select id,line from sun_moon_private.puzzles where banner='sun' and id<>'sm-v1-sun-06' order by id")).rows;
  await aid(db,a);
  for(const p of puzzles){assert.equal((await rpc(db,'solve',null,p.id,p.line.filter((_x,i)=>i%2===0))).ok,true,p.id);}
  const wallet=await progress(db);
  assert.equal(wallet.wallet.sun.marks,600);
  assert.equal(wallet.mainPrize,true);
  assert.equal(wallet.activity,300);
  assert.equal(wallet.checkins.length,1);
  assert.deepEqual(wallet.frames,['event-sun-moon']);
  assert.equal((await rpc(db,'solve',null,'sm-v1-sun-01',['f3h3'])).code,'already_solved');
  await db.exec("select public.set_profile_look('auto','event-sun-moon')");
  assert.equal((await db.query('select frame from public.profiles where id=$1',[a])).rows[0].frame,'event-sun-moon');
  await aid(db,b); assert.equal((await progress(db)).activity,0);

  await db.exec('reset role');
  const game=randomUUID(), quick=randomUUID(), rematch=randomUUID();
  for(const [id,plies] of [[game,24],[quick,2],[rematch,26]]) await db.query(`
    insert into public.games(id,white_id,black_id,moves,winner,reason,white_before,white_after,black_before,black_after,rated)
    values($1,$2,$3,array_fill('e4'::text,array[$4::int]),'w','checkmate',1200,1216,1200,1184,true)
  `,[id,a,b,plies]);
  await aid(db,c); assert.equal((await rpc(db,'online','sun',game)).code,'invalid_match');
  await aid(db,a); assert.equal((await rpc(db,'online','sun',quick)).code,'invalid_match');
  assert.equal((await rpc(db,'online','moon',game)).ok,true);
  assert.equal((await rpc(db,'online','sun',rematch)).code,'invalid_match');
  await aid(db,b); assert.equal((await rpc(db,'online','sun',game)).ok,true);

  await db.exec('reset role');
  await db.query("update sun_moon_private.seasons set soft_start=45,hard_pull=50,pity_step_bp=50 where id=$1",[season]);
  await db.query("update sun_moon_private.wallets set misses=49 where (season,user_id,banner)=($1,$2,'moon')",[season,a]);
  await aid(db,a);
  assert.equal((await progress(db)).hardPull,50);
  assert.equal((await progress(db)).wallet.moon.odds.find(x=>x.item==='moon-skin').weight_bp,10000);
  const draw=await rpc(db,'draw','moon');
  assert.equal(draw.result.kind,'skin');
  assert.equal(draw.result.duplicate,false);
  assert.equal(draw.state.wallet.moon.misses,0);
  assert.equal(draw.state.wallet.sun.pulls,0);
  assert.equal((await db.query("select source from public.user_skins where user_id=$1 and skin_id='sun-moon-night-prize'",[a])).rows[0].source,'event');

  await db.exec('reset role');
  // Seed a deterministic owned hòm in this disposable DB. Verify it opens
  // once, grants real event marks, and returns the same receipt on retry.
  await db.query("insert into sun_moon_private.inventory values ($1,$2,'moon','chest',1)",[season,a]);
  await db.exec("update sun_moon_private.chest_pool set weight_bp=10000 where item='marks'; delete from sun_moon_private.chest_pool where item='art'");
  await aid(db,a);
  const chestKey=randomUUID();
  const opened=await rpc(db,'open','moon','chest',null,chestKey);
  assert.equal(opened.result.amount,25);
  assert.equal(opened.state.wallet.moon.marks,140);
  assert.equal((await rpc(db,'open','moon','chest',null,chestKey)).replayed,true);
  assert.equal((await rpc(db,'open','moon','chest')).code,'unavailable');
  await db.exec('reset role');
  await db.exec(`with t as(select clock_timestamp() now) update sun_moon_private.seasons set
    earn_ends_at=t.now-interval '1 minute',spend_ends_at=t.now+interval '23 hours 59 minutes' from t`);
  await aid(db,a); assert.equal((await progress(db)).phase,'spend');
  assert.equal((await rpc(db,'checkin')).code,'spend');
  assert.equal((await rpc(db,'free','sun')).code,'spend');
  assert.equal((await rpc(db,'online','sun',game)).code,'spend');
  assert.equal((await rpc(db,'buy','sun','sun-frame')).ok,true);
  assert.equal((await rpc(db,'exchange','sun')).ok,true);
  await db.exec('reset role');
  await db.exec(`with t as(select clock_timestamp() now) update sun_moon_private.seasons set
    earn_ends_at=t.now-interval '25 hours',spend_ends_at=t.now-interval '1 hour' from t`);
  await aid(db,a); assert.equal((await progress(db)).phase,'closed');
  assert.equal((await rpc(db,'draw','sun')).code,'closed');
  assert.equal((await progress(db)).wallet.sun.stars,0);
  assert.deepEqual((await progress(db)).frames,['event-sun','event-sun-moon']);
});
