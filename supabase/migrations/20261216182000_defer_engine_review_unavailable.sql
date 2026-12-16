begin;

-- An infrastructure failure is not evidence about a player or match. A
-- still-owned lease can return its attempt to the queue and wait for recovery.
create function public.defer_engine_review(p_game_id uuid,p_lease_id uuid)
returns boolean language plpgsql security invoker set search_path = ''
as $$
begin
  update public.games g
  set engine_review_attempts=greatest(0,g.engine_review_attempts-1),
      engine_review_ready_at=statement_timestamp()+interval '30 seconds',
      engine_review_lease_id=null
  where g.id=p_game_id and g.engine_status='pending'
    and g.engine_review_lease_id=p_lease_id
    and g.engine_review_ready_at>statement_timestamp();
  return found;
end;
$$;
revoke all on function public.defer_engine_review(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.defer_engine_review(uuid,uuid) to service_role;

commit;
