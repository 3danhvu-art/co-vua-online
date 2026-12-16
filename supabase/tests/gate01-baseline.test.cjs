const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const {migrations, freshDatabase} = require('./gate01.cjs');

test('one migration per version', () => {
  const versions = migrations.map(file => {
    assert.match(file,/^\d{14}_/);
    return file.slice(0,14);
  });
  assert.deepEqual(versions.filter((v,i) => versions.indexOf(v) !== i), []);
});

test('empty PostgreSQL → every migration → synthetic fixtures → wallet and shop', async t => {
  const {db, connect} = await freshDatabase(t);
  const anon = await connect();
  await anon.query('set role anon');
  assert.ok((await anon.query('select id from public.skins')).rowCount > 0);
  const counts = await db.query(`select
    (select count(*)::int from public.profiles) players,
    (select count(*)::int from public.wallets) wallets,
    (select count(*)::int from event_engine.accounts) events,
    (select count(*)::int from public.friendships) friends`);
  assert.deepEqual(counts.rows[0], {players:3,wallets:3,events:1,friends:1});
  const inventory = await db.query(`
    select 'RPC' kind, p.oid::regprocedure::text name,
      concat_ws(', ',case when p.prosecdef then 'definer' else 'invoker' end,
        case when has_function_privilege('anon',p.oid,'EXECUTE') then 'anon' end,
        case when has_function_privilege('authenticated',p.oid,'EXECUTE') then 'authenticated' end,
        case when has_function_privilege('service_role',p.oid,'EXECUTE') then 'service_role' end) detail
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','event_engine')
    union all select 'RLS', schemaname||'.'||tablename, rowsecurity::text from pg_tables where schemaname in ('public','event_engine')
    union all select 'policy', schemaname||'.'||tablename, policyname||' '||cmd from pg_policies where schemaname in ('public','event_engine')
    union all select 'grant', table_schema||'.'||table_name, grantee||' '||string_agg(privilege_type,',' order by privilege_type)
      from information_schema.table_privileges where table_schema in ('public','event_engine')
      and grantee in ('anon','authenticated','service_role','PUBLIC') group by table_schema,table_name,grantee
    order by 1,2,3`);
  t.diagnostic(migrations.length+' migrations; '+inventory.rowCount+' inventory rows');
  if (process.env.GATE01_INVENTORY === '1') for (const row of inventory.rows) t.diagnostic(JSON.stringify(row));
  await db.query('begin');
  try { await db.query(readFileSync(join(__dirname,'wpoint_shop_test.sql'),'utf8')); }
  finally { await db.query('rollback'); }
});
