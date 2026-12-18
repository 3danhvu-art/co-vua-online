'use strict';
// Five ordinary sequential functional DB34 cases. All fixtures are synthetic.
// No engineered overlap, manual lock, fault injection, attempt limit or lease modification.
const {test}=require('node:test'),{readFileSync}=require('node:fs'),{join}=require('node:path');
const {assert,sha,freshDatabase,id,actor,rpc,storeGame,claim,settle,fund,policy,quote,buy,resolve,lookup,
 cancelled,unknown,diag,assertRuntime,economy,shelf,verifyGameOwner,val,rows}=require('./db.qa.cjs');
assert.equal(sha(readFileSync(join(__dirname,'fixed-plan.tsv'))),'c45c6174f9efbf4e877d5fe4555125ad521030bace99a71b76570591e6e7bf21');
const item='avatar:minimal-king', bundle='minimalist', chest='chest:common';
const skuFor=k=>k==='chest'?chest:k==='bundle'?bundle:item;
async function fixture(t,k,cash=60000){
 const f=await freshDatabase(t),service=await actor(f,null,'service_role'),shop=await actor(f,f.a),peer=await actor(f,f.b),observer=await f.connect();
 await assertRuntime(observer);
 if(cash)await fund(service,f.a,cash);
 await f.db.query("update public.profiles set rating=1200 where id=any($1)",[[f.a,f.b]]);
 assert.equal((await policy(service,'quoted_only')).mode,'quoted_only');
 await shelf(f.db,k);
 const game=id();
 assert.equal((await storeGame(service,game,f.a,f.b)).game_id,game);
 const lease=await claim(service);assert.equal(lease.game_id,game);
 const readPending=()=>verifyGameOwner(observer,game,f.a,f.b,'5+3',false);
 await readPending();
 assert.deepEqual([(await economy(observer,f.a)).balance,(await economy(observer,f.b)).balance],[cash,0]);
 return {f,shop,peer,service,observer,game,lease:lease.lease_id,readPending,k};
}
async function offer(ctx,want){
 const q=await quote(ctx.shop,ctx.f.a,ctx.k,skuFor(ctx.k));
 assert.equal(q.status,'quoted');assert.equal(q.quote.price,want);
 return q.quote;
}
async function snapshot(ctx,c=ctx.observer){
 return {a:await economy(c,ctx.f.a),b:await economy(c,ctx.f.b)};
}
const purchase=(ctx,q,r=q.quoteId,c=ctx.shop)=>buy(c,ctx.f.a,q.quoteId,r);
const finish=(ctx,c=ctx.service)=>settle(c,ctx.game,ctx.lease);
function exactPurchase(before,after,q,res,refund,grants){
 assert.equal(res.status,'committed');const r=res.receipt;
 assert.equal(r.requestId,q.quoteId);assert.equal(r.debit,q.price);assert.equal(r.refund??0,refund);
 const added=after.ledger.slice(before.ledger.length);
 assert.deepEqual(added.map(x=>[x.reason,x.delta]),refund?[['purchase',-q.price],['refund',refund]]:[['purchase',-q.price]]);
 if(refund)assert.deepEqual(added.map(x=>x.ref),[added[0].ref,added[0].ref]);
 assert.equal(after.balance,before.balance-q.price+refund);
 assert.equal(r.balanceAfter,after.balance);assert.equal(r.items.length,grants);
 assert.deepEqual(after.items.filter(x=>!before.items.some(y=>y.item_id===x.item_id)).map(x=>x.item_id).sort(),r.items.toSorted());
 assert.equal(after.checkout.length,before.checkout.length+1);
 assert.equal(after.checkout.at(-1).request_id,q.quoteId);
 assert.deepEqual(after.checkout.at(-1).outcome,res);
 assert.deepEqual(after.cancels,before.cancels);
}
async function checkSettled(ctx,before){
 const final=await snapshot(ctx);
 for(const who of ['a','b']){
  const after=final[who],old=before[who];
  assert.deepEqual(after.ledger.slice(old.ledger.length).map(x=>[x.reason,x.delta,x.ref]),[['game_result',25,ctx.game]]);
  assert.equal(after.balance,old.balance+25);assert.equal(after.elo,1200);
  assert.deepEqual({...after,balance:old.balance,ledger:old.ledger},old);
 }
 const g=await verifyGameOwner(ctx.observer,ctx.game,ctx.f.a,ctx.f.b,'5+3',true);
 assert.deepEqual([g.white_before,g.black_before,g.white_after,g.black_after],[1200,1200,1200,1200]);
 assert.equal(await val(ctx.observer,'select count(*)::int v from public.games'),1);
 assert.equal(await finish(ctx),false);
 assert.equal((await storeGame(ctx.service,ctx.game,ctx.f.a,ctx.f.b)).game_id,ctx.game);
 const later=await ctx.f.connect();
 assert.deepEqual(await snapshot(ctx,later),final);
 assert.deepEqual(await verifyGameOwner(later,ctx.game,ctx.f.a,ctx.f.b,'5+3',true),g);
 return final;
}
async function confirmNoDuplicate(ctx,q,receipt,final){
 assert.deepEqual(await purchase(ctx,q),receipt);
 assert.deepEqual(await lookup(ctx.shop,q.quoteId),receipt);
 assert.deepEqual(await lookup(ctx.peer,q.quoteId),unknown);
 assert.deepEqual(await snapshot(ctx,await ctx.f.connect()),final);
}
const cash=final=>[final.a.balance,final.b.balance];
const ledger=(state,w='a')=>state[w].ledger.map(l=>[l.reason,l.delta,l.balance_after]);
test('W02-RB combined ordinary functions roll back together; independent observation and exact retry',async t=>{
 const c=await fixture(t,'item'),q=await offer(c,4000),base=await snapshot(c),tx=await c.f.connect();
 const beforeGame=await c.readPending();
 await tx.query('begin');
 try{
  await tx.query('set local role authenticated');
  await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:c.f.a,role:'authenticated'})]);
  const r=await purchase(c,q,q.quoteId,tx);assert.equal(r.status,'committed');
  assert.deepEqual(await lookup(tx,q.quoteId),r);
  await tx.query('set local role service_role');
  assert.equal(await finish(c,tx),true);
  await verifyGameOwner(tx,c.game,c.f.a,c.f.b,'5+3',true);
  // Independent read-only sessions, hence no interleaved expected writer or forced wait.
  assert.deepEqual(await lookup(c.shop,q.quoteId),unknown);
  assert.deepEqual(await snapshot(c),base);
  assert.deepEqual(await c.readPending(),beforeGame);
 }finally{const ack=await tx.query('rollback');assert.equal(ack.command,'ROLLBACK');}
 assert.deepEqual(await lookup(c.shop,q.quoteId),unknown);
 assert.deepEqual(await snapshot(c,await c.f.connect()),base);
 assert.deepEqual(await c.readPending(),beforeGame);
 const r=await purchase(c,q);const bought=await snapshot(c);
 exactPurchase(base.a,bought.a,q,r,0,1);
 assert.equal(await finish(c),true);
 const final=await checkSettled(c,bought);assert.deepEqual(cash(final),[56025,25]);
 await confirmNoDuplicate(c,q,r,final);
 diag(t,{case:'W02-RB',independentWhileUncommitted:'unchanged',afterRollback:'unchanged',sameIdReplay:'one commit each',
  validOriginalLeaseRetried:true,wallet:cash(final),ledgerA:ledger(final),ledgerB:ledger(final,'b')});
});

