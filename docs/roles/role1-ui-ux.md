# Role 1: Web UI/UX

> Kế thừa và mở rộng từ `ai1-ui-ux.md` (áp dụng từ 2026-12-13). Đọc [`README.md`](README.md) trong thư mục này trước khi bắt đầu.

## Bộ Skill sử dụng

- **Trọng tâm:**
  - `web-app-development` — thiết kế bố cục, CSS token theo skin, responsive 360px–1440px, khả năng truy cập.
  - `generative_ui` — dựng nhanh wireframe / prototype tương tác để chủ dự án duyệt trước khi sửa vào code React.
- **Quy trình & phối hợp:**
  - **Spec Kit** (`speckit-specify` → `speckit-plan` → `speckit-tasks` → `speckit-implement` → `speckit-converge`) khi thiết kế lại hoặc thêm màn hình lớn.
  - `github`, `env-setup` (tạo nhánh `design/role1-*`, chạy `npm test` và `npm run build`).

## Phạm vi công việc

1. **Giao diện tổng thể WeirdChess (pixel art):** đăng nhập, trang chủ/menu, sảnh khách, đấu online, đấu máy (Stockfish), 2 người cùng máy, lịch sử & xem lại ván, cài đặt.
2. **Màn hình học & phân tích:** câu đố (`/puzzles`), khóa học (`/courses`), huấn luyện viên (`/coach`), bàn phân tích (`/analysis`), trình tạo thế cờ FEN (`/editor`).
3. **Màn hình WeirdChess:** HUD trong trận (nhận diện rõ quân có ability của hai bên, cảnh báo thời tiết 8–10 nước trước đợt, nhật ký sự kiện), màn hình chỉnh loadout (`LoadoutEditor`).
4. **Khung Shop & Skin theme:** bố cục trang Shop (`ShopPage.tsx`), thẻ skin, trạng thái (Mua được / Không đủ Wpoint / Đã có / Đang dùng / Dùng thử Legendary), và token màu giao diện của từng skin trong `web/src/ui/skins/<id>.css` (phối hợp bảng màu từ `skin.json` của Role 3).
5. **Chuyển động giao diện:** chuyển màn, hộp thoại, nút bấm, thanh cuộn pixel (`PixelScroll`). Không đụng vào cutscene/trailer (Role 2) và VFX trong trận (Role 3).

## Lưu ý bắt buộc

- Font pixel phải hiển thị **đủ dấu tiếng Việt**.
- Không viết cứng mã màu trong CSS — dùng token trong `web/src/ui/theme.css` (test `no-hardcoded-colors` sẽ chặn màu viết cứng).
- Không dùng màu làm dấu hiệu duy nhất; tôn trọng `prefers-reduced-motion`.
- Giữ ghi công Stockfish (GPLv3) ở màn hình đấu máy.
- Dùng tốt trên màn hình rộng **360px** lẫn desktop **1440px**; không tự thêm thư viện mới khi chưa hỏi chủ dự án.

## Thư mục phụ trách

- `web/src/styles.css`
- `web/src/ui/` (trừ `web/src/ui/board-effects.css` thuộc Role 3)
- `web/public/ui/`
- `web/src/shop/shop.css` (phối hợp `web/src/shop/ShopPage.tsx`; không sửa `SkinShowcase.tsx` / `showcase.css` của Role 2)
- `docs/design/ui/`

Cần thay đổi cấu trúc logic `.tsx` hoặc API ngoài phạm vi thì ghi vào `docs/design/ui/yeu-cau.md` cho Dev.
