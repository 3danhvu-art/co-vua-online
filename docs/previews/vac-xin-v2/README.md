# WeirdChess – Dịch Bệnh / Vắc-xin V2

Mẫu VFX/UI 360×610, 25 FPS, bàn 8×8 và quân cờ nguyên bản. Visualizer mô phỏng thứ tự đã chốt, **không tích hợp luật hay báo kết quả kiểm thử engine Vắc-xin**. Icon Dịch Bệnh lớn/nhỏ và hiệu ứng viền đã duyệt; icon Vắc-xin mới là ấn điều trị xanh ngọc, 24×24 và 12×12.

1. **Đứng trên ô và gỡ hai loại độc.** Xe Trắng D4 mang sẵn 3 tầng ăn mòn do mưa và 24 tầng độc. Xe đi D5; cả hai chỉ số mất tại bước xử lý, chỉ còn vệt tàn xanh lục và ngọc tản khỏi thân Xe, cùng nhịp sáng nhẹ sát mặt ô. Ô không mất khi dùng, không có miễn nhiễm hay phục sinh. Mẫu đặt đúng hai ô mỗi nửa tại B2, F3, D5, G7, không chồng mưa hay khói. Các ô tắt sau sáu lượt chung; Xe vẫn ở D5.
2. **Ưu tiên giải độc trước xét ngưỡng chết.** Thế cờ riêng, gán sẵn Tốt Trắng E5 64 tầng độc và Tốt Đen D5 40 tầng. Đen vừa D7–D5; Trắng bắt qua đường E5×D6. D6 là Vắc-xin đang mở, còn D5 là ô thường nên Tốt Đen vẫn có thể mang độc. Vệt chuyển độc đúng một lần từ vị trí nạn nhân D5 tới ô đáp D6 rồi được gỡ trước khi xét ngưỡng tử vong. Không có cảnh chết, hồi sinh, cấp miễn nhiễm hay chỉ số sống 104. Tốt Trắng sống ở D6; Tốt Đen đã bị ăn. Bốn ô của mẫu B2, F3, D6, G7.

Hai FEN minh họa: `7k/7p/8/8/3R4/8/P7/K7 w - - 0 1` và `7k/7p/8/3pP3/8/8/P7/K7 w - d6 0 2`.

Dựng offline với Python 3 + Pillow: `python render.py ../`. `vaccine.py` chứa art ô/lớp giải, `acid.py` tái dùng viền thời tiết đã duyệt, `corrosion.py` tái dùng lớp đốm độc trên thân. Số khung sau giải mã được kiểm tra theo 40 ms, hai Vua giữ nguyên pixel; kiểm tra fixture bốn ô tách nửa, hết hạn, cả hai dấu độc gỡ, bắt qua đường đúng thứ tự giả lập và Tốt vẫn sống.

V2 chỉ thay dấu ô duy trì: chữ thập nổi ánh ngọc được khảm trực tiếp trên mặt ô, các rãnh góc rời, không vòng tròn hay khung cảnh báo. Hai đầu rãnh bên vẫn lộ khi quân đứng giữa. Nhịp giải độc, luật minh họa, bốn ô, hai thế cờ và thời hạn giữ nguyên.

## Bản lưu đã duyệt

[Xem GIF Vắc-xin V2](../../media/WeirdChess-Dich-Benh-Vac-xin-V2.gif). Đặt bản tĩnh của NotoSans-Regular.ttf và NotoSans-Bold.ttf trong assets/fonts/ trước khi dựng lại. Bản lưu chỉ gồm VFX/UI, không thay đổi engine hay triển khai game.
