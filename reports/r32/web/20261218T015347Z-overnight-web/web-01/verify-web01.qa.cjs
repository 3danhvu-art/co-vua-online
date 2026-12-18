'use strict';
// Ordinary DB34 consistency, genuine populated synthetic lineage; no target inference.
const {test}=require('node:test');
const {
 assert,migrations,read,freshDatabase,id,rows,val,rpc,actor,storeGame,claim,settle,game,fund,policy,quote,buy,resolve,
 lookup,oldChest,oldBuy,cancelled,unknown,diag,assertRuntime,economy,shelf,verifyGameOwner,
}=require('./db.qa.cjs');
const stages=[34,27,29,30,33];
const eq=(e)=>[e.balance,e.elo,e.ledger.length,e.items.length,e.skins.length,e.chest.length,e.checkout.length,e.cancels.length];
const retired={status:'quote_changed',reason:'purchase_mode_changed'};
const currentGame=(c,id)=>verifyGameOwner(c,id.g,id.a,id.b,id.time,id.done);
const shape=(w,b)=>Math.round(32*(0.5-1/(1+10**((b-w)/400))));
const ownerWallet=(c,u)=>val(c,'select count(*)::int v from public.wallets where user_id=$1',[u]);
async function checkoutHistory(f,n,a,svc){
 if(n===27){
  // The dated DB27 seed deliberately lists Sakura inactive. Preserve that
  // original rejection as a negative control; then buy a genuinely active
  // historical SKU without changing catalogue state.
  await assert.rejects(rpc(a,'buy_skin',['sakura-blossom']),{code:'P0002'});
  const pay=await rpc(a,'buy_skin',['horrorfic-chess']);
  assert.equal(typeof pay,'number');return {kind:'pre_shop_skin'};
 }
 if(n===29||n===30){
  await shelf(f.db,'chest');const key=id();const data=await oldChest(a,key);
  assert.equal(typeof data.balance,'number');return {kind:'legacy_chest',key,refund:data.refund};
 }
 await shelf(f.db,'bundle');
 if(n===34){
  assert.equal((await rpc(a,'get_shop_purchase_mode')).mode,'paused');
  await policy(svc,'quoted_only');
 }
 const result=await quote(a,f.a,'bundle','minimalist');
 assert.equal(result.status,'quoted');assert.equal(result.quote.price,32000);
 const key=result.quote.quoteId;
 const receipt=n===34?await buy(a,f.a,key,key):await oldBuy(a,f.a,key,key);
 assert.equal(receipt.status,'committed');assert.equal(receipt.receipt.requestId,key);
 const voidKey=id();assert.deepEqual(await resolve(a,f.a,voidKey),cancelled(voidKey));
 const unused=await quote(a,f.a,'item','avatar:minimal-king');
 // The avatar is already owned after buying the bundle. Prepare the historical
 // live unused offer on the other fixture account, no purchase is submitted.
 assert.notEqual(unused.status,'quoted');
 await shelf(f.db,'item');
 const outsider=await actor(f,f.b);
 const unspent=await quote(outsider,f.b,'item','avatar:minimal-king');
 assert.equal(unspent.status,'quoted');
 return {kind:'purchased_and_cancelled',key,receipt,voidKey,unused:unspent.quote};
}
async function checkRetention(f,n,e,older,before){
 const after=await economy(f.db,f.a);
 const possible=(n===27)?await rows(f.db,
  "select i.id item_id,'bundle'::text source from public.shop_items i where i.skin_id='horrorfic-chess' and i.kind in ('avatar','avatar_frame') order by i.id"):before.items;
 if(n===27){
  assert.deepEqual(possible,[{item_id:'avatar:horrorfic-king',source:'bundle'},{item_id:'frame:horrorfic',source:'bundle'}]);
  assert.deepEqual(after.items,possible);
  assert.ok(after.skins.some(s=>s.skin_id==='horrorfic-chess'));
 }
 assert.deepEqual(after,{...before,items:possible});
 const b=await actor(f,f.b);
 if(older.kind==='legacy_chest'){
  const legacy={status:'legacy',requestId:older.key,debit:5000,refund:older.refund};
  assert.deepEqual(await lookup(e,older.key),legacy);
  assert.deepEqual(await rpc(e,'get_chest_receipt',[older.key]),legacy);
  assert.deepEqual(await lookup(b,older.key),unknown);
 }
 if(older.kind==='purchased_and_cancelled'){
  assert.deepEqual(await lookup(e,older.key),older.receipt);
  assert.deepEqual(await lookup(e,older.voidKey),cancelled(older.voidKey));
  assert.deepEqual(await lookup(b,older.key),unknown);
  assert.deepEqual(await lookup(b,older.voidKey),unknown);
  if(n===33){
   assert.equal((await rpc(e,'get_shop_purchase_mode')).mode,'paused');
   assert.ok(Date.parse(older.unused.expiresAt)>Date.now());
   const pre=await economy(f.db,f.b);
   assert.deepEqual(await buy(b,f.b,older.unused.quoteId,id()),{status:'shop_paused'});
   await policy(await actor(f,null,'service_role'),'quoted_only');
   assert.deepEqual(await buy(b,f.b,older.unused.quoteId,id()),retired);
   assert.deepEqual(await economy(f.db,f.b),pre);
  }
 }
 return after;
}
for(const n of stages)test(n===34?'W01-CLEAN DB34':'W01-UPGRADE DB'+n+' → DB34',async t=>{
 const f=await freshDatabase(t,undefined,migrations.slice(0,n));
 await assertRuntime(f.db);const a=await actor(f,f.a),service=await actor(f,null,'service_role');
 await fund(service,f.a,60000);
 await f.db.query('update public.profiles set rating=case id when $1 then 2300 when $2 then 900 else 1400 end where id in ($1,$2,$3)',[f.a,f.b,f.c]);
 const older=await checkoutHistory(f,n,a,service);
 const first={g:id(),a:f.a,b:f.b,time:'5+3',done:true},second={g:id(),a:f.a,b:f.c,time:'10+0',done:false};
 assert.equal((await storeGame(service,first.g,first.a,first.b,first.time)).game_id,first.g);
 await currentGame(f.db,{...first,done:false});
 const job=await claim(service);assert.equal(job.game_id,first.g);
 assert.equal(await settle(service,first.g,job.lease_id),true);
 const priorFirst=await currentGame(f.db,first);
 const d0=shape(2300,900);
 assert.notEqual(d0,0);
 assert.deepEqual([priorFirst.white_before,priorFirst.black_before,priorFirst.white_after,priorFirst.black_after],[2300,900,2300+d0,900-d0]);
 assert.equal((await storeGame(service,second.g,second.a,second.b,second.time)).game_id,second.g);
 const priorSecond=await currentGame(f.db,second);
 const preA=await economy(f.db,f.a,n),preB=await economy(f.db,f.b,n),preC=await economy(f.db,f.c,n);
 assert.equal(preA.ledger.filter(x=>x.reason==='game_result').length,1);
 assert.ok(preA.ledger.some(x=>x.reason==='game_result'&&x.ref===first.g));
 assert.ok(preB.ledger.some(x=>x.reason==='game_result'&&x.ref===first.g));
 assert.equal(preC.ledger.filter(x=>x.reason==='game_result').length,0);
 for(let i=n+1;i<=34;i++)await f.db.query(read(i).toString());
 const observer=await f.connect();
 assert.deepEqual(await currentGame(observer,first),priorFirst);
 assert.deepEqual(await currentGame(observer,second),priorSecond);
 const stableA=await checkRetention(f,n,a,older,preA);
 assert.deepEqual(await economy(observer,f.b),preB);
 const stableC=n===27?{...preC,items:[
  {item_id:'avatar:sakura-king',source:'bundle'},{item_id:'frame:sakura',source:'bundle'},
 ]}:preC;
 assert.deepEqual(await economy(observer,f.c),stableC);
 const readerB=await actor(f,f.b);assert.deepEqual(await currentGame(readerB,first),priorFirst);assert.equal(await game(readerB,second.g),undefined);
 if(n!==33&&n!==34)assert.equal((await rpc(a,'get_shop_purchase_mode')).mode,'paused');
 const job2=await claim(service);assert.equal(job2.game_id,second.g);
 assert.equal(await settle(service,second.g,job2.lease_id),true);
 const secondFinal=await currentGame(observer,{...second,done:true});
 const d1=shape(priorFirst.white_after,1400);
 assert.notEqual(d1,0);
 assert.deepEqual([secondFinal.white_before,secondFinal.black_before,secondFinal.white_after,secondFinal.black_after],
  [priorFirst.white_after,1400,priorFirst.white_after+d1,1400-d1]);
 const finalA=await economy(observer,f.a),finalB=await economy(observer,f.b),finalC=await economy(observer,f.c);
 for(const [uid,after,before] of [[f.a,finalA,stableA],[f.c,finalC,stableC]]){
  const delta=after.ledger.slice(before.ledger.length);
  const expected=await rpc(service,'wp_game_result',['draw',before.elo]);
  assert.deepEqual(delta.map(x=>[x.reason,x.ref,x.delta]),[['game_result',second.g,expected]]);
  assert.equal(after.balance,before.balance+expected);
  assert.deepEqual({...after,balance:before.balance,ledger:before.ledger,elo:before.elo},before);
 }
 assert.deepEqual(finalB,preB);assert.equal(await val(observer,'select count(*)::int v from public.games'),2);
 assert.equal(await settle(service,second.g,job2.lease_id),false);
 assert.equal((await storeGame(service,first.g,first.a,first.b,first.time)).game_id,first.g);
 assert.deepEqual(await currentGame(observer,first),priorFirst);
 assert.deepEqual(await economy(observer,f.a),finalA);
 diag(t,{case:n===34?'CLEAN-34':'UPGRADE-'+n+'-34',priorShop:older.kind,priorPaidReplayExact:true,pendingReplayExactThenSettledOnce:true,
  states:[eq(stableA),eq(finalA),eq(finalB),eq(finalC)],stateFields:['wallet','Elo','ledgerCount','items','skins','chestReceipts','checkoutReceipts','cancels'],
  eloDeltas:[d0,d1],replayPlies:[20,20],clocks:['5+3','10+0'],wrongOwnerReadScoped:true,
  historicalQuoteRetired:n===33,exactLegacyCosmeticsBackfilled:n===27?[2,2]:[],migrationsAdded:34-n});
});
test('W01-ROLES native execution ACL, RLS in role-scoped sessions, direct privilege inventories',async t=>{
 const f=await freshDatabase(t);await assertRuntime(f.db);
 const a=await actor(f,f.a),b=await actor(f,f.b),anon=await actor(f,null,'anon'),service=await actor(f,null,'service_role');
 await fund(service,f.a,60000);await shelf(f.db,'bundle');await policy(service,'quoted_only');
 const q=await quote(a,f.a,'bundle','minimalist');assert.equal(q.status,'quoted');
 const req=q.quote.quoteId;const out=await buy(a,f.a,req,req);assert.equal(out.status,'committed');
 const g=id();await storeGame(service,g,f.a,f.c);assert.equal(await game(b,g),undefined);assert.equal((await game(a,g)).id,g);
 assert.equal(await ownerWallet(a,f.a),1);assert.equal(await ownerWallet(b,f.a),0);
 assert.ok(await val(a,'select count(*)::int v from public.wpoint_ledger where user_id=$1',[f.a])>=2);
 assert.equal(await val(b,'select count(*)::int v from public.wpoint_ledger where user_id=$1',[f.a]),0);
 assert.equal(await val(a,'select count(*)::int v from public.user_items where user_id=$1',[f.a]),6);
 assert.equal(await val(b,'select count(*)::int v from public.user_items where user_id=$1',[f.a]),0);
 assert.deepEqual(await lookup(a,req),out);assert.deepEqual(await lookup(b,req),unknown);
 await assert.rejects(policy(a,'paused'),{code:'42501'});
 await assert.rejects(lookup(anon,req),{code:'42501'});
 const roles=['anon','authenticated','service_role'];
 const privateTables=['shop_receipts_private.chest_receipts','shop_quote_private.quotes','shop_quote_private.checkouts',
  'shop_pending_private.cancelled_intents','shop_admission_private.policy'];
 const publicTables=['public.profiles','public.wallets','public.wpoint_ledger','public.user_items','public.user_skins','public.games'];
 const tables=[...publicTables,...privateTables], table={};
 for(const rel of tables){
  const rls=await val(f.db,'select relrowsecurity v from pg_class where oid=$1::regclass',[rel]);assert.equal(rls,true);
  const info={rls,roles:{}};
  for(const role of roles){
   const bits=[];
   for(const action of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']){
    if(await val(f.db,'select has_table_privilege($1,$2,$3) v',[role,rel,action]))bits.push(action);
   }
   const cols=await rows(f.db,`select attname as field,has_column_privilege($1,$2,attname,'INSERT') i,
     has_column_privilege($1,$2,attname,'UPDATE') u from pg_attribute
     where attrelid=$2::regclass and attnum>0 and not attisdropped order by attnum`,[role,rel]);
   info.roles[role]={table:bits,insertColumns:cols.filter(x=>x.i).map(x=>x.field),updateColumns:cols.filter(x=>x.u).map(x=>x.field)};
   if(privateTables.includes(rel)){
    assert.deepEqual(info.roles[role],{table:[],insertColumns:[],updateColumns:[]});
    assert.equal(await val(f.db,"select has_schema_privilege($1,$2,'USAGE') v",[role,rel.split('.')[0]]),false);
   }
   if(role!=='service_role'){
    assert.ok(!bits.some(x=>['INSERT','UPDATE','DELETE','TRUNCATE'].includes(x)));
    assert.deepEqual(info.roles[role].insertColumns,[]);
    if(rel==='public.profiles')assert.ok(!info.roles[role].updateColumns.includes('rating'));
    else assert.deepEqual(info.roles[role].updateColumns,[]);
   }
  }
  table[rel]=info;
 }
 const functions=[
  ['checkout_shop_quote_v2(uuid,uuid,uuid)','authenticated'],['get_shop_quote(text,text,uuid)','authenticated'],
  ['resolve_shop_pending(uuid,uuid)','authenticated'],['get_shop_checkout_receipt(uuid)','authenticated'],
  ['get_chest_receipt(uuid)','authenticated'],['get_shop_purchase_mode()','authenticated'],['set_shop_purchase_mode(text)','service_role'],
  ['record_game_durable(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean,text)','service_role'],
  ['claim_engine_review()','service_role'],['complete_engine_review(uuid,uuid,jsonb,integer)','service_role'],
  ['checkout_shop_quote(uuid,uuid,uuid)','authenticated'],['open_chest(text,uuid)','authenticated'],['open_chest_with_receipt(text,uuid,uuid)','authenticated'],
  ['buy_bundle(text)','authenticated'],['buy_shop_item(text)','authenticated'],['buy_skin(text)','authenticated'],
 ];
 const acl={};
 for(const [fcn,expect] of functions){
  acl[fcn]=[];
  for(const role of roles){
   const allowed=await val(f.db,"select has_function_privilege($1,$2,'EXECUTE') v",[role,'public.'+fcn]);
   if(allowed)acl[fcn].push(role);
   assert.equal(allowed,role===expect);
  }
  assert.equal(await val(f.db,`select exists(select 1 from pg_proc p,
   lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
   where p.oid=$1::regprocedure and a.grantee=0 and a.privilege_type='EXECUTE') v`,['public.'+fcn]),false);
 }
 assert.equal(await val(f.db,"select count(*)::int v from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='record_game'"),1);
 assert.equal(await val(f.db,"select has_function_privilege('authenticated','shop_admission_private.checkout_admitted(uuid,uuid,uuid)','EXECUTE') v"),false);
 for(const call of [()=>rpc(a,'buy_bundle',['minimalist']),()=>rpc(a,'buy_shop_item',['avatar:minimal-king'])])
  await assert.rejects(call(),{code:'P0B30'});
 assert.deepEqual(await rpc(a,'checkout_shop_quote',[req,id(),f.a]),{status:'shop_update_required'});
 diag(t,{case:'ACL-RLS',roles,table,functions:acl,readIsolation:['own game','own wallet','own ledger','own inventory','own receipt','other denied'],
  guardBehavior:'legacy grant does not imply new debit; service-only setter',canonicalRecordSignatures:1});
});
