'use strict';
// Native PostgreSQL, disposable only. No credentials, HTTP sessions or live targets.
const assert=require('node:assert/strict'),{test}=require('node:test');
const {randomUUID,createHash}=require('node:crypto'),{readFileSync}=require('node:fs');
const {setTimeout:wait}=require('node:timers/promises'),{join}=require('node:path');
const {freshDatabase,migrations}=require('./db34/supabase/tests/gate01.cjs');
const dir=join(__dirname,'db34','supabase','migrations');
const pin=n=>readFileSync(join(__dirname,'db'+n+'.sha256'),'utf8').trim().split('\n');
assert.equal(migrations.length,34);assert.equal(pin(34).length,34);
assert.equal(migrations.at(-1),'20261217060000_shop_purchase_admission.sql');
assert.deepEqual(pin(34).slice(0,33),pin(33));
for(const [i,text] of pin(34).entries()){
 const [sha,p]=text.split(/\s+/);assert.equal(p,'supabase/migrations/'+migrations[i]);
 assert.equal(createHash('sha256').update(readFileSync(join(dir,migrations[i]))).digest('hex'),sha);
}
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')).map(s=>s.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const migration=n=>readFileSync(join(dir,migrations[n-1]),'utf8');
const id=()=>randomUUID();
const chest='chest:rare', bundle='minimalist', cosmetic='avatar:minimalist';
const paused={status:'shop_paused'}, update={status:'shop_update_required'}, unknown={status:'unknown'};
const retiredQuote={status:'quote_changed',reason:'purchase_mode_changed'};
const cancel=r=>({status:'cancelled',requestId:r});
const note=(t,scenario,data)=>t.diagnostic(JSON.stringify({scenario,...data}));
const rows=async(c,q,p=[]) => (await c.query(q,p)).rows;
const val=async(c,q,p=[]) => (await rows(c,q,p))[0]?.v;
const rpc=(c,n,a=[])=>val(c,'select public.'+n+'('+a.map((_,i)=>'$'+(i+1)).join(',')+') v',a);
const mode=c=>rpc(c,'get_shop_purchase_mode');
const change=(c,m)=>rpc(c,'set_shop_purchase_mode',[m]);
const offer=(c,k,s,u)=>rpc(c,'get_shop_quote',[k,s,u]);
const read=(c,r)=>rpc(c,'get_shop_checkout_receipt',[r]);
const readChest=(c,r)=>rpc(c,'get_chest_receipt',[r]);
const resolve=(c,r,u)=>rpc(c,'resolve_shop_pending',[r,u]);
const check=(c,q,r,u)=>rpc(c,'checkout_shop_quote_v2',[q,r,u]);
const oldCheck=(c,q,r,u)=>rpc(c,'checkout_shop_quote',[q,r,u]);
const oldOpen=(c,r)=>rpc(c,'open_chest',[chest,r]);
const oldOpenReceipt=(c,r,u)=>rpc(c,'open_chest_with_receipt',[chest,r,u]);
const oldItem=(c,s)=>rpc(c,'buy_shop_item',[s]);
const oldBundle=(c)=>rpc(c,'buy_bundle',[bundle]);
const oldSkin=(c)=>rpc(c,'buy_skin',[bundle]);
async function client(f,owner,role='authenticated'){
 const c=await f.connect();await c.query('set role '+role);
 if(owner)await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:owner,role})]);
 return c;
}
async function prepare(f,...owners){
 for(const u of owners)await f.db.query("select public.wp_apply($1,80000,'admin','qa-b3-wallet')",[u]);
 await f.db.query("update public.skins set active=true where source='shop'; update public.shop_items i set active=true from public.skins s where s.id=i.skin_id and s.source='shop' and i.kind in ('skin_part','avatar','avatar_frame'); update public.shop_items set in_rotation=(id='chest:rare' or (skin_id='minimalist' and kind='avatar'))");
}
async function sku(c,k){
 if(k==='bundle')return bundle;
 if(k==='chest')return chest;
 const app=await rpc(c,'get_shop');
 const available=app.singles.find(i=>i.kind==='avatar'&&!i.owned);
 assert.ok(available);return available.id;
}
async function quote(c,k,u){
 const available=await sku(c,k);
 const out=await offer(c,k,available,u);
 assert.equal(out.status,'quoted');return out.quote;
}
async function state(c,u,n=34){
 const balance=await val(c,'select balance v from public.wallets where user_id=$1',[u]);
 const ledger=await rows(c,'select reason,delta,ref,balance_after from public.wpoint_ledger where user_id=$1 order by id',[u]);
 if(balance!==undefined)assert.equal(balance,ledger.reduce((s,l)=>s+l.delta,0));
 const items=await rows(c,'select item_id,source from public.user_items where user_id=$1 order by item_id',[u]);
 const skins=await rows(c,'select skin_id,source from public.user_skins where user_id=$1 order by skin_id',[u]);
 const out={balance,ledger,items,skins};
 if(n>=31)out.chests=await rows(c,'select * from shop_receipts_private.chest_receipts where owner_id=$1 order by request_id',[u]);
 if(n>=32)out.checkouts=await rows(c,'select * from shop_quote_private.checkouts where owner_id=$1 order by request_id',[u]);
 if(n>=33)out.cancelled=await rows(c,'select * from shop_pending_private.cancelled_intents where owner_id=$1 order by request_id',[u]);
 return out;
}
const numQuotes=(c,u)=>val(c,'select count(*)::int v from shop_quote_private.quotes where owner_id=$1',[u]);
function onlyPayment(before,after,out,expected){
 assert.equal(out.status,'committed');assert.equal(out.receipt.debit,expected);
 const r=out.receipt;
 const added=after.ledger.slice(before.ledger.length);
 assert.deepEqual(added.filter(l=>l.reason==='purchase').map(l=>l.delta),[-expected]);
 assert.deepEqual(added.filter(l=>l.reason==='refund').map(l=>l.delta),r.refund?[r.refund]:[]);
 assert.equal(after.balance,before.balance-expected+(r.refund??0));
 assert.deepEqual(after.items.filter(g=>!before.items.some(x=>x.item_id===g.item_id)).map(g=>g.item_id).sort(),r.items.toSorted());
 assert.equal(after.checkouts.length,before.checkouts.length+1);
}
async function legacyStops(a,owner,expected,quoted=id(),item=candidateItem(a)){
 const known=await item,r=id();
 for(const p of [()=>oldItem(a,known),()=>oldBundle(a),()=>oldOpen(a,r)])
  await assert.rejects(p(),e=>e.code==='P0B30'&&e.message===expected.status);
 assert.deepEqual(await oldOpenReceipt(a,r,owner),expected);
 assert.deepEqual(await oldCheck(a,quoted,r,owner),expected);
 await assert.rejects(oldSkin(a),{code:'P0002'});
 assert.deepEqual(await read(a,r),unknown);
}
const candidateItem=a=>sku(a,'item');

