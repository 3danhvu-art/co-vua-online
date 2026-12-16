// Isolated PostgreSQL/WASM tests for friends, blocks, chat, match invites and the inbox.
// No Supabase credentials or network/database writes.
// Install @electric-sql/pglite in a temporary folder and set EVENT_TEST_PGLITE_PATH
// to its absolute folder path, or install it in your local node_modules.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { PGlite } = require(process.env.EVENT_TEST_PGLITE_PATH || '@electric-sql/pglite');

const read = (name) => readFileSync(join(__dirname, '../migrations', name), 'utf8');
const profiles = read('20261208000000_create_profiles.sql');
const migration = read('20261216090000_friends_chat_inbox.sql');

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const D = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

async function setup(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;
    grant execute on function auth.uid() to authenticated, anon;
  `);
  await db.exec(profiles);
  for (const [id, name] of [[A, 'Alice'], [B, 'Bob_the_Rook'], [C, 'Carol'], [D, 'Bobby']]) {
    await db.query('insert into auth.users values ($1, $2)', [id, { display_name: name }]);
  }
  await db.exec(migration);
  return db;
}
async function as(db, user) {
  await db.exec('reset role; set role authenticated;');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? '']);
}
async function asAdmin(db) {
  await db.exec('reset role;');
}
const rows = async (db, sql, args = []) => (await db.query(sql, args)).rows;
const one = async (db, sql, args = []) => (await rows(db, sql, args))[0];
const fails = (promise, message) => assert.rejects(promise, (e) => { assert.match(String(e.message), message); return true; });

test('anon cannot call or read anything; signed-out authenticated gets auth_required', async (t) => {
  const db = await setup(t);
  await db.exec('set role anon');
  await assert.rejects(db.query('select * from public.inbox_summary()'), { code: '42501' });
  await assert.rejects(db.query('select * from public.friendships'), { code: '42501' });
  await as(db, '');
  await fails(db.query('select * from public.inbox_summary()'), /auth_required/);
});

test('browser cannot write tables or call internal helpers', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await assert.rejects(db.query('insert into public.friendships values ($1, $2, $1)', [A, B]), { code: '42501' });
  await assert.rejects(db.query("insert into public.direct_messages (sender, recipient, body) values ($1, $2, 'x')", [A, B]), { code: '42501' });
  await assert.rejects(db.query('select public.social_emit($1, \'message\', $1, null)', [B]), { code: '42501' });
  await assert.rejects(db.query('select public.social_are_friends($1, $2)', [A, B]), { code: '42501' });
});

test('search finds by name, escapes wildcards and hides self', async (t) => {
  const db = await setup(t);
  await as(db, A);
  const bob = await rows(db, "select * from public.search_players('bob')");
  assert.deepEqual(bob.map((r) => r.display_name), ['Bobby', 'Bob_the_Rook']);
  assert.ok(bob.every((r) => r.relation === 'none'));
  assert.equal((await rows(db, "select * from public.search_players('a')")).length, 0, 'too short');
  assert.equal((await rows(db, "select * from public.search_players('alice')")).length, 0, 'self hidden');
  assert.deepEqual((await rows(db, "select * from public.search_players('b_t')")).map((r) => r.display_name), ['Bob_the_Rook']);
  assert.deepEqual((await rows(db, "select * from public.search_players('%%')")), []);
});

test('request, accept, chat, read and unfriend', async (t) => {
  const db = await setup(t);
  await as(db, A);
  assert.equal((await one(db, 'select public.send_friend_request($1) as v', [B])).v, 'requested');
  assert.equal((await one(db, 'select public.send_friend_request($1) as v', [B])).v, 'already_requested');
  await fails(db.query('select public.send_direct_message($1, $2)', [B, 'hi']), /not_friends/);
  assert.equal((await one(db, "select relation from public.search_players('bob_the')")).relation, 'outgoing');

  await as(db, B);
  assert.deepEqual(await one(db, 'select * from public.inbox_summary()'), { friend_requests: 1, match_invites: 0, unread_messages: 0 });
  assert.equal((await one(db, 'select status from public.list_friends() where user_id = $1', [A])).status, 'incoming');
  assert.equal((await rows(db, "select * from public.social_events where kind = 'friend_request'")).length, 1);
  assert.equal((await one(db, 'select public.respond_friend_request($1, true) as v', [A])).v, 'accepted');

  await as(db, A);
  assert.equal((await one(db, 'select status from public.list_friends() where user_id = $1', [B])).status, 'friend');
  assert.equal((await rows(db, "select * from public.social_events where kind = 'friend_accepted'")).length, 1);
  await fails(db.query('select public.send_direct_message($1, $2)', [B, '   ']), /invalid_body/);
  await fails(db.query('select public.send_direct_message($1, $2)', [B, 'x'.repeat(501)]), /invalid_body/);
  await db.query('select public.send_direct_message($1, $2)', [B, '  hello  ']);

  await as(db, C);
  assert.equal((await rows(db, 'select * from public.direct_messages')).length, 0, 'outsider sees nothing');
  assert.equal((await rows(db, 'select * from public.friendships')).length, 0);
  assert.equal((await rows(db, 'select * from public.social_events')).length, 0);

  await as(db, B);
  const [msg] = await rows(db, 'select * from public.direct_messages');
  assert.equal(msg.body, 'hello');
  assert.equal((await one(db, 'select unread from public.list_friends() where user_id = $1', [A])).unread, 1);
  assert.equal((await one(db, 'select unread_messages from public.inbox_summary()')).unread_messages, 1);
  assert.equal((await one(db, 'select public.mark_conversation_read($1) as n', [A])).n, 1);
  assert.equal((await one(db, 'select unread_messages from public.inbox_summary()')).unread_messages, 0);

  await db.query('select public.remove_friend($1)', [A]);
  await fails(db.query('select public.send_direct_message($1, $2)', [A, 'still there?']), /not_friends/);
  assert.equal((await rows(db, 'select * from public.direct_messages')).length, 1, 'history stays for participants');
});

test('crossed requests auto-accept; declined requests vanish silently', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await db.query('select public.send_friend_request($1)', [B]);
  await as(db, B);
  assert.equal((await one(db, 'select public.send_friend_request($1) as v', [A])).v, 'accepted');

  await as(db, C);
  await db.query('select public.send_friend_request($1)', [A]);
  await as(db, A);
  assert.equal((await one(db, 'select public.respond_friend_request($1, false) as v', [C])).v, 'declined');
  await fails(db.query('select public.respond_friend_request($1, true)', [C]), /not_found/);
  await as(db, C);
  assert.equal((await rows(db, "select * from public.social_events where kind <> 'friends_changed'")).length, 0);
  assert.equal((await rows(db, 'select * from public.list_friends()')).length, 0);
});

test('blocking is two-way, cancels friendship and invites, and is not revealed', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await db.query('select public.send_friend_request($1)', [B]);
  await as(db, B);
  await db.query('select public.respond_friend_request($1, true)', [A]);
  await as(db, A);
  const { id } = await one(db, "select public.send_match_invite($1, 'ROOM42', 'classic') as id", [B]);
  await db.query('select public.block_user($1)', [B]);
  assert.equal((await rows(db, 'select * from public.list_blocked()')).length, 1);

  await as(db, B);
  assert.equal((await rows(db, 'select * from public.user_blocks')).length, 0, 'blocked user cannot see the block');
  assert.equal((await rows(db, 'select * from public.list_friends()')).length, 0);
  assert.equal((await rows(db, "select * from public.search_players('alice')")).length, 0);
  await fails(db.query('select public.send_friend_request($1)', [A]), /unavailable/);
  await fails(db.query('select public.send_direct_message($1, $2)', [A, 'hey']), /unavailable/);
  await fails(db.query('select * from public.respond_match_invite($1, true)', [id]), /not_found/);

  await as(db, A);
  await fails(db.query('select public.send_friend_request($1)', [B]), /unavailable/);
  await db.query('select public.unblock_user($1)', [B]);
  assert.equal((await one(db, 'select public.send_friend_request($1) as v', [B])).v, 'requested');
});

test('match invites: friends only, validated, one pending per pair, accept returns the room', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await fails(db.query("select public.send_match_invite($1, 'ROOM42', 'classic')", [C]), /not_friends/);
  await db.query('select public.send_friend_request($1)', [B]);
  await as(db, B);
  await db.query('select public.respond_friend_request($1, true)', [A]);
  await as(db, A);
  await fails(db.query("select public.send_match_invite($1, 'bad code!', 'classic')", [B]), /invalid_room/);
  await fails(db.query("select public.send_match_invite($1, 'ROOM42', 'blitz')", [B]), /invalid_mode/);
  await fails(db.query("select public.send_match_invite($1, 'ROOM42', 'classic', false, '10 min')", [B]), /invalid_time_control/);
  const first = (await one(db, "select public.send_match_invite($1, 'room42', 'weird', true, '10+5') as id", [B])).id;
  const second = (await one(db, "select public.send_match_invite($1, 'ROOM43', 'classic') as id", [B])).id;

  await as(db, B);
  const invites = await rows(db, 'select * from public.list_match_invites()');
  assert.deepEqual(invites.map((i) => [i.id, i.room_code, i.from_name]), [[second, 'ROOM43', 'Alice']]);
  await fails(db.query('select * from public.respond_match_invite($1, true)', [first]), /not_found/);
  assert.equal((await one(db, 'select match_invites from public.inbox_summary()')).match_invites, 1);
  const joined = await one(db, 'select * from public.respond_match_invite($1, true)', [second]);
  assert.deepEqual(joined, { room_code: 'ROOM43', mode: 'classic', rated: false, time_control: null });

  await as(db, A);
  assert.equal((await one(db, 'select status from public.match_invites where id = $1', [second])).status, 'accepted');
  assert.equal((await rows(db, "select * from public.social_events where kind = 'match_invite_answered'")).length, 1);

  // Hết hạn.
  const third = (await one(db, "select public.send_match_invite($1, 'ROOM44', 'classic') as id", [B])).id;
  await asAdmin(db);
  await db.query("update public.match_invites set expires_at = now() - interval '1 second' where id = $1", [third]);
  await as(db, B);
  assert.equal((await rows(db, 'select * from public.list_match_invites()')).length, 0);
  await fails(db.query('select * from public.respond_match_invite($1, true)', [third]), /expired/);
});

test('rate limits for messages and invites', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await db.query('select public.send_friend_request($1)', [B]);
  await as(db, B);
  await db.query('select public.respond_friend_request($1, true)', [A]);
  await as(db, A);
  for (let i = 0; i < 8; i++) await db.query('select public.send_direct_message($1, $2)', [B, `m${i}`]);
  await fails(db.query('select public.send_direct_message($1, $2)', [B, 'one too many']), /rate_limited/);
  for (let i = 0; i < 10; i++) await db.query("select public.send_match_invite($1, 'ROOM42', 'classic')", [B]);
  await fails(db.query("select public.send_match_invite($1, 'ROOM42', 'classic')", [B]), /rate_limited/);
});
