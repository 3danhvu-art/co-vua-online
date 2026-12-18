# QA K · WEB-K2 · Kiểm bản Web khôi phục mật khẩu

**Gate 01 BLOCKED · 72/100 · D1 chưa cộng điểm.** Bản F1a 049c119f3fbc1b60ff2b434370e03a11aed4d9b4. K1 chỉ mã Web 29b7207c1abb4fc0e5f5de3275ba73ae755785e2; thêm đúng một tệp test K2 ra edbfb9e89f5b099fafc04cfdfa1567fdb9a7f357. Đã kiểm đúng thứ tự và SHA-256 trong Git index độc lập. Không sửa test cũ.

- **Build và bàn giao sớm:** build K1+K2 exit 0, kiểm tập trung sớm **4/4**. Lượt nháp đầu kẹt TS2769 và 4 test lọt sai locale fixture; giữ FAIL và tree cũ, chỉ sửa harness test cho lần tiếp theo. Không thay mã K1.
- **REC mô phỏng:** 15 passed (15) (exit 0). Kiểm yêu cầu trung tính, đủ sáu ngôn ngữ, không đổi mật khẩu trước xác nhận rõ, lỗi hoặc ngoại lệ khi yêu cầu kết thúc phiên và phân biệt ACK từ xa với việc chưa xác nhận kết thúc phiên cục bộ. Yêu cầu lại kết thúc phiên không gọi đổi mật khẩu lần thứ hai.
- **Hồi quy cũ trên cùng ứng viên:** 97 passed (97) (exit 0), khớp trọng tâm baseline 97/97 nếu không có FAIL. Kiểm nguồn của cả chín tệp cũ đúng byte. Không chạy full hoặc đổi kết quả lịch sử B3/fixture.
- **Trình duyệt thật, dịch vụ giả lập:** K1 runtime Chromium entry PASS. Đối chứng đăng nhập thường có 7 lượt đọc riêng tư và 2 lần thử Realtime/socket trong fixture. Tài liệu đặt lại trực tiếp trong hồ sơ đó không có form đặt lại, không mount màn Học và ghi 0 yêu cầu tương ứng. Yêu cầu quên mật khẩu qua UI có đúng một POST mock, thông báo trung tính, S256 và tương quan SDK trên đúng origin/đường QA; không gửi thư hay trao mã.
- **Giới hạn:** UI về đăng nhập hoặc SDK ACK không chứng minh mọi phiên cũ hết hiệu lực. Mailpit/GoTrue thật, đường dẫn liên kết thực tế, đổi mật khẩu thật, hết hạn tự nhiên, đường dẫn dùng lại và khoảng hiệu lực phiên từ hai hồ sơ còn thuộc App. Chưa có kết luận về SMTP hay môi trường đích.

Không dùng production, không push từ lane này; chỉ gói bằng chứng lọc và test bổ sung. Gói bàn giao runtime sớm trên nhánh báo cáo không bị thay.
