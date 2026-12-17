'use strict';
// Ordinary DB34 functional QA only. No timing controls inside SQL, external
// services, load, live state, legacy write path or historical W04 reenactment.
const assert=require('node:assert/strict');
const {randomUUID,createHash}=require('node:crypto');
const {test}=require('node:test'),{readFileSync}=require('node:fs'),{join}=require('node:path');
const {freshDatabase,migrations}=require('./db34/supabase/tests/gate01.cjs');
const sha=b=>createHash('sha256').update(b).digest('hex');
const fixed='82a5b25d007a1f67a975a97b5b69cbb2c91849ac1981cbb968710659752b7fd4';
const plan=readFileSync(join(__dirname,'wp34-plan.tsv'));
assert.equal(sha(plan),fixed);
const pins=n=>readFileSync(join(__dirname,'db'+n+'.sha256'),'utf8').trim().split('\n');
assert.equal(migrations.length,34);assert.equal(pins(34).length,34);assert.equal(pins(30).length,30);
assert.deepEqual(pins(34).slice(0,30),pins(30));
for(const [i,line] of pins(34).entries()){
 const [digest,p]=line.split(/\s+/);assert.equal(p,'supabase/migrations/'+migrations[i]);
 assert.equal(sha(readFileSync(join(__dirname,'db34',p))),digest);
}
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(l=>l.includes(':')).map(l=>l.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const player='authenticated',worker='service_role';
const san='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const review=Object.freeze({status:'reviewed',positions:14,topMoveMatchRate:0.1,avgCpLoss:8,suspicious:false});
const bundle='minimalist',item='avatar:minimal-king',chest='chest:common';
const cases=[
 ['WP08-S','bundle',bundle,32000,'serial'],['WP08-N','bundle',bundle,32000,'natural'],
 ['WP09-S','item',item,4000,'serial'],['WP09-N','item',item,4000,'natural'],
 ['WP10-S','chest',chest,5000,'serial'],['WP10-N','chest',chest,5000,'natural'],
];
assert.deepEqual(plan.toString('utf8').trim().split('\n').slice(1).map(r=>r.split('\t')[0]),cases.map(r=>r[0]));
const rows=async(c,s,p=[]) => (await c.query(s,p)).rows;
const one=async(c,s,p=[]) => (await rows(c,s,p))[0];
const val=async(c,s,p=[]) => (await one(c,s,p))?.v;
const rpc=(c,fn,a=[])=>val(c,'select public.'+fn+'('+a.map((_,i)=>'$'+(i+1)).join(',')+') v',a);
const checkout='public.checkout_shop_quote_v2($1::uuid,$2::uuid,$3::uuid)';
const done='public.complete_engine_review($1::uuid,$2::uuid,$3::jsonb)';
const gameSql="select * from public.record_game_durable($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,'5+3')";
const readOwner=(c,id)=>rpc(c,'get_shop_checkout_receipt',[id]);
const oneGame=(c,id)=>one(c,
 'select id,white_id,black_id,moves,winner,reason,rated,time_control,white_before,white_after,black_before,black_after,engine_status,engine_positions,settlement_status,settlement_version from public.games where id=$1',[id]);
const report=(t,data)=>t.diagnostic('WP_RESULT '+JSON.stringify(data));
async function assertRuntime(f){
 assert.equal(await val(f.db,"select current_setting('server_version_num') v"),'170012');
 for(const k of ['fsync','synchronous_commit','full_page_writes'])assert.equal(await val(f.db,'select current_setting($1) v',[k]),'on');
 const source=await val(f.db,"select prosrc v from pg_proc where oid='public.apply_match_settlement()'::regprocedure");
 assert.match(source,/order by id for no key update;/);
 assert.equal(await val(f.db,"select tg.tgenabled v from pg_trigger tg where tg.tgname='apply_match_settlement' and tg.tgfoid='public.apply_match_settlement()'::regprocedure"),'O');
}
async function as(f,role,user=null){
 assert.ok([player,worker].includes(role));
 const c=await f.connect();await c.query('set role '+role);
 if(user)await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,role})]);
 return c;
}
async function economy(c,id){
 const balance=await val(c,'select balance v from public.wallets where user_id=$1',[id]);
 const rating=await val(c,'select rating v from public.profiles where id=$1',[id]);
 const ledger=await rows(c,'select reason,delta,balance_after,ref from public.wpoint_ledger where user_id=$1 order by id',[id]);
 const items=await rows(c,'select item_id,source from public.user_items where user_id=$1 order by item_id',[id]);
 const skins=await rows(c,'select skin_id,source from public.user_skins where user_id=$1 order by skin_id',[id]);
 const checkouts=await rows(c,'select request_id,kind,item_id,outcome from shop_quote_private.checkouts where owner_id=$1 order by request_id',[id]);
 const chests=await rows(c,'select request_id,chest_id,skin_id,prize,items,debit,refund,balance_after from shop_receipts_private.chest_receipts where owner_id=$1 order by request_id',[id]);
 assert.equal(balance,ledger.reduce((a,x)=>{const next=a+x.delta;assert.equal(x.balance_after,next);return next;},0));
 return {balance,rating,ledger,items,skins,checkouts,chests};
}
async function configure(f,k){
 await f.db.query("select public.wp_apply($1,60000,'admin','synthetic-initial-funds')",[f.a]);
 await f.db.query('update public.profiles set rating=1200 where id=any($1)',[[f.a,f.b]]);
 // Deterministic visibility only; do not alter price, odds, rewards or lease.
 await f.db.query("update public.skins set active=true where source='shop'; update public.shop_items i set active=true from public.skins s where s.id=i.skin_id and s.source='shop' and i.kind in ('skin_part','avatar','avatar_frame')");
 if(k==='bundle')await f.db.query("update public.skins set active=(id='minimalist') where source='shop'");
 if(k==='item'||k==='chest')await f.db.query('update public.shop_items set in_rotation=(id=$1)',[k==='item'?item:chest]);
}
const at=()=>Number(process.hrtime.bigint()/1000n);
const stamp="(extract(epoch from clock_timestamp())*1000000)::bigint";
async function measured(c,fn,params){
 const time={txnBeginUs:at()};let stage='begin';
 try{
  await c.query('begin');
  time.txnBeginAckUs=at();stage='statement';time.statementBeginUs=at();
  // The materialized CTE dependency brackets execution of the function call.
  // Includes ordinary server waits; not time in an actual critical section.
  const r=await one(c,`with opening as materialized(select ${stamp} started), body as materialized
    (select started,${fn} v from opening)
    select started,${stamp} ended,v from body`,params);
  time.statementAckUs=at();time.sqlStartedUs=Number(r.started);time.sqlEndedUs=Number(r.ended);
  stage='commit';time.commitBeginUs=at();
  const ack=await c.query('commit');
  time.commitAckUs=at();
  assert.equal(ack.command,'COMMIT');
  return {result:r.v,commit:'COMMIT',time};
 }catch(e){
  const error={code:typeof e.code==='string'?e.code:'client_error',stage};
  try{await c.query('rollback');error.rolledBack=true;}catch{error.rolledBack=false;}
  return {commit:'NOT_ACKNOWLEDGED',error,time};
 }
}
const dbKeys=['sqlStartedUs','sqlEndedUs'];
const overlapUs=(a,b,[left,right])=>[a[left],a[right],b[left],b[right]].every(Number.isSafeInteger)
 ?Math.max(0,Math.min(a[right],b[right])-Math.max(a[left],b[left])):null;