test('B3 clean DB34 starts paused; no quote issuance, legacy or newer purchases; separate reconciliation',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await client(f,f.a), b=await client(f,f.b), initial=await state(f.db,f.a), req=id();
 assert.deepEqual(await mode(a),{mode:'paused',revision:0,checkoutRpc:'checkout_shop_quote_v2',quotesEnabled:false,resolveEnabled:true});
 assert.ok((await rpc(a,'get_shop')).singles.length>=1);
 assert.deepEqual(await offer(a,'chest',chest,f.a),paused);
 assert.deepEqual(await check(a,id(),req,f.a),paused);
 await legacyStops(a,f.a,paused);
 assert.equal(await numQuotes(f.db,f.a),0);
 assert.deepEqual(await read(a,req),unknown);
 assert.deepEqual(await state(f.db,f.a),initial);
 assert.deepEqual(await resolve(a,req,f.a),cancel(req));
 assert.deepEqual(await read(a,req),cancel(req));
 assert.deepEqual(await readChest(a,req),cancel(req));
 assert.deepEqual(await read(b,req),unknown);
 const after=await state(f.db,f.a);
 assert.equal(after.cancelled.length,1);
 assert.deepEqual({...after,cancelled:[]},initial);
 note(t,'B3-paused',{legacyAndOldQuoteRoutesStopped:5,oldBuySkinUnchanged:true,v2NoWrite:true,noQuoteIssued:true,ownerReceiptAndResolveActive:true});
});

