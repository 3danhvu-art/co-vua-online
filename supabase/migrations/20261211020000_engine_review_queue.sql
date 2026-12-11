alter table public.games
  add column if not exists engine_review_attempts integer not null default 0,
  add column if not exists engine_review_ready_at timestamptz not null default now(),
  add column if not exists engine_review_lease_id uuid;

create index if not exists games_engine_review_ready_idx
  on public.games (engine_review_ready_at, id)
  where engine_status = 'pending';

grant update (engine_review_attempts, engine_review_ready_at, engine_review_lease_id)
  on public.games to service_role;

-- While a job is leased, its next claim time is the lease expiration.
create or replace function public.claim_engine_review()
returns table (game_id uuid, moves text[], lease_id uuid, attempts integer)
language sql
security invoker
set search_path = ''
as $$
  with candidate as (
    select g.id
    from public.games g
    where g.engine_status = 'pending' and g.engine_review_ready_at <= statement_timestamp()
    order by g.engine_review_ready_at, g.id
    limit 1
    for update of g skip locked
  )
  update public.games g
  set engine_review_lease_id = gen_random_uuid(),
      engine_review_ready_at = statement_timestamp() + interval '75 seconds',
      engine_review_attempts = g.engine_review_attempts + 1
  from candidate c
  where g.id = c.id
  returning g.id, g.moves, g.engine_review_lease_id, g.engine_review_attempts;
$$;

create or replace function public.complete_engine_review(
  p_game_id uuid,
  p_lease_id uuid,
  p_result jsonb,
  p_retry_seconds integer default null
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_retry_seconds is not null then
    if p_retry_seconds < 1 or p_retry_seconds > 3600 or p_result is not null then
      raise exception 'Invalid engine review retry';
    end if;

    update public.games
    set engine_review_lease_id = null,
        engine_review_ready_at = statement_timestamp() + make_interval(secs => p_retry_seconds)
    where id = p_game_id and engine_status = 'pending'
      and engine_review_lease_id = p_lease_id and engine_review_ready_at > statement_timestamp();
  else
    if p_result ->> 'status' is null or p_result ->> 'status' not in ('reviewed', 'insufficient', 'failed') then
      raise exception 'Invalid engine review outcome';
    end if;

    update public.games
    set engine_status = p_result ->> 'status',
        engine_positions = (p_result ->> 'positions')::integer,
        engine_match_rate = (p_result ->> 'topMoveMatchRate')::numeric,
        engine_avg_cp_loss = coalesce((p_result ->> 'avgCpLoss')::numeric, -1),
        engine_suspicious = (p_result ->> 'suspicious')::boolean,
        engine_accuracy = (p_result ->> 'accuracy')::numeric,
        engine_player_stats = nullif(p_result -> 'players', 'null'::jsonb),
        engine_review_lease_id = null
    where id = p_game_id and engine_status = 'pending'
      and engine_review_lease_id = p_lease_id and engine_review_ready_at > statement_timestamp();
  end if;
  return found;
end;
$$;

revoke execute on function public.claim_engine_review() from public, anon, authenticated;
grant execute on function public.claim_engine_review() to service_role;

revoke execute on function public.complete_engine_review(uuid, uuid, jsonb, integer) from public, anon, authenticated;
grant execute on function public.complete_engine_review(uuid, uuid, jsonb, integer) to service_role;
