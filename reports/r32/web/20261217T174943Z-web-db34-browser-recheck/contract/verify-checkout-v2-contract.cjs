'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test'),{readFileSync}=require('node:fs'),{createHash}=require('node:crypto');
const {decideCheckoutV2}=require('./checkout-v2-contract.cjs');
// All identifiers, receipts and quote state below are synthetic. No database,
// browser, SDK, HTTP transport or real account participates in this unit suite.
const pins={
  migration:'d2c980c4c5fae2d503a0acf7adddea612cfcf283a4896455c5fdcac71690a7ce',
  webTree:'9488e6029a32b4801474292bf529146c6e0e7b11',
  sqlTree:'80a38eae8251ca3435fd6af0d0e383e0adc9836c',
};
const ID=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const ownerA=ID(1),ownerB=ID(2),paidId=ID(3),chestPaidId=ID(4),voidId=ID(5),legacyId=ID(6);
const unusedId=ID(7),paidQuote=ID(8),sameSkuQuote=ID(9),wrongSkuQuote=ID(10),chestQuote=ID(11);
const wrongChestQuote=ID(12),otherOwnerQuote=ID(13),currentQuote=ID(14),missingQuote=ID(15),wrongKindQuote=ID(16);
const expired='2025-01-01T00:00:00.000Z', later='2030-01-01T00:00:00.000Z';
const grant='fixture:board', bundle='fixture-set', originalChest='fixture-chest:rare';
const paid=Object.freeze({status:'committed',receipt:Object.freeze({
 requestId:paidId,kind:'bundle',itemId:bundle,debit:32000,items:Object.freeze([grant]),balanceAfter:28000,
})});
const chestPaid=Object.freeze({status:'committed',receipt:Object.freeze({
 requestId:chestPaidId,chestId:originalChest,chest:'rare',skinId:bundle,prize:'board',
 items:Object.freeze([grant]),debit:10000,refund:0,balanceAfter:50000,
})});
const legacy=Object.freeze({status:'legacy',requestId:legacyId,debit:5000,refund:1750});
const canceled=Object.freeze({status:'cancelled',requestId:voidId});
const ownerKey=(owner,id)=>owner+'/'+id;
const makeQuote=(quoteId,kind,itemId,policyRevision,expiresAt=expired)=>Object.freeze({
 policyRevision,quote:Object.freeze({quoteId,kind,itemId,expiresAt}),
});
function fixture(){
 const receipts=new Map([
  [ownerKey(ownerA,paidId),paid],[ownerKey(ownerA,chestPaidId),chestPaid],
  [ownerKey(ownerA,legacyId),legacy],[ownerKey(ownerA,voidId),canceled],
 ]);
 const quotes=new Map([
  [ownerKey(ownerA,paidQuote),makeQuote(paidQuote,'bundle',bundle,1)],
  [ownerKey(ownerA,sameSkuQuote),makeQuote(sameSkuQuote,'bundle',bundle,1)],
  [ownerKey(ownerA,wrongSkuQuote),makeQuote(wrongSkuQuote,'bundle','fixture-other',1)],
  [ownerKey(ownerA,chestQuote),makeQuote(chestQuote,'chest',originalChest,1)],
  [ownerKey(ownerA,wrongChestQuote),makeQuote(wrongChestQuote,'chest','fixture-chest:epic',1)],
  [ownerKey(ownerB,otherOwnerQuote),makeQuote(otherOwnerQuote,'bundle',bundle,3,later)],
  [ownerKey(ownerA,currentQuote),makeQuote(currentQuote,'bundle',bundle,3,later)],
  [ownerKey(ownerA,wrongKindQuote),makeQuote(wrongKindQuote,'item',bundle,1)],
 ]);
 const seen=[];
 const lookupReceipt=(u,r)=>{seen.push(['receipt',u,r]);return receipts.get(ownerKey(u,r))??{status:'unknown'};};
 const lookupQuote=(u,q)=>{seen.push(['quote',u,q]);return quotes.get(ownerKey(u,q));};
 const baseline=JSON.stringify({receipts:[...receipts],quotes:[...quotes]});
 return {
  seen,baseline,quotes,receipts,
  unchanged(){assert.equal(JSON.stringify({receipts:[...receipts],quotes:[...quotes]}),baseline);},
  act(options={}){
   return decideCheckoutV2({uid:ownerA,expectedOwner:ownerA,requestId:paidId,quoteId:paidQuote,
    mode:'paused',policyRevision:2,lookupReceipt,lookupQuote,...options});
  },
 };
}
const reply=value=>({reply:value});
const error=(code,message)=>({error:{code,message}});
const denied=error('42501','account no longer matches checkout intent');
const mismatch=error('22023','opening intent already bound to a different product');
const phases=[{mode:'paused',policyRevision:2},{mode:'quoted_only',policyRevision:3}];