test('B3 quoted-only fences both old quote clients and four direct RPCs, admits only v2',async t=>{
 for(const k of ['chest','bundle','item'])await t.test(k,async st=>{
  const f=await freshDatabase(st);await prepare(f,f.a);
  const a=await client(f,f.a), admin=await client(f,null,'service_role');
  if(k==='bundle')await f.db.query("update public.skins set active=(id='minimalist') where source='shop'");
  const expected=await change(admin,'quoted_only');
  assert.equal(expected.revision,1);
  assert.equal((await mode(a)).quotesEnabled,true);
  const before=await state(f.db,f.a), q=await quote(a,k,f.a);
  // Bundle-only fixture can still use a known nominal legacy SKU; it is gated
  // before eligibility and the quoted positive control makes a real payment.
  await legacyStops(a,f.a,update,q.quoteId,k==='bundle'?Promise.resolve(cosmetic):candidateItem(a));
  assert.deepEqual(await state(f.db,f.a),before);
  const req=id(), got=await check(a,q.quoteId,req,f.a);
  assert.equal(got.receipt.requestId,req);
  const paid=await state(f.db,f.a);onlyPayment(before,paid,got,q.price);
  assert.deepEqual(await oldCheck(a,q.quoteId,req,f.a),got);
  assert.deepEqual(await check(a,q.quoteId,req,f.a),got);
  assert.deepEqual(await state(f.db,f.a),paid);
  note(st,'B3-quoted-only',{kind:k,oneV2Payment:true,oldQuoteNoAdmission:true,directUnquotedNoAdmission:true,storedReceiptCanonical:true});
 });
});

test('B3 populated lineage DB30→33→34 preserves ledger-only, actual receipts, cancellation, and old OID',async t=>{
 const f=await freshDatabase(t,undefined,migrations.slice(0,30));await prepare(f,f.a);
 const a=await client(f,f.a), outside=await client(f,f.b);
 const legacy=id(), db31=id(), db33=id(), aborted=id();
 const raw=await oldOpen(a,legacy);
 await f.db.query(migration(31));
 const priorChest=await oldOpenReceipt(a,db31,f.a);assert.equal(priorChest.status,'committed');
 await f.db.query(migration(32));await f.db.query(migration(33));
 const used=await quote(a,'item',f.a), beforeOutstanding=await quote(a,'chest',f.a);
 const priorItem=await oldCheck(a,used.quoteId,db33,f.a);assert.equal(priorItem.status,'committed');
 assert.deepEqual(await resolve(a,aborted,f.a),cancel(aborted));
 const snap=await state(f.db,f.a), previousAcl=await preservedCatalog(f.db), originalQuoteCount=await numQuotes(f.db,f.a);
 await f.db.query(migration(34));
 assert.deepEqual(await preservedCatalog(f.db),previousAcl);
 assert.equal((await mode(a)).mode,'paused');
 assert.deepEqual(await state(f.db,f.a),snap);assert.equal(await numQuotes(f.db,f.a),originalQuoteCount);
 assert.deepEqual(await readChest(a,legacy),{status:'legacy',requestId:legacy,debit:10000,refund:raw.refund});
 assert.deepEqual(await oldCheck(a,beforeOutstanding.quoteId,legacy,f.a),await readChest(a,legacy));
 assert.deepEqual(await check(a,beforeOutstanding.quoteId,db31,f.a),priorChest);
 assert.deepEqual(await oldOpenReceipt(a,db31,f.a),priorChest);
 assert.deepEqual(await oldCheck(a,used.quoteId,db33,f.a),priorItem);
 assert.deepEqual(await check(a,used.quoteId,db33,f.a),priorItem);
 assert.deepEqual(await read(a,db33),priorItem);
 assert.deepEqual(await oldCheck(a,beforeOutstanding.quoteId,aborted,f.a),cancel(aborted));
 assert.deepEqual(await resolve(a,db33,f.a),priorItem);
 for(const req of [legacy,db31,db33,aborted])assert.deepEqual(await read(outside,req),unknown);
 assert.deepEqual(await state(f.db,f.a),snap);
 const admin=await client(f,null,'service_role');
 await change(admin,'quoted_only');
 assert.ok(Date.parse(beforeOutstanding.expiresAt)>Date.now());
 assert.deepEqual(await check(a,beforeOutstanding.quoteId,id(),f.a),retiredQuote);
 assert.deepEqual(await state(f.db,f.a),snap);
 const reopened=await f.restart(), a2=await client(f,f.a);
 assert.equal((await mode(a2)).mode,'quoted_only');
 assert.deepEqual(await read(a2,db33),priorItem);
 assert.deepEqual(await read(a2,aborted),cancel(aborted));
 assert.deepEqual(await state(reopened,f.a),snap);
 note(t,'B3-upgrade',{ledgerOnlyNoInferredPrize:true,db31AndDb33PaidExact:true,cancelStillReadable:true,catalogAndAclPreserved:true,db33UnspentQuoteRetired:true,pausedDefault:true,restartVerified:true});
});

