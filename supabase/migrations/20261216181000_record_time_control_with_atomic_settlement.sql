begin;

-- Successor to 180000, which is preserved verbatim in the incoming history.
-- On already-upgraded main, applying the missing earlier hardening migrations
-- can reintroduce the 13-arg overload. Drop it explicitly in both lineages.
drop function if exists public.record_game(uuid,uuid,uuid,text[],text,text);
drop function if exists public.record_game(uuid,uuid,uuid,text[],text,text,boolean,text);
drop function if exists public.record_game(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean);

-- The existing trigger still handles worker/manual outcomes. Make the
-- eligibility invariant hold for all new pending rows, not just Node callers.
create or replace function public.apply_match_settlement() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  score numeric;
  delta integer;
  approved boolean;
begin
  if tg_op = 'UPDATE' then
    if old.settlement_status = 'review' then
      -- A held game can only move forward with one auditable review decision.
      select d.approved into approved from public.match_reward_decisions d where d.game_id=new.id;
      if approved is null then return new; end if;
      if not approved then new.settlement_status := 'rejected'; return new; end if;
    elsif old.settlement_status <> 'pending' then
      return new;
    end if;
  elsif new.settlement_status <> 'pending' then
    return new;
  end if;

  if approved is not true then
    if new.engine_status in ('pending','not_configured') then
      new.engine_status := 'pending';
      return new;
    end if;
    -- New games can only auto-settle after a terminal result from the review queue.
    if tg_op = 'INSERT' then
      new.engine_status := 'pending';
      return new;
    end if;
    if new.engine_status not in ('reviewed','insufficient') or new.engine_suspicious then
      new.settlement_status := 'review';
      return new;
    end if;
  end if;

  if new.white_id is null or new.black_id is null then
    new.settlement_status := 'ineligible';
    return new;
  end if;
  -- Take the latest committed ratings, even if another game has finished in between.
  perform 1 from public.profiles where id in (new.white_id,new.black_id) order by id for update;
  select rating into strict new.white_before from public.profiles where id=new.white_id;
  select rating into strict new.black_before from public.profiles where id=new.black_id;
  score := case new.winner when 'w' then 1 when 'b' then 0 else 0.5 end;
  delta := round(32 * (score - 1 / (1 + power(10::numeric, (new.black_before-new.white_before)/400.0))));
  new.white_after := new.white_before+delta;
  new.black_after := new.black_before-delta;
  update public.profiles set rating=new.white_after where id=new.white_id;
  update public.profiles set rating=new.black_after where id=new.black_id;
  perform public.wp_award_game(new.white_id,new.id,
    case new.winner when 'w' then 'win' when 'b' then 'loss' else 'draw' end,new.white_before);
  perform public.wp_award_game(new.black_id,new.id,
    case new.winner when 'b' then 'win' when 'w' then 'loss' else 'draw' end,new.black_before);
  new.rated := true;
  new.settlement_status := 'confirmed';
  new.settlement_version := nextval('public.match_settlement_version');
  return new;
end;
$$;

create or replace function public.record_game(
  p_id uuid, p_white uuid, p_black uuid, p_moves text[], p_winner text, p_reason text,
  p_rated boolean default true, p_integrity_reason text default null,
  p_engine_status text default 'not_configured', p_engine_positions integer default 0,
  p_engine_match_rate numeric default 0, p_engine_avg_cp_loss numeric default -1,
  p_engine_suspicious boolean default false, p_time_control text default null
)
returns table (white_before integer, white_after integer, black_before integer, black_after integer)
language plpgsql security invoker set search_path = ''
as $$
declare
  w integer;
  b integer;
  loser uuid;
  eligible boolean;
begin
  if p_white is null or p_black is null or p_white = p_black or p_reason = 'aborted' then
    raise exception 'Invalid finished game' using errcode = '22023';
  end if;
  if p_time_control is not null and p_time_control !~ '^[0-9]{1,2}\+[0-9]{1,2}$' then
    raise exception 'Invalid time control' using errcode = '22023';
  end if;
  perform 1 from public.profiles where id in (p_white,p_black) order by id for update;
  if not exists (select 1 from public.games where id=p_id) then
    eligible := p_rated is true and p_integrity_reason is null and public.match_eligible(p_reason,p_winner,p_moves);
    -- Persistent backstop for completed ranked games. The lobby still counts starts.
    if eligible and p_reason in ('resign','abandon','timeout') then
      loser := case p_winner when 'w' then p_black else p_white end;
      if exists (
        select 1 from public.games g where g.finished_at >= now()-interval '10 minutes'
          and (g.rated or g.integrity_reason is not null or g.settlement_status in ('pending','review','rejected'))
          and g.reason in ('resign','abandon','timeout')
          and ((g.white_id=loser and g.winner='b') or (g.black_id=loser and g.winner='w'))
        offset 1
      ) then p_integrity_reason := 'forfeit_streak'; end if;
    end if;
    if eligible and p_integrity_reason is null and exists (
      select 1 from public.games g where g.finished_at >= now()-interval '30 minutes'
        and (g.rated or g.integrity_reason is not null or g.settlement_status in ('pending','review','rejected'))
        and ((g.white_id=p_white and g.black_id=p_black) or (g.white_id=p_black and g.black_id=p_white))
      offset 1
    ) then p_integrity_reason := 'repeated_pair'; end if;
    select rating into strict w from public.profiles where id=p_white;
    select rating into strict b from public.profiles where id=p_black;
    insert into public.games(
      id,white_id,black_id,moves,winner,reason,white_before,white_after,black_before,black_after,
      rated,integrity_reason,engine_status,engine_positions,engine_match_rate,engine_avg_cp_loss,
      engine_suspicious,settlement_status,time_control
    ) values (
      p_id,p_white,p_black,p_moves,p_winner,p_reason,w,w,b,b,
      false,p_integrity_reason,
      case when (eligible and p_integrity_reason is null) or p_engine_status = 'pending'
        then 'pending' else 'not_configured' end,
      0,0,-1,false,
      case when eligible and p_integrity_reason is null then 'pending' else 'ineligible' end,
      p_time_control
    );
  elsif not exists (
    select 1 from public.games g where g.id=p_id and g.white_id=p_white and g.black_id=p_black
      and g.moves=p_moves and g.winner is not distinct from p_winner and g.reason=p_reason
      -- Once recorded, time control is immutable. A legacy null remains unknown
      -- and a retry which omits a known control never erases it.
      and (p_time_control is null or g.time_control is null or g.time_control=p_time_control)
  ) then
    raise exception 'Conflicting match identity' using errcode = '22023';
  end if;
  return query select g.white_before,g.white_after,g.black_before,g.black_after from public.games g where g.id=p_id;
end;
$$;

-- Keep the old named fields and default-null time for existing persisted
-- jobs. Initial engine metrics/status cannot bypass the review queue.
revoke all on function public.record_game(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean,text)
  from public,anon,authenticated,service_role;
grant execute on function public.record_game(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean,text)
  to service_role;

commit;
