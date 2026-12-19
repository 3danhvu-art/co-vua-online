-- Shop v2: bán theo bộ (bundle) và bán lẻ (single), thêm mặt hàng mới.
--
-- Skin tách thành 4 phần bán lẻ: nền (background), bàn cờ (board), bộ quân (pieces), khung bàn cờ (frame).
-- Mỗi phần mang theo hiệu ứng của nó và không tắt được (web/src/ui/skinParts.ts ghi phần nào giữ hiệu ứng nào).
-- Mặt hàng mới: khung avatar, avatar nhỏ, ảnh nền web, hòm quay skin.
--
-- Hai khu bán, xoay vòng theo cửa sổ thời gian tính trên máy chủ:
--   * Bộ skin: 2 bộ, đổi mỗi 7 ngày, chung cho mọi người, giảm 20%, chỉ mua cả bộ.
--   * Lẻ: 6 món, đổi mỗi 24 giờ cùng một mốc giờ cho mọi người; mỗi người một bộ 6 món riêng (kiểu Valorant).
--   Chọn ngẫu nhiên có trọng số theo độ hiếm, tất định theo cửa sổ (băm md5), nên tải lại trang không đổi món.
--
-- GIÁ VÀ TỈ LỆ LÀ GIÁ TẠM (PLACEHOLDER): chủ dự án sẽ chốt sau. Chỉnh trong shop_config và shop_items, không cần sửa logic.
-- Hòm quay để active = false cho tới khi có giá và tỉ lệ thật.
--
-- Người đã mua cả skin (user_skins) được coi là có đủ 4 phần, không cần chép dữ liệu.

-- ---------- Cấu hình ----------
create table public.shop_config (
  key text primary key,
  value numeric not null
);

alter table public.shop_config enable row level security;
revoke all on public.shop_config from anon, authenticated;
grant select on public.shop_config to anon, authenticated;
create policy "shop config is readable by everyone" on public.shop_config for select to anon, authenticated using (true);

insert into public.shop_config (key, value) values
  -- Mốc tính cửa sổ: 00:00 thứ Hai 14/12/2026 giờ Việt Nam (epoch giây). Lẻ đổi lúc 00:00 giờ VN mỗi ngày, bộ đổi 00:00 thứ Hai.
  ('anchor_epoch', 1797181200),
  ('single_slots', 6),
  ('single_hours', 24),
  ('bundle_slots', 2),
  ('bundle_days', 7),
  ('bundle_discount', 0.20),
  -- 1 = mỗi người một bộ 6 món lẻ (Valorant); 0 = mọi người thấy cùng 6 món.
  ('per_player_singles', 1),
  -- PLACEHOLDER: trọng số xuất hiện theo độ hiếm (tỉ lệ tương đối, không cần cộng ra 100).
  ('weight_common', 60),
  ('weight_rare', 25),
  ('weight_epic', 11),
  ('weight_legendary', 4),
  -- PLACEHOLDER: giá phần skin = giá skin cũ × tỉ lệ dưới (cộng lại = 1, nên bộ giảm 20% rẻ hơn giá skin cũ).
  ('part_share_background', 0.30),
  ('part_share_board', 0.25),
  ('part_share_pieces', 0.35),
  ('part_share_frame', 0.10),
  -- PLACEHOLDER: mở hòm trúng món đã có thì trả lại tỉ lệ này của giá hòm.
  ('chest_duplicate_refund', 0.50);

