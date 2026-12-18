# WeirdChess · QA H · AI Web

**WEB-H1 và WEB-H2 hoàn tất trong phạm vi cô lập. Gate 01 BLOCKED, D2 chưa đóng, 70/100 không đổi.** [Phạm vi](scope.md) · [SHA256SUMS](SHA256SUMS).

## WEB-H1 · Phân loại lỗi Shop B3

**Test gốc FAIL trên cả F1a và G tại dòng 732.** Mã Shop, PixelDialog và test gốc giống hệt giữa hai cây. Mỗi cây chạy đúng một lần trong lượt đối chiếu; không dùng ca bổ sung thay FAIL.

**Ca bổ sung giả lập PASS 2/2.** Khi thông báo tạm dừng xuất hiện, hộp xác nhận còn hiện nhưng cả hai nút mua đã khóa. Hộp đóng trong lúc phản hồi vẫn được giữ; sau khi nhả, biên nhận và số dư mới cùng xuất hiện ở mẫu DOM đầu ghi nhận được. Đúng một intent và một lần gọi checkout. Điều này không chứng minh hành vi luôn giống vậy trong Chrome/dịch vụ thật, cũng không phải bằng chứng thời điểm DB commit.

[Chi tiết và dấu vết](web-h1/checkpoint.md) · [Ma trận](web-h1/matrix.tsv) · [Dòng thời gian](web-h1/timeline.tsv) · [Patch test bổ sung](web-h1/web-h1-paused-receipt-test-only.patch). Patch chỉ thêm một test, giữ nguyên test gốc và timeout; đã kiểm áp lại độc lập trên cả hai cây. Không sửa runtime hoặc chạy lại bộ Web đầy đủ.

## WEB-H2 · Quyền tiến độ học và ma trận D2

**8/8 kiểm catalog trên PostgreSQL 17.12, đúng 34 migration của DB34.** `anon` không có quyền đọc, `PUBLIC` không được cấp quyền trực tiếp. `authenticated` chỉ có `SELECT`, `INSERT`, `UPDATE`; ba policy RLS tương ứng đều theo chủ. Audit chỉ đọc metadata, không đọc hàng tiến độ hay giả mạo phiên. [Catalog và cây đầu vào](learning-catalog/report.md) · [Ma trận quyền](learning-catalog/matrix.tsv).

[Ma trận 18 dòng QA B–G](d2-b-g/matrix.tsv) tách chức năng, vai trò, cây và lớp bằng chứng. Phép chiếu lịch sử thu hẹp dữ liệu Web nhưng **không** thu hẹp cột đọc được theo quyền DB. Đọc tin cũ sau chặn đã có bằng chứng riêng; chưa xác nhận phía dịch vụ từ chối mọi đường liên lạc mới sau chặn. Kiểm phản hồi tiến độ đến muộn vẫn chỉ là mô phỏng. [Tổng hợp giới hạn](d2-b-g/checkpoint.md). Catalog không thay cho APP-H2 qua GoTrue/PostgREST. Giữ nguyên các FAIL/NOT RUN và không tự đóng D2.

Không chạy thay APP-H1/H2/H3; không thay nhánh sản phẩm hoặc quyết định Gate.

[Báo cáo App QA H độc lập](https://github.com/3danhvu-art/co-vua-online/blob/f6f0674b778664802621aa4f34116169e956b9ed/reports/r32/phase-b/20261218T112154Z-app-cli-qa-h/report.md) xác nhận phạm vi đọc tiến độ qua PostgREST thật (6/6), phù hợp catalog nhưng không xác nhận quyền ghi. Ca Shop thật quan sát hộp đóng **trước khi** trang thấy tạm dừng; đối soát DOM sau nhả phản hồi vẫn NOT RUN, dù DB đã ghi đúng một giao dịch. Không dùng ca đó làm bằng chứng tạm dừng khiến hộp đóng hoặc thay FAIL B3. Vòng đời xác nhận email 7/7 chỉ trên Mailpit cô lập, chưa kiểm SMTP ngoài QA hay khôi phục mật khẩu.
