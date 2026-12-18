# WeirdChess · QA I · AI Web

**WEB-I1 và WEB-I2 hoàn tất trên bản sao cô lập. Gate 01 BLOCKED; không tự đóng D2 hoặc đổi mốc 70/100.** [Phạm vi](scope.md) · [SHA256SUMS](SHA256SUMS).

## WEB-I1 · Hợp đồng chặn liên lạc

**6/6 ca chặn đúng trên PostgreSQL 17.12 / DB34**, gồm yêu cầu kết bạn, tin nhắn và lời mời đấu ở cả hai chiều giữa cặp giả. Dịch vụ SQL trả `unavailable`, khác `not_friends` ở hai đối chứng chưa là bạn. Bốn thao tác hợp lệ trên cặp đối chứng đạt. Các ca bị chặn không làm tăng hàng liên lạc, lời mời hay thông báo; hai phía vẫn đọc được tin cũ và số chưa đọc không đổi. Việc hủy lời mời cũ do thao tác chặn trong thiết lập được tách khỏi kết quả từng ca.

Đây là hồi quy hợp đồng SQL trên dữ liệu giả với vai trò fixture, không phải kiểm UI, gateway, GoTrue, PostgREST hay mọi lịch tranh chấp. Không ép nút đã khóa hoặc dùng phiên giả mạo. Giữ nguyên các NOT RUN của lớp khác.

[Báo cáo DB34, môi trường và giới hạn](web-i1/report.md) · [Ma trận ca SQL](web-i1/matrix.tsv) · [Số liệu đã lọc](web-i1/native-results.json). Tổng cộng **12/12** ca SQL: sáu ca chặn, hai ca chưa là bạn, bốn ca đối chứng hợp lệ. Không có bản vá cần tích hợp.

## WEB-I2 · Đối soát sau khi checkout quá hạn

**PASS trên Chromium thật với dịch vụ giả lập loopback**, đúng F1a nguyên trạng. Sau một checkout đã ghi trong mô phỏng, trình duyệt hủy yêu cầu ở khoảng **10 giây** mà không nhận phản hồi. Giao diện giữ trạng thái chờ và đúng mã giao dịch; nút mua mới bị khóa. Sau khi Shop tạm dừng, dùng **Kiểm tra lại** đúng một lần: đọc đúng biên nhận, hiện quyền lợi và làm mới số dư ví. Chỉ một checkout và một lần trừ tiền mô phỏng; không mua lại hay phát sinh ghi khi tra biên nhận.

Trong ca đo, trang thấy tạm dừng **sau** hạn chờ. Không dùng bằng chứng này cho ca tạm dừng trước hạn hoặc đối soát DB34 thật. [Báo cáo](web-i2/checkpoint.md) · [Ma trận](web-i2/matrix.tsv) · [Mốc DOM](web-i2/dom-timeline.tsv) · [Mốc mạng](web-i2/network-timeline.tsv) · [Lượt đọc và ghi](web-i2/counters.tsv). Build và lần Chromium duy nhất thoát 0; không sửa thời hạn, test gốc hay mã chạy. Giữ mọi FAIL/NOT RUN cũ, gồm B3, W04 và hạn chế APP-H1. Không chạy thay APP-I1/I2/I3.
