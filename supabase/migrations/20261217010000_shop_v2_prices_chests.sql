-- Shop v2, bước 2: giá thật, tỉ lệ ô bán lẻ và 3 loại hòm skin (chủ dự án chốt ngày 17/12/2026).
--
-- Giá skin gốc theo độ hiếm: thường 8.000 · hiếm 14.000 · sử thi 22.000 · huyền thoại 40.000.
-- Bán lẻ (tính trên giá gốc): bộ quân 50% · bàn cờ 30% · khung bàn cờ 10% · nền web 10%.
-- Avatar và khung avatar của skin: mỗi món 10% giá gốc khi mua lẻ, tặng kèm khi mua cả bộ.
-- Bộ skin: giá gốc giảm 20% (chỉ tính các phần chưa có).
--
-- 6 ô bán lẻ: mỗi ô chọn loại món theo trọng số loại, rồi độ hiếm theo trọng số độ hiếm,
-- rồi chia đều cho các món cùng loại và cùng độ hiếm. Tổ hợp không có món nào thì bỏ qua.
--   Loại: hòm 15 · khung avatar 90 · avatar 90 · bộ quân 5 · bàn cờ 15 · khung bàn cờ 25 · nền web 35.
--   Độ hiếm: thường 55 · hiếm 25 · sử thi 15 · huyền thoại 4 · đặc biệt 1 (chưa có skin đặc biệt).
--   Hòm thay độ hiếm bằng loại hòm: thường 70 · hiếm 25 · sử thi 5.
-- Kệ riêng từng người, đổi lúc 00:00 giờ Việt Nam. Món đã có vẫn có thể lên kệ, hiện là đã có và không mua lại được.
--
-- Hòm: thường 5.000 · hiếm 10.000 · sử thi 18.000. Hòm nào chỉ ra skin cùng độ hiếm, chia đều cho các skin đó.
--   Trong hòm: khung bàn cờ 69% · bàn cờ 28% · bộ quân 2,1% · cả bộ 4 phần 0,9%.
--   Trúng món đã có thì hoàn 35% giá hòm. Cả bộ: có đủ 4 phần rồi thì hoàn, còn thiếu thì nhận các phần còn thiếu.
--   Gom đủ 4 phần không thưởng thêm (không tặng avatar, khung avatar).
-- Ảnh nền web riêng (dusk-grid, moss-tiles, star-field) thôi bán: nền web giờ là phần "nền" của từng skin.

-- ---------- Độ hiếm "đặc biệt" ----------
alter table public.skins drop constraint if exists skins_rarity_check;
alter table public.skins add constraint skins_rarity_check
  check (rarity in ('common', 'rare', 'epic', 'legendary', 'special'));
alter table public.shop_items drop constraint if exists shop_items_rarity_check;
alter table public.shop_items add constraint shop_items_rarity_check
  check (rarity in ('common', 'rare', 'epic', 'legendary', 'special'));

-- ---------- Cấu hình ----------
delete from public.shop_config where key like 'weight_%' or key like 'part_share_%' or key = 'chest_duplicate_refund';
insert into public.shop_config (key, value) values
  ('skin_price_common', 8000),
  ('skin_price_rare', 14000),
  ('skin_price_epic', 22000),
  ('skin_price_legendary', 40000),
  ('part_share_pieces', 0.50),
  ('part_share_board', 0.30),
  ('part_share_frame', 0.10),
  ('part_share_background', 0.10),
  ('look_share', 0.10),
  ('weight_common', 55),
  ('weight_rare', 25),
  ('weight_epic', 15),
  ('weight_legendary', 4),
  ('weight_special', 1),
  ('type_weight_chest', 15),
  ('type_weight_avatar_frame', 90),
  ('type_weight_avatar', 90),
  ('type_weight_pieces', 5),
  ('type_weight_board', 15),
  ('type_weight_frame', 25),
  ('type_weight_background', 35),
  ('chest_weight_common', 70),
  ('chest_weight_rare', 25),
  ('chest_weight_epic', 5),
  ('chest_price_common', 5000),
  ('chest_price_rare', 10000),
  ('chest_price_epic', 18000),
  ('chest_odds_frame', 0.69),
  ('chest_odds_board', 0.28),
  ('chest_odds_pieces', 0.021),
  ('chest_odds_set', 0.009),
  ('chest_duplicate_refund', 0.35);

