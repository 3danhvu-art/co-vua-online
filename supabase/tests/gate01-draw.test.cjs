const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {test} = require('node:test');
const {freshDatabase} = require('./gate01.cjs');

const moves = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
test('ranked agreements: preserve SAN at 10/9, settle once at 10/10', async t => {
  const {db,connect,a,b} = await freshDatabase(t);
  const first = await connect(), second = await connect();
  for (const client of [first,second]) await client.query('set role service_role');
  const record = async (client,id,plies,clock=null) => (await client.query(`
    select * from public.record_game($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,$5)
  `,[id,a,b,moves.slice(0,plies),clock])).rows[0];
  const early = randomUUID();
  const before = await record(first,early,19,'10+0');
  assert.equal(before.white_before,before.white_after);
  assert.equal(before.black_before,before.black_after);
  assert.deepEqual((await db.query('select rated,moves,time_control from public.games where id=$1',[early])).rows,
    [{rated:false,moves:moves.slice(0,19),time_control:'10+0'}]);
  assert.equal((await db.query("select * from public.wpoint_ledger where reason='game_result'")).rowCount,0);
  const valid = randomUUID();
  const [one,two] = await Promise.all([record(first,valid,20,'5+3'),record(second,valid,20,'5+3')]);
  assert.deepEqual(one,two);
  assert.equal(one.white_before,one.white_after);
  assert.equal(one.black_before,one.black_after);
  const pending = (await db.query('select settlement_status,engine_status,time_control from public.games where id=$1',[valid])).rows[0];
  assert.deepEqual(pending,{settlement_status:'pending',engine_status:'pending',time_control:'5+3'});
  assert.equal((await db.query('select * from public.wpoint_ledger where ref=$1',[valid])).rowCount,0);
  assert.deepEqual(await record(second,valid,20),one); // same game, old spool with omitted clock
  await assert.rejects(record(second,valid,20,'15+5'),{code:'22023'});
  const job = (await first.query('select * from public.claim_engine_review()')).rows[0];
  assert.equal(job.game_id,valid);
  const reviewed = {status:'reviewed',positions:14,topMoveMatchRate:0,avgCpLoss:2,suspicious:false};
  assert.equal((await first.query('select public.complete_engine_review($1,$2,$3) ok',[valid,job.lease_id,reviewed])).rows[0].ok,true);
  const settled=await record(second,valid,20);
  assert.ok(settled.white_after < settled.white_before);
  assert.ok(settled.black_after > settled.black_before);
  assert.equal((await db.query('select time_control from public.games where id=$1',[valid])).rows[0].time_control,'5+3');
  const paid = await db.query('select * from public.wpoint_ledger where ref=$1',[valid]);
  assert.equal(paid.rowCount,2);
  assert.equal((await db.query('select * from public.games where id=$1 and rated',[valid])).rowCount,1);
});
