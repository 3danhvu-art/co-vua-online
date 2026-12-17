'use strict';
// Ordinary defensive QA on the patched workflow only. Direct PostgreSQL,
// synthetic Auth roles and wallets, no external connectivity or fault schedule.
const assert=require('node:assert/strict');
const {test}=require('node:test'),{createHash,randomUUID}=require('node:crypto');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const {freshDatabase,migrations}=require('./db33/supabase/tests/gate01.cjs');
const directory=join(__dirname,'db33','supabase','migrations');
const pins=n=>readFileSync(join(__dirname,'db'+n+'.sha256'),'utf8').trim().split('\n');
const verified=pins(33);
assert.equal(verified.length,33);
assert.deepEqual(verified.slice(0,32),pins(32));
for(const [i,l] of verified.entries()){
 const [sha,file]=l.split(/\s+/);
 assert.equal(file,'supabase/migrations/'+migrations[i]);
 assert.equal(createHash('sha256').update(readFileSync(join(directory,migrations[i]))).digest('hex'),sha);
}
assert.equal(migrations.length,33);
assert.equal(migrations.at(-1),'20261217050000_shop_pending_resolution.sql');
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')).map(s=>s.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const sql=n=>readFileSync(join(directory,migrations[n-1]),'utf8');
const u=()=>randomUUID(), chest='chest:rare', bundle='minimalist';
const rows=async(c,q,args=[]) => (await c.query(q,args)).rows;
const val=async(c,q,args=[]) => (await rows(c,q,args))[0]?.v;
const rpc=(c,n,a)=>val(c,'select public.'+n+'('+a.map((_,i)=>'$'+(i+1)).join(',')+') v',a);
const close=(c,r,owner)=>rpc(c,'resolve_shop_pending',[r,owner]);
const checkout=(c,q,r,owner)=>rpc(c,'checkout_shop_quote',[q,r,owner]);
const open=(c,r,owner)=>rpc(c,'open_chest_with_receipt',[chest,r,owner]);
const old=(c,r)=>rpc(c,'open_chest',[chest,r]);
const readChest=(c,r)=>rpc(c,'get_chest_receipt',[r]);
const read=(c,r)=>rpc(c,'get_shop_checkout_receipt',[r]);
const stop=r=>({status:'cancelled',requestId:r});
const unknown={status:'unknown'};
const info=(t,k,fields)=>t.diagnostic(JSON.stringify({case:k,...fields}));
async function session(f,owner,role='authenticated'){
 const c=await f.connect();await c.query('set role '+role);
 if(owner)await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:owner,role})]);
 return c;
}
async function prepare(f,...owners){
 for(const owner of owners)await f.db.query("select public.wp_apply($1,80000,'admin','qa-opening-funds')",[owner]);
 await f.db.query("update public.skins set active=true where source='shop'; update public.shop_items i set active=true from public.skins s where s.id=i.skin_id and s.source='shop' and i.kind in ('skin_part','avatar','avatar_frame'); update public.shop_items set in_rotation=(id='chest:rare' or (skin_id='minimalist' and kind='avatar'))");
}
async function economy(db,owner){
 const balance=await val(db,'select balance v from public.wallets where user_id=$1',[owner]);
 const ledger=await rows(db,'select reason,delta,ref,balance_after from public.wpoint_ledger where user_id=$1 order by id',[owner]);
 const items=await rows(db,'select item_id,source from public.user_items where user_id=$1 order by item_id',[owner]);
 const skins=await rows(db,'select skin_id,source from public.user_skins where user_id=$1 order by skin_id',[owner]);
 if(balance!==undefined)assert.equal(balance,ledger.reduce((a,l)=>a+l.delta,0));
 return {balance,ledger,items,skins};
}
const tableCount=(c,n,a)=>val(c,'select count(*)::int v from '+n+' where owner_id=$1',[a]);
const tomb=(c,a)=>tableCount(c,'shop_pending_private.cancelled_intents',a);
async function state(db,owner){
 return {...await economy(db,owner),chests:await tableCount(db,'shop_receipts_private.chest_receipts',owner),
  checkouts:await tableCount(db,'shop_quote_private.checkouts',owner)};
}
async function q(c,owner,kind){
 let sku=kind==='chest'?chest:bundle;
 if(kind==='item'){
  const shop=await rpc(c,'get_shop',[]);
  sku=shop.singles.find(i=>i.kind!=='chest'&&!i.owned).id;
 }
 const offer=await rpc(c,'get_shop_quote',[kind,sku,owner]);
 assert.equal(offer.status,'quoted');return offer.quote;
}
function onePayment(before,after,out){
 assert.equal(out.status,'committed');
 const p=out.receipt;
 const cash=after.ledger.slice(before.ledger.length);
 assert.deepEqual(cash.filter(x=>x.reason==='purchase').map(x=>x.delta),[-p.debit]);
 assert.deepEqual(cash.filter(x=>x.reason==='refund').map(x=>x.delta),p.refund?[p.refund]:[]);
 assert.equal(after.balance,before.balance-p.debit+(p.refund??0));
 const items=after.items.filter(x=>!before.items.some(y=>y.item_id===x.item_id)).map(x=>x.item_id).sort();
 assert.deepEqual(items,p.items.toSorted());
}

