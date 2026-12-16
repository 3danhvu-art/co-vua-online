begin;

-- Use the same authoritative PostgreSQL clock and lease length as claim.
-- A non-owner/expired lease cannot postpone another worker's claim.
create function public.renew_engine_review(p_game_id uuid, p_lease_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.games g
  set engine_review_ready_at = greatest(g.engine_review_ready_at,
      statement_timestamp() + interval '75 seconds')
  where g.id = p_game_id and g.engine_status = 'pending'
    and g.engine_review_lease_id = p_lease_id
    and g.engine_review_ready_at > statement_timestamp();
  return found;
end;
$$;
revoke execute on function public.renew_engine_review(uuid,uuid) from public, anon, authenticated;
grant execute on function public.renew_engine_review(uuid,uuid) to service_role;

commit;
