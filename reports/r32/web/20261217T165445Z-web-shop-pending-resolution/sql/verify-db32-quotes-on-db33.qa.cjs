'use strict';
// QA only: exact DB33, ordinary synthetic business operations, no forced locking.
const assert=require('node:assert/strict'),{test}=require('node:test'),{randomUUID,createHash}=require('node:crypto');
const {readFileSync}=require('node:fs'),{join}=require('node:path'),{setTimeout:wait}=require('node:timers/promises');
const {freshDatabase,migrations}=require('./db33/supabase/tests/gate01.cjs');
const dir=join(__dirname,'db33','supabase','migrations');
const file='20261217040000_shop_checkout_quotes.sql';
const pinned=readFileSync('db31.sha256','utf8').trim().split('\n');
assert.equal(pinned.length,31);assert.equal(migrations.length,33);assert.equal(migrations[31],file);assert.equal(migrations.at(-1),'20261217050000_shop_pending_resolution.sql');
for(const [i,l] of pinned.entries()){
 const [h,p]=l.split(/\s+/);assert.equal(p,'supabase/migrations/'+migrations[i]);
 assert.equal(createHash('sha256').update(readFileSync(join(dir,migrations[i]))).digest('hex'),h);
}
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(x=>x.includes(':')).map(x=>x.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const id=()=>randomUUID(), item='minimalist', chest='chest:rare';
const Q='select public.get_shop_quote($1,$2,$3) v', C='select public.checkout_shop_quote($1,$2,$3) v', R='select public.get_shop_checkout_receipt($1) v';
const rows=async(db,s,p=[]) => (await db.query(s,p)).rows;
const one=async(db,s,p=[]) => (await rows(db,s,p))[0];
const val=async(db,s,p=[]) => (await one(db,s,p))?.v;
const say=(t,c,m)=>t.diagnostic(JSON.stringify({case:c,...m}));
async function actor(f,key,role='authenticated'){
 const c=await f.connect();await c.query('set role '+role);
 if(key)await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:key,role})]);
 return c;
}
const quote=(a,u,k,p)=>val(a,Q,[k,p,u]), checkout=(a,u,q,r)=>val(a,C,[q.quoteId,r,u]), lookup=(a,r)=>val(a,R,[r]);
async function funds(f,u){await f.db.query("select public.wp_apply($1,60000,'admin','synthetic-quote-wallet')",[u]);}
async function available(f,k){
 if(k==='bundle')await f.db.query("update public.skins set active=(id='minimalist') where source='shop'; update public.shop_items set active=true where skin_id='minimalist'");
 if(k==='chest')await f.db.query("update public.skins set active=true where source='shop'; update public.shop_items i set active=true from public.skins s where s.id=i.skin_id and s.source='shop' and i.kind in ('skin_part','avatar','avatar_frame'); update public.shop_items set in_rotation=(id='chest:rare')");
}
const wallet=async(f,u)=>({
 balance:await val(f.db,'select balance v from public.wallets where user_id=$1',[u]),
 ledger:await rows(f.db,'select reason,delta,ref,balance_after from public.wpoint_ledger where user_id=$1 order by id',[u]),
 items:await rows(f.db,'select item_id,source from public.user_items where user_id=$1 order by item_id',[u]),
 skins:await rows(f.db,'select skin_id,source from public.user_skins where user_id=$1 order by skin_id',[u]),
 chestCount:await val(f.db,'select count(*)::int v from shop_receipts_private.chest_receipts where owner_id=$1',[u]),
 count:await val(f.db,'select count(*)::int v from shop_quote_private.checkouts where owner_id=$1',[u]),
});
function audit(x) {assert.equal(x.balance,x.ledger.reduce((n,r)=>n+r.delta,0));}
function committed(pre,post,accepted,ref,result) {
 assert.equal(result.status,'committed');assert.equal(result.receipt.requestId,ref);assert.equal(result.receipt.debit,accepted.price);
 assert.equal(post.count,pre.count+1);audit(post);
 const added=post.ledger.slice(pre.ledger.length);
 const purchase=added.filter(r=>r.reason==='purchase');
 assert.equal(purchase.length,1);assert.equal(purchase[0].delta,-accepted.price);
 const grants=post.items.map(x=>x.item_id).filter(x=>!pre.items.some(y=>y.item_id===x));
 assert.deepEqual([...grants].sort(),result.receipt.items.toSorted());
 if(accepted.kind==='chest')assert.equal(post.chestCount,pre.chestCount+1);
 else assert.deepEqual(result.receipt.items.toSorted(),[...accepted.items,...accepted.extras].sort());
}
async function ordinary(k,t){
 const f=await freshDatabase(t), u=f.a, a=await actor(f,u);
 await available(f,k);await funds(f,u);
 const p=k==='bundle'?item:k==='chest'?chest:(await val(a,'select public.get_shop() v')).singles.find(x=>x.kind!=='chest'&&!x.owned).id;
 const qq=await quote(a,u,k,p);assert.equal(qq.status,'quoted');
 assert.ok(Date.parse(qq.quote.expiresAt)-Date.parse(qq.serverNow)<=120000);
 return {f,u,a,p,q:qq.quote};
}
test('Q01 bundle price down and up need explicit re-confirmation',async t=>{
 const {f,u,a,p,q}=await ordinary('bundle',t);assert.equal(q.price,32000);assert.equal(q.discountBps,2000);
 await f.db.query("insert into public.user_items(user_id,item_id,source) values ($1,'minimalist:frame','admin')",[u]);
 let old=await wallet(f,u);
 const rejected=await checkout(a,u,q,id());assert.deepEqual(rejected,{status:'quote_changed'});assert.deepEqual(await wallet(f,u),old);
 const less=(await quote(a,u,'bundle',p)).quote;assert.equal(less.price,28800);
 assert.equal(less.items.includes('minimalist:frame'),false);
 await f.db.query("update public.shop_items set price_wp=price_wp+1000 where id='minimalist:board'");
 assert.deepEqual(await checkout(a,u,less,id()),{status:'quote_changed'});assert.deepEqual(await wallet(f,u),old);
 const higher=(await quote(a,u,'bundle',p)).quote;assert.ok(higher.price>less.price);
 assert.deepEqual(await wallet(f,u),old); // refreshing is not a purchase
 const req=id(),done=await checkout(a,u,higher,req);
 committed(old,await wallet(f,u),higher,req,done);
 say(t,'Q01',{first:q.price,lower:less.price,higher:higher.price,staleAttemptsNoWrites:2,committedExplicitReplacement:true});
});
test('Q02 identical amount but changed entitlement invalidates prior quote',async t=>{
 const {f,u,a,p,q}=await ordinary('bundle',t);assert.ok(q.extras.length>0);
 await f.db.query('update public.shop_items set active=false where id=$1',[q.extras[0]]);
 const next=(await quote(a,u,'bundle',p)).quote;assert.equal(next.price,q.price);assert.notDeepEqual(next.extras,q.extras);
 const old=await wallet(f,u);
 assert.deepEqual(await checkout(a,u,q,id()),{status:'quote_changed'});assert.deepEqual(await wallet(f,u),old);
 const req=id(),done=await checkout(a,u,next,req);committed(old,await wallet(f,u),next,req,done);
 say(t,'Q02',{samePrice:next.price,beforeExtras:q.extras.length,afterExtras:next.extras.length,staleNoWrites:true});
});
test('Q03 shelf removal, chest odds/refund term change, and DB wall clock expiry',async t=>{
 const {f,u,a,p,q}=await ordinary('chest',t);assert.equal(q.terms.chest,'rare');assert.ok(q.terms.pool.length>0);
 assert.equal(q.terms.odds.frame,0.69);assert.equal(q.terms.duplicateRefundBps,3500);assert.equal(q.terms.duplicateRefundWp,3500);
 const old=await wallet(f,u);
 // Fixture catalog policy changes model an authoritative update before checkout.
 await f.db.query("update public.shop_config set value=0.35001 where key='chest_duplicate_refund'");
 const changed=(await quote(a,u,'chest',p)).quote;
 assert.equal(changed.price,q.price);assert.notEqual(changed.terms.duplicateRefundRate,q.terms.duplicateRefundRate);
 assert.deepEqual(await checkout(a,u,q,id()),{status:'quote_changed'});
 await f.db.query("update public.shop_config set value=0.685 where key='chest_odds_frame'");
 assert.deepEqual(await checkout(a,u,changed,id()),{status:'quote_changed'});
 const visible=(await quote(a,u,'chest',p)).quote;
 await f.db.query('update public.shop_items set in_rotation=false where id=$1',[p]);
 assert.deepEqual(await checkout(a,u,visible,id()),{status:'quote_changed'});assert.deepEqual(await quote(a,u,'chest',p),{status:'unavailable'});
 await f.db.query('update public.shop_items set in_rotation=true where id=$1',[p]);
 const exp=(await quote(a,u,'chest',p)).quote;
 // A short fixture deadline isolates checking the actual DB clock in a pre-opened transaction.
 // No production TTL change, lock timing manipulation or fault injection.
 await f.db.query("update shop_quote_private.quotes set expires_at=clock_timestamp()+interval '150 ms' where quote_id=$1",[exp.quoteId]);
 await a.query('begin');
 try{
  const initial=await one(a,'select now() tx,clock_timestamp() wall');
  await wait(230);
  const after=await one(a,'select now() tx,clock_timestamp() wall');
  assert.equal(after.tx.getTime(),initial.tx.getTime());assert.ok(after.wall.getTime()-initial.wall.getTime()>=150);
  assert.deepEqual(await checkout(a,u,exp,id()),{status:'quote_expired'});
 } finally {await a.query('rollback');}
 assert.deepEqual(await wallet(f,u),old);
 say(t,'Q03',{shelfRejected:true,oddsChangedRejected:true,subBasisPointRefundChangeRejected:true,expiredWallClockDespiteEarlierTransactionClock:true,noWrites:true});
});
test('Q04 single-item legitimate two-tab same-intent, quote one-use, independent owner reads and private ACL',async t=>{
 const {f,u,a,q}=await ordinary('item',t), b=await actor(f,u), other=await actor(f,f.b);
 const old=await wallet(f,u), his=await wallet(f,f.b), key=id();
 await assert.rejects(checkout(other,u,q,key),{code:'42501'});
 assert.deepEqual(await checkout(other,f.b,q,key),{status:'unavailable'});
 assert.deepEqual(await lookup(other,key),{status:'unknown'});
 const [x,y]=await Promise.all([checkout(a,u,q,key),checkout(b,u,q,key)]);
 assert.deepEqual(x,y);committed(old,await wallet(f,u),q,key,x);
 const done=await wallet(f,u);
 assert.deepEqual(await lookup(a,key),x);assert.deepEqual(await lookup(other,key),{status:'unknown'});
 assert.deepEqual(await checkout(a,u,q,id()),{status:'unavailable'});
 assert.deepEqual(await wallet(f,f.b),his);assert.deepEqual(await wallet(f,u),done);
 assert.equal(await val(f.db,"select current_setting('server_version_num') v"),'170012');
 for(const role of ['anon','authenticated','service_role']){
  assert.equal(await val(f.db,"select has_schema_privilege($1,'shop_quote_private','USAGE') v",[role]),false);
  for(const table of ['quotes','checkouts'])for(const perm of ['SELECT','INSERT','UPDATE','DELETE'])
   assert.equal(await val(f.db,"select has_table_privilege($1,'shop_quote_private.' || $2,$3) v",[role,table,perm]),false);
  for(const rpc of ['get_shop_quote(text,text,uuid)','checkout_shop_quote(uuid,uuid,uuid)','get_shop_checkout_receipt(uuid)'])
   assert.equal(await val(f.db,"select has_function_privilege($1,$2,'EXECUTE') v",[role,'public.'+rpc]),role==='authenticated');
 }
 assert.equal(await val(f.db,"select count(*)::int v from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='shop_quote_private' and c.relrowsecurity"),2);
 for(const oldRPC of ['buy_bundle(text)','buy_shop_item(text)','open_chest(text,uuid)','open_chest_with_receipt(text,uuid,uuid)'])
  assert.equal(await val(f.db,"select has_function_privilege('authenticated',$1,'EXECUTE') v",['public.'+oldRPC]),true);
 say(t,'Q04',{twoOrdinarySameIntentCalls:true,oneDebit:true,oneReceipt:true,oneUsePerQuote:true,ownerBound:true,privateTablesNoGrants:true,oldCheckoutRoutesRemainUngated:true});
});
test('DB31 populated upgrade and replay expired historical quote without opening again',async t=>{
 const f=await freshDatabase(t,undefined,migrations.slice(0,31)), u=f.a, a=await actor(f,u);
 await funds(f,u);await available(f,'chest');
 const prior=id();
 const vintage=await val(a,'select public.open_chest_with_receipt($1,$2,$3) v',[chest,prior,u]);
 for (const later of migrations.slice(31)) await f.db.query(readFileSync(join(dir,later),'utf8'));
 const q=(await quote(a,u,'chest',chest)).quote;
 const current=id(),base=await wallet(f,u);
 const sealed=await checkout(a,u,q,current), after=await wallet(f,u);
 committed(base,after,q,current,sealed);
 await f.db.query("update shop_quote_private.quotes set expires_at=clock_timestamp()-interval '1 second' where quote_id=$1",[q.quoteId]);
 await f.db.query("update public.shop_items set in_rotation=false where id='chest:rare'");
 assert.deepEqual(await checkout(a,u,q,current),sealed);
 assert.deepEqual(await checkout(a,u,q,prior),vintage);
 assert.deepEqual(await lookup(a,current),sealed);
 assert.deepEqual(await lookup(a,prior),vintage);
 assert.deepEqual(await val(a,'select public.get_chest_receipt($1) v',[prior]),vintage);
 assert.deepEqual(await wallet(f,u),after);
 say(t,'H-Q-31/32',{sameIdOriginalDespiteExpiredQuoteAndShelf:true,unquotedDb31ReceiptStillReadable:true,oneQuotedDebit:true,noRepeatDebit:true});
});
test('Q04 normal purchase and ranked review for same wallet remain atomic',async t=>{
 const {f,u,a,q}=await ordinary('bundle',t), s=await actor(f,null,'service_role');
 const san='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
 await f.db.query('update public.profiles set rating=1200 where id=any($1)',[[u,f.b]]);
 const game=id(), req=id();
 assert.equal((await one(s,"select * from public.record_game_durable($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,'5+3')",[game,u,f.b,san])).game_id,game);
 const lease=await one(s,'select * from public.claim_engine_review()');assert.equal(lease.game_id,game);
 const pre=await wallet(f,u);assert.deepEqual(pre.ledger.filter(r=>r.reason==='game_result'),[]);
 const [bought,paid]=await Promise.all([checkout(a,u,q,req),val(s,'select public.complete_engine_review($1,$2,$3) v',[game,lease.lease_id,{status:'reviewed',positions:14,topMoveMatchRate:0.1,avgCpLoss:8,suspicious:false}])]);
 assert.equal(paid,true);
 const post=await wallet(f,u);
 committed(pre,post,q,req,bought);
 assert.equal(post.balance,60000-q.price+25);
 assert.deepEqual(post.ledger.filter(r=>r.reason==='game_result').map(r=>r.delta),[25]);
 assert.deepEqual((await wallet(f,f.b)).ledger.filter(r=>r.reason==='game_result').map(r=>r.delta),[25]);
 assert.equal((await one(f.db,'select settlement_status,moves from public.games where id=$1',[game])).settlement_status,'confirmed');
 assert.deepEqual(await checkout(a,u,q,req),bought);assert.deepEqual(await wallet(f,u),post);
 say(t,'Q04-ranked',{twoOrdinarySubmissions:true,dbOverlapNotMeasured:true,shopDebit:q.price,gameRewards:[25,25],wallet:post.balance,receiptRetryNoWrites:true});
});
