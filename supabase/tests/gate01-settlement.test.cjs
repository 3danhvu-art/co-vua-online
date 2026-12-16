const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {test} = require('node:test');
const {freshDatabase} = require('./gate01.cjs');

const record = async (db,id,a,b,status='pending',reason='resign') =>
  (await db.query("select * from public.record_game($1,$2,$3,array['e4','e5'],'w',$4,true,null,$5,0,0,-1,false)",
    [id,a,b,reason,status])).rows[0];
const one = async (db,sql,args=[]) => (await db.query(sql,args)).rows[0];
const game = (db,id) => one(db,'select * from public.games where id=$1',[id]);
const reward = (db,id) => one(db,"select count(*)::int n from public.wpoint_ledger where ref=$1 and reason='game_result'",[id]);
const claim = db => one(db,'select * from public.claim_engine_review()');
const finish = async (db,job,status='reviewed',suspicious=false) =>
  (await one(db,'select public.complete_engine_review($1,$2,$3) ok',[job.game_id,job.lease_id,
    {status,positions:2,topMoveMatchRate:0,avgCpLoss:0,suspicious}])).ok;
const service = async client => { await client.query('set role service_role'); return client; };

test('pending → restart → parallel completions followed by parallel retries settle once', async t => {
  const {db,a,b,c,restart,connect} = await freshDatabase(t);
  const id = randomUUID();
  const first = await service(await connect());
  const early = await record(first,id,a,b);
  assert.equal(early.white_before,early.white_after);
  assert.equal((await game(db,id)).settlement_status,'pending');
  assert.equal((await reward(db,id)).n,0);
  // Complete another ordinary match while the earlier job is deferred.
  await db.query("update public.games set engine_review_ready_at=now()+interval '1 hour' where id=$1",[id]);
  const nextId=randomUUID();
  await record(first,nextId,a,c,'not_configured','checkmate');
  const laterJob=await claim(first);
  assert.equal(laterJob.game_id,nextId);
  assert.ok(await finish(first,laterJob));
  const next=await game(db,nextId);
  await db.query('update public.games set engine_review_ready_at=now() where id=$1',[id]);
  const restored = await restart();
  const [x,y] = await Promise.all([connect().then(service),connect().then(service)]);
  const job = await claim(x);
  assert.equal(job.game_id,id);
  const completed = await Promise.all([finish(x,job),finish(y,job)]);
  assert.deepEqual(completed.sort(),[false,true]);
  await Promise.all([record(x,id,a,b),record(y,id,a,b)]);
  const paid = await game(restored,id);
  assert.equal(paid.settlement_status,'confirmed');
  assert.equal(paid.white_before,next.white_after);
  assert.ok(paid.white_after > paid.white_before);
  assert.equal((await reward(restored,id)).n,2);
  assert.equal((await one(restored,'select rating from public.profiles where id=$1',[a])).rating,paid.white_after);
  assert.equal((await restored.query(`select w.user_id from public.wallets w
    left join public.wpoint_ledger l on l.user_id=w.user_id
    group by w.user_id,w.balance having w.balance <> coalesce(sum(l.delta),0)`)).rowCount,0);
});

test('failure and flags wait for a recorded human decision, without penalties or automatic payment', async t => {
  const {db,a,b,c,connect} = await freshDatabase(t);
  const owner = await service(await connect());
  for (const [other,status,flag,approve] of [[b,'failed',false,true],[c,'reviewed',true,false]]) {
    const id = randomUUID();
    await record(owner,id,a,other);
    const job = await claim(owner);
    assert.ok(await finish(owner,job,status,flag));
    assert.equal((await game(db,id)).settlement_status,'review');
    assert.equal((await reward(db,id)).n,0);
    const decision = () => one(owner,"select public.resolve_match_reward($1,$2,'unit test owner review') ok",[id,approve]);
    assert.ok((await decision()).ok);
    assert.equal((await decision()).ok,false);
    assert.equal((await reward(db,id)).n,approve ? 2 : 0);
    assert.equal((await game(db,id)).settlement_status,approve ? 'confirmed':'rejected');
    const latest = await owner.query('select * from public.latest_match_settlements($1,$2)',[[a,other],id]);
    assert.equal(latest.rowCount,approve ? 2 : 0);
  }
});

