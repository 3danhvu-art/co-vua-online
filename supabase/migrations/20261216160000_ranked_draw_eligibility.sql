-- Match.finish supplies canonical SAN. Only a draw by agreement has the 10-moves-each rule.
create function public.match_eligible(p_reason text, p_winner text, p_moves text[])
returns boolean
language sql immutable security invoker
set search_path = ''
as $$
  select case
    when p_reason = 'agreement' then p_winner is null and cardinality(p_moves) >= 20
    when p_reason in ('stalemate','threefold','fifty','insufficient') then p_winner is null
    when p_reason in ('resign','abandon','timeout','checkmate') then p_winner in ('w','b')
    else false
  end is true
$$;
revoke execute on function public.match_eligible(text,text,text[]) from public,anon,authenticated;
grant execute on function public.match_eligible(text,text,text[]) to service_role;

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
  if p_white is null or p_black is null or p_white = p_black or p_reason = 'aborted' then
    raise exception 'Invalid finished game' using errcode = '22023';
  end if;
  p_rated := p_rated is true and p_integrity_reason is null and public.match_eligible(p_reason,p_winner,p_moves);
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
