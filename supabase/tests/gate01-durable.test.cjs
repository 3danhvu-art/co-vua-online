const assert=require('node:assert/strict');
const {test}=require('node:test');
const {randomUUID}=require('node:crypto');
const {freshDatabase}=require('./gate01.cjs');

const opening='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const review={status:'reviewed',positions:14,topMoveMatchRate:0,avgCpLoss:4,suspicious:false};
const one=async(db,s,args=[]) => (await db.query(s,args)).rows[0];
const write=(db,id,a,b)=>one(db,`select * from public.record_game_durable($1,$2,$3,$4,
  null,'agreement',true,null,'pending',0,0,-1,false,'5+3')`,[id,a,b,opening]);
const game=(db,id)=>one(db,'select * from public.games where id=$1',[id]);
const ledger=(db,id)=>one(db,`select count(*)::int n from public.wpoint_ledger where reason='game_result' and ref=$1`,[id]);
const service=async connect=>{const db=await connect();await db.query('set role service_role');return db;};

test('R3 durable receipt pins identity and transaction-local synchronous commit with service-only executable rights', async t=>{
  const {db,a,b,connect,restart}=await freshDatabase(t);
  const fn='public.record_game_durable(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean,text)';
  const acl=await one(db,`select has_function_privilege('anon',$1,'execute') anon,
    has_function_privilege('authenticated',$1,'execute') authenticated,
    has_function_privilege('service_role',$1,'execute') service,
    exists(select 1 from pg_proc f, lateral aclexplode(coalesce(f.proacl,acldefault('f',f.proowner))) x
      where f.oid=$1::regprocedure and x.grantee=0 and x.privilege_type='EXECUTE') public_grant`,[fn]);
  assert.deepEqual(acl,{anon:false,authenticated:false,service:true,public_grant:false});
  const writer=await service(connect),id=randomUUID();
  const fsync=await one(writer,'show fsync');
  const full=await one(writer,'show full_page_writes');
  assert.equal(fsync.fsync,'on');
  assert.equal(full.full_page_writes,'on');
  await writer.query('set synchronous_commit=off');
  await writer.query('begin');
  const receipt=await write(writer,id,a,b);
  assert.equal(receipt.game_id,id);
  assert.equal((await one(writer,'show synchronous_commit')).synchronous_commit,'on');
  assert.equal(await game(db,id),undefined,'result remains invisible outside uncommitted transaction');
  await writer.query('commit');
  assert.equal((await one(writer,'show synchronous_commit')).synchronous_commit,'off');
  const restored=await restart();
  assert.equal((await game(restored,id)).time_control,'5+3');
  assert.equal((await game(restored,id)).settlement_status,'pending');
  assert.equal((await ledger(restored,id)).n,0);
  t.diagnostic('PostgreSQL fsync=on, full_page_writes=on, durable RPC synchronous_commit=on until COMMIT; separately verified same UUID after restart.');
});

test('R3 concurrent delivery and worker completion maintain one game and atomic Elo, wallet and ledger', async t=>{
  const {db,a,b,connect,restart}=await freshDatabase(t);
  const [left,right]=await Promise.all([service(connect),service(connect)]),id=randomUUID();
  const [x,y]=await Promise.all([write(left,id,a,b),write(right,id,a,b)]);
  assert.deepEqual(x,y);
  assert.equal(x.game_id,id);
  assert.equal(x.white_after,x.white_before);
  assert.equal(x.black_after,x.black_before);
  assert.equal((await game(db,id)).settlement_status,'pending');
  assert.equal((await ledger(db,id)).n,0);
  const claim=await one(left,'select * from public.claim_engine_review()');
  assert.equal(claim.game_id,id);
  const complete=async c=>(await one(c,'select public.complete_engine_review($1,$2,$3) ok',[id,claim.lease_id,review])).ok;
  assert.deepEqual((await Promise.all([complete(left),complete(right)])).sort(),[false,true]);
  const past=await write(right,id,a,b);
  assert.notEqual(past.white_before,past.white_after);
  const restored=await restart();
  assert.equal((await game(restored,id)).settlement_status,'confirmed');
  assert.equal((await ledger(restored,id)).n,2);
  const balances=(await restored.query(`select p.id,p.rating,w.balance,
    (select sum(l.delta)::int from public.wpoint_ledger l where l.user_id=p.id) ledger
    from public.profiles p join public.wallets w on p.id=w.user_id where p.id=any($1::uuid[])`,[[a,b]])).rows;
  assert.equal(balances.length,2);
  for(const record of balances){
    assert.equal(record.balance,record.ledger);
    assert.equal(record.rating,record.id===a?past.white_after:past.black_after);
  }
});
