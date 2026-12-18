# QA D · WEB-D1 · Lối xem tin nhắn cũ

**Kết quả Web:** đề xuất riêng, build đạt và kiểm 32/32 trên cây `16aca43de6ac58bdf75bf0ea5d27d7c4200df70f`. Trong đó 11 ca WEB-D1 dùng React DOM/jsdom với router, FriendsPage, ChatPanel và SocialProvider thật, nhưng lớp Supabase giả lập. **Chưa chứng minh GoTrue, PostgREST, RLS hoặc Realtime thật bằng lượt này. Gate 01 BLOCKED; không cộng điểm.**

## Phương án

- Từ **Bạn bè → Tin nhắn cũ**, hai phía tìm được hội thoại từng có mà không cần tên xuất hiện trong tìm kiếm hoặc danh sách bạn. Mục lưu trữ dùng cùng nhãn trung tính cho cả hai bên, không cho biết có chặn hay bên nào chặn. Không cho kết bạn, gửi tin hoặc mời đấu tại đây. Một cặp chưa có tin không tạo mục.
- Dùng quyền đọc **đã tồn tại**: `direct_messages` có SELECT cho tài khoản đăng nhập với RLS của người tham gia. Danh sách lấy mỗi trang 50 hàng gồm mã tin, người gửi, người nhận của **chính tài khoản hiện tại**, sắp thứ tự theo mã tin giảm dần, bỏ trùng người phía kia. Không lấy nội dung, trạng thái đã đọc hoặc danh sách người chặn từ truy vấn này. Chỉ bổ sung tên hiển thị từ hồ sơ đã xác nhận tham gia, không tải hồ sơ rộng, Elo, avatar hay chi tiết tài khoản. Không đọc được tên thì dùng nhãn chung.
- Trình xem chỉ gọi đọc nội dung và thời gian của cặp đã chứng minh qua danh sách. Đường dẫn lưu lựa chọn cho tải lại nhưng không tự xác nhận quyền hoặc tải hồ sơ tùy ý. Nếu cặp cũ nằm sau trang đầu, người dùng bấm **Tìm thêm hội thoại cũ** cho đến khi phát hiện cặp; không quét tự động toàn bộ hòm thư. **Tin cũ hơn** lùi theo mã để lấy quá 50 tin mà không lặp, không dựa trên việc tên còn có trong danh sách bạn. Không tự đánh dấu đã đọc, nạp tin mới theo Realtime hay gửi thông báo từ trình xem.
- Khi người đang mở chat tự chặn, thoát khả năng gửi trước khi gọi thao tác đã xác nhận; nếu có tin cũ thì chuyển sang chỉ đọc. Phía đối diện mất khả năng gửi/đánh dấu đã đọc khi Web nhận phiên bản quan hệ mới, rồi về lưu trữ nếu danh sách mới không xác nhận còn là bạn. Chỉ quy trình chat bạn bè đã xác minh mới giữ đọc/kết nối và gửi thường. Không để phản hồi cũ tiếp tục ghi khi chế độ/chủ thay đổi; kết quả đến muộn không vào tài khoản mới. Web không thể hủy một RPC đã thực sự phát đi từ chat bình thường trước khi biết quan hệ đổi; không tuyên bố khóa nguyên tử hay bảo đảm phát hiện tức thì khi không nhận được tín hiệu.
- Giữ tìm kiếm đã lọc của API hiện tại, không tạo đường khám phá người chơi từ tab lưu trữ. Kho không giữ cache cục bộ bền hoặc trạng thái của tài khoản khác. Khách vẫn qua cổng đăng nhập của App; kiểm WEB-D1 chỉ xác minh FriendsPage không phát yêu cầu khi thiếu phiên.

Nền được xác minh là cây `9488e6029a32b4801474292bf529146c6e0e7b11`. Xem [mã cây, vết áp và checksum](apply-check.txt), [ma trận](matrix.tsv), [phiên chạy](verification.txt). Cây mã thuần `43a95ca58cf6bc826bfa2b5ca2edca27937689cb`. Tệp đầu chỉ đổi Web, tệp hai chỉ thêm test. Không đổi SQL/migration/RLS/quyền, backend, Shop, History/Replay hoặc nhánh sản phẩm.

## Giới hạn và bước xác minh

Phạm vi fixture là dữ liệu giả, luồng người dùng bình thường. Ca C/người không có tin sử dụng giao diện thường, không thử truy cập cặp của người khác. Quyền thật và xử lý khi API/Realtime khác fixture cần lượt App riêng được phép, với hai tài khoản tham gia và tài khoản đối chứng. Chạy cùng cây trên Chrome + GoTrue + PostgREST + DB34, lọc số lượt SELECT/RPC và cập nhật/notification, kiểm hai phía và tải lại/đổi tài khoản; không lưu mã phiên, định danh hoặc nội dung tin. Chưa chạy bộ Web toàn cây cho WEB-D1; WEB-D2 là lượt riêng.

Nếu đích không hỗ trợ participant SELECT hiện tại hoặc muốn danh sách tóm tắt phía DB, không mở public grant/không nới RLS. Thực hiện riêng một đề xuất giao diện đọc tóm tắt theo UID của phiên, không bao giờ theo UID do client chỉ định: định danh đối tác khi thực sự từng tham gia, tên tối thiểu và con trỏ, không nội dung/đọc/chặn, đối chứng người không tham gia. Chỉ thay thế Web khi giao diện hẹp hơn đã được duyệt. Không đưa SQL này vào đây.

Rollback QA là bỏ hai patch độc lập; không sửa/xóa dữ liệu cũ hoặc giả lập thắng một Gate. Chưa production, deploy, merge, DB35, W05/W06, PR2 hay P04.
