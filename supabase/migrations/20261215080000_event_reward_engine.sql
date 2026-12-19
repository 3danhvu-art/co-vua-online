-- Account-scoped event rewards. This review migration does NOT open any event,
-- issue balances/items, alter Wpoint/skin ownership, or accept payments.
-- Reward remains inactive until a separately approved owner migration sets a
-- calendar (timed only), actual reward rules/prizes, and enabled=true.
begin;

create schema event_engine;
revoke all on schema event_engine from public, anon, authenticated, service_role;

create table event_engine.events (
  id text primary key,
  mode text not null check (mode in ('timed', 'recurring', 'permanent')),
  enabled boolean not null default false,
  earn_starts_at timestamptz,
  earn_ends_at timestamptz,
  spend_ends_at timestamptz,
  daily_coins integer not null default 0 check (daily_coins between 0 and 10000),
  daily_tickets integer not null default 0 check (daily_tickets between 0 and 1000),
  login_limit integer check (login_limit between 1 and 30),
  daily_cap integer check (daily_cap between 1 and 10000),
  check (
    (mode = 'timed' and (
      (not enabled and earn_starts_at is null and earn_ends_at is null and spend_ends_at is null)
      or (earn_starts_at is not null and earn_ends_at is not null and spend_ends_at is not null
          and earn_ends_at > earn_starts_at
          and earn_ends_at - earn_starts_at <= interval '720 hours'
          and spend_ends_at - earn_ends_at = interval '24 hours')
    ))
    or (mode <> 'timed' and earn_starts_at is null and earn_ends_at is null and spend_ends_at is null)
  ),
  check (not enabled or mode <> 'permanent' or login_limit is not null),
  check (mode <> 'recurring' or login_limit is null),
  check (not enabled or mode = 'permanent' or daily_cap is not null)
);