function extractFunction(text,name){
 const marker=new RegExp('(?:create|create or replace) function '+name.replaceAll('.','\\.')+'\\(');
 const beg=text.search(marker);
 assert.ok(beg>=0,'pinned function not found');
 const start=text.indexOf('as $$',beg);
 return text.slice(start,text.indexOf('$$;',start+5));
}
function ordered(text,needles){
 let prev=-1;
 for(const n of needles){
  const i=text.indexOf(n);assert.ok(i>prev,'SQL source did not attest expected order: '+n);prev=i;
 }
}
test('SQL source provenance attests v2 and owner-quote product ordering (static only)',t=>{
 assert.ok(process.env.DB34_SQL_SOURCE,'Supply the pinned DB34 migration file via DB34_SQL_SOURCE');
 const raw=readFileSync(process.env.DB34_SQL_SOURCE);
 assert.equal(createHash('sha256').update(raw).digest('hex'),pins.migration);
 const s=raw.toString('utf8');
 const v2=extractFunction(s,'public.checkout_shop_quote_v2');
 ordered(v2,["p_expected_owner is distinct from uid","p_request_id is null","lock_policy()","previous_for_quote",
  "if observed is not null","active.mode is distinct from 'quoted_only'","q.owner_id=uid and q.quote_id=p_quote_id",
  "issued_revision is distinct from active.revision","checkout_admitted("]);
 const prior=extractFunction(s,'shop_admission_private.previous_for_quote');
 ordered(prior,["find_terminal(p_request_id)","existing->>'status'='cancelled'","existing->>'status'='unknown'",
  "q.owner_id=p_owner and q.quote_id=p_quote_id","existing->>'status'='legacy'","existing->>'status'='committed'"]);
 for(const predicate of ["proposed.kind<>'chest'","(existing->'receipt'->>'chestId') is distinct from proposed.item_id",
  "(existing->'receipt'->>'kind') is distinct from proposed.kind","(existing->'receipt'->>'itemId') is distinct from proposed.item_id"])
  assert.ok(prior.includes(predicate));
 const legacy=extractFunction(s,'public.checkout_shop_quote');
 assert.ok(legacy.includes('previous_for_quote'));
 assert.ok(!legacy.includes('checkout_admitted('));
 t.diagnostic(JSON.stringify({status:'source-only',...pins}));
});

test('auth and valid same-owner expectation are checked before touching either fixture map',()=>{
 const f=fixture();
 assert.deepEqual(f.act({uid:null,expectedOwner:null}),denied);
 assert.deepEqual(f.act({uid:ownerB,expectedOwner:ownerA}),denied);
 assert.deepEqual(f.act({uid:ownerA,expectedOwner:ownerB}),denied);
 assert.deepEqual(f.act({expectedOwner:undefined}),denied);
 assert.deepEqual(f.act({requestId:null}),error('22023','request id required'));
 assert.deepEqual(f.seen,[]);
 f.unchanged();
});

test('same paid bundle returns exact original UUID, items and debit in pause and reopen',t=>{
 const f=fixture();
 for(const p of phases){
  assert.deepEqual(f.act(p),reply(paid));
  // Same-product, still owner-visible quote may differ in quote UUID. Its
  // expiration/revision do not change the already-paid receipt.
  assert.deepEqual(f.act({...p,quoteId:sameSkuQuote}),reply(paid));
 }
 f.unchanged();
 t.diagnostic('4 exact same-request replies; no path reached new-write admission');
});

