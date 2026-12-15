// Isolated PostgreSQL/WASM tests. No Supabase credentials or network/database writes.
// Install @electric-sql/pglite in a temporary folder and set EVENT_TEST_PGLITE_PATH
// to its absolute folder path, or install it in your local node_modules.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const {PGlite}=require(process.env.EVENT_TEST_PGLITE_PATH || '@electric-sql/pglite');
const migration=readFileSync(join(__dirname,'../migrations/20261215080000_event_reward_engine.sql'),'utf8');

const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SUN='sun-moon-launch', HORROR='horrorfic-night', PUZZLE='puzzle-course-sprint', WEIRD='weird-mastery';
async function setup(t){
  const db=new PGlite();
  t.after(()=>db.close());
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  `);
  await db.query('insert into auth.users values ($1),($2)',[A,B]);
  await db.exec(migration);
  return db;
}
async function setUser(db,user=A){
  await db.exec("reset role; set role authenticated;");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);
}
async function one(db,sql,args=[]){return (await db.query(sql,args)).rows[0].value;}
function progress(db,id){return one(db,'select public.event_progress($1) as value',[id]);}
let sequence=0;
function requestId(){return 'aaaaaaaa-aaaa-4aaa-8aaa-'+String(++sequence).padStart(12,'0');}
function doAction(db,id,action,target=null,solution=null,req=requestId()){
  return one(db,'select public.event_action($1,$2,$3,$4,$5) as value',[id,action,req,target,solution]);
}
async function openTimed(db){
  await db.exec(`
    with clock as (select clock_timestamp() as t)
    update event_engine.events set enabled=true,daily_coins=20,daily_tickets=1,daily_cap=20,
      earn_starts_at=clock.t-interval '1 hour',earn_ends_at=clock.t+interval '14 days',
      spend_ends_at=clock.t+interval '14 days 24 hours'
      from clock where id='sun-moon-launch';
    update event_engine.challenges set points=10 where event_id='sun-moon-launch';
    insert into event_engine.milestones values ('sun-moon-launch',20,'Frame',5,1,'guaranteed');
    insert into event_engine.draw_pool values ('sun-moon-launch','side-item','Side Item',10000,15);
    insert into event_engine.shop values ('sun-moon-launch','shop-item','Shop Item',10);
  `);
}
test('all four events disabled; authenticated caller cannot read raw tables/config/answers or call hidden helpers',async(t)=>{
  const db=await setup(t);
  await db.exec('set role anon');
  await assert.rejects(progress(db,SUN),{code:'42501'});
  await setUser(db,'');
  assert.deepEqual(await progress(db,SUN),{ok:false,code:'auth_required'});
  await setUser(db);
  for(const [id,mode] of [[SUN,'timed'],[HORROR,'timed'],[PUZZLE,'recurring'],[WEIRD,'permanent']]){
    const p=await progress(db,id);
    assert.equal(p.ok,true); assert.equal(p.progress.phase,'preview'); assert.equal(p.catalog.mode,mode);
    assert.deepEqual(p.catalog.drawPool,[]); assert.equal(p.catalog.onlineRewardsAvailable,false);
    assert.equal((await doAction(db,id,'claim')).code,'preview');
    assert.equal(p.progress.coins,0); assert.equal(p.progress.tickets,0); assert.deepEqual(p.progress.owns,[]);
  }
  assert.deepEqual(await progress(db,'fake'),{ok:false,code:'unknown_event'});
  await assert.rejects(db.exec('select * from event_engine.challenges'),{code:'42501'});
  await assert.rejects(db.exec("update event_engine.events set enabled=true"),{code:'42501'});
  await db.exec('reset role');
  assert.equal(await one(db,'select count(*)::int as value from event_engine.accounts'),0);
});
test('timed resolve authenticates account, validates deterministic action, and caps shared daily progress',async(t)=>{
  const db=await setup(t);
  await openTimed(db);
  await setUser(db);
  const claimReq=requestId();
  const claim=await doAction(db,SUN,'claim',null,null,claimReq);
  assert.equal(claim.ok,true); assert.equal(claim.progress.coins,20);
  assert.equal(claim.progress.canClaim,false);
  const repeat=await doAction(db,SUN,'claim',null,null,claimReq);
  assert.equal(repeat.replayed,true); assert.equal(repeat.progress.coins,20);
  assert.equal((await doAction(db,SUN,'claim')).code,'already_claimed');
  assert.equal((await doAction(db,SUN,'draw',null,null,claimReq)).code,'request_conflict');
  assert.equal((await doAction(db,SUN,'win','anything')).code,'invalid_action');
  assert.equal((await doAction(db,SUN,'solve','sun1',['move:e1:e7'])).code,'invalid_solution');
  assert.equal((await one(db,`select public.event_action($1,'solve',$2,'sun1',
    array[array['move:e1:e8']]) as value`,[SUN,requestId()])).code,'invalid_solution');
  const solve=await doAction(db,SUN,'solve','sun1',['move:e1:e8']);
  assert.equal(solve.ok,true); assert.equal(solve.progress.points,10);
  assert.equal((await doAction(db,SUN,'solve','sun1',['move:e1:e8'])).code,'already_completed');
  const other=await doAction(db,SUN,'solve','moon1',['move:c5:f8']);
  assert.equal(other.ok,true); assert.equal(other.progress.points,20);
  assert.equal(other.progress.coins,25); assert.equal(other.progress.tickets,2);
  assert.deepEqual(other.progress.earned,[20]); assert.deepEqual(other.progress.owns,['guaranteed']);
  assert.equal((await doAction(db,SUN,'solve','sun2',['move:h5:h7'])).code,'daily_cap');
  await setUser(db,B);
  const independent=await progress(db,SUN);
  assert.equal(independent.progress.coins,0); assert.equal(independent.progress.points,0);
  assert.deepEqual(independent.progress.owns,[]);
  assert.equal((await doAction(db,SUN,'claim',null,null,claimReq)).progress.coins,20);
});
test('spend-only draws/exchanges work; claims/solves stop; expiry hides unused balances but keeps prizes',async(t)=>{
  const db=await setup(t);
  await openTimed(db); await setUser(db);
  const p=await doAction(db,SUN,'claim');
  assert.equal(p.catalog.drawPool[0].chance,100);
  await doAction(db,SUN,'solve','sun1',['move:e1:e8']);
  await doAction(db,SUN,'solve','moon1',['move:c5:f8']);
  await db.exec(`
    reset role;
    with clock as (select clock_timestamp() as t)
    update event_engine.events set earn_starts_at=clock.t-interval '15 days',earn_ends_at=clock.t-interval '2 hours',
      spend_ends_at=clock.t+interval '22 hours' from clock where id='sun-moon-launch';
  `);
  await setUser(db);
  assert.equal((await progress(db,SUN)).progress.phase,'spend');
  assert.equal((await doAction(db,SUN,'claim')).code,'spend');
  assert.equal((await doAction(db,SUN,'solve','sun2',['move:h5:h7'])).code,'spend');
  const req=requestId();
  const first=await doAction(db,SUN,'draw',null,null,req);
  const replay=await doAction(db,SUN,'draw',null,null,req);
  assert.deepEqual(first.result,{itemId:'side-item',name:'Side Item',duplicate:false,coins:0});
  assert.deepEqual(replay.result,first.result); assert.equal(replay.replayed,true); assert.equal(replay.progress.tickets,1);
  const dupe=await doAction(db,SUN,'draw');
  assert.equal(dupe.result.duplicate,true); assert.equal(dupe.result.coins,15); assert.equal(dupe.progress.coins,40);
  const buy=await doAction(db,SUN,'exchange','shop-item');
  assert.equal(buy.ok,true); assert.equal(buy.progress.coins,30);
  assert.equal((await doAction(db,SUN,'exchange','shop-item')).code,'already_owned');
  await db.exec(`
    reset role;
    with clock as (select clock_timestamp() as t)
    update event_engine.events set earn_starts_at=clock.t-interval '16 days',earn_ends_at=clock.t-interval '26 hours',
      spend_ends_at=clock.t-interval '2 hours' from clock where id='sun-moon-launch';
  `);
  await setUser(db);
  const ended=await progress(db,SUN);
  assert.equal(ended.progress.phase,'closed'); assert.equal(ended.progress.tickets,0); assert.equal(ended.progress.coins,0);
  assert.deepEqual(ended.progress.owns,['guaranteed','shop-item','side-item']);
  assert.deepEqual(ended.progress.ownedRewards,[{id:'guaranteed',name:'Frame'},
    {id:'shop-item',name:'Shop Item'},{id:'side-item',name:'Side Item'}]);
  assert.equal((await doAction(db,SUN,'exchange','shop-item')).code,'closed');
});
test('midnight phases use exact boundaries with deterministic date inspection',async(t)=>{
  const db=await setup(t);
  await db.exec(`update event_engine.events set enabled=true,daily_cap=20,
    earn_starts_at='2026-12-01 00:00+00',earn_ends_at='2026-12-16 00:00+00',
    spend_ends_at='2026-12-17 00:00+00' where id='sun-moon-launch';`);
  const cases=[
    ['2026-11-30 23:59:59.999999+00','upcoming'],
    ['2026-12-01 00:00+00','earning'],
    ['2026-12-15 23:59:59.999999+00','earning'],
    ['2026-12-16 00:00+00','spend'],
    ['2026-12-16 23:59:59.999999+00','spend'],
    ['2026-12-17 00:00+00','closed']
  ];
  for(const [at,expected] of cases) assert.equal(await one(db,
    'select event_engine.phase(e,$1) as value from event_engine.events e where id=$2',[at,SUN]),expected);
});
test('weekly reset uses UTC Monday and grandfathered ownership, then grants a new weekly milestone',async(t)=>{
  const db=await setup(t);
  await db.exec(`
    update event_engine.events set enabled=true,daily_coins=20,daily_tickets=1,daily_cap=20 where id='puzzle-course-sprint';
    update event_engine.challenges set points=10 where event_id='puzzle-course-sprint';
    insert into event_engine.milestones values ('puzzle-course-sprint',10,'weekly',20,1,'weekly-frame');
    insert into event_engine.accounts values ('puzzle-course-sprint','${A}',30,2);
    insert into event_engine.inventory values ('puzzle-course-sprint','${A}','weekly-frame',clock_timestamp()-interval '1 week','Weekly Frame');
    with previous as (select date_trunc('week',clock_timestamp() at time zone 'UTC')::date-7 as t)
    insert into event_engine.solves select 'puzzle-course-sprint','${A}',t,t+6,'last-week','puzzle-sun1',10 from previous;
    with previous as (select date_trunc('week',clock_timestamp() at time zone 'UTC')::date-7 as t)
    insert into event_engine.milestone_awards select 'puzzle-course-sprint','${A}',t,10 from previous;
    with previous as (select date_trunc('week',clock_timestamp() at time zone 'UTC')::date-7 as t)
    insert into event_engine.logins select 'puzzle-course-sprint','${A}',t+6 from previous;
  `);
  await setUser(db);
  const p=await progress(db,PUZZLE);
  assert.equal(p.progress.points,0); assert.deepEqual(p.progress.earned,[]);
  assert.equal(p.progress.canClaim,true); assert.equal(p.progress.coins,30); assert.equal(p.progress.tickets,2);
  assert.deepEqual(p.progress.owns,['weekly-frame']);
  assert.equal(new Date(p.progress.weekStartsAt).getUTCDay(),1);
  const n=await doAction(db,PUZZLE,'solve','puzzle-sun1',['move:e1:e8']);
  assert.equal(n.progress.points,10); assert.equal(n.progress.coins,50);
  assert.deepEqual(n.progress.owns,['weekly-frame']); assert.deepEqual(n.progress.earned,[10]);
  assert.equal((await doAction(db,PUZZLE,'claim')).ok,true);
});
test('permanent rewards use lifetime tiers and three personal days with long-gap attendance',async(t)=>{
  const db=await setup(t);
  await db.exec(`
    update event_engine.events set enabled=true,daily_coins=20,daily_tickets=1,login_limit=3 where id='weird-mastery';
    update event_engine.challenges set points=20 where event_id='weird-mastery';
    insert into event_engine.challenges values ('weird-mastery','alternate-solo1',1,array['move:e1:e2'],20);
    insert into event_engine.milestones values ('weird-mastery',60,'lifetime',0,1,'meteorologist');
    insert into event_engine.accounts values ('weird-mastery','${A}',0,0);
    insert into event_engine.logins values ('weird-mastery','${A}',current_date-120),('weird-mastery','${A}',current_date-4);
  `);
  await setUser(db);
  assert.equal((await progress(db,WEIRD)).progress.phase,'earning');
  const third=await doAction(db,WEIRD,'claim');
  assert.equal(third.ok,true); assert.equal(third.progress.loginCount,3);
  const first=await doAction(db,WEIRD,'solve','solo1',['move:e1:e2']);
  assert.equal(first.progress.points,20);
  assert.equal((await doAction(db,WEIRD,'solve','alternate-solo1',['move:e1:e2'])).code,'already_completed');
  await doAction(db,WEIRD,'solve','solo2',['shift:e1:f3']);
  const last=await doAction(db,WEIRD,'solve','solo3',['shorten:e2','move:e1:e2']);
  assert.equal(last.progress.points,60); assert.equal(last.progress.tickets,2);
  assert.deepEqual(last.progress.owns,['meteorologist']); assert.deepEqual(last.progress.earned,[60]);
  await db.exec('reset role');
  await db.query(`update event_engine.logins set utc_day=current_date-2
    where event_id='weird-mastery' and user_id=$1 and utc_day=current_date`,[A]);
  await setUser(db);
  assert.equal((await doAction(db,WEIRD,'claim')).code,'limit_reached');
  await setUser(db,B);
  assert.equal((await doAction(db,WEIRD,'claim')).progress.loginCount,1);
});
test('draw rejects both incomplete odds and overlap with guaranteed prize without consuming ticket',async(t)=>{
  const db=await setup(t);
  await openTimed(db);
  await db.exec("update event_engine.draw_pool set weight_bp=9999 where event_id='sun-moon-launch'");
  await setUser(db);
  const p=await doAction(db,SUN,'claim');
  assert.deepEqual(p.catalog.drawPool,[]);
  const noOdds=await doAction(db,SUN,'draw');
  assert.equal(noOdds.code,'unavailable'); assert.equal(noOdds.progress.tickets,1);
  await db.exec("reset role; update event_engine.draw_pool set weight_bp=10000,item_id='guaranteed' where event_id='sun-moon-launch'");
  await setUser(db);
  const overlap=await doAction(db,SUN,'draw');
  assert.equal(overlap.code,'unavailable'); assert.equal(overlap.progress.tickets,1);
  assert.deepEqual(overlap.catalog.drawPool,[]);
});

test('timed completion flags reset daily while the cumulative score and earned prizes remain',async(t)=>{
  const db=await setup(t);
  await openTimed(db); await setUser(db);
  await doAction(db,SUN,'solve','sun1',['move:e1:e8']);
  await doAction(db,SUN,'solve','moon1',['move:c5:f8']);
  assert.deepEqual((await progress(db,SUN)).progress.completed,['moon1','sun1']);
  // Shift only history to simulate the next UTC date; use the same event and user.
  await db.exec("reset role; update event_engine.solves set utc_day=(clock_timestamp() at time zone 'UTC')::date-1,source_key='yesterday:'||challenge_id where event_id='sun-moon-launch'");
  await setUser(db);
  const current=(await progress(db,SUN)).progress;
  assert.deepEqual(current.completed,[]); assert.deepEqual(current.earned,[20]);
  assert.equal(current.points,20); assert.equal(current.todayPoints,0);
  const next=await doAction(db,SUN,'solve','sun1',['move:e1:e8']);
  assert.equal(next.ok,true); assert.deepEqual(next.progress.completed,['sun1']);
  assert.equal(next.progress.points,30); assert.equal(next.progress.coins,5);
});