-- ---------- Giá ----------
update public.skins s set price_wp = c.value::integer
from public.shop_config c
where c.key = 'skin_price_' || s.rarity and s.source = 'shop' and s.id <> 'default' and s.price_wp is not null;

update public.shop_items i set price_wp = round(s.price_wp * c.value)::integer, rarity = s.rarity
from public.skins s, public.shop_config c
where i.kind = 'skin_part' and s.id = i.skin_id and c.key = 'part_share_' || i.part and s.price_wp is not null;

update public.shop_items i set price_wp = round(s.price_wp * public.shop_cfg('look_share'))::integer, rarity = s.rarity
from public.skins s
where i.kind in ('avatar', 'avatar_frame') and s.id = i.skin_id and s.price_wp is not null;

update public.shop_items set active = false where kind = 'wallpaper';

-- ---------- Hòm ----------
drop function if exists public.open_chest(text, uuid);
drop table if exists public.chest_drops;
delete from public.shop_items where kind = 'chest';
insert into public.shop_items (id, kind, value, rarity, price_wp, active, in_rotation, placeholder_art, sort)
select 'chest:' || r.rarity, 'chest', r.rarity, r.rarity, public.shop_cfg('chest_price_' || r.rarity)::integer, true, true, true, 9000 + r.ord
from (values ('common', 1), ('rare', 2), ('epic', 3)) as r (rarity, ord);

-- Người đã có cả skin từ trước (mua cả skin ở shop cũ) được tặng avatar và khung avatar của skin đó, như mua cả bộ.
insert into public.user_items (user_id, item_id, source)
select u.user_id, i.id, 'bundle'
from public.user_skins u
join public.shop_items i on i.skin_id = u.skin_id and i.kind in ('avatar', 'avatar_frame')
on conflict do nothing;

-- ---------- Hàm nội bộ ----------
-- Skin đang bán (đủ 4 phần) theo độ hiếm: nguồn của bộ skin và của hòm.
create function public.shop_skin_pool(p_rarity text)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select s.id from public.skins s
  where s.active and s.source = 'shop' and s.id <> 'default' and (p_rarity is null or s.rarity = p_rarity)
    and (select count(*) from public.shop_items i
         where i.kind = 'skin_part' and i.skin_id = s.id and i.active and i.price_wp is not null) = 4
  order by s.id;
$$;

