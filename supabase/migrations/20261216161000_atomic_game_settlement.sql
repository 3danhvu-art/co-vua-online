begin;

-- Older rows may already have paid even with engine_status = 'pending'.
-- Never infer a new payable obligation from the status of a legacy game.
alter table public.games
  add column settlement_status text not null default 'legacy'
    check (settlement_status in ('legacy','ineligible','pending','review','confirmed','rejected')),
  add column settlement_version bigint;
alter table public.games alter column settlement_status set default 'ineligible';
create sequence public.match_settlement_version;
revoke all on sequence public.match_settlement_version from public, anon, authenticated, service_role;

create table public.match_reward_decisions (
  game_id uuid primary key references public.games(id),
  approved boolean not null,
  review_reference text not null check (length(btrim(review_reference)) between 1 and 200),
  decided_at timestamptz not null default now()
);
alter table public.match_reward_decisions enable row level security;
revoke all on public.match_reward_decisions from public, anon, authenticated, service_role;
grant select on public.match_reward_decisions to service_role;

-- Both delivery paths (initial insert and terminal worker update) enter the same
-- transaction. A failed write also rolls back the worker's completion/lease change.
create function public.apply_match_settlement() returns trigger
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
    if new.engine_status = 'pending' then return new; end if;
    if new.engine_status = 'failed' or new.engine_suspicious then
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
revoke execute on function public.apply_match_settlement() from public,anon,authenticated,service_role;
create trigger apply_match_settlement before insert or update of engine_status,settlement_status
  on public.games for each row execute function public.apply_match_settlement();

-- Not a client endpoint. Review must reference the independent decision.
create function public.resolve_match_reward(p_id uuid, p_approved boolean, p_review_reference text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from public.games where id=p_id and settlement_status='review' for update;
  if not found then return false; end if;
  insert into public.match_reward_decisions(game_id,approved,review_reference)
    values (p_id,p_approved,p_review_reference);
  update public.games set settlement_status='review' where id=p_id;
  return true;
end;
$$;
revoke execute on function public.resolve_match_reward(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.resolve_match_reward(uuid,boolean,text) to service_role;

create or replace function public.record_game(
  p_id uuid, p_white uuid, p_black uuid, p_moves text[], p_winner text, p_reason text,
  p_rated boolean default true, p_integrity_reason text default null,
  p_engine_status text default 'not_configured', p_engine_positions integer default 0,
  p_engine_match_rate numeric default 0, p_engine_avg_cp_loss numeric default -1,
  p_engine_suspicious boolean default false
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
      engine_suspicious,settlement_status
    ) values (
      p_id,p_white,p_black,p_moves,p_winner,p_reason,w,w,b,b,
      false,p_integrity_reason,p_engine_status,p_engine_positions,p_engine_match_rate,p_engine_avg_cp_loss,
      p_engine_suspicious,case when eligible and p_integrity_reason is null then 'pending' else 'ineligible' end
    );
  elsif not exists (
    select 1 from public.games g where g.id=p_id and g.white_id=p_white and g.black_id=p_black
      and g.moves=p_moves and g.winner is not distinct from p_winner and g.reason=p_reason
  ) then
    raise exception 'Conflicting match identity' using errcode = '22023';
  end if;
  return query select g.white_before,g.white_after,g.black_before,g.black_after from public.games g where g.id=p_id;
end;
$$;

-- Polling repairs missed worker notifications and includes manual decisions. The
-- newest confirmed entry must still agree with the authoritative profile.
create index games_white_settled on public.games(white_id, settlement_version desc)
  where settlement_status='confirmed';
create index games_black_settled on public.games(black_id, settlement_version desc)
  where settlement_status='confirmed';

create function public.latest_match_settlements(p_users uuid[],p_game uuid default null)
returns table(user_id uuid,game_id uuid,rating_before integer,rating_after integer,settlement_version bigint)
language sql stable security invoker set search_path = ''
as $$
  select p.id,g.id,g.before_rating,g.after_rating,g.version
  from public.profiles p cross join lateral (
    select * from (
      (select w.id,w.white_before,w.white_after,w.settlement_version
         from public.games w where w.white_id=p.id and w.settlement_status='confirmed'
         order by w.settlement_version desc limit 1)
      union all
      (select b.id,b.black_before,b.black_after,b.settlement_version
         from public.games b where b.black_id=p.id and b.settlement_status='confirmed'
         order by b.settlement_version desc limit 1)
    ) both_sides(id,before_rating,after_rating,version)
    order by version desc limit 1
  ) g where p.id=any(p_users) and p.rating=g.after_rating and (p_game is null or g.id=p_game);
$$;
revoke execute on function public.latest_match_settlements(uuid[],uuid) from public,anon,authenticated;
grant execute on function public.latest_match_settlements(uuid[],uuid) to service_role;
commit;
