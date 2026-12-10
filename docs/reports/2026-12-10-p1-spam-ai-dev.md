# P1 Bot Scan / Spam Handoff - AI Dev

Ngày: 2026-12-10

## Đã đọc
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/plans/2026-12-08-chang-2a-server.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md
- P0 và P1 Elo reports.

## Thay đổi
- Fixed-window rate limit giữ trong server/src/security.ts.
- WindowCounter phát hiện số lần trong cửa sổ thời gian.
- app.ts ghi suspicious_activity cho draw spam, move scan và queue spam.
- lobby.ts ghi reconnect_scan khi cùng tài khoản thay socket 3 lần trong 10 phút.
- Các hành vi chỉ ghi audit, không tự ban/khoá tài khoản.

## Ngưỡng
- Game: 20 lệnh/giây.
- Queue: 10 lệnh/giây; 20 lượt trong 10 giây được audit queue_spam.
- Payload sai: 10 lần trong 60 giây được audit move_scan.
- Xin hoà: 5 lần trong 10 giây được audit draw_offer_spam.
- Replacement: 3 lần trong 10 phút được audit reconnect_scan.

## Audit
- Log JSON không chứa move payload, token hoặc password.
- Có security, at, event, socketId, userId, category/count khi phù hợp.

## Xác minh
- npm test -w server
- npm run build -w server
- Kiểm tra log console không xuất payload nhạy cảm.
