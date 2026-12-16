-- learning_progress: Supabase cấp mặc định ALL cho authenticated khi tạo bảng, migration gốc chỉ revoke anon.
-- TRUNCATE bỏ qua RLS, nên phải thu lại: chỉ giữ select/insert/update (RLS chính chủ).
revoke all on public.learning_progress from anon, authenticated;
grant select, insert, update on public.learning_progress to authenticated;

-- record_game: máy chủ Node (server/src/recorder.ts) luôn gọi đủ 13 tham số có tên.
-- Hai bản 6 và 8 tham số cũ còn sót lại từ create_games và add_game_integrity, không ai gọi,
-- và làm lời gọi 6/8 tham số báo "is not unique". Gỡ để chỉ còn một bản.
drop function if exists public.record_game(uuid, uuid, uuid, text[], text, text);
drop function if exists public.record_game(uuid, uuid, uuid, text[], text, text, boolean, text);
