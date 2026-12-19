# Trợ Quân V5

**Bản VFX đã duyệt để lưu trữ.** Chưa tích hợp vào game.

- [GIF dấu chờ và bóng giả](./preview.gif): 360 × 568 px, 25 fps, 13,40 giây.
- [GIF so sánh ăn bóng và ăn quân thật](./capture-comparison.gif): 360 × 568 px, 25 fps, 5,28 giây.
- [Mã dựng, tài nguyên và kiểm tra](./source.zip).

Chỉ phe đặt quân mới thấy một dấu dưới chân và số lượt chờ trên đầu quân thật. Trong thế kiểm tra, Hậu thật ở d3 còn bóng Tốt đi từ d3 sang d4; số chờ đổi theo luật, không theo đồng hồ. Khi hết chờ, dấu, số và bóng của quân đó tự biến mất. Hai nhánh trong GIF so sánh là hai nước đi hợp lệ riêng biệt:

- **Xe Đen d7–d4 ăn bóng:** chỉ bóng tan. Hậu thật ở d3 và vẫn còn 4 lượt chờ.
- **Xe Đen d7–d3 ăn quân thật:** sau khi Trắng bỏ qua nước giả, Xe ăn đúng Hậu còn chờ. Số trên đầu biến mất ngay; dấu dưới chân vỡ rồi tắt trong 0,68 giây.

Góc nhìn đối thủ và cảnh huỷ giữ nguyên khung hình của V4. Màn che đối thủ trong lúc chọn ô **chỉ là mô phỏng**. Khi đưa lên mạng, máy chủ phải xác thực và đồng bộ pha chọn ô, rồi chỉ mở màn che với trạng thái đã xác nhận mà người xem được phép thấy. Không dùng thao tác rê chuột hay ô chọn tạm để phát tín hiệu. Cần xử lý cả huỷ, hết thời gian và kết nối lại; chế độ giảm chuyển động không được bỏ qua việc che thông tin.

## Dựng và kiểm tra

Giải nén `source.zip` vào một thư mục riêng rồi chạy từ thư mục đó. Cần Python 3 với Pillow, NumPy và Node.js; bản kiểm tra dùng Pillow 13 và Node.js 24.

```sh
node verify-v5.cjs > fixture-check.json
cmp fixture-check.json ref/fixture-v5.json
python render-v5.py
python qa-v5.py
```

Hai GIF dựng lại, ảnh kiểm tra và manifest nằm trong `out/`. Trình dựng dùng bảng màu V4 đi kèm để giữ nguyên các khung hình đối thủ và cảnh huỷ. Fixture kiểm bằng luật WeirdChess tại commit `5d68d1f4580429373aae2f55fd6d048f93579284`; mã xác minh chạy ngoại tuyến.

