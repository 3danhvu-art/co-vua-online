create table public.games (
  id uuid primary key,
  white_id uuid references public.profiles (id) on delete set null,
  black_id uuid references public.profiles (id) on delete set null,
  moves text[] not null,
  winner text check (winner in ('w', 'b')),  -- null = hoà
  reason text not null,
  white_before integer not null,
  white_after integer not null,
  black_before integer not null,
  black_after integer not null,
  finished_at timestamptz not null default now()
);

create index games_white_idx on public.games (white_id, finished_at desc);
create index games_black_idx on public.games (black_id, finished_at desc);

alter table public.games enable row level security;
revoke all on public.games from anon, authenticated;
grant select on public.games to authenticated;
create policy "players can read their own games"
  on public.games for select to authenticated
  using ((select auth.uid()) in (white_id, black_id));

-- Lưu ván và cập nhật điểm Elo (K = 32) trong một giao dịch. Gọi lại cùng id không tính điểm hai lần.
create function public.record_game(
  p_id uuid, p_white uuid, p_black uuid, p_moves text[], p_winner text, p_reason text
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
  -- Khoá hai hồ sơ theo thứ tự id để hai ván kết thúc cùng lúc không khoá chéo nhau.
  perform 1 from public.profiles p where p.id in (p_white, p_black) order by p.id for update;

  if not exists (select 1 from public.games g where g.id = p_id) then
    select p.rating into strict w from public.profiles p where p.id = p_white;
    select p.rating into strict b from public.profiles p where p.id = p_black;
    score := case p_winner when 'w' then 1 when 'b' then 0 else 0.5 end;
    delta := round(32 * (score - 1 / (1 + power(10::numeric, (b - w) / 400.0))));
    update public.profiles set rating = w + delta where id = p_white;
    update public.profiles set rating = b - delta where id = p_black;
    insert into public.games (id, white_id, black_id, moves, winner, reason,
                              white_before, white_after, black_before, black_after)
    values (p_id, p_white, p_black, p_moves, p_winner, p_reason, w, w + delta, b, b - delta);
  end if;

  return query
    select g.white_before, g.white_after, g.black_before, g.black_after
    from public.games g where g.id = p_id;
end;
$$;

-- Chỉ server (secret key) được gọi.
revoke execute on function public.record_game(uuid, uuid, uuid, text[], text, text) from public, anon, authenticated;
grant execute on function public.record_game(uuid, uuid, uuid, text[], text, text) to service_role;
grant select, insert on public.games to service_role;
grant select, update on public.profiles to service_role;
