'use strict';
// All calls are normal product contracts on disposable synthetic data.
// DB29 never runs same-wallet purchases while settling a game.
const assert=require('node:assert/strict'),{test}=require('node:test'),{randomUUID}=require('node:crypto'),{readFileSync}=require('node:fs');
const arm=process.env.QA_WALLET_ARM;
assert.ok(['db29','db30'].includes(arm));
const {freshDatabase,migrations}=require('./'+arm+'/supabase/tests/gate01.cjs');
const before=arm==='db29', final='20261217020000_wallet_settlement_profile_lock.sql';
assert.equal(new Set(migrations.map(s=>s.slice(0,14))).size,before?29:30);
assert.equal(readFileSync('/proc/net/dev','utf8').split('\n').slice(2).filter(s=>s.includes(':')).map(s=>s.split(':')[0].trim()).join(','),'lo');
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const originalBody=readFileSync('db29/supabase/migrations/20261216181000_record_time_control_with_atomic_settlement.sql','utf8').split('create or replace function public.apply_match_settlement() returns trigger')[1].split('as $$')[1].split('$$;')[0];
const updatedBody=originalBody.replace('order by id for update;','order by id for no key update;');
const SAN='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const review={status:'reviewed',positions:14,topMoveMatchRate:0.1,avgCpLoss:8,suspicious:false};
const rows=async(db,s,a=[]) => (await db.query(s,a)).rows;
const one=async(db,s,a=[]) => (await rows(db,s,a))[0];
const val=async(db,s,a=[]) => (await one(db,s,a))?.v;
const say=(t,o)=>t.diagnostic(JSON.stringify({arm,...o}));
const auth=async(fx,role,id)=>{
 const c=await fx.connect();await c.query('set role '+role);
 if(id)await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,role})]);return c;
};
const shopLedger=(fx,u)=>rows(fx.db,"select reason,delta,ref from public.wpoint_ledger where user_id=$1 order by id",[u]);
const wallet=(fx,u)=>val(fx.db,'select balance v from public.wallets where user_id=$1',[u]);
const own=(fx,u)=>rows(fx.db,"select 'item' kind,item_id v from public.user_items where user_id=$1 union all select 'skin',skin_id from public.user_skins where user_id=$1 order by 1,2",[u]);
const funds=(fx,u)=>fx.db.query("select public.wp_apply($1,60000,'admin','qa-only-funding')",[u]);
const game=(fx,id)=>one(fx.db,'select * from public.games where id=$1',[id]);
const awards=(fx,id)=>rows(fx.db,"select delta,user_id from public.wpoint_ledger where reason='game_result' and ref=$1 order by user_id",[id]);
const accountCheck=async(fx)=>{for(const r of await rows(fx.db,'select w.balance,coalesce(sum(l.delta),0)::int ledger from public.wallets w left join public.wpoint_ledger l on l.user_id=w.user_id group by w.user_id,w.balance'))assert.equal(r.balance,r.ledger);};
const fp=(fx,name='apply_match_settlement')=>one(fx.db,"select p.oid,p.prosrc,p.proacl,pg_get_userbyid(p.proowner) owner,p.prosecdef,p.proconfig,pg_get_function_identity_arguments(p.oid) args,pg_get_triggerdef(t.oid) trg from pg_proc p join pg_namespace n on n.oid=p.pronamespace left join pg_trigger t on t.tgfoid=p.oid and t.tgname='apply_match_settlement' where n.nspname='public' and p.proname=$1",[name]);
async function acl(fx,useNew=!before){
 const active=await fp(fx);assert.equal(active.prosrc,useNew?updatedBody:originalBody);
 assert.equal(active.prosecdef,true);assert.equal(active.proconfig?.[0],'search_path=""');assert.match(active.trg,/BEFORE INSERT OR UPDATE OF engine_status, settlement_status/);
 assert.match((await fp(fx,'record_game')).prosrc,/order by id for update;/);
 assert.equal(await val(fx.db,"select current_setting('server_version_num') v"),'170012');
 const ns=new Map([['record_game',14],['record_game_durable',14],['claim_engine_review',0],['renew_engine_review',2],['defer_engine_review',2],['complete_engine_review',4]]);
 const r=await rows(fx.db,"select p.proname,p.pronargs::int n,has_function_privilege('anon',p.oid,'EXECUTE') anon,has_function_privilege('authenticated',p.oid,'EXECUTE') auth,has_function_privilege('service_role',p.oid,'EXECUTE') service,exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x where grantee=0 and privilege_type='EXECUTE') everyone from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=any($1)",[[...ns.keys()]]);
 assert.equal(r.length,6);
 for(const v of r)assert.deepEqual(v,{proname:v.proname,n:ns.get(v.proname),anon:false,auth:false,service:true,everyone:false});
 const tab=await rows(fx.db,"select c.relname,c.relrowsecurity,has_table_privilege('authenticated',c.oid,'INSERT') or has_table_privilege('authenticated',c.oid,'UPDATE') or has_table_privilege('authenticated',c.oid,'DELETE') writable from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname=any($1)",[['games','wallets','wpoint_ledger','user_items','user_skins']]);
 assert.equal(tab.length,5);for(const p of tab){assert.equal(p.relrowsecurity,true);assert.equal(p.writable,false);}
}
const record=(s,j)=>one(s,"select * from public.record_game_durable($1,$2,$3,$4,$5,$6,true,null,'not_configured',0,0,-1,false,$7)",[j.id,j.a,j.b,SAN.slice(0,j.n),j.w,j.w?'resign':'agreement',j.n===19?'10+0':'5+3']);
async function pending(fx,s,a,b,n=20,w=null){
 const j={id:randomUUID(),a,b,n,w};
 const rr=await record(s,j);assert.equal(rr.game_id,j.id);
 assert.equal(rr.white_before,rr.white_after);assert.equal(rr.black_before,rr.black_after);
 let st=await game(fx,j.id);assert.deepEqual(st.moves,SAN.slice(0,n));assert.equal(st.time_control,n===19?'10+0':'5+3');
 assert.equal(st.settlement_status,n===19?'ineligible':'pending');assert.deepEqual(await awards(fx,j.id),[]);
 if(n===20){const c=await one(s,'select * from public.claim_engine_review()');assert.equal(c.game_id,j.id);j.lease=c.lease_id;}
 return j;
}
const completeArgs=j=>[j.id,j.lease,review];
const completeSql='public.complete_engine_review($1,$2,$3)';
async function auditGame(fx,s,j){
 const st=await game(fx,j.id);
 assert.equal(st.settlement_status,'confirmed');assert.equal(st.engine_status,'reviewed');assert.deepEqual(st.moves,SAN.slice(0,j.n));
 assert.equal(await val(s,'select '+completeSql+' v',completeArgs(j)),false);assert.equal((await record(s,j)).game_id,j.id);
 assert.equal((await awards(fx,j.id)).length,2);return st;
}
async function market(fx,user,kind){
 const p=await auth(fx,'authenticated',user);
 if(kind==='chest'){
  // Synthetic shelf setup, same availability fixture as repository shop_v2 tests.
  await fx.db.query("update public.skins set active=true where source='shop'; update public.shop_items i set active=true from public.skins s where s.id=i.skin_id and s.source='shop' and i.kind in ('skin_part','avatar','avatar_frame')");
  await fx.db.query("update public.shop_items set in_rotation=(id='chest:rare')");
 }
 const shelf=await val(p,'select public.get_shop() v');
 const chosen=kind==='bundle'?shelf.bundles.find(x=>x.missing>0):shelf.singles.find(x=>kind==='chest'?x.id==='chest:rare':x.kind!=='chest'&&!x.owned);
 assert.ok(chosen);
 if(kind==='bundle')return {p,price:chosen.price,items:[...chosen.parts,...chosen.extras].map(x=>x.id),sql:'public.buy_bundle($1)',params:[chosen.skinId]};
 if(kind==='item')return {p,price:chosen.price,items:[chosen.id],sql:'public.buy_shop_item($1)',params:[chosen.id]};
 return {p,price:chosen.price,sql:'public.open_chest($1,$2)',params:[chosen.id,randomUUID()]};
}
const overlap=(a,b)=>a[0]<b[1]&&b[0]<a[1];
// Stamp only the SQL statement-body boundaries; no waits or forced ordering.
async function measure(db,sql,params){
 const c0=process.hrtime.bigint();
 const got=await one(db,'with begun as materialized (select clock_timestamp() start), op as materialized (select start,case when start is not null then ('+sql+') end v from begun) select v,(extract(epoch from start)*1000000)::bigint u0,(extract(epoch from clock_timestamp())*1000000)::bigint u1 from op',params);
 return {v:got.v,client:[c0,process.hrtime.bigint()],db:[BigInt(got.u0),BigInt(got.u1)]};
}
async function pair(t,id,first,second,parallel){
 if(!parallel)return [await first(),await second()];
 const got=await Promise.allSettled([first(),second()]);
 if(got.some(r=>r.status==='rejected')){
   say(t,{id,outcome:got.map(r=>r.status==='fulfilled'?'committed':r.reason.code??'error')});
   throw Error('Normal call did not succeed. No replay. Observe diagnostic only.');
 }
 const [x,y]=got.map(r=>r.value);say(t,{id,clientOverlap:overlap(x.client,y.client),dbStatementBodyOverlap:overlap(x.db,y.db)});
 return [x,y];
}

