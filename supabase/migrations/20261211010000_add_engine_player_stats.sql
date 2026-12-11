alter table public.games
  add column if not exists engine_accuracy numeric check (engine_accuracy between 0 and 100),
  add column if not exists engine_player_stats jsonb;

grant update (
  engine_status, engine_positions, engine_match_rate, engine_avg_cp_loss,
  engine_suspicious, engine_accuracy, engine_player_stats
) on public.games to service_role;
