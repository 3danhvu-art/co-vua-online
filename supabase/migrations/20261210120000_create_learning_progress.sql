-- Bảng riêng lưu tiến độ học tập & luyện tập (tách biệt hoàn toàn với profiles.rating của PvP)
create table if not exists public.learning_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  puzzle_rating integer not null default 800 check (puzzle_rating between 100 and 3500),
  puzzle_streak integer not null default 0 check (puzzle_streak >= 0),
  puzzle_best_streak integer not null default 0 check (puzzle_best_streak >= 0),
  solved_puzzle_ids text[] not null default '{}',
  failed_puzzle_ids text[] not null default '{}',
  completed_lesson_ids text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.learning_progress enable row level security;

revoke all on public.learning_progress from anon;
grant select, insert, update on public.learning_progress to authenticated;

-- Chỉ cho phép chính chủ (authenticated) đọc / tạo / cập nhật bản ghi của mình
drop policy if exists "learning_progress_select_own" on public.learning_progress;
create policy "learning_progress_select_own"
  on public.learning_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "learning_progress_insert_own" on public.learning_progress;
create policy "learning_progress_insert_own"
  on public.learning_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "learning_progress_update_own" on public.learning_progress;
create policy "learning_progress_update_own"
  on public.learning_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.touch_learning_progress_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_learning_progress_updated_at on public.learning_progress;
create trigger trg_learning_progress_updated_at
  before update on public.learning_progress
  for each row
  execute function public.touch_learning_progress_updated_at();
