-- Shop skin và Wpoint. Trình duyệt chỉ đọc; mọi thay đổi số dư đi qua wp_apply.

-- Danh mục skin. Tên và mô tả lấy từ i18n theo id.
create table public.skins (
  id text primary key,
  base_theme text check (base_theme in ('dark', 'light')),
  price_wp integer check (price_wp > 0),
  source text not null check (source in ('default', 'shop', 'event', 'topup')),
  rarity text not null check (rarity in ('common', 'rare', 'epic', 'legendary')),
  active boolean not null default false,
  sort integer not null default 0,
  released_at timestamptz
);

alter table public.skins enable row level security;
revoke all on public.skins from anon, authenticated;
grant select on public.skins to anon, authenticated;
create policy "skins are readable by everyone" on public.skins for select to anon, authenticated using (true);

-- Skin bán đầu tiên chỉ bật active khi đủ hình.
insert into public.skins (id, base_theme, price_wp, source, rarity, active, sort) values
  ('default', null, null, 'default', 'common', true, 0),
  ('sakura-blossom', 'light', 3000, 'shop', 'common', false, 10),
  ('royal-crimson', 'dark', 8000, 'shop', 'rare', false, 20);

-- Các con số tính Wpoint, chỉnh ở đây không cần sửa logic.
create table public.wpoint_rules (
  key text primary key,
  value numeric not null
);

alter table public.wpoint_rules enable row level security;
revoke all on public.wpoint_rules from anon, authenticated;
grant select on public.wpoint_rules to anon, authenticated;
create policy "wpoint rules are readable by everyone" on public.wpoint_rules for select to anon, authenticated using (true);

insert into public.wpoint_rules (key, value) values
  ('win', 50),
  ('draw', 25),
  ('loss', 10),
  ('elo_bonus_from', 1200),
  ('elo_bonus_step', 100),
  ('elo_bonus_per_step', 0.10),
  ('elo_bonus_max', 1.00),
  ('daily_rewarded_games', 20);

create table public.wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

alter table public.wallets enable row level security;
revoke all on public.wallets from anon, authenticated;
grant select on public.wallets to authenticated;
create policy "owners read their wallet" on public.wallets for select to authenticated
  using ((select auth.uid()) = user_id);

-- Sổ ghi: chỉ thêm. (user_id, reason, ref) unique để gọi lại không cộng hai lần.
create table public.wpoint_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta integer not null check (delta <> 0),
  balance_after integer not null check (balance_after >= 0),
  reason text not null check (reason in ('game_result', 'game_analysis', 'purchase', 'event', 'topup', 'refund', 'admin')),
  ref text not null,
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref)
);

create index wpoint_ledger_user_idx on public.wpoint_ledger (user_id, created_at desc);

alter table public.wpoint_ledger enable row level security;
revoke all on public.wpoint_ledger from anon, authenticated;
grant select on public.wpoint_ledger to authenticated;
create policy "owners read their ledger" on public.wpoint_ledger for select to authenticated
  using ((select auth.uid()) = user_id);

create table public.user_skins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  skin_id text not null references public.skins (id),
  source text not null check (source in ('shop', 'event', 'topup', 'admin')),
  acquired_at timestamptz not null default now(),
  primary key (user_id, skin_id)
);

alter table public.user_skins enable row level security;
revoke all on public.user_skins from anon, authenticated;
grant select on public.user_skins to authenticated;
create policy "owners read their skins" on public.user_skins for select to authenticated
  using ((select auth.uid()) = user_id);

alter table public.profiles
  add column equipped_skin text not null default 'default' references public.skins (id);