test('W02-CANCEL owner cancellation persists before same-ID checkout; unrelated ranked reward still succeeds',async t=>{
 const c=await fixture(t,'item'),q=await offer(c,4000),base=await snapshot(c);
 assert.deepEqual(await resolve(c.shop,c.f.a,q.quoteId),cancelled(q.quoteId));
 assert.deepEqual(await lookup(await actor(c.f,c.f.a),q.quoteId),cancelled(q.quoteId));
 assert.deepEqual(await lookup(c.peer,q.quoteId),unknown);
 assert.deepEqual(await purchase(c,q),cancelled(q.quoteId));
 const waiting=await snapshot(c);
 assert.equal(waiting.a.cancels.length,1);
 assert.deepEqual({...waiting.a,cancels:[]},base.a);
 assert.deepEqual(waiting.b,base.b);
 assert.equal(await finish(c),true);
 const final=await checkSettled(c,waiting);assert.deepEqual(cash(final),[60025,25]);
 assert.deepEqual(await purchase(c,q),cancelled(q.quoteId));
 assert.deepEqual(await snapshot(c,await c.f.connect()),final);
 diag(t,{case:'W02-CANCEL',durableDecision:'cancelled',sameIdReceipt:true,purchaseDelta:0,grants:0,tombstones:1,
  wallet:cash(final),ledgerA:ledger(final),ledgerB:ledger(final,'b')});
});

