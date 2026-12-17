'use strict';
// Ordinary transaction tests on an isolated disposable database, synthetic Auth roles only.
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {randomUUID,createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {freshDatabase,migrations}=require('./db32/supabase/tests/gate01.cjs');
const file='20261217030000_shop_chest_receipts.sql', root=join(__dirname,'db32','supabase','migrations');
const pin=readFileSync(join(__dirname,'db30.sha256'),'utf8').trim().split('\n');
const [,sqlPath]=/\s+(\S+)$/.exec(pin.at(-1));
assert.equal(pin.length,30);assert.equal(migrations.length,32);assert.equal(migrations[30],file);assert.equal(migrations.at(-1),'20261217040000_shop_checkout_quotes.sql');
assert.ok(sqlPath.endsWith('20261217020000_wallet_settlement_profile_lock.sql'));
for(const [i,line] of pin.entries()){
 const [hash,path]=line.split(/\s+/);
 assert.equal(path,'supabase/migrations/'+migrations[i]);
 assert.equal(createHash('sha256').update(readFileSync(join(root,migrations[i]))).digest('hex'),hash);
}
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')).map(s=>s.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const OLD='select public.open_chest($1,$2) v', NEW='select public.open_chest_with_receipt($1,$2,$3) v', READ='select public.get_chest_receipt($1) v';
const CHEST='chest:rare';
const rows=async(db,q,a=[]) => (await db.query(q,a)).rows;
const first=async(db,q,a=[]) => (await rows(db,q,a))[0];
const val=async(db,q,a=[]) => (await first(db,q,a))?.v;
const starter=()=>randomUUID();
const note=(t,caseId,extra)=>t.diagnostic(JSON.stringify({case:caseId,...extra}));
async function auth(f,id){
 const c=await f.connect();await c.query('set role authenticated');
 await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,role:'authenticated'})]);
 return c;
}
async function shelf(f) {
 // Use only the same kind of catalog availability fixture as the published Shop tests.
 // No manipulation of the random outcome or refund percentage.
 await f.db.query("update public.skins set active=true where source='shop'; update public.shop_items i set active=true from public.skins s where s.id=i.skin_id and s.source='shop' and i.kind in ('skin_part','avatar','avatar_frame')");
 await f.db.query('update public.shop_items set in_rotation=(id=$1)',[CHEST]);
}
const funds=(f,id)=>f.db.query("select public.wp_apply($1,60000,'admin','qa-chest-funding')",[id]);
const get=(actor,id)=>val(actor,READ,[id]);
const open=(actor,user,id,chest=CHEST)=>val(actor,NEW,[chest,id,user]);
const old=(actor,id)=>val(actor,OLD,[CHEST,id]);
async function snap(db,owner,includeReceipts=true) {
 return {
  balance:await val(db,'select balance v from public.wallets where user_id=$1',[owner]),
  ledger:await rows(db,'select reason,delta,ref,balance_after from public.wpoint_ledger where user_id=$1 order by id',[owner]),
  items:await rows(db,'select item_id,source from public.user_items where user_id=$1 order by item_id',[owner]),
  skins:await rows(db,'select skin_id,source from public.user_skins where user_id=$1 order by skin_id',[owner]),
  receipts:includeReceipts?await rows(db,'select * from shop_receipts_private.chest_receipts where owner_id=$1 order by request_id',[owner]):[],
 };
}
const catalog=(db)=>first(db,"select p.oid,p.proowner,p.proacl,p.prosecdef,p.proconfig,pg_get_function_identity_arguments(p.oid) args from pg_proc p where p.oid='public.open_chest(text,uuid)'::regprocedure");
async function verify(f) {
 assert.equal(await val(f.db,"select current_setting('server_version_num') v"),'170012');
 for(const x of ['fsync','full_page_writes','synchronous_commit']) assert.equal(await val(f.db,'select current_setting($1) v',[x]),'on');
 const defs=await rows(f.db,"select p.oid::regprocedure::text signature,p.prosrc,p.prosecdef,has_function_privilege('authenticated',p.oid,'execute') ak,has_function_privilege('anon',p.oid,'execute') nk,has_function_privilege('service_role',p.oid,'execute') sk,exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee=0 and a.privilege_type='EXECUTE') pk from pg_proc p where p.oid::regprocedure::text=any($1)",[['open_chest(text,uuid)','open_chest_with_receipt(text,uuid,uuid)','get_chest_receipt(uuid)','shop_receipts_private.open_chest_draw(text,uuid)','shop_receipts_private.open_and_capture(text,uuid)','shop_receipts_private.find_chest_receipt(uuid)']]);
 assert.equal(defs.length,6);
 for(const r of defs){
  const priv=r.signature.startsWith('shop_receipts_private.');
  assert.equal(r.ak,!priv);assert.deepEqual([r.nk,r.sk,r.pk],[false,false,false]);
  if(!priv)assert.equal(r.prosecdef,true);
 }
 const original=readFileSync(join(root,'20261217010000_shop_v2_prices_chests.sql'),'utf8').split('create function public.open_chest(p_chest_id text, p_request_id uuid)')[1].split('as $$')[1].split('$$;')[0];
 assert.equal(defs.find(r=>r.signature==='shop_receipts_private.open_chest_draw(text,uuid)').prosrc,original);
 assert.equal(await val(f.db,"select relrowsecurity v from pg_class where oid='shop_receipts_private.chest_receipts'::regclass"),true);
 for(const role of ['anon','authenticated','service_role']){
  assert.equal(await val(f.db,"select has_schema_privilege($1,'shop_receipts_private','USAGE') v",[role]),false);
  for(const perm of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE'])assert.equal(await val(f.db,"select has_table_privilege($1,'shop_receipts_private.chest_receipts',$2) v",[role,perm]),false);
 }
 const settlement=await val(f.db,"select prosrc v from pg_proc where oid='public.apply_match_settlement()'::regprocedure");
 assert.match(settlement,/order by id for no key update;/);
}
function assertEconomy(now) {
 assert.equal(now.balance,now.ledger.reduce((n,l)=>n+l.delta,0));
}
function assertOutcome(now,request,out,base){
 const rec=out.receipt;
 assert.equal(out.status,'committed');
 assert.equal(rec.requestId,request);assert.equal(rec.chestId,CHEST);assert.equal(rec.chest,'rare');
 assert.ok(rec.skinId);assert.ok(['set','frame','board','pieces'].includes(rec.prize));
 assert.ok(Array.isArray(rec.items));assert.equal(rec.debit,10000);
 const changed=now.ledger.slice(base.ledger.length);
 const charge=changed.filter(x=>x.reason==='purchase'),refund=changed.filter(x=>x.reason==='refund');
 assert.equal(charge.length,1);assert.equal(charge[0].delta,-rec.debit);
 assert.equal(charge[0].ref,'chest:rare:'+request);
 assert.equal(refund.length,rec.refund>0?1:0);
 if(refund.length){assert.equal(refund[0].ref,charge[0].ref);assert.equal(refund[0].delta,rec.refund);}
 assert.equal(rec.balanceAfter,base.balance-rec.debit+rec.refund);assert.equal(now.balance,rec.balanceAfter);
 const newItems=now.items.filter(x=>!base.items.some(y=>x.item_id===y.item_id)).map(x=>x.item_id).sort();
 assert.deepEqual(newItems,rec.items.toSorted());
 assert.equal(now.receipts.length,base.receipts.length+1);
 assertEconomy(now);
}
async function seedDuplicate(f,user){
 // Administrative insert of synthetic pre-existing full skins; no odds changes.
 await f.db.query("insert into public.user_skins(user_id,skin_id,source) select $1,id,'admin' from public.shop_skin_pool('rare') as pool(id) on conflict do nothing",[user]);
 assert.ok((await snap(f.db,user)).skins.length>0);
}

test('H01–H03 fresh and duplicate: exact committed outcome through a new owner session',async t=>{
 const f=await freshDatabase(t);await verify(f);await shelf(f);
 const a=f.a,b=f.b;await Promise.all([funds(f,a),funds(f,b)]);await seedDuplicate(f,b);
 for(const [owner,wantDuplicate] of [[a,false],[b,true]]){
  const req=starter(),actor=await auth(f,owner),before=await snap(f.db,owner);
  assert.deepEqual(await get(actor,req),{status:'unknown'});
  const written=await open(actor,owner,req);
  // The next session reads independently: the read is not a repeated purchase.
  const reload=await auth(f,owner),seen=await get(reload,req),after=await snap(f.db,owner);
  assert.deepEqual(seen,written);assertOutcome(after,req,seen,before);
  assert.equal(seen.receipt.refund,wantDuplicate?3500:0);
  assert.equal(seen.receipt.items.length===0,wantDuplicate);
  const other=await auth(f,owner===a?b:a);
  assert.deepEqual(await get(other,req),{status:'unknown'});
  assert.deepEqual(await snap(f.db,owner),after);
  note(t,wantDuplicate?'H02-SQL':'H01/H03-SQL',{debit:seen.receipt.debit,refund:seen.receipt.refund,grants:seen.receipt.items.length,reloadedExact:true,receiptCount:after.receipts.length});
 }
});
test('H04 ordinary QA rollback: isolated owner lookup remains unknown',async t=>{
 const f=await freshDatabase(t);const a=f.a;await shelf(f);await funds(f,a);
 const id=starter(),tx=await auth(f,a),other=await auth(f,a),before=await snap(f.db,a);
 await tx.query('begin');
 try{
  const staged=await open(tx,a,id);assert.equal(staged.status,'committed');
  assert.deepEqual(await get(tx,id),staged);
  assert.deepEqual(await get(other,id),{status:'unknown'});
  assert.deepEqual(await snap(f.db,a),before);
 } finally{await tx.query('rollback');}
 assert.deepEqual(await get(other,id),{status:'unknown'});
 assert.deepEqual(await snap(f.db,a),before);
 note(t,'H04-SQL',{unknownInIndependentSession:true,receiptRowsAfterRollback:0,partialSpend:false,partialGrant:false});
});
test('H05 two legitimate tabs, shelf change, expected account assertion, exact intent binding',async t=>{
 const f=await freshDatabase(t);const a=f.a,b=f.b;await shelf(f);await funds(f,a);
 const id=starter(),left=await auth(f,a),right=await auth(f,a),different=await auth(f,b);
 const before=await snap(f.db,a),otherBefore=await snap(f.db,b);
 const [x,y]=await Promise.all([open(left,a,id),open(right,a,id)]);
 assert.deepEqual(x,y);const after=await snap(f.db,a);assertOutcome(after,id,x,before);
 // Owner expectation may become stale if a user switches accounts before dispatch.
 await assert.rejects(open(different,a,id),{code:'42501'});
 assert.deepEqual(await snap(f.db,b),otherBefore);
 assert.deepEqual(await get(different,id),{status:'unknown'});
 // Same UUID remains available to the other independent owner if they genuinely choose it.
 // No other user is charged by a lookup or obsolete account context.
 await f.db.query('update public.shop_items set in_rotation=false where id=$1',[CHEST]);
 assert.deepEqual(await open(right,a,id),x);
 await assert.rejects(open(right,a,id,'chest:epic'),{code:'22023'});
 assert.deepEqual(await get(right,id),x);
 assert.deepEqual(await snap(f.db,a),after);
 note(t,'H05-SQL',{simultaneousNormalCalls:2,oneCommittedPurchase:true,sameReceiptAfterShelfChange:true,otherOwnerUnknown:true,staleAccountNoWrite:true,differentSkuNoWrite:true});
});
test('H05 cross-version normal same-ID submissions still have one draw',async t=>{
 const f=await freshDatabase(t);const a=f.a;await shelf(f);await funds(f,a);
 const id=starter(),v1=await auth(f,a),v2=await auth(f,a),before=await snap(f.db,a);
 const [result,legacy]=await Promise.allSettled([open(v2,a,id),old(v1,id)]);
 assert.equal(result.status,'fulfilled');
 if(legacy.status==='rejected') assert.equal(legacy.reason.code,'P0005');
 else {
  assert.equal(legacy.value.balance,result.value.receipt.balanceAfter);
  assert.deepEqual(legacy.value.items,result.value.receipt.items);
  for(const key of ['chest','skinId','prize','refund']) assert.equal(legacy.value[key],result.value.receipt[key]);
 }
 const after=await snap(f.db,a);assertOutcome(after,id,result.value,before);
 assert.deepEqual(await get(v1,id),result.value);
 await assert.rejects(old(v1,id),{code:'P0005'});
 assert.deepEqual(await snap(f.db,a),after);
 note(t,'H05-MIXED',{oneDebit:true,oneReceipt:true,legacySubmission:legacy.status==='fulfilled'?'legacy success shape':'P0005 duplicate'});
});
test('H06 explicit second intention and restart: historical balance is not a current balance',async t=>{
 const f=await freshDatabase(t);const a=f.a;await shelf(f);await funds(f,a);
 const oldID=starter(),secondID=starter();
 const session=await auth(f,a),before=await snap(f.db,a);
 const firstOpen=await open(session,a,oldID),afterFirst=await snap(f.db,a);
 assertOutcome(afterFirst,oldID,firstOpen,before);
 await f.db.query("select public.wp_apply($1,25,'admin','qa-separate-wallet-credit')",[a]);
 const credited=await snap(f.db,a);
 assert.equal(credited.balance,firstOpen.receipt.balanceAfter+25);
 assert.deepEqual(await get(session,oldID),firstOpen);
 const second=await open(session,a,secondID), after=await snap(f.db,a);
 assertOutcome(after,secondID,second,credited);
 const restart=await f.restart(),newSession=await auth(f,a);
 assert.deepEqual(await get(newSession,oldID),firstOpen);assert.deepEqual(await get(newSession,secondID),second);
 assert.deepEqual(await snap(restart,a),after);
 note(t,'H06-SQL',{distinctUserIntentIds:2,debits:2,receipts:2,laterWalletCredit:25,sameOriginalOutcomeAfterRestart:true});
});
test('DB30 populated upgrade: legacy ledger-only projection; old writer API preserved on DB31',async t=>{
 const f=await freshDatabase(t,undefined,migrations.slice(0,30));const a=f.a;
 await shelf(f);await funds(f,a);
 const actor=await auth(f,a),id=starter(),before=await catalog(f.db);
 const realOldReply=await old(actor,id);
 const oldRows=await snap(f.db,a,false);
 assert.equal(oldRows.ledger.filter(x=>x.reason==='purchase').length,1);
 await f.db.query(readFileSync(join(root,file),'utf8'));
 await f.db.query(readFileSync(join(root,migrations.at(-1)),'utf8'));
 await verify(f);
 const afterCatalog=await catalog(f.db);
 assert.deepEqual(afterCatalog,before,'public legacy entry OID, owner, ACL, argument names and security settings are stable');
 assert.deepEqual(await snap(f.db,a),oldRows);
 const expected={status:'legacy',requestId:id,debit:10000,refund:realOldReply.refund};
 assert.deepEqual(await get(actor,id),expected);
 assert.deepEqual(await open(actor,a,id),expected);
 assert.deepEqual(await snap(f.db,a),oldRows);
 const newID=starter(),reply=await old(actor,newID),looked=await get(actor,newID),after=await snap(f.db,a);
 assert.equal(reply.balance,looked.receipt.balanceAfter);assert.deepEqual(reply.items,looked.receipt.items);
 for(const key of ['chest','skinId','prize','refund'])assert.equal(reply[key],looked.receipt[key]);
 assertOutcome(after,newID,looked,oldRows);
 assert.deepEqual(await open(actor,a,newID),looked);
 await assert.rejects(old(actor,newID),{code:'P0005'});
 assert.deepEqual(await snap(f.db,a),after);
 note(t,'H05-LEGACY',{db30BeforeUpgrade:'ledger only',db31LegacyLookupHasNoPrize:true,legacyReadAndV2ReuseNoWrites:true,newOldApiIntentCapturesReceipt:true,legacyOidOwnerAndAclStable:true});
});

test('rollback boundary in QA: pause both writer routes without losing owned receipts',async t=>{
 const f=await freshDatabase(t);const a=f.a,b=f.b;await shelf(f);await funds(f,a);
 const user=await auth(f,a),other=await auth(f,b),id=starter();
 const original=await open(user,a,id),snapshot=await snap(f.db,a);
 await f.db.query("revoke execute on function public.open_chest(text,uuid) from authenticated; revoke execute on function public.open_chest_with_receipt(text,uuid,uuid) from authenticated");
 assert.deepEqual(await get(user,id),original);
 assert.deepEqual(await get(other,id),{status:'unknown'});
 assert.equal(await val(f.db,"select has_function_privilege('authenticated','public.open_chest(text,uuid)','EXECUTE') v"),false);
 assert.equal(await val(f.db,"select has_function_privilege('authenticated','public.open_chest_with_receipt(text,uuid,uuid)','EXECUTE') v"),false);
 assert.deepEqual(await snap(f.db,a),snapshot);
 // Return only the disposable QA fixture to its original permissions.
 await f.db.query("grant execute on function public.open_chest(text,uuid) to authenticated; grant execute on function public.open_chest_with_receipt(text,uuid,uuid) to authenticated");
 assert.deepEqual(await get(user,id),original);
 assert.deepEqual(await snap(f.db,a),snapshot);
 note(t,'H05-QA-WRITE-PAUSE',{bothWriterEntryPointsPaused:true,receiptStillReadableByOwner:true,otherOwnerUnknown:true,noDataReversal:true});
});
