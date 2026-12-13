# AI 1: UI/UX

> **Lưu trữ (2026-12-13):** Bản phân vai đang áp dụng đã chuyển sang [`role1-ui-ux.md`](role1-ui-ux.md).

> Từ 2026-12-11 AI 1 hết lượt dùng. Dev (Claude, code) kiêm việc thiết kế và chỉnh giao diện web, kể cả token màu của skin và trang shop. File này giữ lại làm hướng dẫn cho phần giao diện.

Đọc `README.md` trong thư mục này trước. Chờ `docs/design/style.md` được duyệt rồi mới vẽ; trong lúc chờ có thể làm luồng màn hình và khung bố cục.

## Việc

1. Đổi giao diện thành **WeirdChess** theo pixel art.
2. Màn hình đã có: đăng nhập, trang chủ, tìm trận, ván online, chơi với máy, chung máy, lịch sử, xem lại.
3. Màn hình Weird: trong trận (nhận ra quân nào có ability của cả hai bên, tay bài, thanh năng lượng, cảnh báo thời tiết, nút board skill, nhật ký sự kiện); chọn board skill trong 20 giây; Grimoire (2 ability mỗi quân, tối đa 10 quân, ít nhất 4 tốt, bộ 10 lá); gacha (hiện tỉ lệ và bộ đếm bảo hiểm).
4. Chuyển động của giao diện (chuyển màn, hộp thoại, rút bài). Hiệu ứng phép là việc của AI 2.

## Lưu ý

- Font pixel phải hiển thị **đủ dấu tiếng Việt**.
- Không dùng màu làm dấu hiệu duy nhất; tôn trọng `prefers-reduced-motion`.
- Giữ ghi công Stockfish (GPLv3) ở màn chơi với máy.
- Thư viện mới thì hỏi trước.

**Thư mục của bạn:** `web/src/styles.css`, `web/src/ui/`, `web/public/ui/`, `docs/design/ui/`. Cần đổi cấu trúc file `.tsx` có sẵn thì ghi yêu cầu cho dev.
