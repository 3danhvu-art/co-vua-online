-- Horrorfic Chess lên shop (chủ dự án chốt 2026-12-13): huyền thoại, mua bằng Wpoint thay cho nút Chơi thử.
-- base_theme null: theo nút Ngày/Đêm (Ngày phe trắng, Đêm phe đen).
insert into public.skins (id, base_theme, price_wp, source, rarity, active, sort, released_at)
values ('horrorfic-chess', null, 15000, 'shop', 'legendary', true, 40, now())
on conflict (id) do nothing;