test('same paid chest and historical ledger-only response remain exact',()=>{
 const f=fixture();
 for(const p of phases){
  assert.deepEqual(f.act({...p,requestId:chestPaidId,quoteId:chestQuote}),reply(chestPaid));
  assert.deepEqual(f.act({...p,requestId:legacyId,quoteId:chestQuote}),reply(legacy));
 }
 assert.equal(Object.hasOwn(legacy,'receipt'),false);
 assert.equal(Object.hasOwn(legacy,'prize'),false);
 f.unchanged();
});

test('cancelled exact UUID wins with mismatched, expired, foreign or absent quote in both states',()=>{
 const f=fixture();
 for(const p of phases)for(const quoteId of [paidQuote,wrongSkuQuote,otherOwnerQuote,missingQuote,null]){
  const prevCount=f.seen.length;
  assert.deepEqual(f.act({...p,requestId:voidId,quoteId}),reply(canceled));
  assert.deepEqual(f.seen.slice(prevCount),[['receipt',ownerA,voidId]]);
 }
 f.unchanged();
});

test('different product kind or SKU is a protocol rejection even while paused or stale',()=>{
 const f=fixture();
 for(const p of phases){
  assert.deepEqual(f.act({...p,quoteId:wrongSkuQuote}),mismatch);
  assert.deepEqual(f.act({...p,quoteId:wrongKindQuote}),mismatch);
  assert.deepEqual(f.act({...p,requestId:chestPaidId,quoteId:wrongChestQuote}),mismatch);
  assert.deepEqual(f.act({...p,requestId:legacyId,quoteId:paidQuote}),mismatch);
 }
 f.unchanged();
});

test('unknown, missing or other owner quote does not turn a historical receipt into a checkout success',()=>{
 const f=fixture();
 for(const quoteId of [missingQuote,otherOwnerQuote,null]){
  assert.deepEqual(f.act({quoteId}),reply({status:'shop_paused'}));
  assert.deepEqual(f.act({...phases[1],quoteId}),reply({status:'unavailable'}));
 }
 assert.deepEqual(f.receipts.get(ownerKey(ownerA,paidId)),paid);
 f.unchanged();
});

test('actor B with matching own expectation does not receive actor A result for the same UUID',()=>{
 const f=fixture();
 assert.deepEqual(f.act({uid:ownerB,expectedOwner:ownerB,requestId:paidId,quoteId:otherOwnerQuote}),
  reply({status:'shop_paused'}));
 assert.deepEqual(f.act({...phases[1],uid:ownerB,expectedOwner:ownerB,requestId:voidId,quoteId:paidQuote}),
  reply({status:'unavailable'}));
 assert.deepEqual(f.act({...phases[1],uid:ownerB,expectedOwner:ownerB,requestId:paidId,quoteId:otherOwnerQuote}),
  {offer:f.quotes.get(ownerKey(ownerB,otherOwnerQuote))});
 assert.equal(f.seen.every(([,u])=>u===ownerB),true);
 // The last branch is admission to downstream checks only, not new payment.
 f.unchanged();
});

test('new request follows pause, presence, then policy revision before expiry or terms',()=>{
 const f=fixture();
 assert.deepEqual(f.act({requestId:unusedId,quoteId:currentQuote}),reply({status:'shop_paused'}));
 assert.deepEqual(f.act({...phases[1],requestId:unusedId,quoteId:missingQuote}),reply({status:'unavailable'}));
 assert.deepEqual(f.act({...phases[1],requestId:unusedId}),reply({status:'quote_changed',reason:'purchase_mode_changed'}));
 assert.deepEqual(f.act({...phases[1],requestId:unusedId,quoteId:currentQuote}),
  {offer:f.quotes.get(ownerKey(ownerA,currentQuote))});
 f.unchanged();
});

test('test fixture rejects a malformed historical cancellation or paid requestId',()=>{
 const f=fixture();
 assert.throws(()=>f.act({requestId:voidId,lookupReceipt:()=>({status:'cancelled'})}),/must carry the looked-up requestId/);
 assert.throws(()=>f.act({requestId:paidId,lookupReceipt:()=>({status:'committed',receipt:{...paid.receipt,requestId:voidId}})}),
  /mock paid receipt has mismatched requestId/);
 f.unchanged();
});
