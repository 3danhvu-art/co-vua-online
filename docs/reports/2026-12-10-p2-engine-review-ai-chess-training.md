# P2 Engine Review Handoff - AI Chess Training

Ngày: 2026-12-10

## Đã đọc
- docs/superpowers/specs/2026-12-08-co-vua-online-design.md
- docs/superpowers/specs/2026-12-08-bot-luyen-tap-design.md
- docs/reports/2026-12-10-fen-va-bot-8-muc-elo.md
- P0/P1 Elo/spam reports.

## Cơ chế
- Replay SAN trước mỗi vị trí bằng chess.js.
- Lấy actual LAN và so với best LAN từ adapter engine.
- Tính top move match rate và average cp loss.
- Tối thiểu 12 vị trí mới được review.

## Ngưỡng nghi ngờ
- >=72% trùng top move.
- Trung bình mất <=25 centipawn.
- Không ban trên một ván; dùng engine_suspicious làm tín hiệu review.

## Giữ thống nhất training
- Không sửa 8 mức Elo bot hoặc engine settings trong engine.ts.
- Không dùng analyse() của bot UI làm API server.
- P2 cần adapter Stockfish UCI server riêng.
- SAN và replay là nguồn thống nhất giữa server và phân tích.