test('WP01 pinned PostgreSQL/roles and 19/20/review invariants',async t=>{
 const f=await freshDatabase(t),s=await auth(f,'service_role');
 await acl(f);
 const low=await pending(f,s,f.a,f.b,19), high=await pending(f,s,f.a,f.b);
 assert.equal((await game(f,low.id)).rated,false);assert.equal((await measure(s,completeSql,completeArgs(high))).v,true);
 await auditGame(f,s,high);assert.deepEqual(await awards(f,low.id),[]);
 await accountCheck(f);say(t,{id:'WP01',pg:'17.12/170012',roles:'six service-only and RLS',eligibility:'19/20'});
});

const cases=[['WP02','bundle','same',false],['WP03','item','same',false],['WP04','chest','same',false],
 ['WP05','bundle','different',true],['WP06','item','different',true],['WP07','chest','different',true]];
if(!before) cases.push(['WP08','bundle','same',true],['WP09','item','same',true],['WP10','chest','same',true]);
for(const [id,kind,relation,parallel] of cases)test(id+' legal '+kind+' with settlement: '+relation+' '+(parallel?'overlap submitted':'sequential'),async t=>{
 const f=await freshDatabase(t),s=await auth(f,'service_role');
 if(relation==='same'&&parallel)assert.ok(!before&&(await fp(f)).prosrc===updatedBody);
 const shopper=relation==='same'?f.a:f.c;
 await funds(f,shopper);
 const order=await market(f,shopper,kind),initial=await wallet(f,shopper),oldA=await wallet(f,f.a),oldB=await wallet(f,f.b),inv=await own(f,shopper);
 const j=await pending(f,s,f.a,f.b);
 const [buy,done]=await pair(t,id,()=>measure(order.p,order.sql,order.params),()=>measure(s,completeSql,completeArgs(j)),parallel);
 assert.equal(done.v,true);await auditGame(f,s,j);
 const pay=await awards(f,j.id),a=pay.find(x=>x.user_id===f.a)?.delta,b=pay.find(x=>x.user_id===f.b)?.delta;
 assert.deepEqual([a,b],[32,25]); // synthetic ratings 1500/1200, not Phase B fixture
 const result=await shopLedger(f,shopper),debits=result.filter(x=>x.reason==='purchase'),refunds=result.filter(x=>x.reason==='refund');
 assert.equal(debits.length,1);assert.equal(debits[0].delta,-order.price);
 const refund=refunds.reduce((n,x)=>n+x.delta,0);
 const inventory=await own(f,shopper);
 if(kind==='chest'){
  assert.equal(buy.v.refund,refund);assert.ok(buy.v.items.length||refund>0);
  for(const i of buy.v.items)assert.ok(inventory.some(x=>x.v===i));
  assert.ok(refunds.length<=1);
  await assert.rejects(order.p.query('select '+order.sql,order.params),{code:'P0005'});
  assert.deepEqual(await shopLedger(f,shopper),result);
 }else{
  assert.deepEqual(refunds,[]);for(const i of order.items)assert.ok(inventory.some(x=>x.v===i));assert.ok(inventory.length>inv.length);
 }
 assert.equal(await wallet(f,shopper),initial-order.price+refund+(relation==='same'?a:0));
 if(relation!=='same')assert.equal(await wallet(f,f.a),oldA+a);assert.equal(await wallet(f,f.b),oldB+b);
 assert.equal(await val(f.db,'select count(*)::int v from public.games'),1);
 await accountCheck(f);
 say(t,{id,kind,relation,purchaseDelta:-order.price,refund,rewards:[a,b],retainedRows:1,purchaseIntentCount:1});
});

