# P1 Elo Integrity Handoff - AI Dev

Ngày: 2026-12-10

## Đã đọc
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/plans/2026-12-08-chang-2a-server.md
- docs/superpowers/plans/2026-12-08-chang-3-diem-va-lich-su.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md
- Báo cáo P0 security.

## Thay đổi P1
- Thêm EloGuard trong server/src/eloGuard.ts.
- Lobby ghi ghép cặp và đánh giá policy khi ván kết thúc.
- Ván lặp cùng cặp 3 lần trong 30 phút hoặc người bỏ cuộc 3 lần trong 10 phút được đánh dấu không tính Elo.
- Ván không tính Elo vẫn được lưu để review.
- Không ban/khóa tài khoản tự động.

## DB
- Migration 20261210000000_add_game_integrity.sql.
- games có rated và integrity_reason.
- record_game nhận p_rated và p_integrity_reason; delta Elo = 0 khi p_rated=false.
- Idempotency theo game id vẫn được giữ.

## Không thay đổi
- Luật cờ, chess.js, SAN, đồng hồ, P0 payload/rate limit, UI.
- Elo bình thường vẫn K=32.

## Xác minh
- Chạy npm test -w server.
- Chạy npm run build -w server.
- Supabase migration cần được deploy bằng CLI trước production.
