# WeirdChess (Cờ Vua Online)

Game cờ vua trên web, có thêm chế độ Weird (ability, lá bài, thời tiết bàn cờ); app Android làm sau.

Đã có:
- cờ thường: chơi hai người trên cùng máy, với máy (Stockfish.js, GPLv3), online có Elo và lịch sử ván;
- học: câu đố, khóa học, huấn luyện viên, phân tích ván;
- Weird: chơi trên cùng máy và với máy (3 mức); có thẻ bài (12 lá, bộ 20 lá, năng lượng khi ăn quân, lá ẩn Trợ Quân / Lượt Ma / Sương Mù), luật ở `docs/superpowers/specs/2026-12-12-the-bai-design.md`;
- skin bàn cờ và shop Wpoint.

Cấu hình: sao chép `server/.env.example` thành `server/.env`, và `web/.env.example` thành `web/.env.local`. Muốn lưu ván thì điền `SUPABASE_SECRET_KEY` vào `server/.env`. Chạy online cần hai cửa sổ: `npm run dev:server` và `npm run dev`.

```
npm install
npm run dev
npm test
npm run build
```

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `shared/src` | Luật cờ và Weird (`weird/`: ability, thời tiết, bot), dùng chung cho web và server |
| `shared/training` | Công cụ và dữ liệu nghiên cứu engine Weird (AI training) |
| `web/src` | Giao diện React, chia theo tính năng: `game/` (bàn cờ, ván hai người), `bot/`, `online/`, `weird/`, `analysis/`, `puzzles/`, `courses/`, `coach/`, `shop/`, `ui/` (giao diện chung), `i18n/` |
| `web/public` | Art, âm thanh, font, sách khai cuộc |
| `web/scripts` | Script build và đo hiệu năng bot |
| `server/src` | Server Socket.IO: ghép trận, ván online, Elo |
| `supabase` | Migration và test cơ sở dữ liệu |
| `docs/superpowers` | Thiết kế (`specs/`) và kế hoạch (`plans/`) |
| `docs/reports` | Báo cáo của các AI |
| `docs/roles` | Phân vai các AI |
| `docs/design` | Tài liệu và công cụ của nhóm giao diện, VFX, art |

Đưa lên mạng: `docs/trien-khai.md`.