test('H04 resolve first for unreceived order: all three UUID writers preserve exact zero effects',async t=>{
 const f=await freshDatabase(t); await prepare(f,f.a);
 const a=await session(f,f.a), otherTab=await session(f,f.a), empty=u();
 const quoted=await q(a,f.a,'chest'), itemQuote=await q(a,f.a,'item'), base=await state(f.db,f.a);
 for(const readOnly of [read,readChest])assert.deepEqual(await readOnly(a,empty),unknown);
 assert.equal(await tomb(f.db,f.a),0);
 // Explicit resolve authored by the owner. A separate session then verifies
 // there was a durable decision, without relying on the mutation reply.
 await close(a,empty,f.a);
 assert.deepEqual(await read(otherTab,empty),stop(empty));
 assert.deepEqual(await readChest(otherTab,empty),stop(empty));
 assert.deepEqual(await close(otherTab,empty,f.a),stop(empty));
 assert.deepEqual(await open(otherTab,empty,f.a),stop(empty));
 assert.deepEqual(await checkout(otherTab,quoted.quoteId,empty,f.a),stop(empty));
 assert.deepEqual(await checkout(otherTab,itemQuote.quoteId,empty,f.a),stop(empty));
 await assert.rejects(old(otherTab,empty),{code:'P0H04'});
 assert.deepEqual(await state(f.db,f.a),base);
 assert.equal(await tomb(f.db,f.a),1);
 info(t,'H04-resolve-first',{readMissDidNotWrite:true,ownerResolveDurable:true,allUuidWritersHeld:true,purchases:0,grants:0,tombstones:1});
});

test('H04 buy first across supported lanes retains exact paid records, never refunds or cancels',async t=>{
 const lanes=['db31_chest','legacy_chest','db32_chest','bundle','item'];
 for(const lane of lanes)await t.test(lane,async st=>{
  const f=await freshDatabase(st);await prepare(f,f.a);
  const a=await session(f,f.a), reopen=await session(f,f.a), req=u();
  if(lane==='bundle')await f.db.query("update public.skins set active=(id='minimalist') where source='shop'");
  const offer=lane==='db32_chest'?await q(a,f.a,'chest'):lane==='bundle'||lane==='item'?await q(a,f.a,lane):null;
  const base=await state(f.db,f.a);
  if(lane==='db31_chest')await open(a,req,f.a);
  else if(lane==='legacy_chest'){
   const wire=await old(a,req);
   assert.deepEqual(Object.keys(wire).sort(),['balance','chest','items','prize','refund','skinId']);
  }else await checkout(a,offer.quoteId,req,f.a);
  const original=await read(reopen,req),post=await state(f.db,f.a);
  onePayment(base,post,original);
  assert.deepEqual(await close(reopen,req,f.a),original);
  assert.deepEqual(await close(a,req,f.a),original);
  if(lane==='item'||lane==='bundle'){
   assert.deepEqual(await readChest(reopen,req),unknown);
   await assert.rejects(open(reopen,req,f.a),{code:'22023'});
  }else {
   assert.deepEqual(await readChest(reopen,req),original);
   assert.deepEqual(await open(reopen,req,f.a),original);
  }
  await assert.rejects(old(reopen,req),{code:'P0005'});
  if(offer)assert.deepEqual(await checkout(reopen,offer.quoteId,req,f.a),original);
  assert.deepEqual(await state(f.db,f.a),post);
  assert.equal(await tomb(f.db,f.a),0);
  info(st,'H04-purchase-first',{lane,onePayment:true,originalResult:true,refundNew:0,tombstones:0});
 });
});

