# WeirdChess · QA 18-12-2026 K · Báo cáo AI Web

**Gate 01 BLOCKED; 72/100 theo điều phối.** Đã bàn giao [bản vá runtime WEB-K1](https://github.com/3danhvu-art/co-vua-online/blob/b1ac0b3741fc45fd3c738d53da13609b9fcfc378/reports/r32/web/20261218T123950Z-web-qa-k/early/report.md) sớm cho App/CLI qua nhánh báo cáo. Bản bàn giao đó không bị sửa. Đây là kết quả WEB-K2 và bản vá test bổ sung, không ghép vào sản phẩm.

## Kết quả

- **Build TypeScript/Vite đạt** trên cây chạy và cây có test. WEB-K2: **15/15 ca bổ sung với dịch vụ giả**, **97/97 ca gốc tập trung** (App, đăng ký, đăng nhập, tách dữ liệu học tập và ngôn ngữ) trên cả F1a và bản kiểm. Không đổi kỳ vọng hoặc cấu hình timeout của test gốc. Đây không phải full suite.
- Giữ lỗi nháp test: **build exit 1** do kiểu lựa chọn RTL; **4 ca nhắm riêng không đến bước thao tác** vì fixture dùng tiếng Anh trong khi truy vấn nhãn tiếng Việt. Chỉ sửa fixture và cách truy vấn test mới, giữ nguyên mã chạy, rồi chạy 15 ca. Xem [bằng chứng preflight](early-preflight.tsv).

- **Chromium thật với Auth/REST loopback giả lập:** đối chứng trang học bình thường khởi tạo đọc dữ liệu và kết nối Realtime; vào trang đặt lại trực tiếp trên cùng hồ sơ thì không có biểu mẫu đổi, không khởi tạo UI chơi, không đọc dữ liệu riêng và không thử Realtime. Hồ sơ khách khác gửi đúng một yêu cầu giả lập với đích cùng origin và PKCE S256; không gửi email, không trao đổi mã thật và không đổi mật khẩu. [Bằng chứng đã lọc](browser-entry-summary.json).
- **Khôi phục và kết thúc phiên là hai bước.** Khi bước kết thúc phiên thất bại hoặc chưa rõ, giao diện giữ trạng thái đã đổi mật khẩu và cho thử lại riêng bước kết thúc; không gọi đổi mật khẩu lần hai. Các ca lỗi và cờ xác nhận phản hồi là mô phỏng. Không dùng chúng để kết luận mọi thiết bị bị buộc đăng nhập lại.

## Dựng và đối chiếu bản test

Cây F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4` → patch WEB-K1 đã ghim → cây chạy `29b7207c1abb4fc0e5f5de3275ba73ae755785e2` → [patch WEB-K2 chỉ thêm test](web-k2-password-recovery-test-only.patch) → cây kiểm `edbfb9e89f5b099fafc04cfdfa1567fdb9a7f357`. Đã đối chiếu gói sớm trên GitHub và áp độc lập cả hai patch vào Git index sạch. [SHA-256](SHA256SUMS) · [Kết quả đối chiếu](check-test-apply.txt). App/CLI chỉ dùng cây chạy, không cần patch test.

[Ma trận REC-01–10 theo tầng kiểm thử](rec-matrix.tsv) · [Lệnh và kết quả](verification.txt) · [Các lượt chạy](runs.tsv) · [FAIL giữ lại](failures.tsv) · [Tệp hồi quy không đổi](regression-source-blobs.tsv).

## Phạm vi và bằng chứng còn thiếu

- [Phân công QA K](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/public-progress.md#qa-18-12-2026-k), [kế hoạch REC-01–10](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/r32/web/20261218T044707Z-web-qa-followup/auth/mailpit-recovery-plan.md). **72/100; Gate 01 BLOCKED; D1 0/2 ở mốc điều phối.**
- Sau khi đổi mật khẩu, chủ dự án yêu cầu đăng nhập lại ở mọi thiết bị, kể cả máy vừa đổi. Kết thúc phiên cục bộ hoặc chuyển UI về Đăng nhập không chứng minh phiên khác đã mất quyền. [Tài liệu Supabase về đăng xuất](https://supabase.com/docs/guides/auth/signout) phân biệt hủy khả năng làm mới phiên và JWT truy cập đã cấp có thể còn hợp lệ tới khi hết hạn. Chưa có thời hạn tồn dư được chủ dự án chấp nhận.
- WEB chỉ kiểm mã và dịch vụ giả. GoTrue, PostgREST, DB34, nhận email Mailpit, liên kết hết hạn tự nhiên hoặc đã dùng, thời hạn hiệu lực còn lại của phiên trên thiết bị khác và SMTP ngoài QA không được xác nhận bởi bằng chứng Web. Không suy rộng sang Socket.IO hay dịch vụ đích.
- Giữ các FAIL/NOT RUN, gồm [B3 gốc](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/r32/web/20261218T112159Z-web-qa-h/web-h1/failures.tsv) và W04-W01. Không sửa code, quyền hoặc migration trên nhánh sản phẩm, thay đổi Render, tạo DB35, mở PR, merge, deploy, truy cập production hoặc chuyển W05/W06/PR2/P04.
