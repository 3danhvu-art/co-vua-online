const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {test} = require('node:test');
const {freshDatabase} = require('./gate01.cjs');

const moves = 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
test('ranked agreements: preserve SAN at 10/9, settle once at 10/10', async t => {
  const {db,connect,a,b} = await freshDatabase(t);
  const first = await connect(), second = await connect();
  for (const client of [first,second]) await client.query('set role service_role');
  const record = async (client,id,plies) => (await client.query(`
    select * from public.record_game($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false)
  `,[id,a,b,moves.slice(0,plies)])).rows[0];
  const early = randomUUID();
  const before = await record(first,early,19);
  assert.equal(before.white_before,before.white_after);
  assert.equal(before.black_before,before.black_after);
  assert.deepEqual((await db.query('select rated,moves from public.games where id=$1',[early])).rows,
    [{rated:false,moves:moves.slice(0,19)}]);
  assert.equal((await db.query("select * from public.wpoint_ledger where reason='game_result'")).rowCount,0);
  const valid = randomUUID();
  const [one,two] = await Promise.all([record(first,valid,20),record(second,valid,20)]);
  assert.deepEqual(one,two);
  assert.ok(one.white_after < one.white_before);
  assert.ok(one.black_after > one.black_before);
  const paid = await db.query('select * from public.wpoint_ledger where ref=$1',[valid]);
  assert.equal(paid.rowCount,2);
  assert.equal((await db.query('select * from public.games where id=$1 and rated',[valid])).rowCount,1);
});