test('H04 quote expired or rejection response absent does not finalize until explicit resolve',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await session(f,f.a), other=await session(f,f.a), req=u(), offer=await q(a,f.a,'item'), base=await state(f.db,f.a);
 // Fixture quote already ended before the request, without locking or fault injection.
 await f.db.query("update shop_quote_private.quotes set expires_at=clock_timestamp()-interval '1 second' where quote_id=$1",[offer.quoteId]);
 assert.deepEqual(await checkout(a,offer.quoteId,req,f.a),{status:'quote_expired'});
 assert.deepEqual(await read(other,req),unknown);
 assert.deepEqual(await state(f.db,f.a),base);
 assert.equal(await tomb(f.db,f.a),0);
 assert.deepEqual(await close(other,req,f.a),stop(req));
 const fresh=await q(other,f.a,'item');
 assert.deepEqual(await checkout(a,fresh.quoteId,req,f.a),stop(req));
 assert.deepEqual(await state(f.db,f.a),base);
 // A different intention requires a different UUID and an explicit purchase.
 const explicitlyNew=u(),done=await checkout(other,fresh.quoteId,explicitlyNew,f.a);
 onePayment(base,await state(f.db,f.a),done);
 assert.equal(done.receipt.requestId,explicitlyNew);
 assert.equal(await tomb(f.db,f.a),1);
 info(t,'H04-expiry',{observation:'DB rejection/ignored response, not network fault',noAutoCancellation:true,sameIntentHeld:true,newIntentExplicit:true});
});

test('H04 no final cancellation observed across independent session if explicit QA transaction rolls back',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await session(f,f.a), observer=await session(f,f.a), req=u(), base=await state(f.db,f.a);
 await a.query('begin');
 try{
  assert.deepEqual(await close(a,req,f.a),stop(req));
  assert.deepEqual(await read(a,req),stop(req));
  assert.deepEqual(await read(observer,req),unknown);
 }finally{await a.query('rollback');}
 assert.deepEqual(await read(observer,req),unknown);
 assert.equal(await tomb(f.db,f.a),0);
 assert.deepEqual(await state(f.db,f.a),base);
 assert.deepEqual(await close(observer,req,f.a),stop(req));
 const restarted=await f.restart(), again=await session(f,f.a);
 assert.deepEqual(await read(again,req),stop(req));
 assert.deepEqual(await close(again,req,f.a),stop(req));
 assert.equal(await tomb(restarted,f.a),1);assert.deepEqual(await state(restarted,f.a),base);
 info(t,'H04-cancel-ack-uncertain',{separateSessionDoesNotSeeUncommitted:true,rollbackRemainsUnknown:true,sameResolveSafe:true,restartReadable:true});
});

