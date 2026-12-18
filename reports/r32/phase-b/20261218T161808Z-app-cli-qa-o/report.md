# WeirdChess · QA O · AI App/CLI

**Gate 01 BLOCKED · 72/100 · D1 0/2.** Ba phần được giữ độc lập: tài khoản K1/DB34, bản khách #118 và kế hoạch Cloud ngoại tuyến. Không coi kết quả bản khách là xác minh cho bản Online tích hợp hay đồng ý chi phí. [Phân công ghim](https://github.com/3danhvu-art/co-vua-online/blob/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/coordinator/qa-o-guest-118-handoff.md).

## APP-O1 và APP-O2

[Xác minh nguồn](preflight.md) trên Docker QA K1/DB34: học tập có RLS theo chủ, hộp thư lấy danh tính qua `social_me()`. Role `authenticated` không được đọc mã/chủ phiên từ `auth.sessions` trong bản đang thử. Khả năng quan sát catalog của QA và quyền nội bộ Auth không phải quyền runtime của người chơi. Chưa có nguồn được phép chứng minh chủ–phiên–ngữ cảnh chơi và quyền hiện hành; không lắp guard hoặc đổi mật khẩu. **APP-N2 thật vẫn BLOCKED và REC-09 giữ FAIL.** [authority-app.tsv](authority-app.tsv) · [ma trận 42 ca HTTP và 5 nhóm riêng NOT RUN](app-o-matrix.csv). Không chờ Web để chốt kết luận độc lập. Không lặp REC-06 hay 33 mock.

## Bản khách #118

- **PASS cục bộ ở cả 1366 px và 375 px.** Bản sao Git ghim `1f3d99d4d8eff01aaa9d341870ea514afe8812ef`, cây `0f620627e0453c221d69d72d4f3fb9106509ca99`. Cài theo lockfile ngoại tuyến, build web, đối chiếu metadata bundle và chạy nguyên bộ checker với `GUEST_VERIFY_ORIGIN` không đặt. [Lệnh, phiên bản và giới hạn](guest-notes.md) · [Checksum đầu vào/bundle](guest-input-sha256.txt).
- [Kiểm bổ sung](guest-supplement-v2.json): Bot phản hồi hợp lệ ngay sau 1.e4, đủ đúng hai lượt đơn ở cả hai độ rộng. Cùng tab tải lại giữ ván; tab mới **không có opener** không nhận ván cũ. Kịch bản hai chiều kiểm ván và hướng bàn bằng UI cục bộ; chiều trang chính → khách dùng thiết lập âm thanh/giao diện/ngôn ngữ giả qua storage để đối chiếu. Giá trị giả của bên kia không đổi trong các ca. Không suy rộng ra toàn bộ lưu trữ, tab nhân bản hay cách ly bảo mật cùng origin.
- JS/WASM Stockfish tải thành công. Quan sát **23** lượt tới tài nguyên tĩnh dùng chung ở mỗi độ rộng; mẫu bổ sung ghi nhận 0 yêu cầu ngoài dự kiến bị chặn và 0 lần mở WebSocket, lỗi JS hoặc HTTP. Tách rõ tài nguyên dùng chung hợp lệ với mạng ngoài phạm vi. **Không xác minh header Cloudflare hay điện thoại vật lý.** Ma trận [guest-isolation.tsv](guest-isolation.tsv) giữ nguyên [lượt bộ đo đầu NOT RUN](guest-supplement.json) do đọc SAN như UCI. Không ghi kết quả của bộ đo thành lỗi sản phẩm.

## GCP-APP-0/1

Hoàn tất [tiền kiểm](gcp-preflight.md), [lịch và dự toán](gcp-timing-cost.tsv), [quay lui và phục hồi](gcp-recovery.md) ngoại tuyến. Windows báo SDK **596.0.0** từ lệnh kiểm phiên bản cục bộ, không truy vấn tài khoản, dự án hoặc billing. **GCP trực tuyến BLOCKED**, chưa chỉ định dự án QA và quyền đọc. Lịch ma trận cơ sở **96 giờ** cho hai máy; phương án sàng lọc rồi đo ứng viên **60 giờ nếu tái dùng mẫu đủ điều kiện hoặc 72 giờ nếu phải đo lại**. Các số này chưa bao gồm toàn bộ ca bổ sung; giá toàn phần và chi phí trước credit cần chốt riêng. Không tạo VM, chạy benchmark, deploy, thay Cloud/Render, chạm production, mở PR hoặc đổi nhánh sản phẩm.

## Bàn giao

[SHA-256](SHA256SUMS). Các mốc App gốc giữ nguyên. Không mở W05/W06/PR2/P04. Điểm cần quyết định riêng: nguồn quyền phiên runtime được phép trước khi mở kiểm HTTP thật; đầu vào, trần chi và người dừng thử trước khi mở Cloud. Không đề nghị duyệt Gate từ lượt này.

