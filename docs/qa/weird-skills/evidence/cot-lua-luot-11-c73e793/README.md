# Cột Lửa · giảm Cháy thường từ lượt 11

Luật người dùng đã chọn: **giảm thường từ lượt 11**. Bản nháp riêng **c73e793a6e47193c19de88d62be3b94d5d4edf76**, đối chứng **5b55afa11cc2eaa1e481fad5c3df98bd2cd40364**. Mục “chờ chốt ở lượt thứ 10” trong [hồ sơ thử ban đầu](../cot-lua-da-lo-5b55afa/README.md) chỉ mô tả build cũ và đã được giải quyết cho mốc này.

- Bỏng Suy Giảm còn hiệu lực trọn 10 lượt của **phe quân trúng**, không phải 10 nước qua lại. Quân sống trên nền thường sau +4: **4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 0** ở lượt phe 1–11. Lượt 10 bỏ Bỏng Suy Giảm nhưng giữ điểm Cháy còn lại; lượt 11 mới trở về giảm 1/lượt trên nền thường.
- Không tự xóa hết Cháy, không cho thêm lần giảm khi đổi lượt đối thủ và không đổi Thảm Lửa hoặc Hạ Nhiệt. Thảm Lửa còn hiệu lực tại lượt 10 vẫn +1 và vẫn tuân ngưỡng cháy cũ; Hạ Nhiệt vẫn −2 ngay, không tính thành lượt.
- Các quy tắc chưa chốt (chọn ô của Vua, bảo vệ/Tẩy, trúng lại và lịch tự động) không được quyết định trong bản này. Không đổi Đá Lở, nguồn dữ liệu, main hay web.

## Kết quả native

- **56/56** ca trọng tâm đạt (5 tập), gồm bốn ca mới qua lượt thật hai màu. [Hai ca từng nước, FEN, seed 17, mong đợi và thực tế](turns-1-to-11.json). Kiểm TypeScript đạt.
- Chạy lại đúng **5.000** ca Cột Lửa, đúng seed và chiến lược chọn nước, tối đa 48 lượt bàn giao. **1.422/1.422** ván trước đây dừng ở mốc hết Bỏng Suy Giảm đều tiếp tục được; cùng nước gây dừng và cùng trạng thái trước mốc, toàn bộ 27.662 bước đã nhận trước đó không đổi. Trong nhóm mở lại: 36 kết thúc theo luật, 1.386 chạm trần.
- **3.578/3.578** ván không phụ thuộc mốc giữ nguyên từng bước. Ba nhóm chờ luật trước đây cũng giữ nguyên: 488 đụng Vua, 466 đụng bảo vệ, 420 trúng lại khi hiệu ứng cũ còn hiệu lực.
- Mới: **138.775** lượt bàn giao (+40.005); 1.010 ván kết thúc (242 chiếu hết, 310 hết nước, 452 thiếu quân, 6 lặp), 2.616 chạm trần, 1.374 dừng chờ luật khác; 0 sai khác ngoài phạm vi. Quân được đối chiếu 2.388 lần ở lượt 10 (2.008 còn Cháy mà không có nguồn nhiệt đồng thời), 2.246 lần ở lượt 11 (1.886 lần giảm thường).
- Kiểm toàn bộ shared: 566/571 (cũ 562/567), cùng đúng 5 ca đỏ cũ Khiên/en passant và Trợ Quân/ghost anti-lock. Đối chứng lịch tự động 384 quỹ đạo, 17.280 nhịp, 1.530 lần phát ba thời tiết vẫn có cùng SHA-256 f0937939662239dd39b13b14ff7117d4641dffa56e63be9580ed7d66d173305b.
- Ví dụ seed 1, ID 2, h7: a1→c1 mở lượt phe thứ 10 ở nhịp chung 21, **1 → 1**, bỏ Bỏng Suy Giảm. f4→b8 mở lượt phe thứ 11 ở nhịp 23, **1 → 0**. Đây là đã đối chiếu, không phải mô tả giả thuyết.

[5.000 hàng đối chiếu](comparison-5000.tsv) · [thống kê, kiểm bất biến, ca mẫu](comparison-summary.json). TSV có FEN, seed, preset, kết quả cũ/mới, mốc tiếp tục, mã kiểm tra trạng thái và phần nước được chấp nhận thêm. Nước mở đầu/lần kích hoạt trong [TSV ban đầu](../cot-lua-da-lo-5b55afa/cot-lua-5000.tsv) ghép theo ID. SHA-256 TSV: cddcf298b761bc1ceb29dc6b1685af8cbeb4a2479a8d9e165f638237a76b3101. Đây là thử luật với kích hoạt đặt trước, không phải đánh giá cân bằng/xếp hạng; chạm trần thử không đồng nghĩa hòa.
