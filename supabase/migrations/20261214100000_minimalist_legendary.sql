-- Release Minimalist (minimalist) to Shop as Legendary skin (15,000 Wpoint, Day/Night).
insert into public.skins (id, base_theme, price_wp, source, rarity, active, sort, released_at)
values ('minimalist', null, 15000, 'shop', 'legendary', true, 60, now())
on conflict (id) do update set
  base_theme = excluded.base_theme,
  price_wp = excluded.price_wp,
  source = excluded.source,
  rarity = excluded.rarity,
  active = excluded.active,
  sort = excluded.sort,
  released_at = coalesce(public.skins.released_at, excluded.released_at);
