# APP-F1 — đối chứng độc lập bản tách tiến độ

- Đã chuẩn bị bản sao Windows QA riêng, giữ nguyên nền `9488e6029a32b4801474292bf529146c6e0e7b11` và xác minh cây SQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. Chỉ dựng trình duyệt nếu nhận được hai patch và checksum đúng từ WEB-F1. Không chạy lại cây lỗi APP-E2.
- Đối chứng đã định: tài khoản giả A/B có dữ liệu khác nhau; B sạch, A sạch; đo học/câu đố, kho trình duyệt, phản hồi GET, ý định lưu và DB riêng. Cùng hồ sơ Chrome đổi A → B → A, tải lại B, hai tab cùng hồ sơ và một khách sạch. Đo từ lần đầu hiện giao diện khi khả dụng.
- Chỉ một lần lưu hợp lệ từ tài khoản giả độc lập, bằng một thao tác học thông thường. Chặn mọi ghi ngoài ca này và mọi payload sai chủ/trộn. Không phát sinh yêu cầu giả để thử hành động bị khóa. Nếu phát hiện dấu hiệu trộn, dừng ca liên quan, không thử đẩy dữ liệu trộn tới DB.
- Dữ liệu cũ chưa rõ chủ: không đọc dữ liệu người dùng thật, không tự nhập, không xóa hoặc gán lại. Có thể quan sát fixture giả cho trường hợp cũ, nhưng không làm thay đổi dữ liệu thật.
- Kiểm tra bàn giao WEB-F1 ở đầu lượt và sau mỗi APP-F2, APP-F3. Nếu chưa bàn giao thì giữ NOT RUN; không dùng báo cáo hay cây khác thay cho kiểm thử độc lập.
