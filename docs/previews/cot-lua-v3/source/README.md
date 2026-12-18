# WeirdChess · Cột Lửa V3

Mẫu VFX/UI ngoại tuyến, 360×616 / 25 FPS. Bốn ô 1×1 minh họa C4, F4, D6, G6; không chốt quy tắc chọn ô, Vua, tần suất xuất hiện hay thời gian báo trước. Dấu cảnh báo sáng theo ba nhịp hình ảnh; tia lửa chui từ vết nứt thấp, phụt dựng đứng và trút tàn. Không có vật thể rơi như Đá Lửa và không tự tạo lớp phủ đất dài hạn như Thảm Lửa. Nhịp thông báo Dung Nham chạy ngoài khung, không che bàn. Có icon chính 24 px và icon nhỏ 16 px.

Cùng một cú phụt minh họa:
- C4 Tượng Trắng trước đó không Cháy: nhận và giữ 4 Cháy ngay sau khi trúng. Bỏng Suy Giảm có đồng hồ riêng, không phải Suy Yếu tầm đi hay Choáng. Theo mẫu, chỉ hạ Cháy tự nhiên vào lượt phe mình thứ 3, 6, 9. Sau lượt 10, Bỏng Suy Giảm hết hạn và từ lượt tiếp theo, nhịp hạ nhiệt bình thường đưa 1 Cháy về 0.
- F4 Xe Trắng không có Khiên, trước đó không Cháy, đang đứng ở Thảm Lửa tồn tại từ trước: 4 Cháy từ Cột Lửa + 1 từ Thảm Lửa trong cùng nhịp chuyển sang lượt Trắng = 5, Xe bị thiêu. Lớp Thảm Lửa cũ không biến mất cùng Cột Lửa, còn 5 nước ngay sau nhịp đó.
- D6 và G6 vắng quân, mặt nền giống trước khi mở sau đợt phụt. Không còn hitbox/ô tác động sau khi lửa tắt.

check-fixture.ts dùng logic gốc để xác minh nước H7–H6 và các nước minh họa sau đó. Khi mô phỏng nhánh chết, nó gieo 4 Cháy đã có trên quân ở ngay trước lượt Trắng và dùng advanceWeather gốc để xác minh Thảm Lửa cộng 1, phát burned, và không dọn ô F4. Bản gốc ngoài Thảm Lửa sẽ hạ tự nhiên nếu không có đánh dấu mới trúng: quy tắc giữ 4 và bộ đếm mới chỉ là dữ kiện mô phỏng trong GIF, không được trình bày như luật đã triển khai.

Khung cảnh báo trước kích hoạt đúng bốn biên ước định; so sánh cuối cho hai ô trống D6/G6 với pixel nền nguyên dạng. Tất cả 326 mẫu GIF decode đúng 40ms và so với frame xuất. python render.py dùng Python/Pillow và Node để chạy native lava-floor.js cho phần Thảm Lửa có sẵn. Native PixelFX và font mang giấy phép đi kèm; asset bàn/quân và icon Dung Nham là asset gốc. pillar_art.py là art mới. proof.png và pillar-contact.png là bảng kiểm hình ảnh. Không có chỉnh sửa mã trò chơi, push hoặc tích hợp web.

## V3: thanh Cháy dọc gốc, đồng hồ riêng cho Bỏng Suy Giảm

Đúng mẫu tham chiếu: thanh dọc sát mép trái, 4 px rộng tính cả 2 viền, cao 30 px trên ô 40 px. Hai cột giữa tô cam đỏ từ dưới lên (mỗi stack lấp 7 hàng). Nền tối và viền sáng là renderer PixelFX gốc, không phải nhãn số trên DOM. Bản dùng trực tiếp burnBar trong status.js của repo. Ở ngưỡng 5 trên quân bị thiêu chỉ dùng hiệu ứng cháy rụi thanh gốc, không thêm một nấc vĩnh viễn. Không hiển thị nhãn số góc ô.

Đồng hồ kim nhỏ ở góc trên phải chỉ báo Bỏng Suy Giảm. Giữ mạch than và làn khói chậm của V2. Đến lượt phe Trắng thứ 10, quầng âm ỉ và đồng hồ tắt, thanh dọc vẫn đầy đúng một nấc của 1 Cháy. Lượt tiếp theo thanh cũng hết. Hai trạng thái không dùng chung một bộ đếm.

Dựng bằng python render.py với Python (Pillow, NumPy) + Node. bake-burn-ui.mjs lấy từng lớp thanh gốc từ bản snapshot PixelFX có kèm giấy phép. Không cần file tham chiếu của người dùng. Đối chiếu hai bản trong burn-meter-and-clock-v2-v3.png nếu V2 đặt ở thư mục sibling; ảnh dùng GIF xuất ở cùng thời điểm, không chứa ảnh người dùng. Bản dựng giữ nguyên 326 mẫu, 13,04 giây. Kiểm pixel các lớp ngọn lửa, bản đồ, nhịp cháy, caption và bàn ngoài hai ô nhận UI không thay đổi.
