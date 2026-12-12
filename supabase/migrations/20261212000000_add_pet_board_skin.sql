-- Skin Pet Board (AI 3 vẽ xong ngày 12/12/2026): thường, 3.000 Wpoint, xếp sau Royal Crimson.
insert into public.skins (id, base_theme, price_wp, source, rarity, active, sort, released_at)
values ('pet-board', 'light', 3000, 'shop', 'common', true, 30, now())
on conflict (id) do nothing;
