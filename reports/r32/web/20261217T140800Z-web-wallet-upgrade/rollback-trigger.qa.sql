-- QA only: restore exact R3 trigger definition on disposable test DB.
-- Does not alter the schema ledger, PostgreSQL history or posted economy.
begin;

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

commit;
