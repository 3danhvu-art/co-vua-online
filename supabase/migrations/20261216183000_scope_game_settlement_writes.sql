begin;

-- Only explicit service RPCs should write games. They retain the existing
-- validation, lease matching and fully qualified references with no trusted
-- schema in search_path. Old table and column grants cannot bypass a lease.
alter function public.record_game(uuid,uuid,uuid,text[],text,text,boolean,text,text,integer,numeric,numeric,boolean,text)
  security definer;
alter function public.claim_engine_review() security definer;
alter function public.renew_engine_review(uuid,uuid) security definer;
alter function public.defer_engine_review(uuid,uuid) security definer;
alter function public.complete_engine_review(uuid,uuid,jsonb,integer) security definer;

revoke insert,update,delete,truncate on public.games from public,anon,authenticated,service_role;
do $$
declare
  cols text;
begin
  select string_agg(quote_ident(attname),',' order by attnum) into strict cols
  from pg_attribute
  where attrelid='public.games'::regclass and attnum>0 and not attisdropped;
  execute format('revoke insert (%1$s),update (%1$s) on public.games from public,anon,authenticated,service_role',cols);
end;
$$;

commit;
