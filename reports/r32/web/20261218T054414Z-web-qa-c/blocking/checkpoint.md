# D2 QA C · Đối chiếu quy tắc chặn người chơi

**Rà soát tĩnh hoàn tất. Không chạy ca App. D2 +0; 70/100, Gate 01 BLOCKED.**

Theo [QA C và quy tắc đã chốt](https://github.com/3danhvu-art/co-vua-online/blob/4be0b51d8758abff82efe548fafcc9bdf9e7ae71/reports/public-progress.md#qa-18-12-2026-c), đối chiếu cây DB34 80a38eae8251ca3435fd6af0d0e383e0adc9836c và Web 9488e6029a32b4801474292bf529146c6e0e7b11 (cây con Web cf21953e0362ae4738cceab60f3cff101ff19fdd). Không chạy SQL, browser, API hay Realtime trong nhánh rà tĩnh này.

- **Chặn hai chiều:** Tầng dịch vụ đã có điều kiện chặn cho tìm người chơi, kết bạn, DM và lời mời mới. Chặn xóa quan hệ và hủy lời mời đang chờ của cả hai chiều. Danh sách mời cũng lọc cặp đã chặn. Không suy từ việc ẩn nút thành chặn phía dịch vụ; trình tự đồng thời, cửa phòng, badge và UI đang mở chưa kiểm. RPC trả lời lời mời cũ kiểm người nhận, trạng thái và hạn, không có kiểm block riêng ở bước đó.
- **Tin nhắn cũ:** RLS vẫn cấp đọc cho hai người tham gia, không mở cho khách hay người ngoài. Tuy nhiên chat hiện dựa trên danh sách quan hệ còn hiệu lực; khi chặn, khung đang chọn đóng và không thấy đường riêng để đọc lại. Khuyến nghị thiết kế đường xem hội thoại cũ chỉ đọc, không có nút gửi tin hoặc mời, vẫn thực thi đúng quyền hai người tham gia. Việc dữ liệu còn trong DB không đồng nghĩa giao diện cho xem.
- **Replay cũ:** Quyền theo người trong ván, đường History → Replay → Review không dựa trên quan hệ bạn bè. UI hiện tên, Elo trong ván và thông tin chơi; truy vấn lịch sử hiện lấy cả hàng rộng hơn UI cần. Đề xuất Web thu hẹp hình chiếu không sửa chính sách DB. Hồ sơ cộng đồng đọc bởi tài khoản đăng nhập không tương đương tìm người chơi, và không chia sẻ ví, sổ, kho hoặc tin riêng.
- **Đối chứng:** QA B dùng A–B cho tin/ván nhưng A–C cho chặn. Cần ca App riêng có cùng cặp A–B với lịch sử trước khi chặn và C làm đối chứng, hai chiều, trước/sau chặn. Chỉ dùng thao tác thông thường; không ép UI bị khóa. Phân biệt dữ liệu DB với giao diện, Realtime với polling. Không lưu nội dung tin, tên, định danh hoặc mã phòng.

[Ma trận nguồn và giới hạn](matrix.tsv). S = supabase/migrations/20261216090000_friends_chat_inbox.sql; G = supabase/migrations/20261208010000_create_games.sql; P = supabase/migrations/20261208000000_create_profiles.sql.
