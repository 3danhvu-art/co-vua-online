'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {freshDatabase,migrations}=require('./supabase/tests/gate01.cjs');
const names=['apply_match_settlement','complete_engine_review','wp_award_game','wp_apply','buy_bundle','buy_shop_item','open_chest'];
const checks=[];
function record(label,expected,actual){assert.deepEqual(actual,expected,label);checks.push({check:label,status:'PASS',observed:actual});}
test('DB29 defensive catalog audit; no concurrent writes or failed operations',async t=>{
 record('exact-29-unique-migration-versions',[29,29],[migrations.length,new Set(migrations.map(x=>x.slice(0,14))).size]);
 const {db}=await freshDatabase(t);
 await db.query('BEGIN READ ONLY');
 try {
  const ver=(await db.query("show server_version")).rows[0].server_version;
  const sql="select conrelid::regclass::text tab, convalidated valid, condeferrable defer, pg_get_constraintdef(oid) definition from pg_constraint where contype='f' and confrelid='public.profiles'::regclass and conrelid=any(ARRAY['public.wallets'::regclass,'public.wpoint_ledger'::regclass,'public.user_items'::regclass,'public.user_skins'::regclass]) order by tab";
  const fk=(await db.query(sql)).rows;
  record('validated-immediate-user-id-references-profiles',['user_items','user_skins','wallets','wpoint_ledger'],fk.filter(x=>x.valid&&!x.defer&&/FOREIGN KEY \(user_id\) REFERENCES profiles\(id\)/.test(x.definition)).map(x=>x.tab));
  const tr=(await db.query("select t.tgenabled state,p.proname name from pg_trigger t join pg_proc p on p.oid=t.tgfoid where not t.tgisinternal and t.tgrelid='public.games'::regclass and p.proname='apply_match_settlement'")).rows;
  record('games-settlement-trigger-enabled',[{state:'O',name:'apply_match_settlement'}],tr);
  const source=(await db.query("select p.proname name,p.prosrc body from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=any($1::text[]) order by p.proname",[names])).rows;
  const fn=Object.fromEntries(source.map(x=>[x.name,x.body]));
  record('unique-effective-path-definitions',names.length,source.length);
  const follows=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b);return i>=0&&j>i;};
  record('settlement-profile-lock-precedes-award',true,follows(fn.apply_match_settlement,'order by id for update','perform public.wp_award_game'));
  record('award-wallet-lock-precedes-wallet-mutation-helper',true,follows(fn.wp_award_game,'for update','public.wp_apply'));
  record('wallet-helper-wallet-lock-precedes-ledger-insert',true,follows(fn.wp_apply,'for update','insert into public.wpoint_ledger'));
  record('paid-shop-paths-use-wallet-before-helper',true,['buy_bundle','buy_shop_item','open_chest'].every(n=>follows(fn[n],'for update','public.wp_apply')));
  t.diagnostic(JSON.stringify({nativePostgreSQL:ver,queryMode:'read-only after fixture setup',migrationCount:29,result:checks}));
 } finally { await db.query('ROLLBACK'); }
});