test('WP11 two ordinary settlements, shared player opposite colors and changing Elo',async t=>{
 const f=await freshDatabase(t),s=await auth(f,'service_role'),s2=await auth(f,'service_role');
 const init=new Map((await rows(f.db,'select id,rating from public.profiles')).map(o=>[o.id,o.rating]));
 const a=await pending(f,s,f.a,f.b,20,'b'),b=await pending(f,s2,f.c,f.a,20,'b');
 const [x,y]=await pair(t,'WP11',()=>measure(s,completeSql,completeArgs(a)),()=>measure(s2,completeSql,completeArgs(b)),true);
 assert.ok(x.v&&y.v);
 const audit=[await auditGame(f,s,a),await auditGame(f,s2,b)].sort((x,y)=>Number(BigInt(x.settlement_version)-BigInt(y.settlement_version)));
 for(const g of audit){
  assert.equal(g.white_before,init.get(g.white_id));assert.equal(g.black_before,init.get(g.black_id));
  assert.notEqual(g.white_before,g.white_after);assert.notEqual(g.black_before,g.black_after);
  init.set(g.white_id,g.white_after);init.set(g.black_id,g.black_after);
 }
 for(const o of await rows(f.db,'select id,rating from public.profiles'))assert.equal(o.rating,init.get(o.id));
 await accountCheck(f);say(t,{id:'WP11',oppositeColors:true,changingElo:true,legalSerialOutcome:true,twoGames:true,totalGameAwardLedgerRows:4});
});

