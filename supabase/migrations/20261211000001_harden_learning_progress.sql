-- Enforce bounds on new writes without blocking deployment on a legacy row.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.learning_progress'::regclass and conname = 'learning_progress_solved_max_len'
  ) then
    alter table public.learning_progress add constraint learning_progress_solved_max_len
      check (cardinality(solved_puzzle_ids) <= 1000) not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.learning_progress'::regclass and conname = 'learning_progress_failed_max_len'
  ) then
    alter table public.learning_progress add constraint learning_progress_failed_max_len
      check (cardinality(failed_puzzle_ids) <= 1000) not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.learning_progress'::regclass and conname = 'learning_progress_lessons_max_len'
  ) then
    alter table public.learning_progress add constraint learning_progress_lessons_max_len
      check (cardinality(completed_lesson_ids) <= 1000) not valid;
  end if;
end;
$$;

revoke all on public.learning_progress from anon;
grant select, insert, update on public.learning_progress to authenticated;

-- Merge against the row under its update lock so another device's progress is retained.
-- updated_at tracks when the puzzle rating/streak changed, rather than when a row was written.
create or replace function public.touch_learning_progress_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if cardinality(new.solved_puzzle_ids) > 1000 or cardinality(new.failed_puzzle_ids) > 1000
    or cardinality(new.completed_lesson_ids) > 1000 then
    return new;
  end if;

  if new.updated_at < old.updated_at or (
    new.updated_at = old.updated_at and cardinality(new.solved_puzzle_ids) <= cardinality(old.solved_puzzle_ids)
  ) then
    new.puzzle_rating := old.puzzle_rating;
    new.puzzle_streak := old.puzzle_streak;
  end if;

  new.puzzle_best_streak := greatest(new.puzzle_best_streak, old.puzzle_best_streak, new.puzzle_streak);
  new.updated_at := greatest(new.updated_at, old.updated_at);

  new.solved_puzzle_ids := array(
    select kept.id from (
      select id, max(position) as last_position
      from unnest(old.solved_puzzle_ids || new.solved_puzzle_ids) with ordinality as ids(id, position)
      where id is not null
      group by id order by last_position desc limit 1000
    ) kept order by kept.last_position
  );
  new.failed_puzzle_ids := array(
    select kept.id from (
      select id, max(position) as last_position
      from unnest(old.failed_puzzle_ids || new.failed_puzzle_ids) with ordinality as ids(id, position)
      where id is not null and not (id = any(new.solved_puzzle_ids) or id = any(old.solved_puzzle_ids))
      group by id order by last_position desc limit 1000
    ) kept order by kept.last_position
  );
  new.completed_lesson_ids := array(
    select kept.id from (
      select id, max(position) as last_position
      from unnest(old.completed_lesson_ids || new.completed_lesson_ids) with ordinality as ids(id, position)
      where id is not null
      group by id order by last_position desc limit 1000
    ) kept order by kept.last_position
  );
  return new;
end;
$$;
