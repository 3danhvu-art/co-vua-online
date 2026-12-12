# Phân vai và quy tắc chung

Phong cách toàn game: **pixel art**. Người quyết định cuối cùng là chủ dự án. Trao đổi bằng tiếng Việt.

| Vai | Phụ trách | Bản giao việc |
|---|---|---|
| Dev | Gameplay, luật, server, database, tính năng, ráp mọi thứ vào game; từ 2026-12-11 kiêm thiết kế giao diện web và token màu của skin | |
| AI 1 | UI/UX (hết lượt dùng từ 2026-12-11; Dev kiêm phần này) | `ai1-ui-ux.md` |
| AI 2 | Toàn bộ VFX: ability, card, skill, thời tiết, và VFX của skin mặc định và từng skin (từ 2026-12-12) | `ai2-vfx.md` |
| AI 3 | Quân cờ, bàn cờ, thẻ bài, biểu tượng, skin bàn cờ (ô, khung, quân, ảnh xem trước) | `ai3-art.md` |

## Thứ tự

1. AI 3 làm mẫu và `docs/design/style.md` (bảng màu, cỡ pixel). Chủ dự án duyệt.
2. AI 1 và AI 2 làm theo `style.md`, song song.

## Đọc chung

`README.md`, `docs/superpowers/specs/2026-12-08-weirdchess-design.md` (luật Weird), `docs/superpowers/specs/2026-12-08-co-vua-online-design.md`.

## Quy tắc

- Mỗi AI dùng **bản clone riêng** trong thư mục riêng.
- Chỉ sửa thư mục của mình. Không đụng `shared/`, `server/`, `supabase/`, `render.yaml`, `wrangler.jsonc`, `.env*`, logic có sẵn trong `web/src/`, `docs/superpowers/`.
- Làm trên nhánh `design/<vai>-<việc>`. Không đẩy vào `main` (`main` tự triển khai lên web thật). Dev gộp sau khi chủ dự án duyệt.
- Trước khi đẩy: `npm test` và `npm run build` đạt.
- Kho code công khai: không đưa key bí mật lên git. Chỉ dùng hình, font, âm thanh được phép phát hành, ghi nguồn.
- Không tự đổi luật chơi. Cần gì từ vai khác thì ghi vào `docs/design/<vai-của-bạn>/yeu-cau.md`.
- Dùng tốt ở màn hình rộng 360px; phóng pixel theo số nguyên, `image-rendering: pixelated`.

## Tên dùng chung

| Loại | Mã |
|---|---|
| Quân | `wp wn wb wr wq wk bp bn bb br bq bk` |
| Ability | `range block slow drag` (drag = Kéo theo) |
| Card | `teleport shield freeze revive` |
| Thời tiết | `ice lava portal` |
| Board skill | `fur boots blizzard` (Áo Lông, Giày Chịu Lửa, Bão Tuyết) |

## Đã chốt (2026-12-09)

- Phong cách **Antique Gold**, xem `docs/design/style.md`.
- Ô cờ **40×40 pixel** gốc, chỉ phóng theo số nguyên.
- Trên điện thoại **bỏ khung bàn cờ** (bàn rộng 320px), máy tính giữ khung.

Các chỗ trong `style.md` và báo cáo ghi "chưa xác nhận kích thước pixel" đã được giải quyết bởi mục này.
