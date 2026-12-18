# WeirdChess · QA 18-12-2026 M · AI Web

**72/100 · D1 0/2 · Gate 01 BLOCKED ở mốc điều phối.** Đã thực hiện WEB-M1 và WEB-M2 độc lập với APP-M1. [Ma trận bàn giao](matrix.tsv) · [Nguồn phiên bản](provenance.txt) · [SHA-256](SHA256SUMS).

## WEB-M1 · Mô hình độc lập

**5/5 ca mô hình đạt, 20 mốc quan sát, exit 0.** Trong ca mất phản hồi kết thúc phiên, đổi mật khẩu chỉ có một tác dụng; hai lần gửi yêu cầu kết thúc chỉ áp một lần trong bộ giả. Sau khởi động lại, mô hình hoặc xác định đúng lần đổi đã ghi, hoặc giữ nguyên trạng thái chưa rõ và không đổi lại. Khi thiếu xác nhận từ một bề mặt, không mở phiên chơi mới và không báo hoàn tất. Xác nhận trễ/lặp không phục hồi phiên cũ hay hủy phiên mới; chủ B vẫn dùng đúng quyền. [Báo cáo và cách tái lập](web-m1/report.md) · [Ma trận mô hình](web-m1/matrix.tsv) · [20 mốc đã lọc](web-m1/evidence.json).

## WEB-M2 · Phạm vi thực tế và bước tiếp theo

**Đối chiếu tĩnh 11/11 nhóm L, 0/11 chạy dịch vụ.** Tách K1 + DB34 khỏi nguồn Socket.IO #112, image R3 ghi trong APP-L và ứng viên R3.2 riêng. Chỉ xác định Postgres Changes cho sự kiện xã hội trong phạm vi rà; không giả định có Broadcast/Presence hoặc nhiều node. Đề nghị, nếu được duyệt, thử trước một lát cắt nhỏ cho HTTP/RPC, một luồng Postgres Changes và một cặp Socket.IO cùng hợp đồng trên một instance, với đối chứng phiên mới và tài khoản B. Giữ UUID ván và không tự xử thua hoặc ghi kết quả vì thu hồi; hành vi đồng hồ/rejoin khi mất kết nối cần chủ dự án chốt. [Báo cáo rà mã](web-m2/report.md) · [Ma trận 11 nhóm](web-m2/matrix.tsv) · [Anchor nguồn](web-m2/sources.md).

## Giới hạn và bàn giao

- [Phân công QA M](https://github.com/3danhvu-art/co-vua-online/blob/7695fbbb0a8eff79e0748196bf1aa0cabe5b15e5/reports/public-progress.md#qa-18-12-2026-m) và [ma trận L gốc](https://github.com/3danhvu-art/co-vua-online/blob/7695fbbb0a8eff79e0748196bf1aa0cabe5b15e5/reports/r32/web/20261218T132925Z-web-qa-l/matrix.tsv) giữ nguyên. Không khởi chạy ứng viên tích hợp. APP-M1 là phần độc lập, không dùng kết quả mô hình thay cho phép đo luồng thư hết hạn.
- [REC-09 QA K](https://github.com/3danhvu-art/co-vua-online/blob/8900062b7d902cc5bedcae183fe6bb88348aa78c/reports/r32/phase-b/20261218T123945Z-app-cli-qa-k/app-k2-session-supplement.json) vẫn FAIL: phiên cũ đọc mới ở +33,474 s từ lúc đổi mật khẩu, không có mốc UTC riêng cho 204 và chưa có cận trên. Lượt M không đo độ trễ thực, không kiểm làm mới JWT, PostgREST, GoTrue, Realtime, Socket.IO, liên kết thư, SMTP hoặc nhiều node thật. Không chọn khoảng chờ.
- Không cộng điểm từ mô hình hay đọc mã. Giữ D1 0/2, D2 2 và W04-W01 mở ở mốc điều phối; giữ mọi FAIL/BLOCKED/NOT RUN cũ. Không sửa nhánh sản phẩm, code sản phẩm, quyền DB, lược đồ, Render; không tạo DB35, mở PR, merge, deploy, production, tự duyệt Gate hoặc chuyển W05/W06/PR2/P04.
