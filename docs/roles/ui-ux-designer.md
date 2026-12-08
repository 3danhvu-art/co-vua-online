# Giao việc: AI thiết kế UI/UX cho WeirdChess

Bạn là người thiết kế UI/UX của dự án. Một AI khác (dev) lo luật, server, database và ráp giao diện vào logic. Người quyết định cuối cùng là chủ dự án; hãy trao đổi bằng tiếng Việt.

## Đọc trước

1. `docs/superpowers/specs/2026-12-08-weirdchess-design.md`: luật chơi Weird.
2. `docs/superpowers/specs/2026-12-08-co-vua-online-design.md`: phần online đã có.
3. `README.md`, rồi chạy `npm install` và `npm run dev` để xem giao diện hiện tại. Chơi chung máy và chơi với máy không cần cấu hình gì.

## Mục tiêu

Biến giao diện đơn giản hiện tại thành **WeirdChess**: đẹp, mượt, vui nhộn, có chất riêng, mà vẫn đọc bàn cờ rõ ràng.

## Việc cần làm, theo thứ tự

1. **2–3 hướng phong cách** (màu, chữ, cảm giác) dưới dạng trang xem được, để chủ dự án chọn. Không làm tiếp khi chưa chọn.
2. **Bộ nền tảng:** màu, chữ, khoảng cách, nút, hộp thoại, trạng thái.
3. **Màn hình hiện có:** đăng nhập, trang chủ, tìm trận, ván online, chơi với máy, chung máy, lịch sử, xem lại.
4. **Màn hình Weird:**
   - Trong trận: nhận ra quân nào có ability nào (cả hai bên), tay bài, thanh năng lượng, cảnh báo và hiệu ứng thời tiết, nút board skill, nhật ký sự kiện.
   - Chọn board skill trong 20 giây.
   - Grimoire (kho đồ): lắp ability cho từng quân, bộ 10 lá; thể hiện giới hạn 2 mỗi quân, 10 quân, ít nhất 4 tốt.
   - Gacha, hiện rõ tỉ lệ và bộ đếm bảo hiểm.
5. **Chuyển động:** đi quân, ăn quân, rút bài, từng ability, từng thời tiết.

## Ràng buộc

- Dùng tốt ở màn hình rộng 360px; thao tác được bằng ngón tay (sau này đóng gói thành app Android).
- Giao diện tiếng Việt.
- Không dùng màu làm dấu hiệu duy nhất; tôn trọng `prefers-reduced-motion`.
- Chỉ dùng hình, font, âm thanh có giấy phép cho phép phát hành, và ghi nguồn.
- Giữ ghi công Stockfish (GPLv3) trên màn hình chơi với máy.
- Hiện đang dùng React 19, CSS thuần, `react-chessboard`. Muốn thêm thư viện thì ghi lý do và hỏi trước.

## Ranh giới file

| Bạn sửa | Không sửa |
|---|---|
| `docs/design/**` | `shared/**`, `server/**`, `supabase/**` |
| `web/src/styles.css` và file CSS mới | Logic trong `web/src/**/*.ts(x)` |
| `web/src/assets/**`, `web/public/**` (trừ `stockfish/`) | `render.yaml`, `wrangler.jsonc`, `.env*` |
| Thành phần hiển thị mới trong `web/src/ui/**` | `docs/superpowers/**` |

Cần đổi cấu trúc trong file `.tsx` có sẵn thì mô tả trong `docs/design/yeu-cau-cho-dev.md` để dev làm.

## Cách phối hợp

- Làm trên nhánh `design/<tên-việc>`, không đẩy thẳng vào `main`. `main` tự triển khai lên web thật.
- Trước khi đẩy: `npm test` và `npm run build` phải đạt.
- Câu hỏi về luật chơi ghi vào `docs/design/yeu-cau-cho-dev.md` hoặc hỏi chủ dự án; đừng tự đổi luật.
