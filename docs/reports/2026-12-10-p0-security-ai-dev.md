# P0 Security Handoff - AI Dev

Ngày: 2026-12-10

## Đã đọc trước khi làm
- README.md
- docs/roles/README.md
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/plans/2026-12-08-chang-2a-server.md
- docs/superpowers/plans/2026-12-08-chang-3-diem-va-lich-su.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md

## Phạm vi P0
- Chỉ cứng hóa ranh giới Socket.IO server.
- Không sửa luật cờ, chess.js, Elo, đồng hồ, UI và bot.
- Server vẫn là nguồn chân lý.

## Thay đổi
- `server/src/security.ts`: guard payload, validator ô cờ/gameId và fixed-window rate limiter.
- `server/src/app.ts`: parse nghiêm ngặt move/resign/draw, từ chối dữ liệu dư/trùng kiểu, áp dụng rate limit theo userId và ghi audit JSON.
- Giữ `maxHttpBufferSize: 10_000` của Socket.IO.

## Quy tắc giữ nguyên
- Luật cờ: shared/rules.ts + chess.js.
- SAN và replay không đổi.
- Đồng hồ: server giữ giờ.
- Elo: database transaction/function giữ quyền ghi.
- Cơ chế replace socket và reconnect không đổi.

## Test
- Thêm test unit cho payload, gameId, square, rate limiter và audit không chứa payload nhạy cảm.
- Chạy `npm test -w server`, `npm run build -w server`.
- Chưa chạy P1 Elo boosting hoặc engine anti-cheat.

## Tác động AI Dev
- Không thêm field protocol.
- Client hiện gửi payload cũ vẫn hợp lệ.
- Nếu UI gửi trường thừa hoặc to/from không phải ô a1-h8, server sẽ từ chối.
