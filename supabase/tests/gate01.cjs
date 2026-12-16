// Gate 01 is intentionally self-contained. Never read PGHOST, DATABASE_URL or Supabase keys.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { readFileSync, readdirSync } = require('node:fs');
const { mkdtemp, rm } = require('node:fs/promises');
const { createServer } = require('node:net');
const { tmpdir } = require('node:os');
const { join, isAbsolute } = require('node:path');
const { pathToFileURL } = require('node:url');

const dir = join(__dirname, '../migrations');
const migrations = readdirSync(dir).filter(name => name.endsWith('.sql')).sort();
async function freshDatabase(t, beforeMigration, chain=migrations) {
  const deps = process.env.EVENT_TEST_POSTGRES_DEPS;
  assert.ok(deps && isAbsolute(deps), 'Set EVENT_TEST_POSTGRES_DEPS; see docs/reports/gate01-baseline.md');
  const { default: EmbeddedPostgres } = await import(pathToFileURL(require.resolve('embedded-postgres', {paths:[deps]})).href);
  const root = await mkdtemp(join(tmpdir(), 'weirdchess-gate01-'));
  const socket = createServer();
  await new Promise((ok,fail) => socket.once('error',fail).listen(0,'127.0.0.1',ok));
  const {port} = socket.address();
  await new Promise((ok,fail) => socket.close(err => err ? fail(err) : ok()));
  const cluster = new EmbeddedPostgres({
    databaseDir:join(root,'data'), user:'postgres', password:randomUUID(), port,
    persistent:true, autoRehydrateSymlinks:true, initdbFlags:['--no-locale','--encoding=UTF8'],
    postgresFlags:['-c','listen_addresses=127.0.0.1','-c','unix_socket_directories=',
      '-c','fsync=on','-c','synchronous_commit=on','-c','full_page_writes=on'],
    onLog:()=>{},
  });
  const clients = new Set();
  let started = false;
  async function stop() {
    await Promise.allSettled([...clients].map(c=>c.end()));
    clients.clear();
    if (started) await cluster.stop();
    started = false;
  }
  t.after(async () => {
    try { await stop(); } finally { await rm(root,{recursive:true, force:true}); }
  });
  const start = async () => { await cluster.start(); started = true; };
  const connect = async () => {
    const client = cluster.getPgClient('postgres', '127.0.0.1');
    clients.add(client);
    await client.connect();
    await client.query('set statement_timeout=15000');
    return client;
  };
  await cluster.initialise();
  await start();
  const db = await connect();
  // Minimal local Supabase contract. Do not assume access to any hosted service.
  await db.query(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, aud text, role text, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select (nullif(current_setting('request.jwt.claims',true),'')::jsonb ->> 'sub')::uuid
    $$;
    grant usage on schema auth to anon, authenticated, service_role;
  `);
  for (const file of chain) {
    if (beforeMigration) await beforeMigration(db,file);
    try { await db.query(readFileSync(join(dir, file), 'utf8')); }
    catch (e) { throw new Error(file + ': ' + e.message, {cause:e}); }
  }
  const [a,b,c] = [randomUUID(),randomUUID(),randomUUID()];
  await db.query(`
    insert into auth.users(id,raw_user_meta_data) values
      ($1,'{"display_name":"Test A"}'), ($2,'{"display_name":"Test B"}'), ($3,'{"display_name":"Test C"}')
  `, [a,b,c]);
  await db.query('update public.profiles set rating=1500 where id=$1',[a]);
  await db.query("select public.wp_apply($1,3500,'admin','gate01-fixture')",[c]);
  await db.query("insert into public.user_skins(user_id,skin_id,source) values ($1,'sakura-blossom','admin')",[c]);
  await db.query("insert into public.friendships(user_a,user_b,requested_by) values (least($1::uuid,$2::uuid),greatest($1::uuid,$2::uuid),$1)",[a,b]);
  await db.query("insert into event_engine.accounts(event_id,user_id,coins) values ('sun-moon-launch',$1,10)",[c]);
  return {db,connect,a,b,c,suspend:stop,resume:async () => { await start(); return connect(); },
    restart:async () => { await stop(); await start(); return connect(); }};
}
module.exports = {migrations, freshDatabase};
