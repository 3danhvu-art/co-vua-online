# Phục Sinh V5

**Bản VFX đã duyệt để lưu trữ.** Chưa tích hợp vào game.

- [GIF xem trước](./preview.gif): 360 × 532 px, 25 fps, 12 giây.
- [Mã dựng, tài nguyên và kiểm tra](./source.zip).

Khi Hậu Trắng tại d4 bị ăn trong lúc còn dấu Phục Sinh, dấu cánh nhỏ đi theo đúng Xe Đen đã ăn Hậu. Dấu không che quân và tắt khi Xe bị ăn lại hoặc đã hết hạn. Sau khi Trắng ăn lại đúng Xe, chọn ô e3 hợp lệ mới bắt đầu tia sáng và dựng Hậu từ chân lên trong bốn lớp. Hào quang nằm trên đầu quân đã hồi sinh, sáng nhẹ theo chu kỳ 1,6 giây, không chớp và đi theo Hậu từ e3 sang e2 mà không đặt lại nhịp. Hiệu ứng không thêm buff hoặc thay đổi luật.

Dấu kẻ ăn chỉ gắn vào quân thật được phép thấy; không tiết lộ quân ẩn hay bóng giả. Huỷ hoặc hết hạn không để lại hiệu ứng. Mã dựng có lựa chọn hào quang tĩnh cho chế độ giảm chuyển động.

## Dựng và kiểm tra

Giải nén `source.zip` vào một thư mục riêng rồi chạy từ thư mục đó. Cần Python 3 với Pillow và Node.js; bản kiểm tra dùng Pillow 13 và Node.js 24.

```sh
node verify-rules.cjs > fixture-check.json
cmp fixture-check.json ref/fixture.json
python render-v5.py
python qa-v5.py
```

GIF dựng lại, ảnh kiểm tra và manifest nằm trong `out/`. Fixture đã kiểm bằng luật WeirdChess tại commit `a418b095b473b366ae1075b0529c8d34fade56aa`. Kiểm tra bao gồm cả hai góc nhìn, thao tác huỷ/hết hạn, vùng điểm ảnh được phép đổi và chu kỳ hào quang ở GIF đã giải mã.

