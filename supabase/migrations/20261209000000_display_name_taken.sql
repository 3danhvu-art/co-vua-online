-- Form đăng ký hỏi trước tên hiển thị đã có người dùng chưa.
-- Supabase Auth chỉ trả "Database error saving new user" khi trigger tạo hồ sơ vấp tên trùng.
create function public.display_name_taken(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where lower(display_name) = lower(btrim(name)));
$$;

revoke execute on function public.display_name_taken(text) from public;
grant execute on function public.display_name_taken(text) to anon, authenticated;