create table event_engine.accounts (
  event_id text not null references event_engine.events(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  coins integer not null default 0 check (coins >= 0),
  tickets integer not null default 0 check (tickets >= 0),
  primary key (event_id,user_id)
);

create table event_engine.challenges (
  event_id text not null references event_engine.events(id),
  challenge_id text not null,
  tier smallint not null check (tier > 0),
  solution text[] not null check (cardinality(solution) between 1 and 20 and array_position(solution,null) is null),
  points integer not null default 0 check (points between 0 and 10000),
  primary key (event_id,challenge_id)
);

create table event_engine.milestones (
  event_id text not null references event_engine.events(id),
  points integer not null check (points > 0),
  label text not null,
  coins integer not null default 0 check (coins between 0 and 10000),
  tickets integer not null default 0 check (tickets between 0 and 1000),
  item_id text,
  item_label text,
  primary key (event_id,points),
  check (coins > 0 or tickets > 0 or item_id is not null)
);

create table event_engine.draw_pool (
  event_id text not null references event_engine.events(id),
  item_id text not null,
  label text not null,
  weight_bp integer not null check (weight_bp between 1 and 10000),
  duplicate_coins integer not null default 0 check (duplicate_coins between 0 and 10000),
  primary key (event_id,item_id)
);

create table event_engine.shop (
  event_id text not null references event_engine.events(id),
  item_id text not null,
  label text not null,
  cost integer not null check (cost between 1 and 10000),
  primary key (event_id,item_id)
);

create table event_engine.inventory (
  event_id text not null,
  user_id uuid not null,
  item_id text not null,
  acquired_at timestamptz not null,
  item_name text not null,
  primary key (event_id,user_id,item_id),
  foreign key (event_id,user_id) references event_engine.accounts(event_id,user_id) on delete cascade
);

create table event_engine.logins (
  event_id text not null,
  user_id uuid not null,
  utc_day date not null,
  primary key (event_id,user_id,utc_day),
  foreign key (event_id,user_id) references event_engine.accounts(event_id,user_id) on delete cascade
);

create table event_engine.solves (
  event_id text not null,
  user_id uuid not null,
  score_scope date not null,
  utc_day date not null,
  source_key text not null,
  challenge_id text not null,
  points integer not null check (points > 0),
  primary key (event_id,user_id,source_key),
  foreign key (event_id,user_id) references event_engine.accounts(event_id,user_id) on delete cascade,
  foreign key (event_id,challenge_id) references event_engine.challenges(event_id,challenge_id)
);

create table event_engine.milestone_awards (
  event_id text not null,
  user_id uuid not null,
  score_scope date not null,
  threshold integer not null,
  primary key (event_id,user_id,score_scope,threshold),
  foreign key (event_id,user_id) references event_engine.accounts(event_id,user_id) on delete cascade,
  foreign key (event_id,threshold) references event_engine.milestones(event_id,points)
);

create table event_engine.requests (
  event_id text not null,
  user_id uuid not null,
  request_id uuid not null,
  action text not null,
  target text,
  code text not null,
  result jsonb,
  created_at timestamptz not null,
  primary key (event_id,user_id,request_id),
  foreign key (event_id,user_id) references event_engine.accounts(event_id,user_id) on delete cascade
);

create index event_solves_scope_idx on event_engine.solves(event_id,user_id,score_scope);
create index event_solves_day_idx on event_engine.solves(event_id,user_id,utc_day);

insert into event_engine.events (id,mode) values
  ('sun-moon-launch','timed'),
  ('horrorfic-night','timed'),
  ('puzzle-course-sprint','recurring'),
  ('weird-mastery','permanent');

-- These are exact deterministic practice answers, not proof of unaided play.
-- Point weights remain zero until approved; the client can never submit a reward
-- amount, clock, rank/match result, or use Wpoint to obtain an event draw.
insert into event_engine.challenges (event_id,challenge_id,tier,solution) values
  ('sun-moon-launch','sun1',1,array['move:e1:e8']),
  ('sun-moon-launch','moon1',1,array['move:c5:f8']),
  ('sun-moon-launch','sun2',2,array['move:h5:h7']),
  ('sun-moon-launch','moon2',2,array['move:g8:f8']),
  ('sun-moon-launch','sun3',3,array['move:h6:f7']),
  ('sun-moon-launch','moon3',3,array['move:f8:f7']),
  ('puzzle-course-sprint','puzzle-sun1',1,array['move:e1:e8']),
  ('puzzle-course-sprint','puzzle-moon1',1,array['move:c5:f8']),
  ('puzzle-course-sprint','puzzle-sun2',2,array['move:c4:b5']),
  ('puzzle-course-sprint','puzzle-moon2',2,array['move:e8:d8']),
  ('puzzle-course-sprint','puzzle-sun3',3,array['move:d5:f6']),
  ('puzzle-course-sprint','puzzle-moon3',3,array['move:f8:f6']),
  ('weird-mastery','solo1',1,array['move:e1:e2']),
  ('weird-mastery','solo2',2,array['shift:e1:f3']),
  ('weird-mastery','solo3',3,array['shorten:e2','move:e1:e2']),
  ('horrorfic-night','horror1',1,array['revive:r:e2']),
  ('horrorfic-night','horror2',2,array['revive:n:b5']),
  ('horrorfic-night','horror3',3,array['revive:b:d2']);

create function event_engine.phase(e event_engine.events, at_time timestamptz)
returns text language sql immutable set search_path = '' as $$
  select case
    when not e.enabled then 'preview'
    when e.mode <> 'timed' then 'earning'
    when at_time < e.earn_starts_at then 'upcoming'
    when at_time < e.earn_ends_at then 'earning'
    when at_time < e.spend_ends_at then 'spend'
    else 'closed'
  end
$$;

create function event_engine.snapshot(e event_engine.events, v_user uuid, at_time timestamptz)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_phase text := event_engine.phase(e,at_time);
  v_day date := (at_time at time zone 'UTC')::date;
  v_scope date := case when e.mode='recurring' then date_trunc('week',v_day::timestamp)::date else date '0001-01-01' end;
  v_claimed boolean;
  v_logins integer;
  v_points integer;
  v_today_points integer;
  v_coins integer;
  v_tickets integer;
  v_owns jsonb;
  v_owned_rewards jsonb;
  v_completed jsonb;
  v_earned jsonb;
  v_draw jsonb;
  v_shop jsonb;
  v_milestones jsonb;
begin
  select exists(select 1 from event_engine.logins where event_id=e.id and user_id=v_user and utc_day=v_day),
    (select count(*)::integer from event_engine.logins where event_id=e.id and user_id=v_user)
    into v_claimed,v_logins;
  select coalesce(sum(points),0), coalesce(sum(points) filter (where utc_day=v_day),0),
    coalesce(jsonb_agg(distinct challenge_id order by challenge_id)
      filter(where e.mode='permanent' or utc_day=v_day),'[]'::jsonb)
    into v_points,v_today_points,v_completed
    from event_engine.solves where event_id=e.id and user_id=v_user and score_scope=v_scope;
  select coins,tickets into v_coins,v_tickets from event_engine.accounts where event_id=e.id and user_id=v_user;
  select coalesce(jsonb_agg(item_id order by item_id),'[]'::jsonb),
    coalesce(jsonb_agg(jsonb_build_object('id',item_id,'name',item_name) order by item_id),'[]'::jsonb)
    into v_owns,v_owned_rewards from event_engine.inventory
    where event_id=e.id and user_id=v_user;
  select coalesce(jsonb_agg(threshold order by threshold),'[]'::jsonb) into v_earned from event_engine.milestone_awards
    where event_id=e.id and user_id=v_user and score_scope=v_scope;
  -- Never publish partial or misleading odds, or overlap guaranteed milestones.
  select case
    when e.enabled and sum(weight_bp)=10000 and not exists (
      select 1 from event_engine.draw_pool p join event_engine.milestones m
        on m.event_id=p.event_id and m.item_id=p.item_id where p.event_id=e.id
    )
    then jsonb_agg(jsonb_build_object('id',item_id,'name',label,'chance',weight_bp/100.0,
                  'duplicateCoins',duplicate_coins) order by weight_bp desc,item_id)
    else '[]'::jsonb end
    into v_draw from event_engine.draw_pool where event_id=e.id;
  select coalesce(jsonb_agg(jsonb_build_object('id',item_id,'name',label,'cost',cost) order by cost,item_id),'[]'::jsonb)
    into v_shop from event_engine.shop where event_id=e.id and e.enabled;
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('points',points,'name',label,'coins',coins,
      'tickets',tickets,'item',item_id)) order by points),'[]'::jsonb)
    into v_milestones from event_engine.milestones where event_id=e.id and e.enabled;
  return jsonb_build_object(
    'progress',jsonb_build_object(
      'eventId',e.id,'phase',v_phase,'points',v_points,'todayPoints',v_today_points,
      'coins',case when v_phase='closed' then 0 else coalesce(v_coins,0) end,
      'tickets',case when v_phase='closed' then 0 else coalesce(v_tickets,0) end,
      'owns',v_owns,'ownedRewards',v_owned_rewards,'claimedToday',v_claimed,'loginCount',v_logins,'completed',v_completed,'earned',v_earned,
      'canClaim',v_phase='earning' and not v_claimed and (e.daily_coins>0 or e.daily_tickets>0)
        and (e.login_limit is null or v_logins<e.login_limit),
      'weekStartsAt',case when e.mode='recurring' then (v_scope::timestamp at time zone 'UTC') end,
      'earnStartsAt',case when e.enabled then e.earn_starts_at end,
      'earnEndsAt',case when e.enabled then e.earn_ends_at end,
      'spendEndsAt',case when e.enabled then e.spend_ends_at end
    ),
    'catalog',jsonb_build_object(
      'mode',e.mode,'active',e.enabled,'onlineRewardsAvailable',false,'dailyCap',e.daily_cap,
      'daily',jsonb_build_object('coins',e.daily_coins,'tickets',e.daily_tickets,'limit',e.login_limit),
      'drawPool',v_draw,'shop',v_shop,'milestones',v_milestones
    )
  );