test('WP12 insufficient funds and uncommitted purchase rollback',async t=>{
 const f=await freshDatabase(t),m=await market(f,f.a,'bundle');
 const snap=async()=>[await wallet(f,f.a),await shopLedger(f,f.a),await own(f,f.a)];
 const low=await snap();await assert.rejects(m.p.query('select '+m.sql,m.params),{code:'P0001'});assert.deepEqual(await snap(),low);
 await funds(f,f.a);const funded=await snap();
 await m.p.query('begin');
 try{assert.equal(await val(m.p,'select '+m.sql+' v',m.params),funded[0]-m.price);assert.deepEqual(await snap(),funded);}
 finally{await m.p.query('rollback');}
 assert.deepEqual(await snap(),funded);await accountCheck(f);
 say(t,{id:'WP12',insufficientFunds:'P0001 no mutation',rollbackMutationRows:0});
});

if(!before)test('WP13 upgrade on populated DB and restore exact previous routine in QA',async t=>{
 const f=await freshDatabase(t,undefined,migrations.slice(0,29)),s=await auth(f,'service_role');
 const original=await fp(f);
 const j=await pending(f,s,f.a,f.b);
 await f.db.query(readFileSync('db30/supabase/migrations/'+final,'utf8'));await acl(f,true);
 assert.deepEqual(await fp(f),{...original,prosrc:updatedBody});
 assert.equal((await measure(s,completeSql,completeArgs(j))).v,true);await auditGame(f,s,j);
 const snap=async()=>[await game(f,j.id),await shopLedger(f,f.a),await shopLedger(f,f.b)];
 const settled=await snap();
 await f.db.query(readFileSync('rollback-trigger.qa.sql','utf8'));
 assert.deepEqual(await fp(f),original);await acl(f,false);
 assert.deepEqual(await snap(),settled);await accountCheck(f);
 say(t,{id:'WP13',originalFunctionRestored:true,aclOwnerTriggerAndPathIdentical:true,committedHistoryRetained:true});
});
