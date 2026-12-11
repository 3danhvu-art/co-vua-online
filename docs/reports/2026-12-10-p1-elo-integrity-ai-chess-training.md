# P1 Elo Integrity Handoff - AI Chess Training

Ngày: 2026-12-10

## Đã đọc
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/specs/2026-12-08-bot-luyen-tap-design.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md
- Báo cáo P0 security.

## Tác động
- EloGuard không đọc hoặc thay đổi SAN/FEN/chess.js.
- Bot, engine và mức Elo người chơi không đổi.
- Ván bị đánh dấu không tính Elo vẫn là dữ liệu hợp lệ để lưu/review.

## Tín hiệu P1
- repeated_pair: hai tài khoản ghép nhau từ 3 trận trong 30 phút.
- forfeit_streak: một tài khoản resign/abandon/timeout 3 lần trong 10 phút.
- Policy chỉ tác động Elo; không suy ra gian lận engine.

## Dữ liệu P2
- Giữ SAN và replay để phân tích engine sau trận.
- Chờ đủ nhiều trận trước khi kết luận engine cheat.
- Không dùng rated=false làm bằng chứng duy nhất; đó là tín hiệu Elo boosting/bỏ trận.
