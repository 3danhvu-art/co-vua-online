# Kế hoạch QA riêng: Khôi phục mật khẩu qua Mailpit

**Trạng thái: PLAN ONLY. Tất cả ca bên dưới NOT RUN.** Phạm vi hiện tại theo [QA 18-12-2026](https://github.com/3danhvu-art/co-vua-online/blob/73573318/reports/public-progress.md#qa-18-12-2026) chỉ là lập tài liệu. Không viết mã, đổi cấu hình, chạy dịch vụ hay gửi thư. D1 +0; Gate 01 vẫn BLOCKED, 70/100.

## Bằng chứng có sẵn

- [APP-04](https://github.com/3danhvu-art/co-vua-online/blob/73573318/reports/r32/phase-b/20261218T015412Z-overnight-app/logs/app04-checkpoint.md): Chrome, GoTrue 2.199.0 và Mailpit 1.31.3 trong QA cô lập đã kiểm đăng ký, nhận thư xác nhận cục bộ, mở liên kết xác nhận, đăng nhập, tải lại và đăng xuất. Khôi phục mật khẩu **NOT RUN** do bản Web thử chưa có luồng tương ứng. Không xem ca xác nhận đăng ký là bằng chứng cho thư khôi phục.
- [WEB-05](https://github.com/3danhvu-art/co-vua-online/blob/73573318/reports/r32/web/20261218T015347Z-overnight-web/web-05/checkpoint.md): main ghim thiếu luồng quên/đặt lại mật khẩu và gửi lại xác nhận ở tầng ứng dụng. Không suy ra cấu hình GoTrue của môi trường đích. Gửi lại xác nhận là việc riêng, không đưa vào nghiệm thu này.

## Điều kiện trước khi được phép chạy

1. Cần duyệt riêng cho việc triển khai luồng Web và chạy QA. Ghim SHA/tree ứng viên có giao diện yêu cầu đặt lại và hoàn tất đổi mật khẩu; ghi phiên bản Chrome, GoTrue, Mailpit, DB, chính sách hết hạn thư, redirect được duyệt và cấu hình phiên. Chủ dự án chốt sau reset có yêu cầu đăng nhập lại không, các phiên đã mở phải được thu hồi hay giữ, và thời hạn hiệu lực còn lại tối đa nếu việc thu hồi không tức thời.
2. Chỉ dùng QA dùng một lần, dữ liệu/tài khoản và hộp thư giả, GoTrue và Mailpit cục bộ, không chuyển tiếp mail, không egress, không dịch vụ hoặc tài khoản thật. Chỉ cho trình duyệt truy cập các origin QA đã chốt. **Dừng** nếu preflight không chứng minh được cô lập, cấu hình trỏ ra ngoài hoặc liên kết thật không trở về origin được duyệt. Mailpit chỉ bắt thư nội bộ; không kiểm SMTP nhà cung cấp hay khả năng phát thư production.
3. Tất cả thao tác qua UI ứng dụng và hộp thư Mailpit của chính fixture. Không gọi API Auth trực tiếp để thay cho UI; không dùng dữ liệu người chơi, production, Render hay một đích bên ngoài; không sửa thời hạn hoặc trạng thái trong DB để tạo kết quả. Không thử tấn công hay tự động dò tài khoản.

## Ma trận đề xuất

| ID | Ca kiểm bằng UI trên fixture | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- |
| REC-01 | Từ trang đăng nhập, yêu cầu khôi phục cho tài khoản giả đã xác nhận. | Giao diện biên nhận trung tính. Mailpit nhận một thư reset đúng hộp thư giả; chưa đổi mật khẩu, chưa cấp phiên cho trình duyệt gửi yêu cầu. | NOT RUN |
| REC-02 | Yêu cầu hợp lệ cho một địa chỉ giả được dành riêng nhưng không seed tài khoản. | Cùng thông báo và trạng thái UI như REC-01, không gợi ý tài khoản có hay không; không có thư reset ở hộp giả đó. Chỉ so cặp fixture đã biết; không suy ra hành vi timing. | NOT RUN |
| REC-03 | Mở thư còn hiệu lực của fixture trong ngữ cảnh trình duyệt được hỗ trợ. | Trở về origin QA đã duyệt và hiện đúng bước đặt mật khẩu; chỉ hoàn tất khi người dùng gửi biểu mẫu. Việc mở link không tự đổi mật khẩu. | NOT RUN |
| REC-04 | Thử các điều kiện hợp lệ của biểu mẫu: thiếu xác nhận, hai ô không khớp, mật khẩu chưa đạt chính sách. | Báo lỗi hữu ích, chưa thay đổi mật khẩu; sau đó vẫn hoàn tất được khi sửa dữ liệu hợp lệ. | NOT RUN |
| REC-05 | Hoàn tất đổi mật khẩu; mở cửa sổ sạch để đăng nhập bình thường. | Mật khẩu mới vào đúng tài khoản giả; mật khẩu cũ bị từ chối. Bước điều hướng hoặc yêu cầu đăng nhập lại khớp chính sách được duyệt. | NOT RUN |
| REC-06 | Dùng một thư reset riêng đã hết hiệu lực tự nhiên theo thời hạn QA ghim sẵn. | Không thể đặt lại, không tạo phiên dùng được, mật khẩu không đổi; UI cho quay lại yêu cầu thư mới. Không sửa thời gian hoặc dữ liệu xác thực. | NOT RUN |
| REC-07 | Mở lại chính thư của fixture đã dùng thành công, trong ngữ cảnh sạch được hỗ trợ. | Không cho đặt lại lần nữa hoặc phát sinh phiên mới nhờ thư đã dùng; mật khẩu mới ở REC-05 vẫn đăng nhập được. | NOT RUN |
| REC-08 | Dùng trang đặt lại qua điều hướng bình thường, không có ngữ cảnh khôi phục đã xác minh. | UI không cho hoàn tất luồng đặt lại; có đường quay về đăng nhập hoặc yêu cầu thư mới. | NOT RUN |
| REC-09 | So phiên Web giả đã đăng nhập từ trước với ngữ cảnh thực hiện reset; kiểm sau đổi mật khẩu, tải lại và đăng xuất. | Quan sát phiên cũ theo đúng chính sách đã duyệt; ghi riêng trạng thái trước/sau và cửa sổ hiệu lực nếu có. Đăng xuất thành công phải về trạng thái khách ổn định sau tải lại. Không ngoại suy sang Socket.IO. | NOT RUN |
| REC-10 | Hồi quy đăng ký, xác nhận thư và đăng nhập trên một fixture giả mới. | Các bước APP-04 vẫn chạy trên đúng ứng viên khôi phục; kết quả riêng, không thay ca reset. | NOT RUN |

## Bàn giao và nghiệm thu

Lưu mã ca, SHA/tree, phiên bản, thời gian theo UTC, trạng thái PASS/FAIL/BLOCKED/NOT RUN và lý do. Bằng chứng tối thiểu: số lượng thư cục bộ có/không, giai đoạn UI hoặc đích điều hướng đã lọc, trạng thái phiên theo nhãn, và ảnh cắt chỉ thấy nội dung giao diện khi cần. Không lưu địa chỉ nhận, nội dung thư, liên kết xác nhận/reset (kể cả query/fragment), cookie, token, mật khẩu, header xác thực, raw HAR/trace hay log GoTrue thô. Chỉ đánh dấu PASS nếu kết quả quan sát khớp tiêu chí trên đúng bản đã ghim; thiếu UI, quyền, điều kiện cô lập hoặc chính sách phiên thì BLOCKED và ca liên quan vẫn NOT RUN. Mailpit PASS không xác nhận SMTP thật hay toàn bộ D1.
