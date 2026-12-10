# P1 Bot Scan / Spam Handoff - AI Chess Training

Ngày: 2026-12-10

## Đã đọc
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/specs/2026-12-08-bot-luyen-tap-design.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md
- P0/P1 Elo reports.

## Tác động
- P1 spam không thay đổi nước đi hợp lệ, SAN, FEN hoặc engine.
- Move scan chỉ là dấu hiệu payload/lệnh bất thường.
- Draw spam/reconnect_scan không kết luận bot chơi gian lận.
- Không dùng log spam làm bằng chứng duy nhất cho engine cheating.

## Liên kết P2
- Tiếp tục giữ SAN và replay để phân tích engine ở P2.
- Kết hợp dấu hiệu move speed, position engine match, Elo bất thường và replay nhiều trận.
- Không ban chỉ dựa một cửa sổ scan/spam.