test('H04 two genuine tabs, same-owner cancel and checkout natural overlap',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await session(f,f.a), b=await session(f,f.a), req=u(), offer=await q(a,f.a,'item'), base=await state(f.db,f.a);
 // No explicit test locks, delays or forced winner; both functions must agree.
 const [x,y]=await Promise.all([checkout(a,offer.quoteId,req,f.a),close(b,req,f.a)]);
 assert.deepEqual(x,y);assert.deepEqual(await read(b,req),x);
 if(x.status==='cancelled'){
  assert.deepEqual(x,stop(req));assert.deepEqual(await state(f.db,f.a),base);
  assert.equal(await tomb(f.db,f.a),1);
 }else{
  onePayment(base,await state(f.db,f.a),x);assert.equal(await tomb(f.db,f.a),0);
 }
 info(t,'H04-two-tabs',{oneOwnerDecision:true,winner:x.status,sqlBodyOverlapMeasured:false});
});

test('H04 existing ledger-only and DB32 product evidence survives populated upgrade',async t=>{
 const f=await freshDatabase(t,undefined,migrations.slice(0,30));await prepare(f,f.a);
 const a=await session(f,f.a), legacy=u(), structured=u(), quotedId=u();
 const oldWire=await old(a,legacy), first=await economy(f.db,f.a);
 await f.db.query(sql(31));
 const receipt=await open(a,structured,f.a);assert.equal(receipt.status,'committed');
 await f.db.query(sql(32));
 const offer=await q(a,f.a,'item'), newReceipt=await checkout(a,offer.quoteId,quotedId,f.a);
 assert.equal(newReceipt.status,'committed');
 const oldState=await state(f.db,f.a), stable=await catalog(f.db);
 assert.ok(first.ledger.some(l=>l.reason==='purchase' && l.ref.endsWith(legacy)));
 await f.db.query(sql(33));
 assert.deepEqual(await catalog(f.db),stable);
 const legacyExpected={status:'legacy',requestId:legacy,debit:10000,refund:oldWire.refund};
 assert.deepEqual(await close(a,legacy,f.a),legacyExpected);
 assert.deepEqual(await readChest(a,legacy),legacyExpected);
 assert.deepEqual(await close(a,structured,f.a),receipt);
 assert.deepEqual(await close(a,quotedId,f.a),newReceipt);
 assert.deepEqual(await state(f.db,f.a),oldState);
 assert.equal(await tomb(f.db,f.a),0);
 info(t,'H04-upgrade',{originalLedgerOnlyKeys:Object.keys(legacyExpected).sort(),priorDb31PaidRestored:true,priorDb32PaidRestored:true,noWalletOrOwnershipChange:true,catalogObjectsPreserved:true});
});

function catalog(c){
 return rows(c,"select p.oid,p.proowner,p.proacl,p.prosecdef,p.proconfig,pg_get_function_identity_arguments(p.oid) args from pg_proc p where p.oid=any(array['public.get_shop_checkout_receipt(uuid)'::regprocedure,'public.get_chest_receipt(uuid)'::regprocedure,'public.open_chest(text,uuid)'::regprocedure,'public.open_chest_with_receipt(text,uuid,uuid)'::regprocedure,'public.checkout_shop_quote(uuid,uuid,uuid)'::regprocedure,'public.buy_bundle(text)'::regprocedure,'public.buy_shop_item(text)'::regprocedure,'public.buy_skin(text)'::regprocedure]) order by p.oid");
}