-- 6 món lẻ của người chơi trong cửa sổ 24 giờ chứa p_at.
-- Trọng số một món = trọng số loại × trọng số độ hiếm (hoặc loại hòm) ÷ số món cùng loại và độ hiếm.
create or replace function public.shop_singles_at(p_user uuid, p_at timestamptz)
returns table (slot integer, item_id text, starts_at timestamptz, ends_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with w as (select * from public.shop_window('single', p_at)),
  cfg as (select public.shop_cfg('per_player_singles') = 1 as per_player),
  typed as (
    select i.id, i.rarity, case when i.kind = 'skin_part' then i.part else i.kind end as type_key, i.kind
    from public.shop_items i
    where i.active and i.in_rotation and i.price_wp is not null
      and (i.kind <> 'chest' or exists (select 1 from public.shop_skin_pool(i.value)))
  ),
  weighted as (
    select t.id,
      coalesce(public.shop_cfg('type_weight_' || t.type_key), 0)::double precision
        * coalesce(public.shop_cfg(case when t.kind = 'chest' then 'chest_weight_' else 'weight_' end || t.rarity), 0)::double precision
        / count(*) over (partition by t.type_key, t.rarity) as weight
    from typed t
  ),
  ranked as (
    select p.id,
      row_number() over (
        order by -ln(public.shop_hash01(
          'single:' || w.idx || ':' || case when cfg.per_player and p_user is not null then p_user::text else 'all' end || ':' || p.id
        )) / p.weight, p.id
      ) as rn
    from weighted p cross join w cross join cfg
    where p.weight > 0
  )
  select r.rn::integer, r.id, w.starts_at, w.ends_at
  from ranked r cross join w
  where r.rn <= public.shop_cfg('single_slots')
  order by r.rn;
$$;

revoke execute on function public.shop_skin_pool(text) from public, anon, authenticated;
revoke execute on function public.shop_singles_at(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.shop_singles_at(uuid, timestamptz) to service_role;

-- ---------- RPC cho trình duyệt ----------
create or replace function public.get_shop()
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
        ),
        -- Tặng kèm khi mua cả bộ.
        'extras', coalesce((
          select jsonb_agg(jsonb_build_object('id', i.id, 'kind', i.kind, 'value', i.value,
            'owned', public.shop_owns_item(uid, i.id)) order by i.sort)
          from public.shop_items i where i.kind in ('avatar', 'avatar_frame') and i.skin_id = b.skin_id and i.active
        ), '[]'::jsonb)
      ) order by b.slot)
      from public.shop_bundles_at(now()) b
      cross join lateral public.shop_bundle_price(uid, b.skin_id) p
    ), '[]'::jsonb),
    'bundlesEndAt', (select ends_at from public.shop_window('bundle', now())),
    'singles', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slot', s.slot, 'id', i.id, 'kind', i.kind, 'skinId', i.skin_id, 'part', i.part, 'value', i.value,
        'rarity', i.rarity, 'price', i.price_wp, 'placeholder', i.placeholder_art,
        'owned', i.kind <> 'chest' and public.shop_owns_item(uid, i.id)
      ) order by s.slot)
      from public.shop_singles_at(uid, now()) s
      join public.shop_items i on i.id = s.item_id
    ), '[]'::jsonb),
    'singlesEndAt', (select ends_at from public.shop_window('single', now())),
    'chests', '[]'::jsonb,
    'chestOdds', jsonb_build_object(
      'frame', public.shop_cfg('chest_odds_frame'),
      'board', public.shop_cfg('chest_odds_board'),
      'pieces', public.shop_cfg('chest_odds_pieces'),
      'set', public.shop_cfg('chest_odds_set'),
      'refund', public.shop_cfg('chest_duplicate_refund')
    )
  ) into result;
  return result;
end;
$$;

-- Mua 1 món lẻ (không phải hòm) đang có trong 6 ô của mình. Trả số dư mới.
--   P0001 không đủ Wpoint · P0002 không có trên kệ (hòm mở bằng open_chest) · P0003 đã có
create or replace function public.buy_shop_item(p_item_id text)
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

  select * into item from public.shop_items i
    where i.id = p_item_id and i.active and i.price_wp is not null and i.kind <> 'chest';
  if not found or not exists (select 1 from public.shop_singles_at(uid, now()) s where s.item_id = p_item_id) then
    raise exception 'item not for sale' using errcode = 'P0002';
  end if;
  if public.shop_owns_item(uid, p_item_id) then raise exception 'already owned' using errcode = 'P0003'; end if;

  new_balance := public.wp_apply(uid, -item.price_wp, 'purchase', 'item:' || p_item_id);
  insert into public.user_items (user_id, item_id, source) values (uid, p_item_id, 'shop') on conflict do nothing;

  -- Gom đủ 4 phần thì trang bị cả skin một lần được (không tặng thêm gì).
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

-- Mua cả bộ: 4 phần (chỉ trả phần chưa có, đã giảm) và tặng avatar, khung avatar của skin.
create or replace function public.buy_bundle(p_skin_id text)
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
  where i.skin_id = p_skin_id and i.active and i.kind in ('skin_part', 'avatar', 'avatar_frame')
  on conflict do nothing;
  insert into public.user_skins (user_id, skin_id, source) values (uid, p_skin_id, 'shop') on conflict do nothing;
  return new_balance;
