'use strict';
// Normal same-owner Shop regression, using a newly created PostgreSQL cluster only.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join,isAbsolute}=require('node:path');
const {test}=require('node:test');
const root=process.env.DB34_QA_DIR;
assert.ok(isAbsolute(root));
assert.deepEqual(readFileSync('/proc/net/dev','utf8').trim().split('\n').slice(2).map(x=>x.split(':')[0].trim()),['lo']);
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const pins=readFileSync(join(__dirname,'db34.sha256'));
assert.equal(hash(pins),'d7f54317558033444de48ab5159c1b6139c0bf1b8b80c7766bea69935fd6ea76');
const baseRunner=join(root,'supabase/tests/gate01.cjs');
assert.equal(hash(readFileSync(baseRunner)),'81537e140a3263c642813bc5f7d309927318a205f052327897d59457abd7f556');
const {freshDatabase,migrations}=require(baseRunner);
const expected=pins.toString().trim().split('\n');
assert.equal(expected.length,34);assert.equal(migrations.length,34);
for(const [i,line] of expected.entries()){
 const [sha,rel]=line.split(/\s+/);
 assert.equal(rel,'supabase/migrations/'+migrations[i]);
 assert.equal(hash(readFileSync(join(root,rel))),sha);
}
const one=async(c,sql,args=[])=>{const {rows}=await c.query(sql,args);assert.equal(rows.length,1);return rows[0];};
const value=async(c,sql,args=[]) => (await one(c,sql,args)).v;
const withoutPrice=terms=>{const copy=structuredClone(terms);delete copy.price;delete copy.terms.fullPrice;return copy;};
const nonce=(actor,quote,owner)=>value(actor,'select public.checkout_shop_quote_v2($1,$1,$2) v',[quote,owner]);
const view=(actor,quote)=>value(actor,'select public.get_shop_checkout_receipt($1) v',[quote]);
const state=(db,uid)=>value(db,`select jsonb_build_object(
  'wallet',(select to_jsonb(w) from public.wallets w where w.user_id=$1),
  'ledger',(select coalesce(jsonb_agg(to_jsonb(l) order by l.id),'[]') from public.wpoint_ledger l where l.user_id=$1),
  'items',(select coalesce(jsonb_agg(to_jsonb(i) order by i.item_id),'[]') from public.user_items i where i.user_id=$1),
  'skins',(select coalesce(jsonb_agg(to_jsonb(s) order by s.skin_id),'[]') from public.user_skins s where s.user_id=$1),
  'checkouts',(select coalesce(jsonb_agg(to_jsonb(c) order by c.request_id),'[]') from shop_quote_private.checkouts c where c.owner_id=$1)
) v`,[uid]);
const policy=db=>value(db,'select to_jsonb(p) v from shop_admission_private.policy p where singleton');
const catalog=db=>value(db,`select jsonb_build_object(
  'config',(select jsonb_agg(c order by c.key) from public.shop_config c),
  'skins',(select jsonb_agg(s order by s.id) from public.skins s),
  'items',(select jsonb_agg(i order by i.id) from public.shop_items i)
) v`);
const grantSet=quote=>[...quote.items,...quote.extras].sort();
const isCurrent=(db,quote)=>value(db,'select expires_at>clock_timestamp() v from shop_quote_private.quotes where quote_id=$1',[quote]);
const getTerms=(db,uid,sku)=>value(db,"select shop_quote_private.terms_at($1,'bundle',$2,clock_timestamp()) v",[uid,sku]);
const funded=60000,priceStep=1000;
test('WEB-E3 one same-epoch active bundle, price only, two explicit confirmations',async t=>{
 const f=await freshDatabase(t);
 const db=f.db, uid=f.a, modeAdmin=await f.connect(), shopper=await f.connect(), witness=await f.connect();
 assert.equal(await value(witness,"select current_setting('server_version_num') v"),'170012');
 for(const key of ['fsync','synchronous_commit','full_page_writes'])
   assert.equal(await value(witness,'select current_setting($1) v',[key]),'on');
 await modeAdmin.query('set role service_role');
 const opened=await value(modeAdmin,"select public.set_shop_purchase_mode('quoted_only') v");
 assert.equal(opened.mode,'quoted_only');assert.equal(opened.revision,1);
 const startPolicy=await policy(witness);
 await value(modeAdmin,"select public.wp_apply($1,$2,'admin','web-e3-fixture-fund') v",[uid,funded]);
 await shopper.query('set role authenticated');
 await shopper.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:uid,role:'authenticated'})]);
 assert.equal(await value(shopper,"select current_user='authenticated' and auth.uid()=$1 v",[uid]),true);
 const mode=await value(shopper,'select public.get_shop_purchase_mode() v');
 assert.equal(mode.mode,'quoted_only');assert.equal(mode.revision,1);assert.equal(mode.checkoutRpc,'checkout_shop_quote_v2');
 const shelf=await value(shopper,'select public.get_shop() v');
 const bundle=shelf.bundles.filter(b=>b.missing===4&&b.price>0&&b.price+priceStep<funded).sort((a,b)=>a.skinId.localeCompare(b.skinId))[0];
 if(!bundle){t.diagnostic('WEB_E3 '+JSON.stringify({status:'NOT_RUN',reason:'no qualifying current bundle in fresh fixture'}));return;}
 if(!await value(witness,'select $1::timestamptz>clock_timestamp()+interval \'15 seconds\' v',[bundle.endsAt])){
   t.diagnostic('WEB_E3 '+JSON.stringify({status:'NOT_RUN',reason:'shelf window too near boundary'}));return;
 }
 const initial=await state(witness,uid);
 assert.equal(initial.wallet.balance,funded);assert.equal(initial.ledger.length,1);
 assert.deepEqual(initial.items,[]);assert.deepEqual(initial.skins,[]);assert.deepEqual(initial.checkouts,[]);
 const quote=()=>value(shopper,"select public.get_shop_quote('bundle',$1,$2) v",[bundle.skinId,uid]);
 const first=await quote();assert.equal(first.status,'quoted');
 const old=first.quote;
 assert.equal(old.price,bundle.price);assert.equal(old.items.length,4);
 const oldRow=await one(witness,'select owner_id,kind,item_id,terms,expires_at,admission_revision from shop_quote_private.quotes where quote_id=$1',[old.quoteId]);
 assert.equal(oldRow.owner_id,uid);assert.equal(oldRow.admission_revision,'1');
 assert.deepEqual(oldRow.terms,await getTerms(witness,uid,bundle.skinId));
 assert.equal(await isCurrent(witness,old.quoteId),true);
 assert.deepEqual(await state(witness,uid),initial);
 const catalogBefore=await catalog(witness);
 const part=old.items[0];
 const priorPart=catalogBefore.items.find(i=>i.id===part);
 assert.ok(priorPart&&priorPart.active&&priorPart.skin_id===bundle.skinId&&priorPart.kind==='skin_part');
 // Only this catalogue cell changes after the first quote; there is no epoch flip or forced lock.
 const updated=await db.query('update public.shop_items set price_wp=price_wp+$2 where id=$1 returning price_wp',[part,priceStep]);
 assert.equal(updated.rowCount,1);assert.equal(updated.rows[0].price_wp,priorPart.price_wp+priceStep);
 const expectedCatalog=structuredClone(catalogBefore);
 expectedCatalog.items.find(i=>i.id===part).price_wp+=priceStep;
 assert.deepEqual(await catalog(witness),expectedCatalog);
 assert.deepEqual(await policy(witness),startPolicy);
 assert.deepEqual(await value(shopper,'select public.get_shop_purchase_mode() v'),mode);
 assert.deepEqual(await state(witness,uid),initial);
 const live=await getTerms(witness,uid,bundle.skinId);
 assert.equal(live.terms.fullPrice,oldRow.terms.terms.fullPrice+priceStep);
 const expectedCharge=old.price+Math.round(priceStep*(1-old.terms.discountRate));
 assert.equal(live.price,expectedCharge);assert.notEqual(live.price,old.price);
 assert.deepEqual(withoutPrice(live),withoutPrice(oldRow.terms));
 assert.equal(await isCurrent(witness,old.quoteId),true);
 const denied=await nonce(shopper,old.quoteId,uid); // explicit confirmation of the original offer after repricing
 assert.deepEqual(denied,{status:'quote_changed'});
 assert.equal(await isCurrent(witness,old.quoteId),true);
 assert.deepEqual(await one(witness,'select owner_id,kind,item_id,terms,expires_at,admission_revision from shop_quote_private.quotes where quote_id=$1',[old.quoteId]),oldRow);
 assert.deepEqual(await policy(witness),startPolicy);
 assert.deepEqual(await state(witness,uid),initial);
 assert.deepEqual(await view(shopper,old.quoteId),{status:'unknown'});
 const second=await quote();assert.equal(second.status,'quoted');
 const fresh=second.quote;
 assert.notEqual(fresh.quoteId,old.quoteId);assert.equal(fresh.price,expectedCharge);
 const freshRow=await one(witness,'select owner_id,kind,item_id,terms,admission_revision from shop_quote_private.quotes where quote_id=$1',[fresh.quoteId]);
 assert.equal(freshRow.owner_id,uid);assert.equal(freshRow.admission_revision,oldRow.admission_revision);
 assert.equal(freshRow.kind,oldRow.kind);assert.equal(freshRow.item_id,oldRow.item_id);
 assert.deepEqual(freshRow.terms,live);
 assert.deepEqual(withoutPrice(freshRow.terms),withoutPrice(oldRow.terms));
 assert.deepEqual(await state(witness,uid),initial); // merely looking at the new offer cannot charge
 assert.equal(await isCurrent(witness,fresh.quoteId),true);
 const committed=await nonce(shopper,fresh.quoteId,uid); // separate explicit confirmation, exactly one new checkout call
 assert.equal(committed.status,'committed');
 assert.equal(committed.receipt.requestId,fresh.quoteId);assert.equal(committed.receipt.itemId,bundle.skinId);
 assert.equal(committed.receipt.debit,expectedCharge);assert.equal(committed.receipt.balanceAfter,funded-expectedCharge);
 assert.deepEqual(committed.receipt.items.slice().sort(),grantSet(fresh));
 assert.deepEqual(await view(shopper,fresh.quoteId),committed);
 assert.deepEqual(await view(shopper,old.quoteId),{status:'unknown'});
 const after=await state(witness,uid);
 assert.equal(after.wallet.balance,funded-expectedCharge);
 assert.deepEqual(after.ledger.slice(0,1),initial.ledger);
 assert.equal(after.ledger.length,2);assert.equal(after.ledger[1].reason,'purchase');
 assert.equal(after.ledger[1].delta,-expectedCharge);assert.equal(after.ledger[1].balance_after,after.wallet.balance);
 assert.deepEqual(after.items.map(x=>x.item_id).sort(),grantSet(fresh));
 assert.equal(after.skins.length,1);assert.equal(after.skins[0].skin_id,bundle.skinId);
 assert.equal(after.checkouts.length,1);assert.equal(after.checkouts[0].request_id,fresh.quoteId);
 assert.deepEqual(after.checkouts[0].outcome,committed);
 assert.deepEqual(await policy(witness),startPolicy);
 assert.deepEqual(await catalog(witness),expectedCatalog);
 t.diagnostic('WEB_E3 '+JSON.stringify({
   status:'PASS',registry:'native PG 17.12; DB34 SQL only; synthetic role and catalogue',migrations:34,
   sku:bundle.skinId,onlyMutatedCatalogueCell:'shop_items.price_wp',catalogueRowsChanged:1,partPriceIncrease:priceStep,
   quotePrice:[old.price,fresh.price],fullPrice:[old.terms.fullPrice,fresh.terms.fullPrice],discountBasisPoints:old.discountBps,
   mode:[mode.mode,mode.mode],epoch:[Number(oldRow.admission_revision),Number(freshRow.admission_revision)],
   sameOwner:true,sameBundleAndWindow:true,sameRights:true,oldUnexpiredBeforeAndAfterRejection:true,
   oldCheckout:denied.status,oldReceipt:'unknown',newPreviewNoEconomy:true,confirmedNew:committed.status,
   wallet:[initial.wallet.balance,initial.wallet.balance,after.wallet.balance],ledgerRows:[1,1,after.ledger.length],
   purchaseDelta:after.ledger[1].delta,inventoryRows:[0,0,after.items.length],skinRows:[0,0,after.skins.length],
   durableCheckoutReceipts:[0,0,after.checkouts.length],oldConfirmationCalls:1,freshConfirmationCalls:1
 }));
});