end
$$;

create function public.event_progress(p_event_id text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  e event_engine.events%rowtype;
begin
  if v_user is null then return jsonb_build_object('ok',false,'code','auth_required'); end if;
  select * into e from event_engine.events where id=p_event_id;
  if not found then return jsonb_build_object('ok',false,'code','unknown_event'); end if;
  return jsonb_build_object('ok',true,'code','ok') || event_engine.snapshot(e,v_user,statement_timestamp());
end
$$;

create function public.event_action(
  p_event_id text,
  p_action text,
  p_request_id uuid,
  p_value text default null,
  p_solution text[] default null
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  e event_engine.events%rowtype;
  a event_engine.accounts%rowtype;
  prior event_engine.requests%rowtype;
  challenge event_engine.challenges%rowtype;
  v_milestone event_engine.milestones%rowtype;
  offer event_engine.shop%rowtype;
  v_draw record;
  v_now timestamptz := clock_timestamp();
  v_phase text;
  v_day date;
  v_scope date;
  v_key text;
  v_points integer;
  v_today_points integer;
  v_roll integer;
  v_rows integer;
  v_duplicate boolean;
  v_code text;
  v_result jsonb;
  v_replayed boolean := false;
begin
  if v_user is null then return jsonb_build_object('ok',false,'code','auth_required'); end if;
  select * into e from event_engine.events where id=p_event_id for share;
  if not found then return jsonb_build_object('ok',false,'code','unknown_event'); end if;
  v_phase := event_engine.phase(e,v_now);
  if v_phase in ('preview','upcoming','closed') then
    return jsonb_build_object('ok',false,'code',v_phase) || event_engine.snapshot(e,v_user,v_now);
  end if;
  if p_request_id is null
    or p_action is null or p_action not in ('claim','solve','draw','exchange')
    or (p_value is not null and length(p_value)>96)
    or (p_solution is not null and cardinality(p_solution)>20)
    or (p_action in ('claim','draw') and p_value is not null)
    or (p_action in ('solve','exchange') and p_value is null)
    or (p_action<>'solve' and p_solution is not null)
  then
    return jsonb_build_object('ok',false,'code','invalid_action') || event_engine.snapshot(e,v_user,v_now);
  end if;
  if p_action='solve' and (
    case when array_ndims(p_solution) = 1 then
      array_position(p_solution,null) is not null
      or exists(select 1 from unnest(p_solution) token where length(token)>128)
    else true end
  ) then
    return jsonb_build_object('ok',false,'code','invalid_solution') || event_engine.snapshot(e,v_user,v_now);
  end if;

  -- Uniqueness + row lock serializes all mutations for the account & event.
  -- Refresh the clock after acquiring it so a queued call cannot bypass cutoff.
  insert into event_engine.accounts(event_id,user_id) values(e.id,v_user) on conflict do nothing;
  select * into strict a from event_engine.accounts where event_id=e.id and user_id=v_user for update;
  v_now := clock_timestamp();
  v_phase := event_engine.phase(e,v_now);
  v_day := (v_now at time zone 'UTC')::date;
  v_scope := case when e.mode='recurring' then date_trunc('week',v_day::timestamp)::date else date '0001-01-01' end;
  select * into prior from event_engine.requests where event_id=e.id and user_id=v_user and request_id=p_request_id;
  if found then
    if prior.action=p_action and prior.target is not distinct from p_value then
      v_code:=prior.code; v_result:=prior.result; v_replayed:=true;
    else
      v_code:='request_conflict';
    end if;
  elsif v_phase in ('preview','upcoming','closed') or (v_phase='spend' and p_action in ('claim','solve')) then
    v_code:=v_phase;
  elsif p_action='claim' then
    if e.daily_coins=0 and e.daily_tickets=0 then
      v_code:='unavailable';
    elsif exists(select 1 from event_engine.logins where event_id=e.id and user_id=v_user and utc_day=v_day) then
      v_code:='already_claimed';
    elsif e.login_limit is not null and
      (select count(*) from event_engine.logins where event_id=e.id and user_id=v_user)>=e.login_limit then
      v_code:='limit_reached';
    else
      insert into event_engine.logins(event_id,user_id,utc_day) values(e.id,v_user,v_day);
      update event_engine.accounts set coins=coins+e.daily_coins,tickets=tickets+e.daily_tickets
        where event_id=e.id and user_id=v_user;
      v_code:='ok';
    end if;
  elsif p_action='solve' then
    select * into challenge from event_engine.challenges where event_id=e.id and challenge_id=p_value;
    if not found or challenge.points=0 then
      v_code:='unavailable';
    elsif challenge.solution is distinct from p_solution then
      v_code:='invalid_solution';
    else
      v_key:=case when e.mode='permanent' then 'tier:' || challenge.tier::text
                  else 'day:' || v_day::text || ':' || challenge.challenge_id end;
      select coalesce(sum(points),0) into v_today_points from event_engine.solves
        where event_id=e.id and user_id=v_user and utc_day=v_day;
      if exists(select 1 from event_engine.solves where event_id=e.id and user_id=v_user and source_key=v_key) then
        v_code:='already_completed';
      elsif e.daily_cap is not null and v_today_points+challenge.points>e.daily_cap then
        v_code:='daily_cap';
      else
        insert into event_engine.solves(event_id,user_id,score_scope,utc_day,source_key,challenge_id,points)
          values(e.id,v_user,v_scope,v_day,v_key,challenge.challenge_id,challenge.points);
        select coalesce(sum(points),0) into v_points from event_engine.solves
          where event_id=e.id and user_id=v_user and score_scope=v_scope;
        for v_milestone in select * from event_engine.milestones where event_id=e.id and points<=v_points order by points
        loop
          insert into event_engine.milestone_awards(event_id,user_id,score_scope,threshold)
            values(e.id,v_user,v_scope,v_milestone.points) on conflict do nothing;
          get diagnostics v_rows=row_count;
          if v_rows=1 then
            update event_engine.accounts set coins=coins+v_milestone.coins,tickets=tickets+v_milestone.tickets
              where event_id=e.id and user_id=v_user;
            if v_milestone.item_id is not null then
              insert into event_engine.inventory(event_id,user_id,item_id,acquired_at,item_name)
                values(e.id,v_user,v_milestone.item_id,v_now,coalesce(v_milestone.item_label,v_milestone.label)) on conflict do nothing;
            end if;
          end if;
        end loop;
        v_code:='ok';
      end if;
    end if;
  elsif p_action='draw' then
    if a.tickets=0 then
      v_code:='insufficient_tickets';
    elsif (select sum(weight_bp) from event_engine.draw_pool where event_id=e.id) is distinct from 10000::bigint or exists (
      select 1 from event_engine.draw_pool p join event_engine.milestones m
        on m.event_id=p.event_id and m.item_id=p.item_id where p.event_id=e.id
    ) then
      v_code:='unavailable';
    else
      -- Cosmetic-only event draws; not a real-money or cash-convertible system.
      v_roll:=floor(random()*10000)::integer;
      select ranked.* into strict v_draw
        from (select p.*,sum(weight_bp) over (order by item_id) as upper_bound
              from event_engine.draw_pool p where p.event_id=e.id) ranked
        where v_roll < ranked.upper_bound order by ranked.upper_bound limit 1;
      insert into event_engine.inventory(event_id,user_id,item_id,acquired_at,item_name)
        values(e.id,v_user,v_draw.item_id,v_now,v_draw.label) on conflict do nothing;
      get diagnostics v_rows=row_count;
      v_duplicate:=v_rows=0;
      update event_engine.accounts set tickets=tickets-1,
        coins=coins+case when v_duplicate then v_draw.duplicate_coins else 0 end where event_id=e.id and user_id=v_user;
      v_result:=jsonb_build_object('itemId',v_draw.item_id,'name',v_draw.label,'duplicate',v_duplicate,
        'coins',case when v_duplicate then v_draw.duplicate_coins else 0 end);
      v_code:='ok';
    end if;
  elsif p_action='exchange' then
    select * into offer from event_engine.shop where event_id=e.id and item_id=p_value;
    if not found then
      v_code:='unavailable';
    elsif exists(select 1 from event_engine.inventory where event_id=e.id and user_id=v_user and item_id=p_value) then
      v_code:='already_owned';
    elsif a.coins<offer.cost then
      v_code:='insufficient_coins';
    else
      insert into event_engine.inventory(event_id,user_id,item_id,acquired_at,item_name)
        values(e.id,v_user,offer.item_id,v_now,offer.label);
      update event_engine.accounts set coins=coins-offer.cost where event_id=e.id and user_id=v_user;
      v_result:=jsonb_build_object('itemId',offer.item_id,'name',offer.label);
      v_code:='ok';
    end if;
  end if;
  if v_code='ok' and not v_replayed then
    insert into event_engine.requests(event_id,user_id,request_id,action,target,code,result,created_at)
      values(e.id,v_user,p_request_id,p_action,p_value,v_code,v_result,v_now);
  end if;
  return jsonb_strip_nulls(jsonb_build_object('ok',v_code='ok','code',v_code,'replayed',v_replayed,'result',v_result))
    || event_engine.snapshot(e,v_user,v_now);
end
$$;

-- Defense in depth: no table policies, no private schema grants. Owner-owned
-- RPCs are the only authenticated entry points and derive identity from auth.uid().
alter table event_engine.events enable row level security;
alter table event_engine.accounts enable row level security;
alter table event_engine.challenges enable row level security;
alter table event_engine.milestones enable row level security;
alter table event_engine.draw_pool enable row level security;
alter table event_engine.shop enable row level security;
alter table event_engine.inventory enable row level security;
alter table event_engine.logins enable row level security;
alter table event_engine.solves enable row level security;
alter table event_engine.milestone_awards enable row level security;
alter table event_engine.requests enable row level security;
revoke all on all tables in schema event_engine from public, anon, authenticated, service_role;
revoke all on all functions in schema event_engine from public, anon, authenticated, service_role;
revoke all on function public.event_progress(text) from public, anon, authenticated, service_role;
revoke all on function public.event_action(text,text,uuid,text,text[]) from public, anon, authenticated, service_role;
grant execute on function public.event_progress(text) to authenticated;
grant execute on function public.event_action(text,text,uuid,text,text[]) to authenticated;

commit;
