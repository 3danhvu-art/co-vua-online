# WeirdChess · QA D · AI Web

**WEB-D1 và WEB-D2 hoàn tất trong phạm vi Web. Gate 01 vẫn BLOCKED; mốc công bố 70/100 không đổi.** Xem [phạm vi và mốc ghim](scope.md) và [SHA256SUMS](SHA256SUMS).

## WEB-D1 · Xem lại tin nhắn cũ

Đề xuất thêm **Bạn bè → Tin nhắn cũ**. Hai bên mở lại hội thoại từng có sau khi chặn, kể cả sau tải lại. Trình xem không có chức năng gửi, kết bạn hay mời đấu, không đánh dấu đã đọc và không cho biết ai chặn. Truy vấn dùng quyền đọc của người tham gia đã có, không thêm SQL, RPC, grant hay policy. Đường tải lại chỉ mở hội thoại khi có dữ liệu tham gia tương ứng trong danh sách của phiên hiện tại.

Build đạt; **32/32** ca React/jsdom với SDK giả lập (11 ca mới, 21 ca gốc). Các ca mới bao phủ cả hai phía, khách/C/cặp chưa có tin, trên 50 tin, thay đổi phiên với phản hồi muộn, chat đang mở khi chặn và chat bạn bè bình thường. Xem [báo cáo](web-d1/report.md), [ma trận](web-d1/matrix.tsv), [kiểm áp và hash](web-d1/apply-check.txt), [patch Web](web-d1/web-d1-archive-web.patch) và [patch test](web-d1/web-d1-archive-test-only.patch). Đã kiểm áp tuần tự lại bằng chỉ mục Git riêng trên chính nền `9488e6029a32b4801474292bf529146c6e0e7b11`; mã `43a95ca58cf6bc826bfa2b5ca2edca27937689cb`, mã + test `16aca43de6ac58bdf75bf0ea5d27d7c4200df70f`.

Supplement Chromium trên đúng cây, với Auth/REST giả lập qua loopback: lượt có phân loại request đạt **4/4**. A và B mở qua luồng thường, đọc 50 → 61 tin khi phân trang rồi tải lại về 50 tin mới nhất; C không có hội thoại, khách về trang đăng nhập. Không phát sinh lệnh gửi/kết bạn/mời/đánh dấu đã đọc. Lượt đầu **1/4, exit 1** được giữ: bộ đếm tổng bắt cả gọi đồng bộ tiến độ học lúc tải ứng dụng. Lượt phân loại ghi riêng 5 POST tiến độ học, tất cả bị fixture từ chối; không có ghi được chấp nhận. Xem [bằng chứng Chromium](web-d1-chromium/report.md). Đây không phải kiểm DB hay Realtime thật.

## WEB-D2 · Đối chứng hai FAIL

| Cặp độc lập | Nền | Đề xuất |
| --- | ---: | ---: |
| Shop | 1.127/1.127, 67,520 giây | 1.131/1.131, 72,751 giây |
| Lịch sử | 1.119/1.119, 72,220 giây | 1.124/1.124, 65,093 giây |

Bốn lần chạy, mỗi cây đúng một lần, cùng cấu hình, exit 0, không skip. Không tái hiện timeout ảnh pixel art hoặc lỗi hộp mua khi tạm dừng. Đây **không** phải xác nhận đã sửa lỗi. Nguyên nhân timeout chưa xác định; lỗi hộp mua cùng assertion đã có trên một nền cũ hơn trước đề xuất lịch sử, nhưng chưa tái hiện trên đúng nền của cặp này. Giữ hai FAIL QA C cùng toàn bộ FAIL/NOT RUN trước đó. [Chi tiết và phương pháp](web-d2/checkpoint.md) · [Ma trận, thời lượng và mã thoát](web-d2/suite-matrix.tsv) · [Dấu vết lịch sử](web-d2/historical-failures.tsv).

## Còn mở

Không dùng kết quả này thay APP-D1/APP-D2 hay xác nhận GoTrue/PostgREST/DB34/Realtime thật. Không ghép hai đề xuất QA C hoặc tự duyệt Gate. Không sửa nhánh sản phẩm, SQL/quyền DB; không DB35, merge, deploy, Render hay production. W05/W06/PR2/P04 vẫn tạm dừng.
