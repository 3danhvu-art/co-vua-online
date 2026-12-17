'use strict';
// QA-only intentional rollback of one valid transaction, on fresh isolated DB30.
// No forced lock overlap, failure injection, manual lease changes or network faults.
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createHash,randomUUID}=require('node:crypto');
const {readFileSync,writeFileSync}=require('node:fs');
const {join}=require('node:path');
const {setTimeout:pause}=require('node:timers/promises');
const {freshDatabase,migrations}=require('./db30/supabase/tests/gate01.cjs');
const manifest=require('./db30/supabase/tests/gate01-upgrade-lineages.json');
const expected=manifest.files.map(x=>x.file), exactHash='314eeb546f2f5cdb7b9a6b6b8e2602c3d00b3b14ba327444d91c2a59d811fbee';
assert.deepEqual(migrations,expected);
assert.equal(expected.length,30);assert.equal(manifest.files.at(-1).sha256,exactHash);
for(const m of manifest.files)assert.equal(createHash('sha256').update(readFileSync(join(__dirname,'db30','supabase','migrations',m.file))).digest('hex'),m.sha256,m.file);
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(x=>x.includes(':')).map(x=>x.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);

const SAN='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const review={status:'reviewed',positions:14,topMoveMatchRate:0.2,avgCpLoss:8,suspicious:false};
const rows=async(db,s,p=[]) => (await db.query(s,p)).rows;
const one=async(db,s,p=[]) => (await rows(db,s,p))[0];
const val=async(db,s,p=[]) => (await one(db,s,p))?.v;
const COMPLETE='select public.complete_engine_review($1,$2,$3) v';
const CLAIM='select * from public.claim_engine_review()';
async function role(f,who,id){
 const c=await f.connect();
 await c.query('set role '+who);
 if(id)await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,role:who})]);
 return c;
}
function record(db,id,a,b){
 return one(db,"select * from public.record_game_durable($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,'5+3')",[id,a,b,SAN]);
}
const state=(db,id)=>one(db,'select * from public.games where id=$1',[id]);
const dbClock=(db)=>val(db,'select clock_timestamp() v');
const diag=[];
let start;
function emit(t,m){
 const item={elapsedMs:Math.round(performance.now()-start),...m};
 diag.push(item);t.diagnostic(JSON.stringify(item));
}
function makeReader(f,id){
 const users=[f.a,f.b];
 return async(db)=>({
   game:await state(db,id),
   ratings:await Promise.all(users.map(u=>val(db,'select rating v from public.profiles where id=$1',[u]))),
   wallets:await Promise.all(users.map(u=>val(db,'select balance v from public.wallets where user_id=$1',[u]))),
   history:await Promise.all(users.map(u=>rows(db,'select reason,delta,ref,balance_after from public.wpoint_ledger where user_id=$1 order by id',[u]))),
   ownership:await rows(db,"select item_id,source from public.user_items where user_id=$1 order by item_id",[f.a]),
   skins:await rows(db,"select skin_id,source from public.user_skins where user_id=$1 order by skin_id",[f.a]),
   games:await val(db,'select count(*)::int v from public.games'),
 });
}
const entries=(snap,kind)=>snap.history.map(a=>a.filter(r=>r.reason===kind));
const sum=(r)=>r.reduce((acc,x)=>acc+x.delta,0);
function invariant(x,ownership,shop){
 assert.deepEqual(entries(x,'purchase'),shop);
 assert.deepEqual(x.ownership,ownership.ownership);
 assert.deepEqual(x.skins,ownership.skins);
 assert.equal(x.games,1);
 assert.deepEqual(x.history.map(sum),x.wallets);
}
test('DB30 QA: valid settlement rollback, natural lease expiry, same game confirmed exactly once',{timeout:110000},async t=>{
 start=performance.now();
 const f=await freshDatabase(t), id=randomUUID();
 const snapshot=makeReader(f,id), obs=await f.connect(), owner=await role(f,'service_role'), qa=await f.connect(), later=await role(f,'service_role');
 assert.equal(await val(obs,"select current_setting('server_version_num') v"),'170012');
 for(const key of ['fsync','full_page_writes','synchronous_commit'])assert.equal(await val(obs,'select current_setting($1) v',[key]),'on');
 assert.equal(await val(obs,"select current_setting('transaction_isolation') v"),'read committed');
 const trigger=await one(obs,"select p.prosrc,p.prosecdef,p.proconfig,tr.tgenabled from pg_proc p join pg_trigger tr on tr.tgfoid=p.oid and tr.tgname='apply_match_settlement' where p.oid='public.apply_match_settlement()'::regprocedure");
 const cleanBody=readFileSync(join(__dirname,'db30','supabase','migrations',manifest.files[23].file),'utf8').split('create or replace function public.apply_match_settlement() returns trigger')[1].split('as $$')[1].split('$$;')[0];
 assert.equal(trigger.prosrc,cleanBody.replace('order by id for update;','order by id for no key update;'));
 assert.deepEqual([trigger.prosecdef,trigger.proconfig,trigger.tgenabled],[true,['search_path=""'],'O']);
 emit(t,{phase:'pinned-db30',pg:'17.12/170012',migrations:30,isolated:true,review:'SQL fixture; no worker'});
 assert.deepEqual((await snapshot(obs)).ratings,[1500,1200]);
 await f.db.query("select public.wp_apply($1,60000,'admin','qa-recovery-funding')",[f.a]);
 const buyer=await role(f,'authenticated',f.a), shelf=await val(buyer,'select public.get_shop() v');
 const bundle=shelf.bundles.find(b=>b.missing>0 && b.price<=60000);
 assert.ok(bundle,'expected an ordinary affordable bundle on fixture shelf');
 assert.equal(await val(buyer,'select public.buy_bundle($1) v',[bundle.skinId]),60000-bundle.price);
 const purchased={ownership:await rows(obs,'select item_id,source from public.user_items where user_id=$1 order by item_id',[f.a]),skins:await rows(obs,'select skin_id,source from public.user_skins where user_id=$1 order by skin_id',[f.a])};
 assert.equal(purchased.skins.length,1);assert.equal(purchased.ownership.length,6);
 for(const p of [...bundle.parts,...bundle.extras])assert.ok(purchased.ownership.some(i=>i.item_id===p.id));
 const committed=await record(owner,id,f.a,f.b);assert.equal(committed.game_id,id);
 const startGame=await snapshot(obs);
 assert.equal(startGame.game.settlement_status,'pending');assert.equal(startGame.game.engine_status,'pending');
 assert.deepEqual(startGame.game.moves,SAN);assert.equal(startGame.game.time_control,'5+3');
 assert.deepEqual(entries(startGame,'game_result'),[[],[]]);assert.deepEqual(startGame.wallets,[60000-bundle.price,0]);
 const purchaseLedger=entries(startGame,'purchase');assert.deepEqual(purchaseLedger.map(a=>a.map(r=>r.delta)),[[-bundle.price],[]]);
 invariant(startGame,purchased,purchaseLedger);
 emit(t,{phase:'shop-and-game-committed',game:'G1',shopIntent:'S1',plies:20,clock:'5+3',debit:-bundle.price,items:6,skin:1,wallets:startGame.wallets,ratings:startGame.ratings,rewardRows:0});

 const a=await one(owner,CLAIM);assert.equal(a.game_id,id);
 const held=await snapshot(obs);
 assert.equal(held.game.engine_review_lease_id,a.lease_id);assert.equal(held.game.engine_review_attempts,1);
 assert.equal(held.game.settlement_status,'pending');
 const deadline=held.game.engine_review_ready_at.getTime();
 const firstClaimTime=performance.now();
 const remaining=deadline-(await dbClock(obs)).getTime();assert.ok(remaining>70000 && remaining<=75000);
 emit(t,{phase:'claim-a-committed',game:'G1',lease:'A',attempt:1,leaseRemainingAtObservationMs:remaining,independentVisibility:true});
 await qa.query('begin');
 try {
  await qa.query('set local role service_role');
  assert.equal(await val(qa,COMPLETE,[id,a.lease_id,review]),true);
  // Restore fixture-owner reads only in this test connection; no grant change
  // and the actual completion still used the normal service role.
  await qa.query('reset role');
  const inside=await snapshot(qa);
  invariant(inside,purchased,purchaseLedger);
  assert.equal(inside.game.settlement_status,'confirmed');assert.equal(inside.game.engine_status,'reviewed');
  assert.deepEqual(inside.ratings,[1489,1211]);
  assert.deepEqual(inside.wallets,[60000-bundle.price+32,25]);
  assert.deepEqual(entries(inside,'game_result').map(a=>a.map(r=>r.delta)),[[32],[25]]);
  assert.deepEqual(await snapshot(obs),held);
  emit(t,{phase:'valid-complete-visible-only-inside-qa-transaction',game:'G1',inside:{settlement:'confirmed',ratings:inside.ratings,wallets:inside.wallets,rewardRows:2},outside:{settlement:'pending',ratings:held.ratings,wallets:held.wallets,rewardRows:0}});
 } finally {await qa.query('rollback');}
 const rolled=await snapshot(obs);
 assert.deepEqual(rolled,held);
 invariant(rolled,purchased,purchaseLedger);
 emit(t,{phase:'qa-rollback-observed',game:'G1',lease:'A',attempt:1,status:rolled.game.settlement_status,wallets:rolled.wallets,ratings:rolled.ratings,rewardRows:0,shopPreserved:true,leaseUnchanged:true});

 // No lease renewal, release, mutation, polling of claim, restart or forced lock scheduling.
 // Wait for the observed PG clock to pass the pre-existing deadline with a small normal margin.
 let now=(await dbClock(obs)).getTime();
 await pause(Math.max(0,deadline-now+150));
 now=(await dbClock(obs)).getTime();
 assert.ok(now>=deadline);
 assert.deepEqual(await snapshot(obs),held);
 emit(t,{phase:'natural-expiry-observed',game:'G1',millisPastDeadline:now-deadline,unchangedSinceRollback:true});
 const b=await one(later,CLAIM);
 assert.equal(b.game_id,id);assert.notEqual(b.lease_id,a.lease_id);
 const newLease=await snapshot(obs);
 assert.equal(newLease.game.engine_review_lease_id,b.lease_id);assert.equal(newLease.game.engine_review_attempts,2);
 assert.equal(newLease.game.settlement_status,'pending');
 invariant(newLease,purchased,purchaseLedger);
 emit(t,{phase:'claim-b-committed',game:'G1',lease:'B',attempt:2,sameUuid:true,elapsedSinceClaimAMs:Math.round(performance.now()-firstClaimTime)});

 await qa.query('set role service_role');
 assert.equal(await val(qa,COMPLETE,[id,a.lease_id,review]),false);
 assert.deepEqual(await snapshot(obs),newLease);
 emit(t,{phase:'stale-lease-a-rejected',game:'G1',returned:false,walletsUnchanged:true,rewardRows:0});
 assert.equal(await val(later,COMPLETE,[id,b.lease_id,review]),true);
 const done=await snapshot(obs);
 invariant(done,purchased,purchaseLedger);
 assert.equal(done.game.settlement_status,'confirmed');assert.equal(done.game.engine_status,'reviewed');
 assert.deepEqual(done.game.moves,SAN);assert.equal(done.game.time_control,'5+3');
 assert.deepEqual(done.ratings,[1489,1211]);assert.deepEqual(done.wallets,[60000-bundle.price+32,25]);
 assert.deepEqual(entries(done,'game_result').map(a=>a.map(r=>r.delta)),[[32],[25]]);
 for(const a of entries(done,'game_result'))assert.equal(a[0].ref,id);
 const retry=await record(owner,id,f.a,f.b);
 assert.equal(retry.game_id,id);assert.deepEqual([retry.white_after,retry.black_after],done.ratings);
 assert.equal(await val(later,COMPLETE,[id,b.lease_id,review]),false);
 assert.deepEqual(await snapshot(obs),done);
 emit(t,{phase:'new-lease-settlement-final',game:'G1',status:done.game.settlement_status,games:1,bundleDebits:1,ownershipItems:6,skin:1,rewards:[32,25],wallets:done.wallets,ratings:done.ratings,duplicateReceiptSameUuid:true,replayPlies:20});
 const watchStart=performance.now();
 await pause(10000);
 assert.deepEqual(await snapshot(obs),done);
 emit(t,{phase:'stable-reread',game:'G1',observationMs:Math.round(performance.now()-watchStart),snapshotUnchanged:true,wallets:done.wallets,ratings:done.ratings,rewards:[32,25]});
 writeFileSync('evidence/db30-rollback-timeline.json',JSON.stringify(diag,null,2)+'\n');
});
