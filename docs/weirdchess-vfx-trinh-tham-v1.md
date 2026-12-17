# WeirdChess: Trinh Thám V1

[GIF đã duyệt](media/WeirdChess-Trinh-Tham-V1.gif): 360 px, 25 FPS. Bộ gồm icon chính 24 px, dấu nhỏ 12 px và module PixelFX `ab-scout.js`.

**Quyết định đã chốt:** Trinh Thám là kỹ năng công khai cho cả hai phe ngay từ đầu ván; không dùng cơ chế lộ kỹ năng qua lần kích hoạt hay thẻ Lộ Diện. Khi tích hợp, dấu nhỏ gắn với quân ngay từ trạng thái đầu, theo quân lúc di chuyển và phải nhất quán với trạng thái được phép hiển thị ở từng góc nhìn. Việc công khai kỹ năng không tự thay đổi quy tắc hiển thị quân ở Sương Mù.

- Di chuyển như Hậu qua các ô trống, không nhảy qua quân cản. Đường chấm xanh là chỉ dẫn di chuyển, không phải vùng tấn công.
- Chỉ ăn hoặc chiếu trong 1 ô theo hàng/cột (hình +). Lúc ăn, tia vàng nổ tại ô đích; quân ở góc chéo không được đánh dấu ăn.
- Tình huống mô phỏng liên tục: Xe Trắng Trinh Thám c3–f6, Đen a7–a6, f6×f7 chiếu Vua ở f8; Tượng g7 không bị ăn. FEN gốc: `5k2/p4pb1/8/8/8/2R5/1P6/K7 w - - 0 1`.

Đây là bản lưu VFX/UI; không tích hợp luật mới, không đổi quyền hiển thị ở runtime, không triển khai lên web.