test('H04 authorization, owner-only read, role and RLS metadata, isolation and absent wallet fail closed',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await session(f,f.a), b=await session(f,f.b), anon=await session(f,null,'anon'), service=await session(f,null,'service_role'), req=u();
 const otherBefore=await state(f.db,f.b);
 assert.deepEqual(await close(a,req,f.a),stop(req));
 assert.deepEqual(await read(b,req),unknown);
 assert.deepEqual(await readChest(b,req),unknown);
 await assert.rejects(close(b,req,f.a),{code:'42501'});
 await assert.rejects(close(anon,req,f.a),{code:'42501'});
 await assert.rejects(close(service,req,f.a),{code:'42501'});
 assert.deepEqual(await state(f.db,f.b),otherBefore);
 assert.equal(await tomb(f.db,f.b),0);
 const offer=await q(a,f.a,'item');
 for(const work of [()=>checkout(a,offer.quoteId,req,f.a),()=>close(a,req,f.a),()=>open(a,req,f.a),()=>old(a,req)]){
  await a.query('begin isolation level repeatable read');
  try { await assert.rejects(work(),{code:'25000'}); }
  finally { await a.query('rollback'); }
 }
 const missingWallet=f.b;
 await f.db.query('delete from public.wallets where user_id=$1',[missingWallet]);
 const noWallet=await session(f,missingWallet), unresolved=u();
 assert.deepEqual(await close(noWallet,unresolved,missingWallet),unknown);
 assert.deepEqual(await open(noWallet,unresolved,missingWallet),unknown);
 assert.equal((await state(f.db,missingWallet)).balance,undefined);
 assert.equal(await tomb(f.db,missingWallet),0);
 const meta=await rows(f.db,"select relrowsecurity,relacl from pg_class where oid='shop_pending_private.cancelled_intents'::regclass");
 assert.equal(meta[0].relrowsecurity,true);
 for(const role of ['anon','authenticated','service_role']){
  assert.equal(await val(f.db,"select has_schema_privilege($1,'shop_pending_private','USAGE') v",[role]),false);
  for(const perm of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE'])
   assert.equal(await val(f.db,"select has_table_privilege($1,'shop_pending_private.cancelled_intents',$2) v",[role,perm]),false);
  assert.equal(await val(f.db,"select has_function_privilege($1,'public.resolve_shop_pending(uuid,uuid)','EXECUTE') v",[role]),role==='authenticated');
  assert.equal(await val(f.db,"select has_function_privilege($1,'shop_pending_private.find_terminal(uuid)','EXECUTE') v",[role]),false);
 }
 assert.equal(await val(f.db,"select current_setting('server_version_num') v"),'170012');
 for(const key of ['fsync','synchronous_commit','full_page_writes']) assert.equal(await val(f.db,'select current_setting($1) v',[key]),'on');
 info(t,'H04-guards',{crossOwnerReadUnknown:true,expectedOwnerMismatchDenied:true,missingWalletNoRows:true,readCommittedOnly:true,rlsAndPrivateACL:true,postgres:'17.12',durabilityFlags:'on'});
});

test('H04 operational QA write freeze keeps owner reads and all evidence',async t=>{
 const f=await freshDatabase(t);await prepare(f,f.a);
 const a=await session(f,f.a), other=await session(f,f.b), cancelled=u(), bought=u();
 const original=await open(a,bought,f.a);
 assert.equal(original.status,'committed');
 assert.deepEqual(await close(a,cancelled,f.a),stop(cancelled));
 const base=await state(f.db,f.a);
 const writers=['open_chest(text,uuid)','open_chest_with_receipt(text,uuid,uuid)','checkout_shop_quote(uuid,uuid,uuid)',
  'buy_bundle(text)','buy_shop_item(text)','buy_skin(text)','resolve_shop_pending(uuid,uuid)'];
 // Disposable-only simulation of an operational stop; no DROP, downgrade,
 // version-ledger change, actual deployment policy or economic reversal.
 for(const signature of writers)await f.db.query('revoke execute on function public.'+signature+' from authenticated');
 for(const signature of writers)
  assert.equal(await val(f.db,"select has_function_privilege('authenticated',$1,'EXECUTE') v",['public.'+signature]),false);
 assert.deepEqual(await read(a,bought),original);assert.deepEqual(await readChest(a,bought),original);
 assert.deepEqual(await read(a,cancelled),stop(cancelled));assert.deepEqual(await readChest(a,cancelled),stop(cancelled));
 assert.deepEqual(await read(other,bought),unknown);assert.deepEqual(await read(other,cancelled),unknown);
 assert.deepEqual(await state(f.db,f.a),base);assert.equal(await tomb(f.db,f.a),1);
 info(t,'H04-write-freeze',{disabledCheckoutAndResolverRpc:7,readsLeftEnabled:true,paidAndCancelledSurvive:true});
});
