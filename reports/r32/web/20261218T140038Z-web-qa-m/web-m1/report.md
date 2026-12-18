# WeirdChess · QA 18-12-2026 M · WEB-M1

**5/5 PASS ở mức mô hình, không phải nghiệm thu dịch vụ. REC-09 vẫn FAIL; D1 0/2, Gate 01 BLOCKED, 72/100 tại mốc điều phối.** Không có bản sửa sản phẩm hay thay đổi điểm. [Ma trận kết quả](matrix.tsv) · [Bằng chứng mô hình](evidence.json) · [Lượt chạy](execution.txt) · [Đầu vào](provenance.txt) · [SHA-256](SHA256SUMS).

Đầu vào: [phân công QA M](https://github.com/3danhvu-art/co-vua-online/blob/7695fbbb0a8eff79e0748196bf1aa0cabe5b15e5/reports/public-progress.md#qa-18-12-2026-m) và [đề xuất WEB-L1](https://github.com/3danhvu-art/co-vua-online/blob/7695fbbb0a8eff79e0748196bf1aa0cabe5b15e5/reports/r32/web/20261218T132925Z-web-qa-l/report.md) với [ma trận L nguyên vẹn](https://github.com/3danhvu-art/co-vua-online/blob/7695fbbb0a8eff79e0748196bf1aa0cabe5b15e5/reports/r32/web/20261218T132925Z-web-qa-l/matrix.tsv). Đối chiếu nhánh và vùng tạm trước khi tạo mô hình; không thấy lượt WEB-M1 trước trên cùng đầu vào.

## Quan sát

| Ca | Kết quả trong mô hình |
| --- | --- |
| L-01 · Mất phản hồi kết thúc phiên | Sau **1** lần gửi đổi và **1** lần áp dụng, yêu cầu kết thúc đã có tác dụng phía giả lập nhưng mất phản hồi. Đã có đủ xác nhận điểm thi hành vẫn chưa mở phiên mới hay báo hoàn tất. Gửi lại **bước kết thúc**, tổng **2** yêu cầu nhưng **1** áp dụng. Nhật ký tách đổi được xác nhận, nhận ACK, công bố chốt và thông báo hoàn tất. Sau đăng nhập mới, ACK đến lại không làm đổi quyền; không đổi mật khẩu lần hai. |
| L-02 · Khôi phục khi chưa biết kết quả | Hai lượt riêng: đã áp dụng nhưng mất phản hồi, và vẫn chưa có bằng chứng. Tạo mới bộ điều phối từ nhật ký được tuần tự hóa, không mang hàng đợi phản hồi cũ. Lượt đầu đọc lại kết quả từ nguồn giả lập có thẩm quyền và chốt đúng một lần; lượt sau giữ treo, không báo thành công, không cấp lại quyền cũ và không thử ghi lại. Mỗi lượt gửi đổi **1** lần; số áp dụng tương ứng **1** và **0**. Không xét “chưa thấy” là chứng cứ chưa ghi. |
| L-09 · Thiếu xác nhận Realtime | ACK kết thúc và xác nhận HTTP/Socket.IO không bù cho Realtime. Khi điểm này chưa kiểm được, mô hình từ chối thao tác riêng tư thay vì dùng trạng thái cũ. Điểm thi hành hoạt động lại tự nó chưa đủ; chờ xác nhận đúng thao tác/lứa. Xác nhận cũ hoặc lặp không hạ chốt hay hủy quyền phiên mới. |
| L-10 · Đối chứng B | Trước, trong và sau thao tác A, B giữ quyền trên dữ liệu B qua cả ba nhóm; B không được quyền đọc/ghi/nhận dữ liệu A, không nhận thay xác nhận và không bị đổi mật khẩu hoặc kết thúc phiên. Mô hình chỉ xét sự cố theo tài khoản A, không kết luận B vẫn hoạt động nếu dịch vụ dùng chung bị ngắt. |

Mỗi điểm quan sát ghi quyền của phiên cũ A, ngữ cảnh khôi phục A, phiên mới A nếu đã được cấp và B. HTTP có đọc/ghi; Realtime có đăng ký/phát dữ liệu; Socket.IO có nối lại, thao tác và nhận dữ liệu. Đây là **quyết định giả lập tại các điểm thi hành**, không phải giao thức được chạy, không phải số lần gửi yêu cầu thật. L-01 có riêng mốc chốt đã công bố nhưng chưa hiện thông báo. Không dùng số bước mô hình làm thời gian hoặc SLA.

## Thiết kế giả lập và điều kiện cần chứng minh

- Tên “A/B” và lứa phiên là nhãn biểu tượng, không phải tài khoản, token hay mật khẩu. Mô hình giả định phía dịch vụ có nguồn kết quả bền độc lập, có thể tra trạng thái đổi theo thao tác, và có cách chỉ thu hồi các lứa cũ. Đây là giả định thiết kế, không phải bảo đảm của GoTrue. Thay bộ điều phối với bản sao JSON là mô phỏng khởi động lại, không chứng minh độ bền lưu trữ, phân vùng mạng hay tiến trình thật. Các sự kiện trì hoãn được sắp thứ tự xác định trong một tiến trình; không kiểm đồng thời hay tranh chấp thật.
- Nếu hệ thống thực chỉ có lệnh thu hồi toàn tài khoản không gắn được đúng tập phiên, không suy ra kiểm lặp lại này an toàn. Giữ quyền phiên mới chờ cho đến khi biết thao tác trễ không còn hủy nhầm. Nếu không có kết quả đổi bền để đối soát, không tự động lặp bước ghi hoặc bỏ chốt. Cần quy trình hỗ trợ và tiêu chí mở chốt được duyệt.
- Sau khi có ứng viên được phép, App/CLI cần ghi tách các mốc đổi, phản hồi đăng xuất và hiệu lực chặn tại mỗi lớp; chạy phiên cũ đang mở, lần làm mới tự nhiên, phiên đăng nhập lại cùng tài khoản, và B làm đối chứng bằng dữ liệu giả. Kiểm đọc/ghi Data API, phát dữ liệu Realtime riêng đang dùng, thao tác/đầu ra của Socket.IO cũ và mới, bảo toàn ván đang chơi. Không cho PASS dựa vào màn hình đăng nhập, một phản hồi ACK, hay việc cả phiên cũ và đối chứng đều không nhận sự kiện. Chỉ kiểm Broadcast/Presence hoặc nhiều tiến trình nếu kiểm kê xác nhận có sử dụng. Không chốt thời gian cho phép phiên cũ từ mô hình.
- Giữ [REC-09 FAIL đã ghi nhận](https://github.com/3danhvu-art/co-vua-online/blob/7695fbbb0a8eff79e0748196bf1aa0cabe5b15e5/reports/public-progress.md#%C4%91%E1%BB%91i-chi%E1%BA%BFu-qa-l), các dòng NOT RUN thực tế và bằng chứng K/L. M1 không kiểm REC-06, SMTP, sản phẩm, quyền DB, ngữ cảnh App/CLI, hay WEB-M2. Không mở PR, deploy, đụng production hoặc chuyển W05/W06/PR2/P04.

## Tái lập

Trong thư mục này với Python 3.13.5 (không cần thư viện ngoài), chạy:

    sha256sum -c SHA256SUMS
    python3 -B test_recovery_model.py > /tmp/web-m1-reproduced.json
    cmp evidence.json /tmp/web-m1-reproduced.json

Lượt công bố chạy một lần trong namespace mạng riêng, chỉ có giao diện loopback, không có route IPv4 ra ngoài; chương trình không có mã gọi mạng, socket, tệp phiên, Auth, cơ sở dữ liệu hoặc dữ liệu đầu vào thật. Có thể tái lập trong một vùng mạng tắt. Nguồn chỉ thực thi mô hình phòng thủ, không chạy ứng dụng hay quy trình khai thác.
