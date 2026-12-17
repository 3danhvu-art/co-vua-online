// Shop v2 (bộ skin, món lẻ, mặt hàng mới) chạy trên PostgreSQL/WASM, không cần Supabase.
// Cài @electric-sql/pglite vào một thư mục tạm rồi đặt EVENT_TEST_PGLITE_PATH, như event_reward_engine.test.cjs:
//   EVENT_TEST_PGLITE_PATH=/tmp/pgl/node_modules/@electric-sql/pglite node --test supabase/tests/shop_v2.test.cjs
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { PGlite } = require(process.env.EVENT_TEST_PGLITE_PATH || '@electric-sql/pglite');

const DIR = join(__dirname, '../migrations');
// Chạy tới hết shop v2 theo thứ tự tên file (giống Supabase).
const MIGRATIONS = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()
  .filter((f) => f <= '20261217010000_shop_v2_prices_chests.sql');

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

async function setup(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema extensions;
    create table auth.users (id uuid primary key, aud text, role text, email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select 'authenticated' $$;
    do $$ begin create publication supabase_realtime; exception when others then null; end $$;
  `);
  for (const file of MIGRATIONS) {
    try {
      await db.exec(readFileSync(join(DIR, file), 'utf8'));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`);
    }
  }
  await db.query(`insert into auth.users (id, raw_user_meta_data) values ($1, '{"display_name":"shop_a"}'), ($2, '{"display_name":"shop_b"}')`, [A, B]);
  return db;
}

async function as(db, user) {
  await db.exec('reset role; set role authenticated;');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
}
async function admin(db) {
  await db.exec('reset role;');
}
async function value(db, sql, args = []) {
  return (await db.query(sql, args)).rows[0]?.value;
}
async function give(db, user, amount) {
  await admin(db);
  await db.query("select public.wp_apply($1, $2, 'admin', $3)", [user, amount, `test-${amount}-${Math.random()}`]);
}
async function rejects(promise, code) {
  await assert.rejects(promise, (error) => {
    assert.equal(error.code, code, error.message);
    return true;
  });
}

test('giá theo độ hiếm: skin gốc, 4 phần 50/30/10/10, avatar và khung 10%', async (t) => {
  const db = await setup(t);
  const base = { common: 8000, rare: 14000, epic: 22000, legendary: 40000 };
  const share = { pieces: 0.5, board: 0.3, frame: 0.1, background: 0.1 };
  const skins = (await db.query(`select id, rarity, price_wp from public.skins where source = 'shop' and id <> 'default'`)).rows;
  assert.ok(skins.length >= 4);
  for (const skin of skins) {
    assert.equal(skin.price_wp, base[skin.rarity], skin.id);
    const items = (await db.query(`select kind, part, price_wp, active from public.shop_items where skin_id = $1`, [skin.id])).rows;
    const parts = items.filter((i) => i.kind === 'skin_part');
    assert.equal(parts.length, 4, skin.id);
    for (const part of parts) assert.equal(part.price_wp, base[skin.rarity] * share[part.part], `${skin.id}:${part.part}`);
    assert.equal(parts.reduce((sum, p) => sum + p.price_wp, 0), base[skin.rarity]);
    for (const look of items.filter((i) => i.kind !== 'skin_part')) assert.equal(look.price_wp, base[skin.rarity] * 0.1, `${skin.id} ${look.kind}`);
  }
  const chests = (await db.query(`select id, price_wp from public.shop_items where kind = 'chest' and active order by sort`)).rows;
  assert.deepEqual(chests, [{ id: 'chest:common', price_wp: 5000 }, { id: 'chest:rare', price_wp: 10000 }, { id: 'chest:epic', price_wp: 18000 }]);
  assert.equal(await value(db, `select count(*)::int as value from public.shop_items where kind = 'wallpaper' and active`), 0);
});

