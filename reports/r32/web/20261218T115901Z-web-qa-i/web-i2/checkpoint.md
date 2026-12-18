# QA I · WEB-I2 · Mất phản hồi và đối soát khi Shop tạm dừng

**F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, Chromium thật và dịch vụ loopback giả lập.** Cây mã/test giữ nguyên. Không đổi hạn chờ 10 giây, không tăng timeout của ứng dụng, không mua lại. Build và lần Chromium duy nhất đều exit 0.

- Sau một xác nhận, fixture ghi một lần và cố tình không gửi bất kỳ header/phản hồi checkout nào. Trình duyệt báo yêu cầu thất bại sau **10004 ms** tính từ lúc mock nhận yêu cầu; kết nối HTTP đang giữ đóng sau **10005 ms**, chưa gửi header. Đây là đo transport trong fixture, không phải timeout của server thật.
- Trong lần đo, UI biểu hiện hết hạn trước khi có thông báo dừng. Khi Shop đã tạm dừng và yêu cầu kết thúc, hộp mua đã đóng, nút mua mới vẫn khóa, giao dịch vẫn chờ với đúng mã cũ, chưa có biên nhận hay số dư giả định. Nút **Kiểm tra lại** dùng được; không có lần đọc biên nhận tự động trước thao tác này trong ca đã kiểm.
- Bấm **Kiểm tra lại** một lần tạo đúng một lần đọc khớp mã. Giao diện hiện biên nhận, quyền lợi và số dư từ lượt đọc ví mới, khác số dư lịch sử trên biên nhận do có một điều chỉnh riêng trong fixture. Vẫn chỉ có **một checkout và một lần ghi mô phỏng**; không có mua lại, đường ghi cũ hay kết thúc chờ.
- Các mốc DOM và mạng được lọc và ghi theo đồng hồ riêng có nhãn. Không công bố ID/phiên/giá trị hay raw trace. Không thay bằng chứng GoTrue/PostgREST/DB34 thật, không dùng để kết luận SQL chạy chồng hoặc khôi phục thật. Giữ nguyên các FAIL/NOT RUN lịch sử, không push. **Gate 01 BLOCKED · 70/100.**
