-- Skin Picasso (thường) lên shop, theo giá shop v2 đã chốt ngày 17/12/2026:
--   giá gốc = skin_price_common (8.000), bán lẻ theo part_share_*: bộ quân 50% · bàn cờ 30% · khung bàn cờ 10% · nền web 10%.
-- Theo Ngày/Đêm như skin huyền thoại (base_theme null): Ngày phe trắng, Đêm phe đen.
-- Chỉ bán 4 phần skin. Picasso chưa có hình avatar và khung avatar, nên chưa có món avatar:/frame: và mua cả bộ chưa tặng kèm gì.
-- Từ giờ Picasso vào cả vòng bộ skin 7 ngày, 6 ô lẻ và hòm thường (chia đều với Pet Board).

do $$
begin
  if public.shop_cfg('skin_price_common') is null then
    raise exception 'shop_config thiếu skin_price_common';
  end if;
end $$;

insert into public.skins (id, base_theme, price_wp, source, rarity, active, sort, released_at)
values ('picasso', null, public.shop_cfg('skin_price_common')::integer, 'shop', 'common', true, 70, now())
on conflict (id) do update set
  base_theme = excluded.base_theme,
  price_wp = excluded.price_wp,
  source = excluded.source,
  rarity = excluded.rarity,
  active = excluded.active,
  sort = excluded.sort,
  released_at = coalesce(public.skins.released_at, excluded.released_at);

insert into public.shop_items (id, kind, skin_id, part, value, rarity, price_wp, active, sort)
select s.id || ':' || p.part, 'skin_part', s.id, p.part, s.id, s.rarity,
  round(s.price_wp * public.shop_cfg('part_share_' || p.part))::integer, s.active, s.sort * 10 + p.ord
from public.skins s
cross join (values ('background', 1), ('board', 2), ('pieces', 3), ('frame', 4)) as p (part, ord)
where s.id = 'picasso'
on conflict (id) do update set
  price_wp = excluded.price_wp,
  rarity = excluded.rarity,
  active = excluded.active,
  sort = excluded.sort;
