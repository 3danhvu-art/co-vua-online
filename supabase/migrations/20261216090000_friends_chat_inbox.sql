-- Bạn bè, chặn, tin nhắn giữa người chơi, lời mời trận và hòm thư.
--
-- Nguyên tắc:
-- - Trình duyệt chỉ được ĐỌC các bảng này (RLS: chỉ người trong cuộc). Mọi thay đổi đi qua hàm
--   security definer bên dưới, để kiểm tra bạn bè, chặn và giới hạn tần suất ở một chỗ.
-- - Realtime chỉ phát bảng social_events (mỗi hàng là một "ping" cho đúng một người). Không phát
--   bảng friendships/direct_messages, vì Realtime không lọc RLS cho sự kiện DELETE.
-- - Chặn có hiệu lực hai chiều: không kết bạn, không nhắn, không mời, không thấy nhau khi tìm.
--   Người bị chặn không được báo là bị chặn.
-- - Lỗi trả về dạng mã ngắn trong message (auth_required, not_found, unavailable, not_friends,
--   rate_limited, ...); web dịch mã sang câu chữ.

-- ---------- Bảng ----------

create table public.friendships (
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  requested_by uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (user_a, user_b),
  check (user_a < user_b),
  check (requested_by = user_a or requested_by = user_b)
);
create index friendships_user_b_idx on public.friendships (user_b);
create index friendships_requested_by_idx on public.friendships (requested_by, created_at desc);

create table public.user_blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index user_blocks_blocked_idx on public.user_blocks (blocked);

create table public.direct_messages (
  id bigint generated always as identity primary key,
  sender uuid not null references public.profiles (id) on delete cascade,
  recipient uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender <> recipient)
);
create index direct_messages_pair_idx
  on public.direct_messages (least(sender, recipient), greatest(sender, recipient), id desc);
create index direct_messages_unread_idx on public.direct_messages (recipient, sender) where read_at is null;
create index direct_messages_sender_time_idx on public.direct_messages (sender, created_at desc);

create table public.match_invites (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  room_code text not null check (room_code ~ '^[A-Z0-9]{4,12}$'),
  mode text not null check (mode in ('classic', 'weird')),
  rated boolean not null default false,
  time_control text check (time_control is null or time_control ~ '^[0-9]{1,3}\+[0-9]{1,3}$'),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes',
  responded_at timestamptz,
  check (from_id <> to_id)
);
create index match_invites_to_idx on public.match_invites (to_id, status, expires_at);
create index match_invites_from_idx on public.match_invites (from_id, created_at desc);

create table public.social_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in (
    'friend_request', 'friend_accepted', 'friends_changed', 'message', 'messages_read',
    'match_invite', 'match_invite_answered'
  )),
  actor_id uuid references public.profiles (id) on delete cascade,
  ref text,
  created_at timestamptz not null default now()
);
create index social_events_user_idx on public.social_events (user_id, id desc);

-- ---------- RLS: chỉ đọc, chỉ người trong cuộc ----------

alter table public.friendships enable row level security;
alter table public.user_blocks enable row level security;
alter table public.direct_messages enable row level security;
alter table public.match_invites enable row level security;
alter table public.social_events enable row level security;

revoke all on public.friendships, public.user_blocks, public.direct_messages,
  public.match_invites, public.social_events from anon, authenticated;
grant select on public.friendships, public.user_blocks, public.direct_messages,
  public.match_invites, public.social_events to authenticated;

create policy "friendships: own pairs" on public.friendships
  for select to authenticated using ((select auth.uid()) in (user_a, user_b));
create policy "user_blocks: own blocks" on public.user_blocks
  for select to authenticated using (blocker = (select auth.uid()));
create policy "direct_messages: participants" on public.direct_messages
  for select to authenticated using ((select auth.uid()) in (sender, recipient));
create policy "match_invites: participants" on public.match_invites
  for select to authenticated using ((select auth.uid()) in (from_id, to_id));
create policy "social_events: own" on public.social_events
  for select to authenticated using (user_id = (select auth.uid()));

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.social_events;
  end if;
end;
$$;

-- ---------- Hàm nội bộ (không cấp cho trình duyệt) ----------

create function public.social_me()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'auth_required' using errcode = '42501';
  end if;
  return me;
end;
$$;

create function public.social_blocked_between(p_one uuid, p_two uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.blocker = p_one and b.blocked = p_two) or (b.blocker = p_two and b.blocked = p_one)
  );
$$;

create function public.social_are_friends(p_one uuid, p_two uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.friendships f
    where f.user_a = least(p_one, p_two) and f.user_b = greatest(p_one, p_two) and f.status = 'accepted'
  );
$$;