test('bộ skin: 2 bộ, giống nhau cho mọi người, giữ nguyên trong 7 ngày, đổi ở tuần sau', async (t) => {
  const db = await setup(t);
  await admin(db);
  const at = (iso) => db.query('select skin_id, ends_at from public.shop_bundles_at($1::timestamptz) order by slot', [iso]).then((r) => r.rows);
  const mon = await at('2026-12-14T00:00:00+07:00');
  const sun = await at('2026-12-20T23:59:00+07:00');
  assert.equal(mon.length, 2);
  assert.notEqual(mon[0].skin_id, mon[1].skin_id);
  assert.deepEqual(sun.map((r) => r.skin_id), mon.map((r) => r.skin_id));
  assert.equal(new Date(mon[0].ends_at).toISOString(), '2026-12-20T17:00:00.000Z');
  // Qua nhiều tuần thì kệ có đổi.
  const weeks = new Set();
  for (let w = 0; w < 12; w += 1) {
    const day = new Date(Date.parse('2026-12-14T01:00:00+07:00') + w * 7 * 86_400_000).toISOString();
    weeks.add((await at(day)).map((r) => r.skin_id).join('+'));
  }
  assert.ok(weeks.size > 3, `chỉ có ${weeks.size} kiểu kệ trong 12 tuần`);
});

test('món lẻ: 6 món, đổi lúc 00:00 giờ Việt Nam, mỗi người một kệ, tải lại không đổi', async (t) => {
  const db = await setup(t);
  await admin(db);
  const at = (user, iso) => db.query('select item_id, ends_at from public.shop_singles_at($1, $2::timestamptz) order by slot', [user, iso]).then((r) => r.rows);
  const a1 = await at(A, '2026-12-17T08:00:00+07:00');
  const a2 = await at(A, '2026-12-17T23:59:59+07:00');
  const a3 = await at(A, '2026-12-18T00:00:01+07:00');
  const b1 = await at(B, '2026-12-17T08:00:00+07:00');
  assert.equal(a1.length, 6);
  assert.equal(new Set(a1.map((r) => r.item_id)).size, 6);
  assert.deepEqual(a2, a1);
  assert.notDeepEqual(a3.map((r) => r.item_id), a1.map((r) => r.item_id));
  assert.notDeepEqual(b1.map((r) => r.item_id), a1.map((r) => r.item_id));
  assert.equal(new Date(a1[0].ends_at).toISOString(), '2026-12-17T17:00:00.000Z');
});

test('món lẻ: tỉ lệ theo loại món, hòm thường nhiều hơn hòm sử thi', async (t) => {
  const db = await setup(t);
  await admin(db);
  const rows = (await db.query(`
    select case when i.kind = 'skin_part' then i.part else i.kind end as type_key, i.id, count(*)::int as n
    from generate_series(0, 299) d
    cross join lateral public.shop_singles_at(null, '2026-12-14T01:00:00+07:00'::timestamptz + d * interval '1 day') s
    join public.shop_items i on i.id = s.item_id
    group by 1, 2`)).rows;
  const by = (key) => rows.filter((r) => r.type_key === key).reduce((sum, r) => sum + r.n, 0);
  const id = (key) => rows.find((r) => r.id === key)?.n ?? 0;
  assert.equal(rows.reduce((sum, r) => sum + r.n, 0), 300 * 6);
  // Trọng số loại: avatar 90 > nền web 35 > khung bàn cờ 25 > bàn cờ 15 > bộ quân 5.
  assert.ok(by('avatar') > by('background'), JSON.stringify(rows));
  assert.ok(by('background') > by('board'), JSON.stringify(rows));
  assert.ok(by('frame') > by('pieces'), JSON.stringify(rows));
  assert.ok(by('chest') > 0);
  assert.ok(id('chest:common') > id('chest:epic'), JSON.stringify(rows));
  assert.equal(by('wallpaper'), 0);
});

test('món lẻ: tần suất theo độ hiếm, thường nhiều hơn huyền thoại', async (t) => {
  const db = await setup(t);
  await admin(db);
  const rows = (await db.query(`
    select i.rarity, count(*)::int as n
    from generate_series(0, 399) d
    cross join lateral public.shop_singles_at(null, '2026-12-14T01:00:00+07:00'::timestamptz + d * interval '1 day') s
    join public.shop_items i on i.id = s.item_id
    group by i.rarity`)).rows;
  const per = Object.fromEntries(rows.map((r) => [r.rarity, r.n]));
  const pool = Object.fromEntries((await db.query(`select rarity, count(*)::int n from public.shop_items where in_rotation and active and kind <> 'chest' group by rarity`)).rows.map((r) => [r.rarity, r.n]));
  // Mỗi món thường ra nhiều lần hơn mỗi món huyền thoại.
  assert.ok(per.common / pool.common > per.legendary / pool.legendary, JSON.stringify({ per, pool }));
  assert.ok(per.rare / pool.rare > per.legendary / pool.legendary, JSON.stringify({ per, pool }));
});

