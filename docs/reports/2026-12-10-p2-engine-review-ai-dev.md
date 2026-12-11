# P2 Engine Review Handoff - AI Dev

Ngày: 2026-12-10

## Đã đọc
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/plans/2026-12-08-chang-2a-server.md
- docs/superpowers/plans/2026-12-08-chang-3-diem-va-lich-su.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md
- P0/P1 reports.

## Thay đổi
- Thêm server/src/engineReview.ts với adapter AnalyzePosition.
- Lobby gọi reviewGame sau ván rồi mới onFinished/DB recorder.
- Không ban trực tiếp; lưu engine_suspicious để review nhiều ván.
- Ngưỡng hiện tại: ít nhất 12 vị trí, trùng top move >=72%, avg cp loss <=25.
- Trạng thái: pending/reviewed/insufficient/failed/not_configured.

## DB
- Migration 20261210010000_add_engine_review.sql.
- Games lưu engine_status, engine_positions, engine_match_rate, engine_avg_cp_loss, engine_suspicious.
- RPC record_game nhận thêm engine fields và giữ idempotency theo game id.

## Stockfish server
- Stockfish hiện chỉ là dependency web Worker.
- Server cần adapter UCI thực tế trước production.
- Lobby có analyzeGame option để cắm adapter mà không đổi Match/chess rules.
- Không kích hoạt review bằng web Worker trên luồng trận.

## Xác minh
- npm test -w server
- npm run build -w server
- Deploy migration Supabase bằng CLI.
