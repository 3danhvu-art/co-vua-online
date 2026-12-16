# VFX thẻ WeirdChess đã duyệt

Kho lưu trữ 11 bản thiết kế đã duyệt, chưa nối vào game. Mỗi thư mục có GIF xem ở nhịp chơi thật, gói nguồn có thể dựng lại và ghi chú về điều kiện phát hiệu ứng. Dùng thư mục này làm mốc khi làm tiếp, không dùng bản nháp cũ để thay thế.

| Thẻ | Phiên bản đã chốt | GIF |
| --- | --- | --- |
| Dời Ô | V3 | [Cả bốn loại ô](doi-o/preview.gif) |
| Hạ Nhiệt | V4 | [Dập cháy và aura sương giá](ha-nhiet/preview.gif) |
| Phục Sinh | V5 | [Dấu cánh và hào quang theo nhịp](phuc-sinh/preview.gif) |
| Trợ Quân | V5 | [Màn tối, đặt quân và lượt chờ](tro-quan/preview.gif) · [Ăn bóng và ăn quân thật](tro-quan/capture-comparison.gif) |
| Rút Ngắn | V2 | [Đồng hồ tua ngược và năm kiểu hết hạn](rut-ngan/preview.gif) |
| Phá Ô | V2 | [Năm loại ô hợp lệ](pha-o/preview.gif) |
| Choáng | V5 | [Sét, xung kích và vòng sao](choang/preview.gif) |
| Suy Giảm | V2 | [Cú dội và aura theo trạng thái](suy-giam/preview.gif) |
| Thanh Tẩy | V5 | [Hai dải xoắn pixel quấn quanh thân](thanh-tay/preview.gif) |
| Lộ Diện | V1 | [Quét và lộ thông tin thật](lo-dien/preview.gif) · [Bóng giả](lo-dien/bong-gia.gif) |
| Sương Mù | V5 | [Sương dâng, mép mềm và tan theo lượt](suong-mu/preview.gif) |

## Khi làm tiếp

- Tham khảo hiệu ứng cũ trước khi chỉnh, ví dụ [PR #80](https://github.com/3danhvu-art/co-vua-online/pull/80). PR đó không phải bản phát hành của bộ này.
- Ưu tiên hiệu ứng khống chế mạnh, rõ và chi tiết ở kích thước bàn 360 px. Mọi VFX mới gửi duyệt có ít nhất 24 khung chuyển động/giây (GIF thường dùng 25 fps); khung giữ tĩnh có thể dài hơn.
- Dải quấn thân có đoạn trước nằm trên quân và đoạn sau khuất đúng lớp. Không vì thế mà đưa hiệu ứng thuần mặt ô lên trên quân.
- Dùng kết quả luật và góc nhìn đã lọc để chuẩn bị VFX; không làm lộ mục tiêu, loại quân, bóng giả hoặc trạng thái ẩn. Với Trợ Quân, màn che là mô phỏng thiết kế, chưa có cơ chế đồng bộ giai đoạn chọn ô cho đối thủ online. Dấu chờ và hiệu ứng xác nhận đặt quân chỉ thuộc góc nhìn người đặt.
- Màn sương V5 là tham chiếu thiết kế. Nhịp 5 lượt của phe đánh và lớp hiển thị được mô phỏng riêng, không sửa bộ đếm hay luật game.
- Các ZIP là tài nguyên thiết kế và công cụ dựng thử; không đổi mã chạy game hoặc tích hợp hiệu ứng.

[Mã kiểm tra tệp](SHA256SUMS)
