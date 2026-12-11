alter table public.games
  add column rated boolean not null default true,
  add column integrity_reason text check (integrity_reason in ('repeated_pair', 'forfeit_streak'));

create index games_integrity_idx on public.games (rated, finished_at desc);

create or replace function public.record_game(
  p_id uuid,
  p_white uuid,
  p_black uuid,
  p_moves text[],
  p_winner text,
  p_reason text,
  p_rated boolean default true,
  p_integrity_reason text default null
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
      white_before, white_after, black_before, black_after, rated, integrity_reason
    ) values (
      p_id, p_white, p_black, p_moves, p_winner, p_reason,
      w, w + delta, b, b - delta, p_rated, p_integrity_reason
    );
  end if;

  return query
    select g.white_before, g.white_after, g.black_before, g.black_after
    from public.games g where g.id = p_id;
end;
$$;

revoke execute on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text) to service_role;
