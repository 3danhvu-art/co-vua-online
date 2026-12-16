// Extra pre-release gate. Always starts a fresh, loopback-only Postgres cluster.
// Never reads DATABASE_URL, Supabase settings, or any real account data.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { mkdtemp, rm } = require('node:fs/promises');
const { createServer } = require('node:net');
const { tmpdir } = require('node:os');
const { join, resolve, isAbsolute } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');
const event = 'sun-moon-launch';
const sql = readFileSync(join(__dirname,'../migrations/20261215080000_event_reward_engine.sql'),'utf8');

async function freePort() {
  const server = createServer();
  await new Promise((resolve,reject) => server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const {port} = server.address();
  await new Promise((resolve,reject) => server.close(err => err ? reject(err) : resolve()));
  return port;
}

test('separate database connections cannot double-credit or overspend event rewards', {timeout:90000}, async t => {
  const deps = process.env.EVENT_TEST_POSTGRES_DEPS;
  assert.ok(deps && isAbsolute(deps), 'Provide an absolute temporary dependency folder; see event-reward-activation.md.');
  const { default:EmbeddedPostgres } = await import(pathToFileURL(require.resolve('embedded-postgres', {paths:[deps]})).href);
  const root = await mkdtemp(join(tmpdir(),'wc-event-qa-'));
  const cluster = new EmbeddedPostgres({
    databaseDir:resolve(root,'data'), user:'postgres', password:randomUUID(), port:await freePort(),
    persistent:true, autoRehydrateSymlinks:true, initdbFlags:['--no-locale', '--encoding=UTF8'],
    postgresFlags:['-c','listen_addresses=127.0.0.1','-c','unix_socket_directories='],
    onLog:()=>{},
  });
  let started = false;
  const clients = [];
  t.after(async () => {
    try {
      await Promise.allSettled(clients.map(c=>c.end()));
      if (started) await cluster.stop();
    } finally {
      await rm(root,{recursive:true,force:true});
    }
  });
  await cluster.initialise();
  await cluster.start();
  started = true;
  const connect = async () => {
    const client = cluster.getPgClient();
    clients.push(client);
    await client.connect();
    await client.query('set statement_timeout=10000');
    return client;
  };
  const owner = await connect();
  const a = randomUUID(), b = randomUUID();
  await owner.query(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  `);
  await owner.query('insert into auth.users values ($1),($2)',[a,b]);
  await owner.query(sql);
  const [first, second, other] = await Promise.all([connect(),connect(),connect()]);
  await Promise.all([first,second,other].map(async (client,i) => {
    await client.query('set role authenticated');
    await client.query("select set_config('request.jwt.claim.sub',$1,false)",[i===2?b:a]);
  }));
  const progress = async client => (await client.query('select public.event_progress($1) as r',[event])).rows[0].r.progress;
  const action = async (client,verb,requestId=randomUUID(),target=null,moves=null) => (
    await client.query('select public.event_action($1,$2,$3,$4,$5) as r',[event,verb,requestId,target,moves])).rows[0].r;
  assert.equal((await progress(first)).phase,'preview');
  assert.equal((await action(first,'claim')).code,'preview');
  await owner.query(`
    with clock as (select clock_timestamp() as t)
    update event_engine.events set enabled=true, daily_coins=20, daily_tickets=1, daily_cap=20,
      earn_starts_at=clock.t-interval '1 hour', earn_ends_at=clock.t+interval '24 hours',
      spend_ends_at=clock.t+interval '48 hours' from clock where id='sun-moon-launch';
    insert into event_engine.draw_pool values ('sun-moon-launch','qa-test-prize','QA test prize',10000,0);
  `);
  // Replaying a write with the same ID is safe even from a separate connection.
  const shared = randomUUID();
  const claims = await Promise.all([action(first,'claim',shared),action(second,'claim',shared)]);
  assert.equal(claims.filter(r=>r.ok).length,2);
  assert.equal(claims.filter(r=>r.replayed).length,1);
  assert.equal((await action(second,'draw', shared)).code,'request_conflict');
  assert.equal((await progress(first)).tickets,1);
  assert.equal((await progress(second)).coins,20);
  // Distinct requests competing for one ticket can commit only one draw.
  const draws = await Promise.all([action(first,'draw'),action(second,'draw')]);
  assert.deepEqual(draws.map(r=>r.code).sort(),['insufficient_tickets','ok']);
  assert.equal((await progress(first)).tickets,0);
  assert.deepEqual((await progress(second)).owns,['qa-test-prize']);
  assert.equal((await progress(other)).tickets,0);
  assert.deepEqual((await progress(other)).owns,[]);
  assert.equal((await action(other,'claim',shared)).ok,true);
  assert.equal((await progress(other)).tickets,1);
  await assert.rejects(second.query('select * from event_engine.accounts'),{code:'42501'});
  assert.equal((await action(first,'win',randomUUID(),'simulated-rank')).code,'invalid_action');
});
