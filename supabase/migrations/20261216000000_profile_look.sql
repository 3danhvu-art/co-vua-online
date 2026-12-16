-- Hồ sơ: avatar, khung và đổi tên hiển thị.
-- Trình duyệt vẫn không được UPDATE thẳng bảng profiles; mọi thay đổi đi qua 2 hàm dưới.

alter table public.profiles
  add column avatar text not null default 'auto',
  add column frame text not null default 'none',
  add column name_changed_at timestamptz;

alter table public.profiles
  add constraint profiles_avatar_check
    check (avatar in ('auto', 'king', 'queen', 'rook', 'bishop', 'knight', 'pawn')),
  add constraint profiles_frame_check
    check (frame in ('none', 'wood', 'silver', 'gold', 'ruby', 'neon'));

-- Đổi avatar và khung. Giá trị lạ bị CHECK chặn (23514).
create function public.set_profile_look(p_avatar text, p_frame text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  update public.profiles set avatar = p_avatar, frame = p_frame where id = uid;
end;
$$;

revoke execute on function public.set_profile_look(text, text) from public, anon;
grant execute on function public.set_profile_look(text, text) to authenticated;

-- Đổi tên hiển thị: 3–20 ký tự, không trùng (không phân biệt hoa thường),
-- tối đa 1 lần mỗi 7 ngày. Trả về tên đã lưu.
--   22023 tên không hợp lệ · 23505 tên đã có người dùng · P0010 chưa đủ 7 ngày (hint = lúc được đổi lại)
create function public.set_display_name(p_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  clean text := btrim(coalesce(p_name, ''));
  cur text;
  changed timestamptz;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if char_length(clean) not between 3 and 20 or clean ~ '[[:cntrl:]]' then
    raise exception 'invalid name' using errcode = '22023';
  end if;

  select display_name, name_changed_at into cur, changed
    from public.profiles where id = uid for update;
  if not found then raise exception 'no profile' using errcode = 'P0002'; end if;
  if clean = cur then return cur; end if;

  if changed is not null and changed > now() - interval '7 days' then
    raise exception 'name changed too recently'
      using errcode = 'P0010', hint = to_char((changed + interval '7 days') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  end if;

  if exists (select 1 from public.profiles p where lower(p.display_name) = lower(clean) and p.id <> uid) then
    raise exception 'name taken' using errcode = '23505';
  end if;

  update public.profiles set display_name = clean, name_changed_at = now() where id = uid;
  return clean;
end;
$$;

revoke execute on function public.set_display_name(text) from public, anon;
grant execute on function public.set_display_name(text) to authenticated;