insert into public.wallets (user_id) select id from public.profiles on conflict do nothing;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, btrim(new.raw_user_meta_data ->> 'display_name'));
  insert into public.wallets (user_id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Mọi đường cộng trừ Wpoint. Trả số dư sau; dòng (user, reason, ref) đã có thì không làm gì.
create function public.wp_apply(p_user uuid, p_delta integer, p_reason text, p_ref text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_balance integer;
begin
  insert into public.wallets (user_id) values (p_user) on conflict do nothing;
  select w.balance into strict current_balance from public.wallets w where w.user_id = p_user for update;

  if p_delta = 0 or exists (
    select 1 from public.wpoint_ledger l where l.user_id = p_user and l.reason = p_reason and l.ref = p_ref
  ) then
    return current_balance;
  end if;

  if current_balance + p_delta < 0 then
    raise exception 'not enough wpoint' using errcode = 'P0001';
  end if;

  insert into public.wpoint_ledger (user_id, delta, balance_after, reason, ref)
  values (p_user, p_delta, current_balance + p_delta, p_reason, p_ref);
  update public.wallets set balance = current_balance + p_delta, updated_at = now() where user_id = p_user;
  return current_balance + p_delta;
end;
$$;

revoke execute on function public.wp_apply(uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.wp_apply(uuid, integer, text, text) to service_role;

-- Điểm kết quả một ván rank: (thắng | hòa | thua) × (1 + thưởng Elo), Elo trước ván.
create function public.wp_game_result(p_outcome text, p_rating_before integer)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with r as (select key, value from public.wpoint_rules)
  select floor(
    (select value from r where key = p_outcome)
    * (1 + least(
      (select value from r where key = 'elo_bonus_max'),
      greatest(0, floor((p_rating_before - (select value from r where key = 'elo_bonus_from'))
        / (select value from r where key = 'elo_bonus_step')))
        * (select value from r where key = 'elo_bonus_per_step')
    ))
  )::integer;
$$;

revoke execute on function public.wp_game_result(text, integer) from public, anon, authenticated;
grant execute on function public.wp_game_result(text, integer) to service_role;

-- Cộng điểm kết quả nếu hôm nay (giờ Việt Nam) người chơi chưa hết lượt ván có thưởng.
create function public.wp_award_game(p_user uuid, p_game uuid, p_outcome text, p_rating_before integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  cap integer;
  today_start timestamptz;
begin
  if p_user is null then return; end if;
  select value::integer into cap from public.wpoint_rules where key = 'daily_rewarded_games';
  today_start := (date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh')) at time zone 'Asia/Ho_Chi_Minh';

  insert into public.wallets (user_id) values (p_user) on conflict do nothing;
  perform 1 from public.wallets w where w.user_id = p_user for update;
  if (
    select count(*) from public.wpoint_ledger l
    where l.user_id = p_user and l.reason = 'game_result' and l.created_at >= today_start
  ) >= cap then
    return;
  end if;

  perform public.wp_apply(p_user, public.wp_game_result(p_outcome, p_rating_before), 'game_result', p_game::text);
end;
$$;

revoke execute on function public.wp_award_game(uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.wp_award_game(uuid, uuid, text, integer) to service_role;

create or replace function public.record_game(
  p_id uuid,
  p_white uuid,
  p_black uuid,
  p_moves text[],
  p_winner text,
  p_reason text,
  p_rated boolean default true,
  p_integrity_reason text default null,
  p_engine_status text default 'not_configured',
  p_engine_positions integer default 0,
  p_engine_match_rate numeric default 0,
  p_engine_avg_cp_loss numeric default -1,
  p_engine_suspicious boolean default false
)
returns table (white_before integer, white_after integer, black_before integer, black_after integer)
language plpgsql
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  w integer;
  b integer;
  delta integer;
  score numeric;
begin
  perform 1 from public.profiles p where p.id in (p_white, p_black) order by p.id for update;

  if not exists (select 1 from public.games g where g.id = p_id) then
    select p.rating into strict w from public.profiles p where p.id = p_white;
    select p.rating into strict b from public.profiles p where p.id = p_black;

    if p_rated then
      score := case p_winner when 'w' then 1 when 'b' then 0 else 0.5 end;
      delta := round(32 * (score - 1 / (1 + power(10::numeric, (b - w) / 400.0))));
    else
      delta := 0;
    end if;

    update public.profiles set rating = w + delta where id = p_white;
    update public.profiles set rating = b - delta where id = p_black;
    insert into public.games (
      id, white_id, black_id, moves, winner, reason,
      white_before, white_after, black_before, black_after,
      rated, integrity_reason,
      engine_status, engine_positions, engine_match_rate, engine_avg_cp_loss, engine_suspicious
    ) values (
      p_id, p_white, p_black, p_moves, p_winner, p_reason,
      w, w + delta, b, b - delta,
      p_rated, p_integrity_reason,
      p_engine_status, p_engine_positions, p_engine_match_rate, p_engine_avg_cp_loss, p_engine_suspicious
    );

    if p_rated and not p_engine_suspicious and p_reason <> 'aborted' then
      perform public.wp_award_game(p_white, p_id,
        case p_winner when 'w' then 'win' when 'b' then 'loss' else 'draw' end, w);
      perform public.wp_award_game(p_black, p_id,
        case p_winner when 'b' then 'win' when 'w' then 'loss' else 'draw' end, b);
    end if;
  end if;

  return query
    select g.white_before, g.white_after, g.black_before, g.black_after
    from public.games g where g.id = p_id;
end;
$$;

revoke execute on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text, text, integer, numeric, numeric, boolean) from public, anon, authenticated;
grant execute on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text, text, integer, numeric, numeric, boolean) to service_role;

-- Người chơi mua skin bằng Wpoint của chính mình. Trả số dư mới.
create function public.buy_skin(p_skin_id text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  price integer;
  new_balance integer;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select s.price_wp into price from public.skins s
    where s.id = p_skin_id and s.active and s.source = 'shop' and s.price_wp is not null;
  if price is null then raise exception 'skin not for sale' using errcode = 'P0002'; end if;
  if exists (select 1 from public.user_skins u where u.user_id = uid and u.skin_id = p_skin_id) then
    raise exception 'already owned' using errcode = 'P0003';
  end if;

  new_balance := public.wp_apply(uid, -price, 'purchase', p_skin_id);
  insert into public.user_skins (user_id, skin_id, source) values (uid, p_skin_id, 'shop');
  return new_balance;
end;
$$;

revoke execute on function public.buy_skin(text) from public, anon;
grant execute on function public.buy_skin(text) to authenticated;

-- Chỉ trang bị được skin default hoặc skin đã có.
create function public.equip_skin(p_skin_id text)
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
  update public.profiles set equipped_skin = p_skin_id where id = uid;
end;
$$;

revoke execute on function public.equip_skin(text) from public, anon;
grant execute on function public.equip_skin(text) to authenticated;