test('mua món lẻ: chỉ món trên kệ của mình, trừ Wpoint một lần, không mua lại', async (t) => {
  const db = await setup(t);
  await give(db, A, 100000);
  await as(db, A);
  const shelf = await value(db, 'select public.get_shop() as value');
  assert.equal(shelf.singles.length, 6);
  assert.equal(shelf.bundles.length, 2);
  const pick = shelf.singles[0];
  const before = await value(db, 'select balance as value from public.wallets');
  const after = await value(db, 'select public.buy_shop_item($1) as value', [pick.id]);
  assert.equal(after, before - pick.price);
  await rejects(db.query('select public.buy_shop_item($1)', [pick.id]), 'P0003');
  // Món không có trên kệ của mình.
  await admin(db);
  const mine = (await db.query('select item_id from public.shop_singles_at($1, now())', [A])).rows.map((r) => r.item_id);
  const other = (await db.query(`select id from public.shop_items where active and in_rotation and kind <> 'chest' and not (id = any($1)) limit 1`, [mine])).rows[0].id;
  await as(db, A);
  await rejects(db.query('select public.buy_shop_item($1)', [other]), 'P0002');
  // Món vừa mua vẫn nằm trên kệ, hiện là đã có.
  const again = await value(db, 'select public.get_shop() as value');
  assert.equal(again.singles.find((s) => s.id === pick.id)?.owned, true);
});

test('mua món lẻ không đủ Wpoint thì không đổi gì', async (t) => {
  const db = await setup(t);
  await as(db, B);
  const shelf = await value(db, 'select public.get_shop() as value');
  await rejects(db.query('select public.buy_shop_item($1)', [shelf.singles[0].id]), 'P0001');
  assert.equal(await value(db, 'select count(*)::int as value from public.user_items'), 0);
});

test('bộ skin: giảm 20%, chỉ mua cả bộ, có sẵn vài phần thì trả phần còn lại', async (t) => {
  const db = await setup(t);
  await give(db, A, 100000);
  await as(db, A);
  const shelf = await value(db, 'select public.get_shop() as value');
  const bundle = shelf.bundles[0];
  assert.equal(bundle.parts.length, 4);
  assert.equal(bundle.price, Math.round(bundle.fullPrice * 0.8));
  // Có sẵn 1 phần (admin tặng), giá bộ chỉ tính 3 phần còn lại.
  await admin(db);
  const gift = bundle.parts.find((p) => p.part === 'board');
  await db.query("insert into public.user_items (user_id, item_id, source) values ($1, $2, 'admin')", [A, gift.id]);
  await as(db, A);
  const priced = (await value(db, 'select public.get_shop() as value')).bundles[0];
  assert.equal(priced.price, Math.round((bundle.fullPrice - gift.price) * 0.8));
  const before = await value(db, 'select balance as value from public.wallets');
  const after = await value(db, 'select public.buy_bundle($1) as value', [bundle.skinId]);
  assert.equal(after, before - priced.price);
  assert.equal(await value(db, 'select count(*)::int as value from public.user_skins where skin_id = $1', [bundle.skinId]), 1);
  // Tặng kèm avatar và khung avatar.
  assert.equal(bundle.extras.length, 2);
  assert.equal(await value(db, 'select count(*)::int as value from public.user_items where item_id = any($1)', [bundle.extras.map((e) => e.id)]), 2);
  await rejects(db.query('select public.buy_bundle($1)', [bundle.skinId]), 'P0003');
  // Bộ không có trên kệ tuần này.
  await admin(db);
  const off = (await db.query(`select id from public.skins where source = 'shop' and active and id <> all($1) limit 1`, [shelf.bundles.map((b) => b.skinId)])).rows[0].id;
  await as(db, A);
  await rejects(db.query('select public.buy_bundle($1)', [off]), 'P0002');
});

test('buy_skin cũ không bán nữa', async (t) => {
  const db = await setup(t);
  await give(db, A, 100000);
  await as(db, A);
  await rejects(db.query("select public.buy_skin('sakura-blossom')"), 'P0002');
});