test('completed ranked pairs and forfeits persist across processes; daily cap still applies', async t => {
  const {db,a,b,c,restart,connect} = await freshDatabase(t);
  await db.query("update public.wpoint_rules set value=1 where key='daily_rewarded_games'");
  const first=randomUUID(), second=randomUUID();
  for (const id of [first,second]) {
    await record(db,id,a,b,'not_configured');
    const job=await claim(db);
    assert.equal(job.game_id,id);
    assert.ok(await finish(db,job));
  }
  assert.equal((await game(db,second)).settlement_status,'confirmed');
  assert.equal((await reward(db,second)).n,0);
  const restored = await restart(), client = await service(await connect());
  for (const [white,black,reason,expected] of [[b,a,'checkmate','repeated_pair'],[c,b,'abandon','forfeit_streak']]) {
    const id = randomUUID();
    await record(client,id,white,black,'not_configured',reason);
    assert.equal((await game(restored,id)).integrity_reason,expected);
    assert.equal((await reward(restored,id)).n,0);
  }
  for (const table of ['wallets','profiles','games','wpoint_ledger']) {
    const permissions = await one(restored,`select has_table_privilege('authenticated',$1,'UPDATE') as writable,
      has_table_privilege('anon',$1,'UPDATE') as anonymous`, [table]);
    assert.deepEqual(permissions,{writable:false,anonymous:false});
  }
});

test('a historical pending game already settled before the upgrade is never paid twice', async t => {
  const oldId = randomUUID(), white = randomUUID(), black = randomUUID();
  const {db,connect} = await freshDatabase(t,async (old,file) => {
    if (!file.endsWith('_atomic_game_settlement.sql')) return;
    await old.query(`insert into auth.users(id,raw_user_meta_data) values
      ($1,'{"display_name":"Old White"}'), ($2,'{"display_name":"Old Black"}')`,[white,black]);
    // Seed an existing historical record and already-posted ledger, without
    // invoking any superseded application settlement path.
    await old.query(`insert into public.games(id,white_id,black_id,moves,winner,reason,
      white_before,white_after,black_before,black_after,rated,engine_status)
      values($1,$2,$3,array['e4','e5'],'w','resign',1200,1216,1200,1184,true,'pending')`,[oldId,white,black]);
    await old.query('update public.profiles set rating=1216 where id=$1',[white]);
    await old.query('update public.profiles set rating=1184 where id=$1',[black]);
    await old.query("select public.wp_award_game($1,$3,'win',1200),public.wp_award_game($2,$3,'loss',1200)",[white,black,oldId]);
    assert.equal((await reward(old,oldId)).n,2);
  });
  const oldRating = (await game(db,oldId)).white_after;
  const worker = await service(await connect());
  const job = await claim(worker);
  assert.equal(job.game_id,oldId);
  assert.ok(await finish(worker,job));
  assert.equal((await game(db,oldId)).settlement_status,'legacy');
  assert.equal((await reward(db,oldId)).n,2);
  assert.equal((await one(db,'select rating from public.profiles where id=$1',[white])).rating,oldRating);
});

test('a transaction rolled back mid-settlement can retry the same lease without a partial payment', async t => {
  const {db,a,b,connect} = await freshDatabase(t);
  const worker = await service(await connect());
  const id = randomUUID();
  await record(worker,id,a,b);
  const job = await claim(worker);
  await worker.query('begin');
  assert.ok(await finish(worker,job,'insufficient'));
  await worker.query('rollback');
  assert.equal((await reward(db,id)).n,0);
  assert.equal((await game(db,id)).settlement_status,'pending');
  assert.ok(await finish(worker,job,'insufficient'));
  assert.equal((await reward(db,id)).n,2);
  const latest = await worker.query('select * from public.latest_match_settlements($1)',[[a,b]]);
  assert.equal(latest.rowCount,2);
});

test('renews a pending lease with the database clock and preserves pending funds', async t => {
  const {db,a,b,connect} = await freshDatabase(t);
  const worker = await service(await connect());
  const id=randomUUID();
  await record(worker,id,a,b);
  const job=await claim(worker);
  // Move the synthetic lease close to expiration without waiting 75 seconds.
  await db.query("update public.games set engine_review_ready_at=now()+interval '2 seconds' where id=$1",[id]);
  const renewed=await one(worker,'select public.renew_engine_review($1,$2) ok',[id,job.lease_id]);
  assert.equal(renewed.ok,true);
  const state=await one(db,`select engine_review_ready_at > now() + interval '60 seconds' as valid,
    settlement_status, engine_status from public.games where id=$1`,[id]);
  assert.deepEqual(state,{valid:true,settlement_status:'pending',engine_status:'pending'});
  assert.equal((await reward(db,id)).n,0);
  assert.equal((await one(db,`select has_function_privilege('authenticated',
    'public.renew_engine_review(uuid,uuid)','execute') allowed`)).allowed,false);
});
