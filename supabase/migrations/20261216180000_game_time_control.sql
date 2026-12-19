-- Lưu thời gian trận (ví dụ "10+5") để Lịch sử hiện đúng trận custom.
-- record_game nhận thêm p_time_control (mặc định null), nên máy chủ cũ gọi 13 tham số vẫn chạy:
-- chạy migration này trước, rồi mới deploy server mới.
alter table public.games
  add column if not exists time_control text
  constraint games_time_control_format check (time_control is null or time_control ~ '^[0-9]{1,2}\+[0-9]{1,2}$');

drop function if exists public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text, text, integer, numeric, numeric, boolean);

create function public.record_game(
  p_id uuid, p_white uuid, p_black uuid, p_moves text[], p_winner text, p_reason text,
  p_rated boolean default true, p_integrity_reason text default null,
  p_engine_status text default 'not_configured', p_engine_positions integer default 0,
  p_engine_match_rate numeric default 0, p_engine_avg_cp_loss numeric default -1,
  p_engine_suspicious boolean default false, p_time_control text default null
)
returns table(white_before integer, white_after integer, black_before integer, black_after integer)
language plpgsql
set search_path to ''
as $function$
#variable_conflict use_column
declare
  w integer;
  b integer;
  delta integer;
  score numeric;
begin
  perform 1 from public.profiles p where p.id in (p_white, p_black) order by p.id for update;

  if not exists (select 1 from public.games g where g.id = p_id) then
    select p.rating into strict w from public.profiles p where p.id = p_white;
    select p.rating into strict b from public.profiles p where p.id = p_black;

    if p_rated then
      score := case p_winner when 'w' then 1 when 'b' then 0 else 0.5 end;
      delta := round(32 * (score - 1 / (1 + power(10::numeric, (b - w) / 400.0))));
    else
      delta := 0;
    end if;

    update public.profiles set rating = w + delta where id = p_white;
    update public.profiles set rating = b - delta where id = p_black;
    insert into public.games (
      id, white_id, black_id, moves, winner, reason,
      white_before, white_after, black_before, black_after,
      rated, integrity_reason,
      engine_status, engine_positions, engine_match_rate, engine_avg_cp_loss, engine_suspicious,
      time_control
    ) values (
      p_id, p_white, p_black, p_moves, p_winner, p_reason,
      w, w + delta, b, b - delta,
      p_rated, p_integrity_reason,
      p_engine_status, p_engine_positions, p_engine_match_rate, p_engine_avg_cp_loss, p_engine_suspicious,
      case when p_time_control ~ '^[0-9]{1,2}\+[0-9]{1,2}$' then p_time_control end
    );

    if p_rated and not p_engine_suspicious and p_reason <> 'aborted' then
      perform public.wp_award_game(p_white, p_id,
        case p_winner when 'w' then 'win' when 'b' then 'loss' else 'draw' end, w);
      perform public.wp_award_game(p_black, p_id,
        case p_winner when 'b' then 'win' when 'w' then 'loss' else 'draw' end, b);
    end if;
  end if;

  return query
    select g.white_before, g.white_after, g.black_before, g.black_after
    from public.games g where g.id = p_id;
end;
$function$;

-- Chỉ máy chủ Node (service_role) được ghi ván.
revoke all on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text, text, integer, numeric, numeric, boolean, text) from public, anon, authenticated;
grant execute on function public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text, text, integer, numeric, numeric, boolean, text) to service_role;