test('trang bị theo phần: chỉ phần đã có; người có cả skin cũ trang bị được mọi phần', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await rejects(db.query("select public.equip_skin_part('board', 'royal-crimson')"), 'P0004');
  await rejects(db.query("select public.equip_skin_part('sky', 'default')"), '22023');
  await admin(db);
  await db.query("insert into public.user_items (user_id, item_id, source) values ($1, 'royal-crimson:board', 'admin')", [A]);
  await db.query("insert into public.user_skins (user_id, skin_id, source) values ($1, 'sakura-blossom', 'shop')", [A]);
  await as(db, A);
  await db.query("select public.equip_skin_part('board', 'royal-crimson')");
  await db.query("select public.equip_skin_part('pieces', 'sakura-blossom')");
  await db.query("select public.equip_skin_part('background', 'sakura-blossom')");
  await rejects(db.query("select public.equip_skin_part('pieces', 'royal-crimson')"), 'P0004');
  await admin(db);
  const row = (await db.query('select equipped_skin, equipped_background, equipped_board, equipped_pieces, equipped_frame from public.profiles where id = $1', [A])).rows[0];
  assert.deepEqual(row, {
    equipped_skin: 'sakura-blossom', equipped_background: 'sakura-blossom', equipped_board: 'royal-crimson',
    equipped_pieces: 'sakura-blossom', equipped_frame: 'default',
  });
  // equip_skin cũ đặt cả 4 phần.
  await as(db, A);
  await db.query("select public.equip_skin('sakura-blossom')");
  await admin(db);
  const all = (await db.query('select equipped_background b, equipped_board o, equipped_pieces p, equipped_frame f from public.profiles where id = $1', [A])).rows[0];
  assert.deepEqual(all, { b: 'sakura-blossom', o: 'sakura-blossom', p: 'sakura-blossom', f: 'sakura-blossom' });
});

test('gom đủ 4 phần lẻ thì có cả skin', async (t) => {
  const db = await setup(t);
  await admin(db);
  await db.query(`insert into public.user_items (user_id, item_id, source)
    values ($1, 'pet-board:background', 'admin'), ($1, 'pet-board:board', 'admin'), ($1, 'pet-board:pieces', 'admin')`, [A]);
  // Đặt món cuối lên kệ của A bằng cách chỉ để mỗi nó trong vòng xoay.
  await db.exec("update public.shop_items set in_rotation = (id = 'pet-board:frame')");
  await give(db, A, 100000);
  await as(db, A);
  await db.query("select public.buy_shop_item('pet-board:frame')");
  assert.equal(await value(db, "select count(*)::int as value from public.user_skins where skin_id = 'pet-board'"), 1);
  // Gom đủ không thưởng thêm: không có avatar, khung avatar.
  assert.equal(await value(db, "select count(*)::int as value from public.user_items where item_id in ('avatar:pet-king', 'frame:pet')"), 0);
});

test('avatar và khung: loại miễn phí như cũ, loại trong shop phải mua', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await db.query("select public.set_profile_look('knight', 'gold')");
  await rejects(db.query("select public.set_profile_look('sakura-king', 'none')"), 'P0004');
  await rejects(db.query("select public.set_profile_look('auto', 'sakura')"), 'P0004');
  await rejects(db.query("select public.set_profile_look('dragon', 'none')"), '23514');
  await admin(db);
  await db.query("insert into public.user_items (user_id, item_id, source) values ($1, 'avatar:sakura-king', 'admin'), ($1, 'frame:sakura', 'admin')", [A]);
  await as(db, A);
  await db.query("select public.set_profile_look('sakura-king', 'sakura')");
  await rejects(db.query("select public.set_wallpaper('star-field')"), 'P0004');
  await admin(db);
  await db.query("insert into public.user_items (user_id, item_id, source) values ($1, 'wallpaper:star-field', 'admin')", [A]);
  await as(db, A);
  await db.query("select public.set_wallpaper('star-field')");
  await db.query("select public.set_wallpaper('none')");
});

// Migration chỉ bật vài skin (prod bật thêm bằng dữ liệu). Bật hết skin shop để mỗi độ hiếm có skin.
async function chestOnShelf(db, chest) {
  await admin(db);
  await db.exec(`update public.skins set active = true where source = 'shop';
    update public.shop_items i set active = true from public.skins s
    where s.id = i.skin_id and s.source = 'shop' and i.kind in ('skin_part', 'avatar', 'avatar_frame')`);
  await db.query('update public.shop_items set in_rotation = (id = $1)', [chest]);
}