-- ---------- Danh mục mặt hàng ----------
create table public.shop_items (
  id text primary key,
  kind text not null check (kind in ('skin_part', 'avatar_frame', 'avatar', 'wallpaper', 'chest')),
  -- skin_part: skin gốc và phần nào. Món khác có thể gắn skin gốc để lấy màu, không bắt buộc.
  skin_id text references public.skins (id),
  part text check (part in ('background', 'board', 'pieces', 'frame')),
  -- Giá trị khi trang bị: id skin (skin_part), id khung, id avatar, id ảnh nền. Hòm: id hòm.
  value text not null,
  rarity text not null check (rarity in ('common', 'rare', 'epic', 'legendary')),
  price_wp integer check (price_wp > 0),
  active boolean not null default false,
  -- false = không vào 6 ô lẻ (hòm quay bán ở chỗ riêng).
  in_rotation boolean not null default true,
  -- Hình tạm, chờ AI art vẽ.
  placeholder_art boolean not null default false,
  sort integer not null default 0,
  check ((kind = 'skin_part') = (part is not null)),
  check (kind <> 'skin_part' or skin_id is not null),
  unique (kind, value, part)
);

alter table public.shop_items enable row level security;
revoke all on public.shop_items from anon, authenticated;
grant select on public.shop_items to anon, authenticated;
create policy "shop items are readable by everyone" on public.shop_items for select to anon, authenticated using (true);

-- 4 phần cho mỗi skin bán trong shop (phần bật khi skin bật). Giá tạm = giá skin cũ × tỉ lệ phần, làm tròn tới 50.
insert into public.shop_items (id, kind, skin_id, part, value, rarity, price_wp, active, sort)
select s.id || ':' || p.part, 'skin_part', s.id, p.part, s.id, s.rarity,
  greatest(50, (round(s.price_wp * c.value / 50.0) * 50)::integer), s.active, s.sort * 10 + p.ord
from public.skins s
cross join (values ('background', 1), ('board', 2), ('pieces', 3), ('frame', 4)) as p (part, ord)
join public.shop_config c on c.key = 'part_share_' || p.part
where s.source = 'shop' and s.price_wp is not null and s.id <> 'default';

-- Avatar nhỏ: quân Vua của từng skin (hình có sẵn). Khung avatar: mượn khung bàn cờ của skin (hình tạm).
-- PLACEHOLDER giá theo độ hiếm.
insert into public.shop_items (id, kind, skin_id, value, rarity, price_wp, active, placeholder_art, sort) values
  ('avatar:pet-king',       'avatar', 'pet-board',        'pet-king',       'common',    800, true, false, 1000),
  ('avatar:sakura-king',    'avatar', 'sakura-blossom',   'sakura-king',    'rare',     1200, true, false, 1010),
  ('avatar:crimson-king',   'avatar', 'royal-crimson',    'crimson-king',   'epic',     2000, true, false, 1020),
  ('avatar:horrorfic-king', 'avatar', 'horrorfic-chess',  'horrorfic-king', 'legendary', 3500, true, false, 1030),
  ('avatar:sunmoon-king',   'avatar', 'sun-moon-goddess', 'sunmoon-king',   'legendary', 3500, true, false, 1040),
  ('avatar:minimal-king',   'avatar', 'minimalist',       'minimal-king',   'legendary', 3500, true, false, 1050),
  ('frame:pet',       'avatar_frame', 'pet-board',        'pet',       'common',    600, true, true, 2000),
  ('frame:sakura',    'avatar_frame', 'sakura-blossom',   'sakura',    'rare',     1000, true, true, 2010),
  ('frame:crimson',   'avatar_frame', 'royal-crimson',    'crimson',   'epic',     1800, true, true, 2020),
  ('frame:horrorfic', 'avatar_frame', 'horrorfic-chess',  'horrorfic', 'legendary', 3000, true, true, 2030),
  ('frame:sunmoon',   'avatar_frame', 'sun-moon-goddess', 'sunmoon',   'legendary', 3000, true, true, 2040),
  ('frame:minimal',   'avatar_frame', 'minimalist',       'minimal',   'legendary', 3000, true, true, 2050),
  ('wallpaper:dusk-grid',  'wallpaper', null, 'dusk-grid',  'common', 900,  true, true, 3000),
  ('wallpaper:moss-tiles', 'wallpaper', null, 'moss-tiles', 'rare',   1500, true, true, 3010),
  ('wallpaper:star-field', 'wallpaper', null, 'star-field', 'epic',   2500, true, true, 3020);