test('W02-PRICE prior accepted quote no debit after terms change; explicit resolution then new purchase',async t=>{
 const c=await fixture(t,'bundle'),old=await offer(c,32000);
 await c.f.db.query("insert into public.user_items(user_id,item_id,source) values ($1,'minimalist:frame','admin')",[c.f.a]);
 const baseline=await snapshot(c);
 assert.deepEqual(await purchase(c,old),{status:'quote_changed'});
 assert.deepEqual(await snapshot(c,await c.f.connect()),baseline);
 assert.deepEqual(await lookup(c.shop,old.quoteId),unknown);
 assert.deepEqual(await resolve(c.shop,c.f.a,old.quoteId),cancelled(old.quoteId));
 const replacement=await offer(c,28800);assert.notEqual(old.quoteId,replacement.quoteId);
 const cleared=await snapshot(c);
 assert.deepEqual(await purchase(c,replacement,old.quoteId),cancelled(old.quoteId));
 assert.deepEqual(await snapshot(c,await c.f.connect()),cleared);
 const r=await purchase(c,replacement),bought=await snapshot(c);
 exactPurchase(cleared.a,bought.a,replacement,r,0,5);
 assert.equal(await finish(c),true);
 const final=await checkSettled(c,bought);assert.deepEqual(cash(final),[31225,25]);
 await confirmNoDuplicate(c,replacement,r,final);
 diag(t,{case:'W02-PRICE',first:32000,replacement:28800,oldQuoteNoDebit:true,explicitCancel:true,explicitNewId:true,granted:5,
  wallet:cash(final),ledgerA:ledger(final),ledgerB:ledger(final,'b')});
});

test('W02-FUNDS ordinary insufficient balance rejects atomically; ranked later credits same wallet',async t=>{
 const c=await fixture(t,'item',0),q=await offer(c,4000),base=await snapshot(c);
 await assert.rejects(purchase(c,q),e=>e.code==='P0001'&&e.message==='not enough wpoint');
 assert.deepEqual(await lookup(c.shop,q.quoteId),unknown);
 assert.deepEqual(await snapshot(c,await c.f.connect()),base);
 assert.equal(await finish(c),true);
 const final=await checkSettled(c,base);assert.deepEqual(cash(final),[25,25]);
 assert.deepEqual(await lookup(c.shop,q.quoteId),unknown);
 diag(t,{case:'W02-FUNDS',code:'P0001',otherSessionObservedZeroPartialDebitGrantReceipt:true,notCancelledByRejection:true,
  laterGameAwardOnce:true,wallet:cash(final),ledgerA:ledger(final),ledgerB:ledger(final,'b')});
});

test('W02-REFUND ordinary known duplicate chest, exact original receipt, same-wallet ranked credit',async t=>{
 const c=await fixture(t,'chest');
 // Populate all eligible common full skins as prior entitlement in the QA
 // fixture: normal chest odds/prize calculation is untouched and not selected.
 const eligible=await rows(c.f.db,"select id from public.shop_skin_pool('common') as p(id)");
 assert.ok(eligible.length>0);
 await c.f.db.query("insert into public.user_skins(user_id,skin_id,source) select $1,p.id,'admin' from public.shop_skin_pool('common') p(id) on conflict do nothing",[c.f.a]);
 const q=await offer(c,5000),base=await snapshot(c);
 assert.equal(q.terms.duplicateRefundWp,1750);
 const r=await purchase(c,q),bought=await snapshot(c);
 exactPurchase(base.a,bought.a,q,r,1750,0);
 assert.deepEqual(bought.a.skins,base.a.skins);
 assert.equal(bought.a.chest.length,1);
 assert.deepEqual([bought.a.chest[0].debit,bought.a.chest[0].refund,bought.a.chest[0].items],[5000,1750,[]]);
 assert.equal(await finish(c),true);
 const final=await checkSettled(c,bought);assert.deepEqual(cash(final),[56775,25]);
 await confirmNoDuplicate(c,q,r,final);
 assert.deepEqual(await rpc(c.shop,'get_chest_receipt',[q.quoteId]),r);
 diag(t,{case:'W02-REFUND',eligibleSkinCount:eligible.length,debit:5000,refund:1750,newItems:0,currentBalanceIsNotHistorical:true,
  originalReceiptBalance:r.receipt.balanceAfter,wallet:cash(final),ledgerA:ledger(final),ledgerB:ledger(final,'b')});
});