create function public.social_emit(p_user uuid, p_kind text, p_actor uuid, p_ref text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.social_events (user_id, kind, actor_id, ref) values (p_user, p_kind, p_actor, p_ref);
  -- Ping chỉ cần sống đủ lâu để các tab đang mở nhận; dọn bớt cho gọn.
  delete from public.social_events where user_id = p_user and created_at < now() - interval '3 days';
end;
$$;

create function public.social_lock_pair(p_one uuid, p_two uuid)
returns void
language sql
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended(least(p_one, p_two)::text || greatest(p_one, p_two)::text, 7));
$$;

revoke execute on function public.social_me(), public.social_blocked_between(uuid, uuid),
  public.social_are_friends(uuid, uuid), public.social_emit(uuid, text, uuid, text),
  public.social_lock_pair(uuid, uuid) from public, anon, authenticated;

-- ---------- Tìm người chơi ----------

create function public.search_players(p_query text)
returns table (user_id uuid, display_name text, rating integer, relation text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
  q text := lower(btrim(coalesce(p_query, '')));
  pattern text;
begin
  if char_length(q) < 2 or char_length(q) > 20 then
    return;
  end if;
  pattern := replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_');
  return query
    select p.id, p.display_name, p.rating,
      case
        when f.status = 'accepted' then 'friend'
        when f.status = 'pending' and f.requested_by = me then 'outgoing'
        when f.status = 'pending' then 'incoming'
        else 'none'
      end
    from public.profiles p
    left join public.friendships f on f.user_a = least(me, p.id) and f.user_b = greatest(me, p.id)
    where p.id <> me
      and lower(p.display_name) like '%' || pattern || '%'
      and not public.social_blocked_between(me, p.id)
    order by (lower(p.display_name) = q) desc, (lower(p.display_name) like pattern || '%') desc,
      char_length(p.display_name), lower(p.display_name)
    limit 20;
end;
$$;

-- ---------- Bạn bè ----------

create function public.send_friend_request(p_target uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
  row_ public.friendships;
  recent integer;
  friends integer;
begin
  if p_target is null or p_target = me then
    raise exception 'invalid_target';
  end if;
  if not exists (select 1 from public.profiles where id = p_target) then
    raise exception 'not_found';
  end if;
  if public.social_blocked_between(me, p_target) then
    raise exception 'unavailable';
  end if;
  perform public.social_lock_pair(me, p_target);

  select * into row_ from public.friendships
  where user_a = least(me, p_target) and user_b = greatest(me, p_target);

  if found then
    if row_.status = 'accepted' then
      return 'already_friends';
    end if;
    if row_.requested_by = me then
      return 'already_requested';
    end if;
    -- Người kia đã gửi trước: coi như đồng ý.
    update public.friendships set status = 'accepted', accepted_at = now()
    where user_a = row_.user_a and user_b = row_.user_b;
    perform public.social_emit(p_target, 'friend_accepted', me, null);
    perform public.social_emit(me, 'friends_changed', p_target, null);
    return 'accepted';
  end if;

  select count(*) into recent from public.friendships
  where requested_by = me and created_at > now() - interval '1 hour';
  if recent >= 30 then
    raise exception 'rate_limited';
  end if;
  select count(*) into friends from public.friendships
  where (user_a = me or user_b = me);
  if friends >= 300 then
    raise exception 'friend_limit';
  end if;

  insert into public.friendships (user_a, user_b, requested_by)
  values (least(me, p_target), greatest(me, p_target), me);
  perform public.social_emit(p_target, 'friend_request', me, null);
  return 'requested';
end;
$$;

create function public.respond_friend_request(p_from uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
begin
  if p_from is null or p_from = me then
    raise exception 'invalid_target';
  end if;
  perform public.social_lock_pair(me, p_from);
  if not exists (
    select 1 from public.friendships
    where user_a = least(me, p_from) and user_b = greatest(me, p_from)
      and status = 'pending' and requested_by = p_from
  ) then
    raise exception 'not_found';
  end if;

  if coalesce(p_accept, false) then
    update public.friendships set status = 'accepted', accepted_at = now()
    where user_a = least(me, p_from) and user_b = greatest(me, p_from);
    perform public.social_emit(p_from, 'friend_accepted', me, null);
    perform public.social_emit(me, 'friends_changed', p_from, null);
    return 'accepted';
  end if;

  -- Từ chối thì lặng lẽ: người gửi không nhận thông báo.
  delete from public.friendships where user_a = least(me, p_from) and user_b = greatest(me, p_from);
  perform public.social_emit(me, 'friends_changed', p_from, null);
  return 'declined';
end;
$$;

/** Hủy kết bạn, hoặc rút lại lời mời kết bạn mình đã gửi. */
create function public.remove_friend(p_other uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
begin
  if p_other is null or p_other = me then
    raise exception 'invalid_target';
  end if;
  perform public.social_lock_pair(me, p_other);
  delete from public.friendships where user_a = least(me, p_other) and user_b = greatest(me, p_other);
  if found then
    update public.match_invites set status = 'cancelled', responded_at = now()
    where status = 'pending' and ((from_id = me and to_id = p_other) or (from_id = p_other and to_id = me));
    perform public.social_emit(p_other, 'friends_changed', me, null);
    perform public.social_emit(me, 'friends_changed', p_other, null);
  end if;
end;
$$;

create function public.block_user(p_target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
begin
  if p_target is null or p_target = me then
    raise exception 'invalid_target';
  end if;
  if not exists (select 1 from public.profiles where id = p_target) then
    raise exception 'not_found';
  end if;
  perform public.social_lock_pair(me, p_target);
  insert into public.user_blocks (blocker, blocked) values (me, p_target) on conflict do nothing;
  delete from public.friendships where user_a = least(me, p_target) and user_b = greatest(me, p_target);
  if found then
    perform public.social_emit(p_target, 'friends_changed', me, null);
  end if;
  update public.match_invites set status = 'cancelled', responded_at = now()
  where status = 'pending' and ((from_id = me and to_id = p_target) or (from_id = p_target and to_id = me));
  perform public.social_emit(me, 'friends_changed', p_target, null);
end;
$$;

create function public.unblock_user(p_target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
begin
  delete from public.user_blocks where blocker = me and blocked = p_target;
  perform public.social_emit(me, 'friends_changed', p_target, null);
end;
$$;

create function public.list_friends()
returns table (
  user_id uuid, display_name text, rating integer, status text,
  since timestamptz, unread integer, last_message_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
begin
  return query
    with mine as (
      select case when f.user_a = me then f.user_b else f.user_a end as other,
        case when f.status = 'accepted' then 'friend'
             when f.requested_by = me then 'outgoing' else 'incoming' end as kind,
        coalesce(f.accepted_at, f.created_at) as at
      from public.friendships f
      where f.user_a = me or f.user_b = me
    )
    select m.other, p.display_name, p.rating, m.kind, m.at,
      (select count(*)::integer from public.direct_messages d
        where d.recipient = me and d.sender = m.other and d.read_at is null),
      (select max(d.created_at) from public.direct_messages d
        where least(d.sender, d.recipient) = least(me, m.other)
          and greatest(d.sender, d.recipient) = greatest(me, m.other))
    from mine m
    join public.profiles p on p.id = m.other
    where not public.social_blocked_between(me, m.other)
    order by m.kind, lower(p.display_name);
end;
$$;

create function public.list_blocked()
returns table (user_id uuid, display_name text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked, p.display_name, b.created_at
  from public.user_blocks b join public.profiles p on p.id = b.blocked
  where b.blocker = public.social_me()
  order by b.created_at desc;
$$;

-- ---------- Tin nhắn ----------

create function public.send_direct_message(p_to uuid, p_body text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
  body_ text := btrim(coalesce(p_body, ''));
  recent integer;
  new_id bigint;
begin
  if p_to is null or p_to = me then
    raise exception 'invalid_target';
  end if;
  if char_length(body_) = 0 or char_length(body_) > 500 then
    raise exception 'invalid_body';
  end if;
  if public.social_blocked_between(me, p_to) then
    raise exception 'unavailable';
  end if;
  if not public.social_are_friends(me, p_to) then
    raise exception 'not_friends';
  end if;
  select count(*) into recent from public.direct_messages
  where sender = me and created_at > now() - interval '10 seconds';
  if recent >= 8 then
    raise exception 'rate_limited';
  end if;
  insert into public.direct_messages (sender, recipient, body) values (me, p_to, body_)
  returning id into new_id;
  perform public.social_emit(p_to, 'message', me, new_id::text);
  return new_id;
end;
$$;

create function public.mark_conversation_read(p_other uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
  n integer;
begin
  update public.direct_messages set read_at = now()
  where recipient = me and sender = p_other and read_at is null;
  get diagnostics n = row_count;
  if n > 0 then
    perform public.social_emit(me, 'messages_read', p_other, null);
  end if;
  return n;
end;
$$;

-- ---------- Lời mời trận ----------

/**
 * Mời một người bạn vào phòng đấu đã tạo (mã phòng do server trận đấu cấp).
 * Mỗi cặp chỉ giữ một lời mời đang chờ: mời lại thì lời mời cũ bị hủy.
 */
create function public.send_match_invite(
  p_to uuid, p_room_code text, p_mode text, p_rated boolean default false, p_time_control text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
  recent integer;
  new_id uuid;
begin
  if p_to is null or p_to = me then
    raise exception 'invalid_target';
  end if;
  if public.social_blocked_between(me, p_to) then
    raise exception 'unavailable';
  end if;
  if not public.social_are_friends(me, p_to) then
    raise exception 'not_friends';
  end if;
  if p_room_code is null or upper(btrim(p_room_code)) !~ '^[A-Z0-9]{4,12}$' then
    raise exception 'invalid_room';
  end if;
  if p_mode is null or p_mode not in ('classic', 'weird') then
    raise exception 'invalid_mode';
  end if;
  if p_time_control is not null and p_time_control !~ '^[0-9]{1,3}\+[0-9]{1,3}$' then
    raise exception 'invalid_time_control';
  end if;
  select count(*) into recent from public.match_invites
  where from_id = me and created_at > now() - interval '1 minute';
  if recent >= 10 then
    raise exception 'rate_limited';
  end if;

  update public.match_invites set status = 'cancelled', responded_at = now()
  where from_id = me and to_id = p_to and status = 'pending';
  insert into public.match_invites (from_id, to_id, room_code, mode, rated, time_control)
  values (me, p_to, upper(btrim(p_room_code)), p_mode, coalesce(p_rated, false), p_time_control)
  returning id into new_id;
  perform public.social_emit(p_to, 'match_invite', me, new_id::text);
  return new_id;
end;
$$;

create function public.respond_match_invite(p_invite uuid, p_accept boolean)
returns table (room_code text, mode text, rated boolean, time_control text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
  inv public.match_invites;
begin
  select * into inv from public.match_invites i where i.id = p_invite and i.to_id = me for update;
  if not found or inv.status <> 'pending' then
    raise exception 'not_found';
  end if;
  if inv.expires_at <= now() then
    raise exception 'expired';
  end if;
  update public.match_invites i
  set status = case when coalesce(p_accept, false) then 'accepted' else 'declined' end, responded_at = now()
  where i.id = inv.id;
  perform public.social_emit(inv.from_id, 'match_invite_answered', me, inv.id::text);
  if coalesce(p_accept, false) then
    return query select inv.room_code, inv.mode, inv.rated, inv.time_control;
  end if;
end;
$$;

create function public.cancel_match_invite(p_invite uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
  target uuid;
begin
  update public.match_invites i set status = 'cancelled', responded_at = now()
  where i.id = p_invite and i.from_id = me and i.status = 'pending'
  returning i.to_id into target;
  if target is not null then
    perform public.social_emit(target, 'match_invite', me, p_invite::text);
  end if;
end;
$$;

create function public.list_match_invites()
returns table (
  id uuid, from_id uuid, from_name text, room_code text, mode text, rated boolean,
  time_control text, created_at timestamptz, expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.from_id, p.display_name, i.room_code, i.mode, i.rated, i.time_control, i.created_at, i.expires_at
  from public.match_invites i join public.profiles p on p.id = i.from_id
  where i.to_id = public.social_me() and i.status = 'pending' and i.expires_at > now()
    and not public.social_blocked_between(i.to_id, i.from_id)
  order by i.created_at desc;
$$;

-- ---------- Hòm thư ----------

create function public.inbox_summary()
returns table (friend_requests integer, match_invites integer, unread_messages integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := public.social_me();
begin
  return query select
    (select count(*)::integer from public.friendships f
      where (f.user_a = me or f.user_b = me) and f.status = 'pending' and f.requested_by <> me
        and not public.social_blocked_between(f.user_a, f.user_b)),
    (select count(*)::integer from public.match_invites i
      where i.to_id = me and i.status = 'pending' and i.expires_at > now()),
    (select count(*)::integer from public.direct_messages d
      where d.recipient = me and d.read_at is null
        and not public.social_blocked_between(me, d.sender));
end;
$$;

-- ---------- Quyền gọi ----------

revoke execute on function
  public.search_players(text), public.send_friend_request(uuid), public.respond_friend_request(uuid, boolean),
  public.remove_friend(uuid), public.block_user(uuid), public.unblock_user(uuid), public.list_friends(),
  public.list_blocked(), public.send_direct_message(uuid, text), public.mark_conversation_read(uuid),
  public.send_match_invite(uuid, text, text, boolean, text), public.respond_match_invite(uuid, boolean),
  public.cancel_match_invite(uuid), public.list_match_invites(), public.inbox_summary()
from public, anon;

grant execute on function
  public.search_players(text), public.send_friend_request(uuid), public.respond_friend_request(uuid, boolean),
  public.remove_friend(uuid), public.block_user(uuid), public.unblock_user(uuid), public.list_friends(),
  public.list_blocked(), public.send_direct_message(uuid, text), public.mark_conversation_read(uuid),
  public.send_match_invite(uuid, text, text, boolean, text), public.respond_match_invite(uuid, boolean),
  public.cancel_match_invite(uuid), public.list_match_invites(), public.inbox_summary()
to authenticated;
