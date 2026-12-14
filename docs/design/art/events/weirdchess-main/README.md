# Ảnh sự kiện WeirdChess

Bộ đã duyệt gồm 5 cặp banner–bìa. Commit này chỉ thêm ảnh và tài liệu; chưa đổi cấu hình sự kiện hoặc bật ảnh trên web.

## Chọn đúng loại ảnh

- **Ảnh web không chữ:** [`web/public/art/events/weirdchess-main/`](../../../../../web/public/art/events/weirdchess-main/). Banner **800 × 120 PNG**, bìa **640 × 300 PNG**. Giao diện tự hiển thị tiêu đề và nhãn theo ngôn ngữ người chơi.
- **Ảnh quảng bá có chữ tiếng Việt:** [`promo/`](./promo/). Dùng khi đăng hoặc xem độc lập; không dùng làm nền ở vị trí đã có chữ phủ lên.
- **Nguồn chỉnh sửa:** [`source/`](./source/). Có SVG cho cả hai bản; dùng PNG để giữ phông và nét ảnh nhất quán khi phát hành.

## Đối chiếu khi lắp vào trang Sự kiện

| Bộ ảnh | ID trong `web/src/events/data.ts` | PNG web | Vị trí ảnh banner hiện tại |
| --- | --- | --- | --- |
| Nhật Nguyệt Thần Điện | `sun-moon-launch` | [banner](../../../../../web/public/art/events/weirdchess-main/01-sun-moon/01-sun-moon-banner-800x120.png) · [cover](../../../../../web/public/art/events/weirdchess-main/01-sun-moon/01-sun-moon-cover-640x300.png) | `58% center` |
| Tử Địa / Horrorfic Chess | `horrorfic-night` | [banner](../../../../../web/public/art/events/weirdchess-main/02-horrorfic/02-horrorfic-banner-800x120.png) · [cover](../../../../../web/public/art/events/weirdchess-main/02-horrorfic/02-horrorfic-cover-640x300.png) | `78% center` |
| Thực chiến WeirdChess | `weird-mastery` | [banner](../../../../../web/public/art/events/weirdchess-main/03-weird/03-weird-banner-800x120.png) · [cover](../../../../../web/public/art/events/weirdchess-main/03-weird/03-weird-cover-640x300.png) | `52% center` |
| Puzzle Streak / Học viện Khai cuộc | `puzzle-course-sprint` | [banner](../../../../../web/public/art/events/weirdchess-main/04-puzzle/04-puzzle-banner-800x120.png) · [cover](../../../../../web/public/art/events/weirdchess-main/04-puzzle/04-puzzle-cover-640x300.png) | `66% center` |
| Minimalist | Chưa có mục sự kiện; cặp bổ sung cho skin | [banner](../../../../../web/public/art/events/weirdchess-main/05-minimalist/05-minimalist-banner-800x120.png) · [cover](../../../../../web/public/art/events/weirdchess-main/05-minimalist/05-minimalist-cover-640x300.png) | Chưa gán |

Khi lắp ảnh, cập nhật riêng trường `banner` và `cover` của đúng ID. Đường dẫn đưa vào `asset(...)` bắt đầu bằng `art/events/weirdchess-main/`, bỏ tiền tố `web/public/`. Giữ `artPosition` hiện tại để kiểm tra lần đầu, sau đó xem lại ở khung nhỏ và popup.

Không ghi đè `art/banners/update-news.png`: sự kiện Nhật Nguyệt đang dùng chung ảnh này với thông báo cập nhật v1.4. Dùng đường dẫn mới cho sự kiện để thông báo không thay đổi.

Cặp Tử Địa dùng quân Vua đen gốc và bảng màu Đêm của skin. Minimalist được lưu sẵn như một cặp riêng, không tự tạo sự kiện mới.