test('B3 pre-pause valid quote is rejected on pause and still present but invalid after reopen',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await client(f,f.a), control=await client(f,null,'service_role');
 await change(control,'quoted_only');
 const before=await quote(a,'item',f.a), base=await state(f.db,f.a), req=id();
 assert.equal((await change(control,'paused')).revision,2);
 assert.equal((await change(control,'paused')).revision,2);
 assert.deepEqual(await check(a,before.quoteId,req,f.a),paused);
 assert.deepEqual(await read(a,req),unknown);
 assert.deepEqual(await state(f.db,f.a),base);
 assert.equal((await change(control,'quoted_only')).revision,3);
 assert.ok(Date.parse(before.expiresAt)>Date.now());
 assert.deepEqual(await check(a,before.quoteId,req,f.a),retiredQuote);
 assert.deepEqual(await state(f.db,f.a),base);
 assert.deepEqual(await resolve(a,req,f.a),cancel(req));
 const replacement=await quote(a,'item',f.a), staged=await state(f.db,f.a);
 assert.deepEqual(await check(a,replacement.quoteId,req,f.a),cancel(req));
 const fresh=id(), paid=await check(a,replacement.quoteId,fresh,f.a);
 onlyPayment(staged,await state(f.db,f.a),paid,replacement.price);
 assert.equal(paid.receipt.requestId,fresh);
 note(t,'B3-quote-revision',{priorStillTimeValid:true,oldRevisionRejected:true,declineNotTombstone:true,explicitResolveThenNewQuote:true,sameOldIdRemainsCancelled:true});
});

async function blocked(f,waitingFor,blocker){
 for(let i=0;i<100;i++){
  if(await val(f.db,'select $1::int=any(pg_blocking_pids($2::int)) v',[blocker,waitingFor]))return;
  await wait(15);
 }
 throw new Error('expected normal in-flight transaction to fence state change');
}

