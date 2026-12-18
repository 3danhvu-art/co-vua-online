# WeirdChess · QA K · Bàn giao sớm WEB-K1 cho APP-K2

**Bản vá đề xuất, chỉ dùng trên bản sao QA cô lập. Gate 01 BLOCKED, tiến độ điều phối 72/100.** Không áp vào nhánh sản phẩm. Bằng chứng ở đây không xác nhận đã hết quyền truy cập trên mọi thiết bị.

## Dựng đúng bản

Cây nền là đúng F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`. Dựng từ [chuỗi đầu vào đã ghim](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/r32/web/20261218T112159Z-web-qa-h/web-h1/input-chain.tsv), dừng sau `web-f1a-auth-shell-test-only.patch`. Không áp G1, G2 hay đề xuất khác. Trên bản sao QA, đối chiếu `git write-tree` và SHA-256 từng patch trước khi áp; không chép khóa hoặc cấu hình production. APP-K2 dựng kèm DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c` theo phân công điều phối, không sửa migration.

1. Kiểm [SHA-256](SHA256SUMS), rồi áp [patch WEB-K1](web-k1-password-recovery.patch) lên bản sao F1a bằng `git apply --check --index` và `git apply --index`.
2. `git write-tree` phải cho **`29b7207c1abb4fc0e5f5de3275ba73ae755785e2`**. Đây là cây chạy cho APP-K2. Test patch Web riêng sẽ được bổ sung bằng commit mới; không nằm trong cây chạy App, không cần chờ mới bắt đầu.
3. Node 22 và phụ thuộc khóa lockfile. Build TypeScript/Vite đạt; 69/69 kiểm tra gốc tập trung đạt. [Chi tiết WEB-K1](k1-details.md) · [Kiểm tra áp dụng](runtime-apply-check.txt) · [Xác minh build/test](k1-verification.txt).

## Điều kiện chạy APP-K2

- Kiểm checksum và cây trước khi mở trình duyệt. Dùng Chrome, GoTrue, PostgREST, DB34 và Mailpit cục bộ như phân công; không thay liên kết thật trong thư và không chuyển tiếp SMTP.
- Trang yêu cầu là `/forgot-password` (từ Đăng nhập); trang đặt lại là `/reset-password`. Dùng cùng hồ sơ trình duyệt đã yêu cầu thư. GoTrue cần cho phép redirect chính xác chỉ về loopback QA và giữ phần tương quan PKCE do SDK thêm. Nếu callback không hợp lệ hoặc ra ngoài origin QA, dừng ca liên quan. Không đổi redirect xác nhận đăng ký.
- Sau thao tác đổi mật khẩu, giao diện báo riêng bước kết thúc phiên. Chỉ xem phản hồi xác nhận là xác nhận **yêu cầu**, không kết luận phiên cũ không còn đọc dữ liệu. Theo dõi REC-09 bằng hai hồ sơ như tài liệu điều phối, tách trạng thái UI, dữ liệu cũ trên máy và phản hồi đọc mới từ dịch vụ.
- Reviewer đã rà tách phiên recovery khỏi App, SDK và dữ liệu chơi. Dòng thử lại chỉ thử bước kết thúc phiên, không gửi lại thay đổi mật khẩu; nếu credentials khôi phục đã bị SDK gỡ sau lỗi, thử lại vẫn có thể không xác nhận được. Không coi việc chuyển tài khoản đồng thời ở tab khác là đã kiểm.

## Phạm vi và bằng chứng còn thiếu

- [Phân công QA K](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/public-progress.md#qa-18-12-2026-k), [kế hoạch REC-01–10](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/r32/web/20261218T044707Z-web-qa-followup/auth/mailpit-recovery-plan.md). **72/100; Gate 01 BLOCKED; D1 0/2 ở mốc điều phối.**
- Sau khi đổi mật khẩu, chủ dự án yêu cầu đăng nhập lại ở mọi thiết bị, kể cả máy vừa đổi. Kết thúc phiên cục bộ hoặc chuyển UI về Đăng nhập không chứng minh phiên khác đã mất quyền. [Tài liệu Supabase về đăng xuất](https://supabase.com/docs/guides/auth/signout) phân biệt hủy khả năng làm mới phiên và JWT truy cập đã cấp có thể còn hợp lệ tới khi hết hạn. Chưa có thời hạn tồn dư được chủ dự án chấp nhận.
- WEB chỉ kiểm mã và dịch vụ giả. GoTrue, PostgREST, DB34, nhận email Mailpit, liên kết hết hạn tự nhiên hoặc đã dùng, thời hạn hiệu lực còn lại của phiên trên thiết bị khác và SMTP ngoài QA không được xác nhận bởi bằng chứng Web. Không suy rộng sang Socket.IO hay dịch vụ đích.
- Giữ các FAIL/NOT RUN, gồm [B3 gốc](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/r32/web/20261218T112159Z-web-qa-h/web-h1/failures.tsv) và W04-W01. Không sửa code, quyền hoặc migration trên nhánh sản phẩm, thay đổi Render, tạo DB35, mở PR, merge, deploy, truy cập production hoặc chuyển W05/W06/PR2/P04.
