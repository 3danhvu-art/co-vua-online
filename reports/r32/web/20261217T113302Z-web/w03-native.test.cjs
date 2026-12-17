'use strict';
const assert = require('node:assert/strict');
const {test}=require('node:test');
const {randomUUID}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {freshDatabase,migrations}=require('./combined/supabase/tests/gate01.cjs');
const shopNames=['20261217000000_shop_v2_bundles_singles.sql','20261217010000_shop_v2_prices_chests.sql'];
const opening='e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Nb8 d4 Nbd7'.split(' ');
const grant=async(db,role,player)=>{
  await db.query('set role '+role);
  if(player)await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:player,role})]);
  return db;
};
const one=async(db,q,params=[]) => (await db.query(q,params)).rows[0];
const value=async(db,q,params=[]) => (await one(db,q,params))?.value;
const read=async(db,q,params=[]) => (await db.query(q,params)).rows;
const state=(db,id)=>one(db,'select * from public.games where id=$1',[id]);
const grantRows=(db)=>read(db,"select p.proname,p.pronargs::int n, has_function_privilege('anon',p.oid,'execute') anon,has_function_privilege('authenticated',p.oid,'execute') auth,has_function_privilege('service_role',p.oid,'execute') svc,exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) x where grantee=0 and privilege_type='EXECUTE') everyone from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname=any($1::text[]) order by p.proname",[["record_game","record_game_durable","claim_engine_review","complete_engine_review","get_shop","buy_skin","buy_shop_item","buy_bundle","open_chest","equip_skin_part","set_wallpaper"]]);
const rowsBy=(rows,name)=>rows.filter(r=>r.proname===name);
const gameLedger=(db,id)=>read(db,"select user_id,delta,reason,ref,balance_after from public.wpoint_ledger where ref=$1 and reason='game_result' order by user_id",[id]);
const book=(db)=>read(db,"select w.user_id,w.balance,coalesce(sum(l.delta),0)::int ledger from public.wallets w left join public.wpoint_ledger l on l.user_id=w.user_id group by w.user_id,w.balance order by w.user_id");
const prices=(db)=>read(db,"select id,price_wp from public.skins where price_wp is not null order by id");
const own=(db)=>read(db,"select user_id,skin_id,source,acquired_at from public.user_skins order by user_id,skin_id");
const accounting=async db=>{for(const w of await book(db))assert.equal(w.balance,w.ledger);};
const fixtureReview={status:'reviewed',positions:14,topMoveMatchRate:0.1,avgCpLoss:8,suspicious:false};
const write=(db,id,a,b,plies,clock)=>one(db,"select * from public.record_game_durable($1,$2,$3,$4,null,'agreement',true,null,'not_configured',0,0,-1,false,$5)",[id,a,b,opening.slice(0,plies),clock]);
async function finish(db,id) {
  const job=await one(db,'select * from public.claim_engine_review()');
  assert.equal(job.game_id,id);
  assert.equal(await value(db,'select public.complete_engine_review($1,$2,$3) as value',[id,job.lease_id,fixtureReview]),true);
  assert.equal(await value(db,'select public.complete_engine_review($1,$2,$3) as value',[id,job.lease_id,fixtureReview]),false);
}
async function rpcCheckout(db,client,v,legacyBuyer) {
  const acl=await grantRows(db);
  for(const [name,n] of [['record_game',14],['record_game_durable',14],['claim_engine_review',0],['complete_engine_review',4]])
    assert.deepEqual(rowsBy(acl,name),[{proname:name,n,anon:false,auth:false,svc:true,everyone:false}]);
  assert.equal(rowsBy(acl,'buy_skin')[0].auth,true);
  assert.equal(rowsBy(acl,'buy_skin')[0].anon,false);
  const managed=['games','wallets','wpoint_ledger','user_skins',...(v>27?['shop_config','shop_items','user_items']:[])];
  for (const name of managed) {
    assert.equal(await value(db,"select relrowsecurity value from pg_class where oid=('public.' || $1)::regclass",[name]),true);
    for(const role of ['anon','authenticated'])
      for(const action of ['INSERT','UPDATE','DELETE'])
        assert.equal(await value(db,"select has_table_privilege($1,'public.' || $2,$3) value",[role,name,action]),false);
  }
  const pool=await value(db,"select to_regclass('public.chest_drops') is not null value");
  assert.equal(pool,v===28);
  const version=await value(db,'select current_setting($1) value',['server_version']);
  for(const guc of ['fsync','full_page_writes','synchronous_commit'])assert.equal(await value(db,'select current_setting($1) value',[guc]),'on');
  if(v===27) {
    assert.equal(rowsBy(acl,'get_shop').length,0);
    if(legacyBuyer) {
      // Same synthetic availability setup as untouched wpoint_shop_test.sql.
      await db.query("update public.skins set active=true where id='sakura-blossom'");
      const before=await value(client,'select balance value from public.wallets');
      const price=await value(client,"select price_wp value from public.skins where id='sakura-blossom'");
      const after=await value(client,"select public.buy_skin('sakura-blossom') value");
      assert.equal(after,before-price);
      await client.query("select public.equip_skin('sakura-blossom')");
    }
  } else {
    for(const [name,n] of [['get_shop',0],['buy_shop_item',1],['buy_bundle',1],['open_chest',2],['equip_skin_part',2],['set_wallpaper',1]]) {
      const rows=rowsBy(acl,name);
      assert.equal(rows.length,1);
      assert.deepEqual([rows[0].n,rows[0].anon,rows[0].auth,rows[0].everyone],[n,false,true,false]);
    }
    await assert.rejects(client.query("select public.buy_skin('sakura-blossom')"),{code:'P0002',message:'skin not for sale'});
    const shelf=await value(client,'select public.get_shop() value');
    assert.equal(shelf.bundles.length,2);
    assert.equal(shelf.singles.length,6);
    if(v===29){assert.deepEqual(shelf.chests,[]);assert.equal(shelf.chestOdds.refund,0.35);}
  }
  await accounting(db);
  return version;
}
async function shopBuy(db,client,other) {
  const shelf=await value(client,'select public.get_shop() value');
  const pick=shelf.singles.find(s=>s.kind!=='chest'&&!s.owned);
  assert.ok(pick,'requires a legitimate unowned item already available on the fixture shelf');
  const before=await value(client,'select balance value from public.wallets');
  const ledgerCount=await value(client,'select count(*)::int value from public.wpoint_ledger');
  const bought=await value(client,'select public.buy_shop_item($1) value',[pick.id]);
  assert.equal(bought,before-pick.price);
  assert.equal(await value(client,'select count(*)::int value from public.wpoint_ledger'),ledgerCount+1);
  assert.equal(await value(client,'select count(*)::int value from public.user_items where item_id=$1',[pick.id]),1);
  assert.equal(await value(other,'select count(*)::int value from public.user_items where item_id=$1',[pick.id]),0);
  await accounting(db);
  return {delta:-pick.price,ledgerRows:1,ownershipRows:1};
}
async function recordSeed({db,a,b,c,connect}, settleNow=true) {
  const writer=await grant(await connect(),'service_role');
  const ids={early:randomUUID(),paid:randomUUID(),pending:randomUUID()};
  assert.equal((await write(writer,ids.early,b,c,19,'10+0')).game_id,ids.early);
  assert.equal((await state(db,ids.early)).rated,false);
  assert.equal((await state(db,ids.early)).time_control,'10+0');
  const paid=await write(writer,ids.paid,a,b,20,'5+3');
  assert.equal(paid.game_id,ids.paid);
  assert.equal(paid.white_after,paid.white_before);
  assert.equal(paid.black_after,paid.black_before);
  assert.deepEqual(await gameLedger(db,ids.paid),[]);
  if(settleNow) await finish(writer,ids.paid);
  assert.equal((await write(writer,ids.pending,a,c,20,'10+0')).game_id,ids.pending);
  assert.equal((await state(db,ids.pending)).settlement_status,'pending');
  assert.equal((await gameLedger(db,ids.pending)).length,0);
  if(settleNow) {
    assert.equal((await state(db,ids.paid)).settlement_status,'confirmed');
    const after=await write(writer,ids.paid,a,b,20,'5+3');
    assert.equal(after.game_id,ids.paid);
    assert.notEqual(after.white_before,after.white_after);
    assert.notEqual(after.black_before,after.black_after);
    assert.equal((await gameLedger(db,ids.paid)).length,2);
  }
  assert.deepEqual((await state(db,ids.early)).moves,opening.slice(0,19));
  assert.deepEqual((await state(db,ids.paid)).moves,opening);
  return [ids,writer];
}
async function stableSnapshot(db,ids){
  return {
    games: await read(db,"select * from public.games where id=any($1) order by id",[Object.values(ids)]),
    rating:await read(db,"select id,rating from public.profiles order by id"),
    ledger: await read(db,"select * from public.wpoint_ledger order by id"),
    wallets:await book(db),
    ownership:await own(db)
  };
}
test('names and Pin check: distinct 27 R3 versions followed by the exact two Shop V2 filenames',()=>{
  assert.equal(migrations.length,29);
  assert.equal(new Set(migrations.map(s=>s.slice(0,14))).size,29);
  assert.deepEqual(migrations.slice(27),shopNames);
});
for(const n of [27,28,29])test('fresh '+n+' from empty native DB: ACL, catalog and ordinary business contract',async t=>{
  const fx=await freshDatabase(t,undefined,migrations.slice(0,n));
  const {db,a,b,connect}=fx;
  await db.query("select public.wp_apply($1,1000000,'admin','fixture-cold-balance')",[a]);
  const auth=await grant(await connect(),'authenticated',a);
  const other=await grant(await connect(),'authenticated',b);
  const version=await rpcCheckout(db,auth,n,true);
  if(n===29){
    const [ids]=await recordSeed(fx);
    const replay=await one(auth,'select moves,time_control from public.games where id=$1',[ids.paid]);
    assert.deepEqual(replay,{moves:opening,time_control:'5+3'});
    assert.equal(await one(auth,'select id from public.games where id=$1',[ids.early]),undefined);
    const purchase=await shopBuy(db,auth,other);
    t.diagnostic(JSON.stringify({scenario:'clean',checkpoint:n,purchase,gameRows:3,payableGameLedgerRows:2,unreviewedLedgerRows:0}));
  }
  t.diagnostic(JSON.stringify({scenario:'clean',checkpoint:n,postgres:version,acl:'service-only recorder; own reads; Shop availability by version'}));
});
test('upgrade 27 -> 28 -> 29 on one populated R3 native database',async t=>{
  const fx=await freshDatabase(t,undefined,migrations.slice(0,27));
  const {db,a,b,c,connect}=fx;
  await db.query("select public.wp_apply($1,1000000,'admin','fixture-upgrade-balance')",[a]);
  const auth=await grant(await connect(),'authenticated',a);
  const other=await grant(await connect(),'authenticated',b);
  const version=await rpcCheckout(db,auth,27,true);
  const [ids,writer]=await recordSeed(fx);
  const at27=await stableSnapshot(db,ids);
  const prevPrices=await prices(db);
  t.diagnostic(JSON.stringify({scenario:'upgrade',checkpoint:27,postgres:version,games:at27.games.length,ledger:at27.ledger.length,owned:at27.ownership.length,paidMatch:(await gameLedger(db,ids.paid)).map(e=>e.delta),pending:'unpaid'}));
  for (const n of [28,29]){
    await db.query(readFileSync(join(__dirname,'combined/supabase/migrations',shopNames[n-28]),'utf8'));
    assert.deepEqual(await stableSnapshot(db,ids),at27,'existing games/rating/wallet/ledger/ownership must not drift at checkpoint '+n);
    for (const part of ['background','board','pieces','frame'])
      assert.equal(await value(db,'select equipped_'+part+' value from public.profiles where id=$1',[a]),'sakura-blossom');
    await rpcCheckout(db,auth,n,false);
    const replay=await one(auth,'select moves,time_control from public.games where id=$1',[ids.paid]);
    assert.deepEqual(replay,{moves:opening,time_control:'5+3'});
    assert.deepEqual(await gameLedger(db,ids.pending),[]);
    t.diagnostic(JSON.stringify({scenario:'upgrade',checkpoint:n,legacyOwnedAndEquipped:true,existingEconomyIdentical:true,replayUnchanged:true,pending:'unpaid'}));
  }
  assert.notDeepEqual(await prices(db),prevPrices);
  const prior=await gameLedger(db,ids.paid);
  await finish(writer,ids.pending);
  await write(writer,ids.pending,a,c,20,'10+0');
  assert.equal((await state(db,ids.pending)).settlement_status,'confirmed');
  assert.equal((await gameLedger(db,ids.pending)).length,2);
  assert.deepEqual(await gameLedger(db,ids.paid),prior);
  const purchase=await shopBuy(db,auth,other);
  assert.equal(await value(db,'select count(*)::int value from public.games'),3);
  await accounting(db);
  t.diagnostic(JSON.stringify({scenario:'upgrade',final:29,paidMatchRows:prior.length,resumedMatchRows:2,allBalancesMatchLedger:true,games:3,purchase}));
});