test('hòm: chỉ mở khi có trên kệ, ra skin cùng độ hiếm, không trùng request, mở lại được', async (t) => {
  const db = await setup(t);
  await give(db, A, 1000000);
  await as(db, A);
  const req = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  await chestOnShelf(db, 'chest:rare');
  await as(db, A);
  await rejects(db.query("select public.open_chest('chest:common', $1)", [req]), 'P0002');
  await rejects(db.query("select public.buy_shop_item('chest:rare')"), 'P0002');
  const shelf = await value(db, 'select public.get_shop() as value');
  assert.equal(shelf.singles[0].id, 'chest:rare');
  assert.equal(shelf.singles[0].owned, false);
  assert.deepEqual(shelf.chestOdds, { frame: 0.69, board: 0.28, pieces: 0.021, set: 0.009, refund: 0.35 });
  const before = await value(db, 'select balance as value from public.wallets');
  const won = await value(db, "select public.open_chest('chest:rare', $1) as value", [req]);
  assert.equal(won.chest, 'rare');
  assert.equal(won.skinId, 'sakura-blossom');
  assert.ok(['frame', 'board', 'pieces', 'set'].includes(won.prize));
  assert.ok(won.items.length >= 1);
  assert.equal(won.balance, before - 10000);
  await rejects(db.query("select public.open_chest('chest:rare', $1)", [req]), 'P0005');
  // Mở thêm nhiều lần: khung bàn cờ ra nhiều nhất, trùng thì hoàn 35%.
  const prizes = {};
  let refunds = 0;
  for (let i = 0; i < 60; i += 1) {
    const r = await value(db, 'select public.open_chest($1, gen_random_uuid()) as value', ['chest:rare']);
    prizes[r.prize] = (prizes[r.prize] ?? 0) + 1;
    if (r.refund > 0) { refunds += 1; assert.equal(r.refund, 3500); assert.deepEqual(r.items, []); }
  }
  assert.ok((prizes.frame ?? 0) > (prizes.pieces ?? 0), JSON.stringify(prizes));
  assert.ok(refunds > 0);
});

test('hòm: người có cả skin chỉ được hoàn tiền; cả bộ chỉ nhận phần còn thiếu', async (t) => {
  const db = await setup(t);
  await give(db, A, 1000000);
  await admin(db);
  await db.query("insert into public.user_skins (user_id, skin_id, source) values ($1, 'pet-board', 'shop')", [A]);
  await chestOnShelf(db, 'chest:common');
  await as(db, A);
  for (let i = 0; i < 5; i += 1) {
    const r = await value(db, "select public.open_chest('chest:common', gen_random_uuid()) as value");
    assert.equal(r.skinId, 'pet-board');
    assert.equal(r.refund, 1750);
    assert.deepEqual(r.items, []);
  }
  // Cả bộ khi đã có 1 phần: ép tỉ lệ ra cả bộ.
  await admin(db);
  await db.exec(`update public.shop_config set value = 0 where key in ('chest_odds_frame', 'chest_odds_board', 'chest_odds_pieces')`);
  await db.query("insert into public.user_items (user_id, item_id, source) values ($1, 'sakura-blossom:board', 'admin')", [A]);
  await chestOnShelf(db, 'chest:rare');
  await as(db, A);
  const set = await value(db, "select public.open_chest('chest:rare', gen_random_uuid()) as value");
  assert.equal(set.prize, 'set');
  assert.equal(set.refund, 0);
  assert.deepEqual([...set.items].sort(), ['sakura-blossom:background', 'sakura-blossom:frame', 'sakura-blossom:pieces']);
  assert.equal(await value(db, "select count(*)::int as value from public.user_skins where user_id = $1 and skin_id = 'sakura-blossom'", [A]), 1);
  assert.equal(await value(db, "select count(*)::int as value from public.user_items where item_id = 'avatar:sakura-king'"), 0);
});

test('trình duyệt không ghi thẳng được bảng shop và không gọi hàm nội bộ', async (t) => {
  const db = await setup(t);
  await as(db, A);
  await assert.rejects(db.query("insert into public.user_items (user_id, item_id, source) values ($1, 'frame:sakura', 'shop')", [A]));
  await assert.rejects(db.query("update public.shop_items set price_wp = 1"));
  await assert.rejects(db.query("select * from public.shop_singles_at($1, now())", [A]));
  await assert.rejects(db.query("select public.shop_bundle_price($1, 'minimalist')", [A]));
});