function safeTiming(x,y){
 const nodeOrigin=Math.min(x.time.txnBeginUs,y.time.txnBeginUs);
 const complete=[x,y].every(v=>dbKeys.every(k=>Number.isSafeInteger(v.time[k])));
 const dbOrigin=complete?Math.min(x.time.sqlStartedUs,y.time.sqlStartedUs):null;
 const relative=r=>Object.fromEntries(Object.entries(r.time).filter(([k])=>!dbKeys.includes(k)||dbOrigin!==null)
  .map(([k,v])=>[k,v-(dbKeys.includes(k)?dbOrigin:nodeOrigin)]));
 return {
  clock:'relative us: Node monotonic (client), PostgreSQL wall clock (SQL envelope); zeros independent',
  shop:{commit:x.commit,error:x.error,time:relative(x)},review:{commit:y.commit,error:y.error,time:relative(y)},
  clientStatementOverlapUs:overlapUs(x.time,y.time,['statementBeginUs','statementAckUs']),
  dbStatementEnvelopeOverlapUs:overlapUs(x.time,y.time,dbKeys),
  clientCommitAckEnvelopeOverlapUs:overlapUs(x.time,y.time,['commitBeginUs','commitAckUs']),
  sqlCriticalSectionOverlap:'NOT_MEASURED',
 };
}
function verifyEconomy(before,after,q,out,request,game,k){
 assert.equal(out.status,'committed');
 const r=out.receipt;
 assert.equal(r.requestId,request);assert.equal(r.debit,q.price);
 const refund=r.refund??0;
 const appended=after.ledger.slice(before.ledger.length);
 const receive=appended.filter(x=>x.reason==='game_result');
 const spent=appended.filter(x=>x.reason==='purchase');
 const refunded=appended.filter(x=>x.reason==='refund');
 assert.deepEqual(receive.map(x=>[x.ref,x.delta]),[[game,25]]);
 assert.equal(spent.length,1);assert.equal(spent[0].delta,-q.price);
 assert.deepEqual(refunded.map(x=>[x.ref,x.delta]),refund?[[spent[0].ref,refund]]:[]);
 assert.equal(appended.length,2+(refund?1:0));
 assert.equal(after.balance,60000-q.price+refund+25);
 assert.equal(r.balanceAfter,(refund?refunded[0]:spent[0]).balance_after);
 const added=after.items.filter(x=>!before.items.some(y=>x.item_id===y.item_id));
 assert.deepEqual(added.map(x=>x.item_id).sort(),r.items.toSorted());
 assert.equal(after.checkouts.length,1);
 assert.deepEqual(after.checkouts[0],{request_id:request,kind:k,item_id:q.itemId,outcome:out});
 if(k==='chest'){
  assert.equal(r.chestId,q.itemId);assert.equal(after.chests.length,1);
  assert.deepEqual(after.chests[0],{request_id:request,chest_id:r.chestId,skin_id:r.skinId,prize:r.prize,items:r.items,debit:r.debit,refund,balance_after:r.balanceAfter});
  assert.equal(after.skins.length-before.skins.length,r.items.length===4?1:0);
  assert.ok(added.every(i=>i.source==='chest'));
 }else{
  assert.equal(r.kind,k);assert.equal(r.itemId,q.itemId);assert.equal(after.chests.length,0);
  assert.deepEqual(r.items.toSorted(),[...q.items,...q.extras].sort());
  assert.equal(after.skins.length-before.skins.length,k==='bundle'?1:0);
  assert.equal(r.items.length,k==='bundle'?6:1);
  if(k==='bundle')assert.ok(added.every(i=>i.source==='bundle'));
 }
 return {charged:q.price,refund,recordedBalanceAfter:r.balanceAfter,newItems:added.length,newSkins:after.skins.length-before.skins.length};
}
for(const [label,k,sku,price,launch] of cases)test(label+' '+k+' '+launch,async t=>{
 const f=await freshDatabase(t);await assertRuntime(f);await configure(f,k);
 const shop=await as(f,player,f.a), peer=await as(f,player,f.b), guest=await as(f,player,f.c);
 const service=await as(f,worker),observe=await f.connect();
 const mode=await rpc(service,'set_shop_purchase_mode',['quoted_only']);
 assert.equal(mode.mode,'quoted_only');assert.equal(mode.revision,1);
 assert.equal((await rpc(shop,'get_shop_purchase_mode')).mode,'quoted_only');
 const q=await rpc(shop,'get_shop_quote',[k,sku,f.a]);
 assert.equal(q.status,'quoted');assert.equal(q.quote.price,price);assert.equal(q.quote.itemId,sku);
 const request=q.quote.quoteId,game=randomUUID(),args=[game,f.a,f.b,san];
 const submitted=await one(service,gameSql,args);assert.equal(submitted.game_id,game);
 const claim=await one(service,'select * from public.claim_engine_review()');
 assert.equal(claim.game_id,game);assert.ok(claim.lease_id);
 const p=await oneGame(observe,game);
 assert.equal(p.settlement_status,'pending');assert.equal(p.engine_status,'pending');assert.equal(p.rated,false);
 assert.deepEqual(p.moves,san);assert.equal(p.time_control,'5+3');
 assert.deepEqual([p.white_id,p.black_id],[f.a,f.b]);
 const beforeA=await economy(observe,f.a),beforeB=await economy(observe,f.b);
 assert.deepEqual([beforeA.balance,beforeB.balance,beforeA.rating,beforeB.rating],[60000,0,1200,1200]);
 assert.deepEqual(beforeA.ledger.map(x=>[x.reason,x.delta]),[['admin',60000]]);
 assert.deepEqual(beforeB.ledger,[]);
 assert.equal(beforeA.checkouts.length,0);assert.equal(beforeB.checkouts.length,0);
 assert.equal(await oneGame(guest,game),undefined);
 assert.deepEqual(await readOwner(shop,request),{status:'unknown'});
 const purchase=()=>measured(shop,checkout,[request,request,f.a]);
 const finish=()=>measured(service,done,[game,claim.lease_id,review]);
 let pair;
 if(launch==='serial'){
  const bought=await purchase();
  if(bought.commit!=='COMMIT'){
   report(t,{label,launch,purchase:bought.error,ranked:'NOT_RUN_after_shop_error'});
   assert.fail('normal purchase did not commit; second mutation not dispatched');
  }
  pair=[bought,await finish()];
 }else{
  // One same-turn pair on independent clients; no manual lock, timed wait,
  // intra-SQL barrier, extra load, retry-on-error, or selected winner.
  pair=await Promise.all([purchase(),finish()]);
 }
 const [bought,reviewed]=pair,timing=safeTiming(bought,reviewed);
 if(bought.commit!=='COMMIT'||reviewed.commit!=='COMMIT'){
  const a=await economy(observe,f.a).catch(()=>null),b=await economy(observe,f.b).catch(()=>null);
  const g=await oneGame(observe,game).catch(()=>null);
  report(t,{label,launch,timing,observerA:a?.balance??null,observerB:b?.balance??null,state:g?.settlement_status??null});
  assert.fail('native fixture transaction not committed; see sanitized evidence');
 }
 assert.equal(reviewed.result,true);
 assert.ok(timing.shop.time.sqlStartedUs<=timing.shop.time.sqlEndedUs);
 assert.ok(timing.review.time.sqlStartedUs<=timing.review.time.sqlEndedUs);
 if(launch==='serial')assert.deepEqual([timing.clientStatementOverlapUs,timing.dbStatementEnvelopeOverlapUs],[0,0]);
 const afterA=await economy(observe,f.a),afterB=await economy(observe,f.b),g=await oneGame(observe,game);
 const money=verifyEconomy(beforeA,afterA,q.quote,bought.result,request,game,k);
 assert.equal(afterB.balance,25);assert.deepEqual(afterB.ledger.map(x=>[x.reason,x.ref,x.delta]),[['game_result',game,25]]);
 assert.deepEqual(afterB.items,beforeB.items);assert.deepEqual(afterB.skins,beforeB.skins);
 assert.equal(afterB.checkouts.length,0);assert.equal(afterB.chests.length,0);
 assert.deepEqual([afterA.rating,afterB.rating,g.white_before,g.black_before,g.white_after,g.black_after],Array(6).fill(1200));
 assert.deepEqual([g.id,g.white_id,g.black_id,g.reason,g.winner,g.time_control,g.rated,g.engine_status,g.engine_positions,g.settlement_status],
  [game,f.a,f.b,'agreement',null,'5+3',true,'reviewed',14,'confirmed']);
 assert.deepEqual(g.moves,san);assert.ok(Number(g.settlement_version)>0);
 assert.equal(await val(observe,'select count(*)::int v from public.games'),1);
 assert.deepEqual(await readOwner(shop,request),bought.result);
 assert.deepEqual(await readOwner(peer,request),{status:'unknown'});
 assert.deepEqual(await readOwner(guest,request),{status:'unknown'});
 assert.deepEqual(await rpc(shop,'checkout_shop_quote_v2',[request,request,f.a]),bought.result);
 assert.deepEqual(await one(service,gameSql,args),{game_id:game,white_before:1200,white_after:1200,black_before:1200,black_after:1200});
 assert.equal(await rpc(service,'complete_engine_review',[game,claim.lease_id,review]),false);
 const again=await f.connect();
 assert.deepEqual(await economy(again,f.a),afterA);assert.deepEqual(await economy(again,f.b),afterB);
 assert.deepEqual(await oneGame(again,game),g);assert.equal(await val(again,'select count(*)::int v from public.games'),1);
 report(t,{label,kind:k,launch,timing,money,
  ledgerAfterA:afterA.ledger.map(x=>[x.reason,x.delta,x.balance_after]),ledgerAfterB:afterB.ledger.map(x=>[x.reason,x.delta,x.balance_after]),
  wallet:[afterA.balance,afterB.balance],eloBefore:[1200,1200],eloAfter:[afterA.rating,afterB.rating],
  pendingUnpaid:true,oneSettledGame:true,replaySanCount:san.length,timeControl:g.time_control,
  correctOwnerAndIndependentReceiptRead:true,sameCheckoutReceiptOnRetry:true,sameGameOnRetry:true,oldLeaseNoWrite:true});
});
