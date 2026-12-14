# Ảnh sự kiện WeirdChess

Bộ đã duyệt gồm 5 cặp banner–bìa động, mỗi cặp có cả GIF và PNG nền không chữ. Bốn cặp đã được gán cho các mục Sự kiện hiện có; Minimalist là cặp bổ sung cho skin.

## Chọn đúng loại ảnh

- **Ảnh web không chữ:** [`web/public/art/events/weirdchess-main/`](../../../../../web/public/art/events/weirdchess-main/). Banner **800 × 120**, bìa **640 × 300**. GIF dùng khi thiết bị cho phép chuyển động. PNG cùng tên dùng khi bật giảm chuyển động hoặc khi GIF không tải được. Giao diện tự đặt tiêu đề và nhãn theo ngôn ngữ người chơi.
- **Ảnh quảng bá có chữ tiếng Việt:** [`promo/`](./promo/). Dùng khi đăng hoặc xem độc lập; không dùng làm nền ở vị trí đã có chữ phủ lên.
- **Nguồn chỉnh sửa:** [`source/`](./source/). Có SVG cho cả hai bản; dùng PNG để giữ phông và nét ảnh nhất quán khi phát hành.

## Đối chiếu ảnh Sự kiện

| Bộ ảnh | ID trong `web/src/events/data.ts` | GIF và PNG web | Vị trí ảnh banner hiện tại |
| --- | --- | --- | --- |
| Nhật Nguyệt Thần Điện | `sun-moon-launch` | [banner GIF](../../../../../web/public/art/events/weirdchess-main/01-sun-moon/01-sun-moon-banner-800x120.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/01-sun-moon/01-sun-moon-banner-800x120.png) · [cover GIF](../../../../../web/public/art/events/weirdchess-main/01-sun-moon/01-sun-moon-cover-640x300.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/01-sun-moon/01-sun-moon-cover-640x300.png) | `58% center` |
| Tử Địa / Horrorfic Chess | `horrorfic-night` | [banner GIF](../../../../../web/public/art/events/weirdchess-main/02-horrorfic/02-horrorfic-banner-800x120.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/02-horrorfic/02-horrorfic-banner-800x120.png) · [cover GIF](../../../../../web/public/art/events/weirdchess-main/02-horrorfic/02-horrorfic-cover-640x300.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/02-horrorfic/02-horrorfic-cover-640x300.png) | `78% center` |
| Thực chiến WeirdChess | `weird-mastery` | [banner GIF](../../../../../web/public/art/events/weirdchess-main/03-weird/03-weird-banner-800x120.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/03-weird/03-weird-banner-800x120.png) · [cover GIF](../../../../../web/public/art/events/weirdchess-main/03-weird/03-weird-cover-640x300.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/03-weird/03-weird-cover-640x300.png) | `52% center` |
| Puzzle Streak / Học viện Khai cuộc | `puzzle-course-sprint` | [banner GIF](../../../../../web/public/art/events/weirdchess-main/04-puzzle/04-puzzle-banner-800x120.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/04-puzzle/04-puzzle-banner-800x120.png) · [cover GIF](../../../../../web/public/art/events/weirdchess-main/04-puzzle/04-puzzle-cover-640x300.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/04-puzzle/04-puzzle-cover-640x300.png) | `66% center` |
| Minimalist | Chưa có mục sự kiện; cặp bổ sung cho skin | [banner GIF](../../../../../web/public/art/events/weirdchess-main/05-minimalist/05-minimalist-banner-800x120.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/05-minimalist/05-minimalist-banner-800x120.png) · [cover GIF](../../../../../web/public/art/events/weirdchess-main/05-minimalist/05-minimalist-cover-640x300.gif) / [PNG](../../../../../web/public/art/events/weirdchess-main/05-minimalist/05-minimalist-cover-640x300.png) | Chưa gán |

Thành phần `EventArt` chọn GIF hoặc PNG theo `artSet` và loại ảnh (`banner` hoặc `cover`). Trường `banner` và `cover` cũ tiếp tục là đường dẫn PNG cuối cùng nếu ảnh mới không tải được. `artPosition` của từng sự kiện giữ nguyên. Các banner sảnh tương ứng Tử Địa, WeirdChess và Puzzle cũng dùng bộ mới.

Không ghi đè `art/banners/update-news.png`: sự kiện Nhật Nguyệt đang dùng chung ảnh này với thông báo cập nhật v1.4. Ảnh thông báo giữ nguyên; chỉ các ô trỏ đến sự kiện được cập nhật.

Cặp Tử Địa dùng quân Vua đen gốc và bảng màu Đêm của skin. GIF bìa Minimalist là vòng Mã → Xe → Hậu → Mã, 7,2 giây. Chín GIF còn lại lặp 4,16 giây. Không tự tạo sự kiện Minimalist mới.
