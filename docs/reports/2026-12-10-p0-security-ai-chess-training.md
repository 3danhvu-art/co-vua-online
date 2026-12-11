# P0 Security Handoff - AI Chess Training

Ngày: 2026-12-10

## Đã đọc trước khi làm
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/specs/2026-12-08-bot-luyen-tap-design.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md
- Luồng shared/rules.ts, Match và BotGame.

## Phạm vi P0
- Không thay đổi engine Stockfish, mức Elo bot, FEN hoặc luật cờ.
- Không tự động phát hiện engine/cheat trong P0.
- Server chỉ hạ tải và loại payload bất hợp lệ trước khi tới Match.

## Dữ liệu giữ ổn định cho training
- Nước đi online vẫn là SAN trong snapshot.
- Move client gửi from/to/promotion nhưng server replay bằng chess.js.
- FEN bot không ảnh hưởng Socket.IO/P0.
- 8 mức Elo bot vẫn được giữ nguyên.

## Chuẩn bị P1
- Duy trì SAN/position để phân tích sau trận.
- Không dùng thời gian client làm bằng chứng gian lận.
- Xem xét độ lệch với Stockfish theo Elo và nhiều vị trí.
- Không ban đơn ván; tích hợp kết quả nhiều trận và review.

## Test hợp tác
- Không thay test chess.js/rules/bot.
- Chạy lại rules.test, BotGame.test và engine test nếu có.
- Test P0 chỉ nhằm kiểm tra payload/rate limiter, không ảnh hưởng SAN hợp lệ.