end;
$$;

-- Mở hòm đang có trên kệ hôm nay của mình (mở nhiều lần được). p_request_id chống bấm trùng.
-- Trả { chest, skinId, prize: frame|board|pieces|set, items: [món nhận], refund, balance }.
--   P0001 không đủ Wpoint · P0002 hòm không có trên kệ · P0005 request đã dùng
create function public.open_chest(p_chest_id text, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  chest public.shop_items;
  ref text;
  roll double precision;
  total double precision;
  prize text;
  skin text;
  parts text[];
  missing text[];
  new_balance integer;
  refund integer := 0;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  insert into public.wallets (user_id) values (uid) on conflict do nothing;
  perform 1 from public.wallets w where w.user_id = uid for update;

  select * into chest from public.shop_items i
    where i.id = p_chest_id and i.kind = 'chest' and i.active and i.price_wp is not null;
  if not found or not exists (select 1 from public.shop_singles_at(uid, now()) s where s.item_id = p_chest_id) then
    raise exception 'chest not for sale' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.wpoint_ledger l where l.user_id = uid and l.reason = 'purchase'
             and l.ref like 'chest:%:' || p_request_id::text) then
    raise exception 'request already used' using errcode = 'P0005';
  end if;

  ref := 'chest:' || chest.value || ':' || p_request_id::text;
  new_balance := public.wp_apply(uid, -chest.price_wp, 'purchase', ref);

  -- Skin: chia đều trong các skin cùng độ hiếm với hòm.
  select p.id into skin from public.shop_skin_pool(chest.value) as p (id) order by random() limit 1;
  if skin is null then raise exception 'chest not for sale' using errcode = 'P0002'; end if;

  -- Món: khung bàn cờ / bàn cờ / bộ quân / cả bộ theo tỉ lệ trong hòm.
  total := public.shop_cfg('chest_odds_frame') + public.shop_cfg('chest_odds_board')
    + public.shop_cfg('chest_odds_pieces') + public.shop_cfg('chest_odds_set');
  roll := random() * total;
  prize := case
    when roll < public.shop_cfg('chest_odds_frame') then 'frame'
    when roll < public.shop_cfg('chest_odds_frame') + public.shop_cfg('chest_odds_board') then 'board'
    when roll < public.shop_cfg('chest_odds_frame') + public.shop_cfg('chest_odds_board') + public.shop_cfg('chest_odds_pieces') then 'pieces'
    else 'set'
  end;

  parts := case when prize = 'set' then array['background', 'board', 'pieces', 'frame'] else array[prize] end;
  select coalesce(array_agg(i.id order by i.sort), '{}') into missing
  from public.shop_items i
  where i.kind = 'skin_part' and i.skin_id = skin and i.active and i.part = any (parts)
    and not public.shop_owns_part(uid, skin, i.part);

  if cardinality(missing) = 0 then
    refund := floor(chest.price_wp * public.shop_cfg('chest_duplicate_refund'))::integer;
    if refund > 0 then new_balance := public.wp_apply(uid, refund, 'refund', ref); end if;
  else
    insert into public.user_items (user_id, item_id, source)
    select uid, unnest(missing), 'chest' on conflict do nothing;
    if not exists (
      select 1 from public.shop_items i
      where i.kind = 'skin_part' and i.skin_id = skin and i.active and not public.shop_owns_part(uid, skin, i.part)
    ) then
      insert into public.user_skins (user_id, skin_id, source) values (uid, skin, 'shop') on conflict do nothing;
    end if;
  end if;
  return jsonb_build_object('chest', chest.value, 'skinId', skin, 'prize', prize, 'items', to_jsonb(missing),
    'refund', refund, 'balance', new_balance);
end;
$$;

revoke execute on function public.open_chest(text, uuid) from public, anon;
grant execute on function public.open_chest(text, uuid) to authenticated;
