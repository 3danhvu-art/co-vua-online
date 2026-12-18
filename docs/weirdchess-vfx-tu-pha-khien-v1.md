# WeirdChess: Tự phá Khiên và Phản Chấn V1

[Xem GIF đã duyệt](media/WeirdChess-Khien-PhanChan-TuPha-v1.gif) (360 px, 25 FPS).

- **Khiên:** vòm xanh ngọc co vào tâm rồi tan.
- **Phản Chấn:** sáu khớp vàng hổ phách bung quanh quân.
- Cả hai giữ nguyên quân ở ô e3. Hiệu ứng không thể hiện đòn đánh, tia trả đòn hay Choáng. Block, Break và các icon V2.2 được giữ nguyên.

Module minh họa: `web/src/vfx/pixelfx/fx/weird/ab-guard-self.js`, với `kind: 'shield' | 'recoil'`. Chỉ phát khi thao tác tự phá đã được chấp nhận, tại ô của quân mang khiên. Bản này chỉ lưu hình ảnh và module VFX, chưa đấu nối sự kiện của luật chơi, không đổi lượt hay chi phí và không triển khai lên web.
