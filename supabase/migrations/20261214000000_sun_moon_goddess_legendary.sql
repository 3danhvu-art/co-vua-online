-- Sun & Moon Goddess (Nhật Nguyệt Thần Điện) lên shop (chủ dự án chốt 2026-12-14): huyền thoại, 15,000 Wpoint.
-- base_theme null: theo nút Ngày/Đêm (Ngày = Nhật Điện phe trắng, Đêm = Nguyệt Điện phe đen).
insert into public.skins (id, base_theme, price_wp, source, rarity, active, sort, released_at)
values ('sun-moon-goddess', null, 15000, 'shop', 'legendary', true, 50, now())
on conflict (id) do update
  set base_theme = excluded.base_theme,
      price_wp = excluded.price_wp,
      source = excluded.source,
      rarity = excluded.rarity,
      active = excluded.active,
      sort = excluded.sort,
      released_at = coalesce(public.skins.released_at, excluded.released_at);
