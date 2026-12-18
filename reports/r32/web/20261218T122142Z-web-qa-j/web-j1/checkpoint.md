# QA J · WEB-J1 · Biên nhận và lượt đọc ví

**F1a 049c119f3fbc1b60ff2b434370e03a11aed4d9b4. Chromium 158.0.8127.0 thật với Auth/REST giả lập loopback.** Shop ở chế độ mua có báo giá trong cả ba ca để tách ảnh hưởng của lượt đọc ví; không chạy nhánh timeout I3 hay thay ca tạm dừng App. Dữ liệu/phiên độc lập. Build exit 0; ca đạt **3/3**.

- **Ví trả ngay (200):** biên nhận vào DOM ở +324 ms, số dư mới hiện ở +354 ms. Hộp mua đóng ở mẫu +378 ms.
- **Ví chậm (200):** biên nhận vào DOM ở +273 ms khi ô ví còn số cũ và hộp mua vẫn mở. Số dư đọc mới hiện ở +1788 ms (chênh 1515 ms), cùng mẫu đầu không còn hộp mua.
- **Đọc ví lỗi (500):** biên nhận vào DOM ở +283 ms. Số dư cũ biến mất ở +295 ms; không có số dư hiện tại đến hết cửa sổ. Biên nhận và quyền lợi vẫn hiện, nút mua khác vẫn khóa. Không thấy cảnh báo số dư riêng trong các vùng cảnh báo đã quan sát.

Mỗi ca đúng một checkout và một khoản trừ mô phỏng, một lượt đọc ví tiếp theo, không mua lại, hủy hay tra lại biên nhận. Số dư hiện tại trong fixture khác số dư lịch sử tại biên nhận; giá trị lịch sử không xuất hiện ở ô số dư hiện tại. Mỗi ca theo dõi trang ít nhất tám giây sau mẫu đầu có biên nhận. Biên nhận có trong DOM trước khi hộp mua đóng không chứng minh người dùng đã thấy nó không bị hộp che.

Các mốc ms tính từ thao tác xác nhận trên trình duyệt. Chúng mô tả ba ca mock, không đặt chuẩn thời gian cho app. Không sửa mã, test gốc hay timeout, không chạy lại B3/full Web. Không thay FAIL hoặc NOT RUN lịch sử, không dùng để kết luận APP-J1. **Gate 01 BLOCKED · 72/100**. Không production, không push, không đổi điểm.