-- Hòm quay: chưa bán (active = false) tới khi có giá và tỉ lệ.
insert into public.shop_items (id, kind, value, rarity, price_wp, active, in_rotation, placeholder_art, sort) values
  ('chest:basic', 'chest', 'basic', 'rare', 1500, false, false, true, 9000);

-- Món có thể ra từ hòm, trọng số tương đối. PLACEHOLDER: mọi món đang bán, trọng số theo độ hiếm.
create table public.chest_drops (
  chest_id text not null references public.shop_items (id) on delete cascade,
  item_id text not null references public.shop_items (id) on delete cascade,
  weight numeric not null check (weight > 0),
  primary key (chest_id, item_id)
);

alter table public.chest_drops enable row level security;
revoke all on public.chest_drops from anon, authenticated;
grant select on public.chest_drops to anon, authenticated;
create policy "chest drops are readable by everyone" on public.chest_drops for select to anon, authenticated using (true);

insert into public.chest_drops (chest_id, item_id, weight)
select 'chest:basic', i.id, c.value
from public.shop_items i
join public.shop_config c on c.key = 'weight_' || i.rarity
where i.kind <> 'chest' and i.active;

-- ---------- Sở hữu ----------
create table public.user_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null references public.shop_items (id),
  source text not null check (source in ('shop', 'bundle', 'chest', 'event', 'admin')),
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.user_items enable row level security;
revoke all on public.user_items from anon, authenticated;
grant select on public.user_items to authenticated;
create policy "owners read their items" on public.user_items for select to authenticated
  using ((select auth.uid()) = user_id);

-- ---------- Trang bị theo phần ----------
alter table public.profiles
  add column equipped_background text not null default 'default' references public.skins (id),
  add column equipped_board text not null default 'default' references public.skins (id),
  add column equipped_pieces text not null default 'default' references public.skins (id),
  add column equipped_frame text not null default 'default' references public.skins (id),
  add column wallpaper text not null default 'none';

update public.profiles set
  equipped_background = equipped_skin,
  equipped_board = equipped_skin,
  equipped_pieces = equipped_skin,
  equipped_frame = equipped_skin;

-- Avatar và khung giờ có cả món mua trong shop: bỏ CHECK cố định, set_profile_look kiểm tra.
alter table public.profiles
  drop constraint if exists profiles_avatar_check,
  drop constraint if exists profiles_frame_check;

-- ---------- Hàm nội bộ ----------
create function public.shop_cfg(p_key text)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$ select value from public.shop_config where key = p_key $$;

-- Số (0, 1) tất định từ một chuỗi.
create function public.shop_hash01(p text)
returns double precision
language sql
immutable
set search_path = ''
as $$ select ((('x' || substr(md5(p), 1, 13))::bit(52)::bigint)::double precision + 0.5) / 4503599627370496.0 $$;

