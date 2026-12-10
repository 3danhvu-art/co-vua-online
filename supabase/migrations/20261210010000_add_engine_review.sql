alter table public.games
  add column engine_status text not null default 'not_configured'
    check (engine_status in ('pending', 'reviewed', 'insufficient', 'failed', 'not_configured')),
  add column engine_positions integer not null default 0,
  add column engine_match_rate numeric not null default 0,
  add column engine_avg_cp_loss numeric not null default -1,
  add column engine_suspicious boolean not null default false;

create index games_engine_suspicious_idx on public.games (engine_suspicious, finished_at desc);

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
  end if;

  return query
    select g.white_before, g.white_after, g.black_before, g.black_after
    from public.games g where g.id = p_id;
end;
$$;

revoke execute on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text, text, integer, numeric, numeric, boolean) from public, anon, authenticated;
grant execute on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text, text, integer, numeric, numeric, boolean) to service_role;
