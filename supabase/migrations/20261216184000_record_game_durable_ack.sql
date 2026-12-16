begin;

-- Keep the old recorder and its atomic settlement contract unchanged. The live
-- server requires this stronger, same-ID receipt from the transaction response.
create function public.record_game_durable(
  p_id uuid, p_white uuid, p_black uuid, p_moves text[], p_winner text, p_reason text,
  p_rated boolean default true, p_integrity_reason text default null,
  p_engine_status text default 'not_configured', p_engine_positions integer default 0,
  p_engine_match_rate numeric default 0, p_engine_avg_cp_loss numeric default -1,
  p_engine_suspicious boolean default false, p_time_control text default null
)
returns table(game_id uuid, white_before integer, white_after integer, black_before integer, black_after integer)
language plpgsql security invoker set search_path = ''
as $$
begin
  -- Local to the *transaction*, not a SET clause restored on function exit.
  -- PostgreSQL must flush the WAL before acknowledging the transaction. This
  -- doesn't imply backup, replica failover, or durability before a commit.
  if pg_catalog.current_setting('fsync') <> 'on' or pg_catalog.current_setting('full_page_writes') <> 'on' then
    raise exception 'Database durability settings are not enabled' using errcode = '55000';
  end if;
  perform pg_catalog.set_config('synchronous_commit','on',true);
  return query
    select p_id,r.white_before,r.white_after,r.black_before,r.black_after
    from public.record_game(p_id,p_white,p_black,p_moves,p_winner,p_reason,p_rated,
      p_integrity_reason,p_engine_status,p_engine_positions,p_engine_match_rate,
      p_engine_avg_cp_loss,p_engine_suspicious,p_time_control) r;
end;
$$;

revoke all on function public.record_game_durable(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean,text)
  from public,anon,authenticated,service_role;
grant execute on function public.record_game_durable(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean,text)
  to service_role;

commit;