test('B3 pause waits for an admitted purchase commit; later purchase observes paused',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a,f.b);
 const a=await client(f,f.a), b=await client(f,f.b), control=await client(f,null,'service_role'), observer=await client(f,f.a);
 await change(control,'quoted_only');
 const qA=await quote(a,'item',f.a),qB=await quote(b,'item',f.b), rA=id(),rB=id();
 const oldA=await state(f.db,f.a),oldB=await state(f.db,f.b);
 const [pA,pB,pCtl]=await Promise.all([a,b,control].map(c=>val(c,'select pg_backend_pid() v')));
 await a.query('begin');
 await control.query('begin');
 let pausing,second,aEnded=false,ctlEnded=false;
 try{
  // No hand-taken locks. This is an ordinary checkout's open transaction,
  // then normal pause on a separate service connection. Observe real blockers.
  const staged=await check(a,qA.quoteId,rA,f.a);
  assert.equal(staged.status,'committed');
  assert.deepEqual(await read(observer,rA),unknown);
  pausing=change(control,'paused');
  await blocked(f,pCtl,pA);
  assert.equal((await mode(observer)).mode,'quoted_only');
  await a.query('commit');aEnded=true;
  const acknowledgment=await pausing;
  assert.equal(acknowledgment.revision,2);
  assert.equal((await mode(observer)).mode,'quoted_only');
  second=check(b,qB.quoteId,rB,f.b);
  await blocked(f,pB,pCtl);
  await control.query('commit');ctlEnded=true;
  assert.deepEqual(await second,paused);
  assert.equal((await mode(observer)).mode,'paused');
  assert.deepEqual(await read(observer,rA),staged);
  assert.deepEqual(await read(b,rB),unknown);
  onlyPayment(oldA,await state(f.db,f.a),staged,qA.price);
  assert.deepEqual(await state(f.db,f.b),oldB);
 }finally{
  if(!aEnded)await a.query('rollback').catch(()=>{});
  if(pausing)await pausing.catch(()=>{});
  if(!ctlEnded)await control.query('rollback').catch(()=>{});
  if(second)await second.catch(()=>{});
 }
 note(t,'B3-drain',{postgresObservedPauseWaitingForCheckout:true,lateV2WaitedForPause:true,standaloneReadSawPauseOnlyAfterCommit:true,prePauseOrderVisibleAndPaidOnce:true,lateOrderUnwritten:true});
});

function preservedCatalog(c){
 const names=['checkout_shop_quote(uuid,uuid,uuid)','get_shop_quote(text,text,uuid)','open_chest(text,uuid)',
  'open_chest_with_receipt(text,uuid,uuid)','buy_bundle(text)','buy_shop_item(text)','buy_skin(text)',
  'get_chest_receipt(uuid)','get_shop_checkout_receipt(uuid)','resolve_shop_pending(uuid,uuid)'];
 return rows(c,"select p.oid,p.proowner,p.proacl,p.prosecdef,p.proconfig,pg_get_function_identity_arguments(p.oid) args from pg_proc p where p.oid::regprocedure::text=any($1) order by p.oid",[names]);
}
test('B3 grants, private writer isolation, owner checks and default snapshot',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await client(f,f.a), b=await client(f,f.b), service=await client(f,null,'service_role'), outsider=await client(f,null,'anon');
 await assert.rejects(change(a,'quoted_only'),{code:'42501'});
 await assert.rejects(change(outsider,'quoted_only'),{code:'42501'});
 await assert.rejects(change(service,'available'),{code:'22023'});
 await assert.rejects(mode(outsider),{code:'42501'});
 assert.deepEqual(await read(b,id()),unknown);
 await assert.rejects(check(b,id(),id(),f.a),{code:'42501'});
 await assert.rejects(check(service,id(),id(),f.a),{code:'42501'});
 assert.equal((await mode(a)).mode,'paused');
 assert.equal(await val(f.db,"select relrowsecurity v from pg_class where oid='shop_admission_private.policy'::regclass"),true);
 for(const role of ['anon','authenticated','service_role']){
  assert.equal(await val(f.db,"select has_schema_privilege($1,'shop_admission_private','USAGE') v",[role]),false);
  for(const action of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE'])
   assert.equal(await val(f.db,"select has_table_privilege($1,'shop_admission_private.policy',$2) v",[role,action]),false);
  for(const rpc of ['checkout_shop_quote_v2(uuid,uuid,uuid)','get_shop_purchase_mode()','set_shop_purchase_mode(text)','shop_admission_private.checkout_admitted(uuid,uuid,uuid)']){
   const name=rpc.startsWith('shop_admission_private.')?rpc:'public.'+rpc;
   assert.equal(await val(f.db,"select has_function_privilege($1,$2,'EXECUTE') v",[role,name]),
    rpc==='set_shop_purchase_mode(text)'?role==='service_role':!rpc.startsWith('shop_admission_private.')&&role==='authenticated');
  }
 }
 await a.query('begin isolation level repeatable read');
 try {await assert.rejects(check(a,id(),id(),f.a),{code:'25000'});}
 finally{await a.query('rollback');}
 assert.equal(await val(f.db,"select current_setting('server_version_num') v"),'170012');
 for(const key of ['fsync','synchronous_commit','full_page_writes'])assert.equal(await val(f.db,'select current_setting($1) v',[key]),'on');
 note(t,'B3-roles',{serviceOnlyModeSetter:true,ownerCheck:true,oldUnkeyedRoutesLockedDown:true,privateBusinessBodyNoGrants:true,policyTableRls:true,readCommittedFence:true});
});

