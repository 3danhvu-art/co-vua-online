# Thiết kế: Bot luyện tập

Ngày: 2026-12-08. Bạn đã chọn: bot kiểu luyện tập, dùng Stockfish.

**Mục đích:** chơi với máy để luyện, không cần đăng nhập, không tính điểm.

**Cách đã cân nhắc:** tự viết (nhẹ, dễ chỉnh, yếu); **Stockfish (chọn)**: rất mạnh, giấy phép GPLv3; `js-chess-engine` (nhanh, khó chỉnh).

**Hành vi:** chọn Dễ / Vừa / Khó và quân Trắng / Đen / Ngẫu nhiên. Trong ván có "Đi lại" và "Ván mới". Không đồng hồ. Tải lại trang vẫn giữ ván. Máy nghĩ ở luồng riêng (Web Worker).

**Ngoài phạm vi:** bot thay người khi ghép trận, phân tích ván, gợi ý nước đi.

**Giấy phép:** phát Stockfish kèm `Copying.txt` và link mã nguồn. Trước khi phát hành nên xem lại nghĩa vụ GPLv3 với toàn dự án.