-- Cửa sổ xoay vòng chứa p_at. p_kind: 'single' | 'bundle'.
create function public.shop_window(p_kind text, p_at timestamptz)
returns table (idx bigint, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with p as (
    select public.shop_cfg('anchor_epoch')::bigint as anchor,
      case p_kind
        when 'single' then (public.shop_cfg('single_hours') * 3600)::bigint
        else (public.shop_cfg('bundle_days') * 86400)::bigint
      end as period
  ), i as (
    select floor((extract(epoch from p_at) - p.anchor) / p.period)::bigint as idx, p.anchor, p.period from p
  )
  select i.idx, to_timestamp(i.anchor + i.idx * i.period), to_timestamp(i.anchor + (i.idx + 1) * i.period) from i;
$$;

create function public.shop_rarity_weight(p_rarity text)
returns double precision
language sql
stable
security definer
set search_path = ''
as $$ select greatest(coalesce(public.shop_cfg('weight_' || p_rarity), 0), 0.000001)::double precision $$;

-- Có phần này chưa: mua lẻ, hoặc đã có cả skin.
create function public.shop_owns_part(p_user uuid, p_skin text, p_part text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_skin = 'default'
    or exists (select 1 from public.user_skins u where u.user_id = p_user and u.skin_id = p_skin)
    or exists (select 1 from public.user_items u where u.user_id = p_user and u.item_id = p_skin || ':' || p_part);
$$;

create function public.shop_owns_item(p_user uuid, p_item text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.user_items u where u.user_id = p_user and u.item_id = p_item)
    or exists (
      select 1 from public.shop_items i
      join public.user_skins u on u.skin_id = i.skin_id and u.user_id = p_user
      where i.id = p_item and i.kind = 'skin_part'
    );
$$;

-- 2 bộ skin của cửa sổ 7 ngày chứa p_at. Chỉ skin có đủ 4 phần đang bán. Chung cho mọi người.
-- Chọn có trọng số không lặp: khoá = -ln(u) / trọng số, lấy khoá nhỏ nhất.
create function public.shop_bundles_at(p_at timestamptz)
returns table (slot integer, skin_id text, rarity text, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with w as (select * from public.shop_window('bundle', p_at)),
  pool as (
    select s.id, s.rarity from public.skins s
    where s.active and s.source = 'shop' and s.id <> 'default'
      and (select count(*) from public.shop_items i
           where i.kind = 'skin_part' and i.skin_id = s.id and i.active and i.price_wp is not null) = 4
  ),
  ranked as (
    select p.id, p.rarity,
      row_number() over (order by -ln(public.shop_hash01('bundle:' || w.idx || ':' || p.id)) / public.shop_rarity_weight(p.rarity), p.id) as rn
    from pool p cross join w
  )
  select r.rn::integer, r.id, r.rarity, w.starts_at, w.ends_at
  from ranked r cross join w
  where r.rn <= public.shop_cfg('bundle_slots')
  order by r.rn;
$$;

-- 6 món lẻ của người chơi trong cửa sổ 24 giờ chứa p_at.
-- Mỗi người một bộ (per_player_singles = 1). Món đã có từ trước khi cửa sổ mở không vào, để kệ không đổi giữa ngày khi mua.
create function public.shop_singles_at(p_user uuid, p_at timestamptz)
returns table (slot integer, item_id text, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with w as (select * from public.shop_window('single', p_at)),
  cfg as (select public.shop_cfg('per_player_singles') = 1 as per_player),
  pool as (
    select i.id, i.rarity from public.shop_items i, cfg, w
    where i.active and i.in_rotation and i.kind <> 'chest' and i.price_wp is not null
      and (not cfg.per_player or p_user is null or not exists (
        select 1 from public.user_items u where u.user_id = p_user and u.item_id = i.id and u.acquired_at < w.starts_at
      ))
      and (not cfg.per_player or p_user is null or i.kind <> 'skin_part' or not exists (
        select 1 from public.user_skins u where u.user_id = p_user and u.skin_id = i.skin_id and u.acquired_at < w.starts_at
      ))
  ),
  ranked as (
    select p.id,
      row_number() over (
        order by -ln(public.shop_hash01(
          'single:' || w.idx || ':' || case when cfg.per_player and p_user is not null then p_user::text else 'all' end || ':' || p.id
        )) / public.shop_rarity_weight(p.rarity), p.id
      ) as rn
    from pool p cross join w cross join cfg
  )
  select r.rn::integer, r.id, w.starts_at, w.ends_at
  from ranked r cross join w
  where r.rn <= public.shop_cfg('single_slots')
  order by r.rn;
$$;

-- Giá bộ cho người chơi: giá gốc (tổng 4 phần), giá phải trả (các phần chưa có, đã giảm), số phần chưa có.
create function public.shop_bundle_price(p_user uuid, p_skin text)
returns table (full_price integer, price integer, missing integer)
language sql
stable
security definer
set search_path = ''
as $$
  with parts as (
    select i.part, i.price_wp, public.shop_owns_part(p_user, p_skin, i.part) as owned
    from public.shop_items i where i.kind = 'skin_part' and i.skin_id = p_skin and i.active
  )
  select
    coalesce(sum(price_wp), 0)::integer,
    round(coalesce(sum(price_wp) filter (where not owned), 0) * (1 - public.shop_cfg('bundle_discount')))::integer,
    (count(*) filter (where not owned))::integer
  from parts;
$$;

revoke execute on function public.shop_cfg(text) from public, anon, authenticated;
revoke execute on function public.shop_window(text, timestamptz) from public, anon, authenticated;
revoke execute on function public.shop_rarity_weight(text) from public, anon, authenticated;
revoke execute on function public.shop_owns_part(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.shop_owns_item(uuid, text) from public, anon, authenticated;
revoke execute on function public.shop_bundles_at(timestamptz) from public, anon, authenticated;
revoke execute on function public.shop_singles_at(uuid, timestamptz) from public, anon, authenticated;
revoke execute on function public.shop_bundle_price(uuid, text) from public, anon, authenticated;
grant execute on function public.shop_bundles_at(timestamptz) to service_role;
grant execute on function public.shop_singles_at(uuid, timestamptz) to service_role;

-- ---------- RPC cho trình duyệt ----------

-- Kệ hiện tại của người đang đăng nhập.
create function public.get_shop()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  result jsonb;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;

  select jsonb_build_object(
    'now', now(),
    'discount', public.shop_cfg('bundle_discount'),
    'bundles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slot', b.slot, 'skinId', b.skin_id, 'rarity', b.rarity, 'endsAt', b.ends_at,
        'fullPrice', p.full_price, 'price', p.price, 'missing', p.missing,
        'parts', (
          select jsonb_agg(jsonb_build_object('id', i.id, 'part', i.part, 'price', i.price_wp,
            'owned', public.shop_owns_part(uid, b.skin_id, i.part)) order by i.sort)
          from public.shop_items i where i.kind = 'skin_part' and i.skin_id = b.skin_id and i.active
        )
      ) order by b.slot)
      from public.shop_bundles_at(now()) b
      cross join lateral public.shop_bundle_price(uid, b.skin_id) p
    ), '[]'::jsonb),
    'bundlesEndAt', (select ends_at from public.shop_window('bundle', now())),
    'singles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slot', s.slot, 'id', i.id, 'kind', i.kind, 'skinId', i.skin_id, 'part', i.part, 'value', i.value,
        'rarity', i.rarity, 'price', i.price_wp, 'placeholder', i.placeholder_art,
        'owned', public.shop_owns_item(uid, i.id)
      ) order by s.slot)
      from public.shop_singles_at(uid, now()) s
      join public.shop_items i on i.id = s.item_id
    ), '[]'::jsonb),
    'singlesEndAt', (select ends_at from public.shop_window('single', now())),
    'chests', coalesce((
      select jsonb_agg(jsonb_build_object('id', i.id, 'value', i.value, 'rarity', i.rarity, 'price', i.price_wp) order by i.sort)
      from public.shop_items i where i.kind = 'chest' and i.active and i.price_wp is not null
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

revoke execute on function public.get_shop() from public, anon;
grant execute on function public.get_shop() to authenticated;

-- Mua 1 món lẻ đang có trong 6 ô của mình. Trả số dư mới.
--   P0001 không đủ Wpoint · P0002 không có trên kệ · P0003 đã có
create function public.buy_shop_item(p_item_id text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  item public.shop_items;
  new_balance integer;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  insert into public.wallets (user_id) values (uid) on conflict do nothing;
  perform 1 from public.wallets w where w.user_id = uid for update;

  select * into item from public.shop_items i where i.id = p_item_id and i.active and i.price_wp is not null;
  if not found or not exists (select 1 from public.shop_singles_at(uid, now()) s where s.item_id = p_item_id) then
    raise exception 'item not for sale' using errcode = 'P0002';
  end if;
  if public.shop_owns_item(uid, p_item_id) then raise exception 'already owned' using errcode = 'P0003'; end if;

  new_balance := public.wp_apply(uid, -item.price_wp, 'purchase', 'item:' || p_item_id);
  insert into public.user_items (user_id, item_id, source) values (uid, p_item_id, 'shop') on conflict do nothing;

  -- Gom đủ 4 phần thì coi như có cả skin (trang bị cả bộ một lần được).
  if item.kind = 'skin_part' and not exists (
    select 1 from public.shop_items i
    where i.kind = 'skin_part' and i.skin_id = item.skin_id and i.active
      and not public.shop_owns_part(uid, item.skin_id, i.part)
  ) then
    insert into public.user_skins (user_id, skin_id, source) values (uid, item.skin_id, 'shop') on conflict do nothing;
  end if;
  return new_balance;
end;
$$;

revoke execute on function public.buy_shop_item(text) from public, anon;
grant execute on function public.buy_shop_item(text) to authenticated;

-- Mua cả bộ đang bán tuần này. Chỉ trả cho các phần chưa có, đã giảm giá. Trả số dư mới.
create function public.buy_bundle(p_skin_id text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cost record;
  new_balance integer;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  insert into public.wallets (user_id) values (uid) on conflict do nothing;
  perform 1 from public.wallets w where w.user_id = uid for update;

  if not exists (select 1 from public.shop_bundles_at(now()) b where b.skin_id = p_skin_id) then
    raise exception 'bundle not for sale' using errcode = 'P0002';
  end if;
  select * into cost from public.shop_bundle_price(uid, p_skin_id);
  if cost.missing = 0 then raise exception 'already owned' using errcode = 'P0003'; end if;

  new_balance := public.wp_apply(uid, -cost.price, 'purchase', 'bundle:' || p_skin_id);
  insert into public.user_items (user_id, item_id, source)
  select uid, i.id, 'bundle' from public.shop_items i
  where i.kind = 'skin_part' and i.skin_id = p_skin_id and i.active
  on conflict do nothing;
  insert into public.user_skins (user_id, skin_id, source) values (uid, p_skin_id, 'shop') on conflict do nothing;
  return new_balance;
end;
$$;

revoke execute on function public.buy_bundle(text) from public, anon;
grant execute on function public.buy_bundle(text) to authenticated;

-- Mở hòm. Chưa dùng được khi hòm còn active = false. Trả món nhận được và số dư.
-- Trúng món đã có thì quay lại trong các món chưa có; có hết rồi thì hoàn chest_duplicate_refund × giá hòm.
create function public.open_chest(p_chest_id text, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  chest public.shop_items;
  won text;
  new_balance integer;
  refund integer := 0;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  insert into public.wallets (user_id) values (uid) on conflict do nothing;
  perform 1 from public.wallets w where w.user_id = uid for update;

  select * into chest from public.shop_items i
    where i.id = p_chest_id and i.kind = 'chest' and i.active and i.price_wp is not null;
  if not found then raise exception 'chest not for sale' using errcode = 'P0002'; end if;
  if exists (select 1 from public.wpoint_ledger l where l.user_id = uid and l.reason = 'purchase'
             and l.ref = 'chest:' || p_request_id) then
    raise exception 'request already used' using errcode = 'P0005';
  end if;

  new_balance := public.wp_apply(uid, -chest.price_wp, 'purchase', 'chest:' || p_request_id);

  select d.item_id into won
  from public.chest_drops d join public.shop_items i on i.id = d.item_id
  where d.chest_id = p_chest_id and i.active and not public.shop_owns_item(uid, d.item_id)
  order by -ln(greatest(random(), 1e-12)) / d.weight
  limit 1;

  if won is null then
    refund := floor(chest.price_wp * public.shop_cfg('chest_duplicate_refund'))::integer;
    if refund > 0 then new_balance := public.wp_apply(uid, refund, 'refund', 'chest:' || p_request_id); end if;
  else
    insert into public.user_items (user_id, item_id, source) values (uid, won, 'chest');
  end if;
  return jsonb_build_object('itemId', won, 'refund', refund, 'balance', new_balance);
end;
$$;

revoke execute on function public.open_chest(text, uuid) from public, anon;
grant execute on function public.open_chest(text, uuid) to authenticated;

-- Trang bị một phần skin. Có phần đó (hoặc cả skin) mới được.
create function public.equip_skin_part(p_part text, p_skin_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_part not in ('background', 'board', 'pieces', 'frame') then raise exception 'bad part' using errcode = '22023'; end if;
  if not exists (select 1 from public.skins s where s.id = p_skin_id) then raise exception 'no skin' using errcode = 'P0004'; end if;
  if not public.shop_owns_part(uid, p_skin_id, p_part) then raise exception 'part not owned' using errcode = 'P0004'; end if;
  update public.profiles set
    equipped_background = case when p_part = 'background' then p_skin_id else equipped_background end,
    -- equipped_skin giữ nghĩa cũ: skin của trang (nền), cho web bản cũ.
    equipped_skin = case when p_part = 'background' then p_skin_id else equipped_skin end,
    equipped_board = case when p_part = 'board' then p_skin_id else equipped_board end,
    equipped_pieces = case when p_part = 'pieces' then p_skin_id else equipped_pieces end,
    equipped_frame = case when p_part = 'frame' then p_skin_id else equipped_frame end
  where id = uid;
end;
$$;

revoke execute on function public.equip_skin_part(text, text) from public, anon;
grant execute on function public.equip_skin_part(text, text) to authenticated;

-- Trang bị cả skin: giờ đặt cả 4 phần.
create or replace function public.equip_skin(p_skin_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_skin_id <> 'default' and not exists (
    select 1 from public.user_skins u where u.user_id = uid and u.skin_id = p_skin_id
  ) then
    raise exception 'skin not owned' using errcode = 'P0004';
  end if;
  update public.profiles set
    equipped_skin = p_skin_id, equipped_background = p_skin_id, equipped_board = p_skin_id,
    equipped_pieces = p_skin_id, equipped_frame = p_skin_id
  where id = uid;
end;
$$;

-- Ảnh nền web: 'none' hoặc ảnh đã mua.
create function public.set_wallpaper(p_wallpaper text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_wallpaper <> 'none' and not public.shop_owns_item(uid, 'wallpaper:' || p_wallpaper) then
    raise exception 'wallpaper not owned' using errcode = 'P0004';
  end if;
  update public.profiles set wallpaper = p_wallpaper where id = uid;
end;
$$;

revoke execute on function public.set_wallpaper(text) from public, anon;
grant execute on function public.set_wallpaper(text) to authenticated;

-- Avatar và khung: loại miễn phí như cũ, loại trong shop phải đã mua.
--   23514 giá trị lạ · P0004 chưa mua
create or replace function public.set_profile_look(p_avatar text, p_frame text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_avatar not in ('auto', 'king', 'queen', 'rook', 'bishop', 'knight', 'pawn') then
    if not exists (select 1 from public.shop_items i where i.id = 'avatar:' || p_avatar) then
      raise exception 'invalid avatar' using errcode = '23514';
    end if;
    if not public.shop_owns_item(uid, 'avatar:' || p_avatar) then
      raise exception 'avatar not owned' using errcode = 'P0004';
    end if;
  end if;
  if p_frame not in ('none', 'wood', 'silver', 'gold', 'ruby', 'neon') then
    if not exists (select 1 from public.shop_items i where i.id = 'frame:' || p_frame) then
      raise exception 'invalid frame' using errcode = '23514';
    end if;
    if not public.shop_owns_item(uid, 'frame:' || p_frame) then
      raise exception 'frame not owned' using errcode = 'P0004';
    end if;
  end if;
  update public.profiles set avatar = p_avatar, frame = p_frame where id = uid;
end;
$$;

-- Skin cả bộ giờ chỉ bán qua khu Bộ skin (buy_bundle). Web bản cũ gọi buy_skin sẽ nhận "không bán".
create or replace function public.buy_skin(p_skin_id text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'skin not for sale' using errcode = 'P0002';
end;
$$;