test('B2 v2 regression uses immutable terms and explicit new intent after price change',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 await f.db.query("update public.skins set active=(id='minimalist') where source='shop'");
 const a=await client(f,f.a), control=await client(f,null,'service_role');
 await change(control,'quoted_only');
 const before=await quote(a,'bundle',f.a), stale=id();
 assert.equal(before.price,32000);
 await f.db.query("insert into public.user_items(user_id,item_id,source) values ($1,'minimalist:frame','admin')",[f.a]);
 const base=await state(f.db,f.a);
 assert.deepEqual(await check(a,before.quoteId,stale,f.a),{status:'quote_changed'});
 assert.deepEqual(await read(a,stale),unknown);
 assert.deepEqual(await state(f.db,f.a),base);
 assert.deepEqual(await resolve(a,stale,f.a),cancel(stale));
 const current=await quote(a,'bundle',f.a), newId=id(), frozen=await state(f.db,f.a);
 assert.equal(current.price,28800);assert.notEqual(current.quoteId,before.quoteId);
 assert.deepEqual(await check(a,current.quoteId,stale,f.a),cancel(stale));
 const paid=await check(a,current.quoteId,newId,f.a);
 assert.equal(paid.receipt.requestId,newId);
 onlyPayment(frozen,await state(f.db,f.a),paid,current.price);
 note(t,'B2-on-B3-v2',{original:before.price,current:current.price,staleNoWrites:true,explicitNewId:true,onePayment:true});
});

test('B3 pauses Shop only, not ordinary ranked worker settlement',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const service=await client(f,null,'service_role'), a=await client(f,f.a);
 const san='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
 const game=id();
 await f.db.query('update public.profiles set rating=1200 where id=any($1)',[[f.a,f.b]]);
 const preA=await state(f.db,f.a), preB=await state(f.db,f.b);
 assert.equal((await mode(a)).mode,'paused');
 const accepted=(await rows(service,"select * from public.record_game_durable($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,'5+3')",[game,f.a,f.b,san]))[0];
 assert.equal(accepted.game_id,game);
 const lease=(await rows(service,'select * from public.claim_engine_review()'))[0];
 assert.equal(lease.game_id,game);
 assert.deepEqual(await state(f.db,f.a),preA);
 assert.equal(await val(service,'select public.complete_engine_review($1,$2,$3) v',[game,lease.lease_id,
  {status:'reviewed',positions:14,topMoveMatchRate:0.10,avgCpLoss:8,suspicious:false}]),true);
 for(const [owner,before] of [[f.a,preA],[f.b,preB]]){
  const after=await state(f.db,owner);
  const delta=after.ledger.slice(before.ledger.length);
  assert.deepEqual(delta.map(x=>[x.reason,x.delta]),[['game_result',25]]);
  assert.equal(after.balance,before.balance+25);
  assert.deepEqual(after.items,before.items);assert.deepEqual(after.checkouts,before.checkouts);
 }
 assert.deepEqual((await rows(f.db,'select settlement_status,time_control from public.games where id=$1',[game]))[0],
  {settlement_status:'confirmed',time_control:'5+3'});
 assert.equal((await mode(a)).mode,'paused');
 note(t,'B3-paused-ranked',{shopRemainsPaused:true,dbWorkerCompletionFixture:true,preReviewUnpaid:true,walletLedgerBothPlus25:true,timeControlRetained:true});
});
