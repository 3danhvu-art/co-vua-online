# Thẻ Mù V2 · chuẩn hiển thị số lượt còn lại

[GIF đã duyệt](../../media/WeirdChess-The-Mu-V2.gif) · [So sánh bộ đếm V1/V2](counter-comparison.png) · [Nguồn dựng](source/README.md)

- Ở bàn 360 px (ô 40 × 40 px), dùng nhãn số gọn **7 × 8 px ở góc dưới bên phải ô** khi quân đứng yên và góc còn trống. Dấu trạng thái nằm trên quân; không bọc số và dấu vào một nhãn lớn che VFX.
- Trong lúc thi triển, di chuyển hoặc hiện phản hồi va chạm, **chỉ giữ số lượt ở bảng dưới bàn**. Khi quân đứng yên và hiệu ứng đã hết, đưa số về mép ô của quân tại vị trí mới. Nếu mép ô bị tranh chỗ bởi dấu khác, tọa độ hoặc hiệu ứng, ưu tiên bảng thay vì phủ đè.
- Số cần có tương phản đọc được ở kích cỡ chơi; tên trạng thái và số lượt còn lại có nhãn chữ dễ đọc khi rê chuột hoặc lấy tiêu điểm bằng bàn phím, không chỉ dựa vào màu. Bảng là phương án dự phòng khi dấu trên ô bị ẩn.
- Chỉ chuẩn hóa **cách hiển thị**, không đổi điều kiện áp dụng, bên được tính lượt, thứ tự giảm số hoặc thời điểm hết hiệu lực. Thẻ Mù V2 minh họa 4 → 0 theo lượt của phe bị áp. Quy tắc xử lý khi ô lệch/ô phanh đều không hợp lệ vẫn chưa chốt.
- Dùng kiểu này cho các thẻ mới. **Sau khi hoàn thành cả bộ thẻ mới**, quay lại kiểm kê và đồng bộ UI/VFX của các bộ đếm hiện có. Mẫu lưu này không sửa hoặc bật tính năng trong game.

Dựng GIF, mặt lá và icon: xem [hướng dẫn dựng lại](source/README.md). [Báo cáo kiểm GIF](verify.json) và [đối chiếu V1–V2](revision-check.json) lưu kết quả kiểm.
