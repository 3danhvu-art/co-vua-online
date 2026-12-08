create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 3 and 20),
  rating integer not null default 1200,
  created_at timestamptz not null default now()
);

create unique index profiles_display_name_key on public.profiles (lower(display_name));

alter table public.profiles enable row level security;

-- Người đã đăng nhập chỉ được đọc; không ai sửa được điểm từ trình duyệt.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
create policy "profiles are readable by signed-in users"
  on public.profiles for select to authenticated using (true);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, btrim(new.raw_user_meta_data ->> 'display_name'));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
