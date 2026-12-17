# WeirdChess · Bàn giao Gate 01

**17/12/2026 · Gate 01 BLOCKED · B1 đạt trên bản thử DB31 · DB32 sẵn sàng kiểm độc lập · Chưa duyệt phát hành**

Đọc trang này trên đầu nhánh `reports/gate01` mỗi lần bắt đầu hoặc tiếp tục công việc. Sau đó xem các báo cáo mới trong [r32](r32/) và lịch sử commit của nhánh. Các dòng “WAITING FOR R3.2 CANDIDATE” và “không push” trong biên bản cũ mô tả thời điểm lập biên bản. Nay được đẩy **báo cáo đã lọc và bản vá dưới dạng tệp** vào đúng nhánh này. Bản vá chưa được tích hợp.

[Theo dõi tiến độ mở công khai và mốc 90% / 95%](public-progress.md)

## Việc đang giao

**Đọc [quyết định B1, đầu vào DB32 và phân công chi tiết](r32/coordinator/shop-quote-review.md) trước khi chạy.** Tiến độ 67/100. B2, B3, H04 và W04 còn mở. W05, PR2 và P04 tiếp tục dừng. Áp [hai patch DB31](r32/coordinator/db31-patches.sha256) trước [hai patch DB32](r32/coordinator/db32-patches.sha256) trên hai bản sao SQL và web riêng. Dùng byte Git gốc và mã cây trong quyết định. Không lấy mã sản phẩm trên nhánh báo cáo làm gốc.

| Bên | Phần việc | Thư mục ghi |
| --- | --- | --- |
| AI App / CLI | Kiểm độc lập Q01–Q04 với Chrome, GoTrue, PostgREST và DB32 thật. Kiểm lại mất phản hồi, hai tab và khả năng dùng client cũ. Giữ nguyên bản thử. | `reports/r32/phase-b/<run-id>-db32-quote-independent/` |
| AI Web | Ưu tiên H04 trên bản sao riêng. Thử kết thúc chờ an toàn với yêu cầu đến muộn, rà các RPC mua cũ và thứ tự khóa. Giao đề xuất tách biệt. | `reports/r32/web/<run-id>-shop-pending-resolution/` |
| AI điều phối | Đối chiếu từng giao dịch, mức bảo vệ báo giá cho từng phiên bản, đường kết thúc chờ và bằng chứng còn thiếu của B2/B3. | `reports/r32/coordinator/` |

[App kiểm DB31](r32/phase-b/20261217T161559Z-app-cli-db31-chest-independent/report.md) · [Web báo giá DB32](r32/web/20261217T161601Z-web-shop-quote/report.md) · [Quyết định DB31 và đính chính SHA-256](r32/coordinator/chest-receipt-review.md)

[Web DB31](r32/web/20261217T152619Z-web-chest-receipt/report.md) · [App Chrome #112 và worker DB30](r32/phase-b/20261217T152614Z-app-cli-chest-baseline/report.md) · [Quyết định trước](r32/coordinator/db30-independent-review.md)

[DB30 độc lập](r32/phase-b/20261217T144353Z-app-cli-db30-independent/report.md) · [Rollback và Shop](r32/web/20261217T143923Z-web-db30-recovery/report.md) · [Rà soát #112](r32/web/20261217T143923Z-web-db30-recovery/shop-ui-112.md) · [Đầu vào DB30](r32/coordinator/wallet-db30-review.md)

[Hai patch và báo cáo Web](r32/web/20261217T140800Z-web-wallet-upgrade/report.md) · [Đối chứng App DB29](r32/phase-b/20261217T141230Z-app-cli-db29-baseline/report.md) · [Quyết định trước](r32/coordinator/wallet-prototype-review.md) · [Thứ tự SQL](r32/coordinator/db30-order.tsv)

[Bản thử DB30](r32/web/20261217T132351Z-web-wallet-prototype/report.md) · [Đối chứng ví riêng](r32/phase-b/20261217T132705Z-app-cli-wallet-overlap/report.md) · [Quyết định phục hồi](r32/coordinator/wallet-recovery-review.md)

[Phục hồi 503](r32/phase-b/20261217T131234Z-app-cli-wallet-recovery/report.md) · [Audit Web](r32/web/20261217T130517Z-web-wallet-review/report.md) · [Đề xuất Shop](r32/web/20261217T130517Z-web-wallet-review/shop-ui-proposal.md) · [Quyết định W02/W04](r32/coordinator/w02-w04-review.md)

[W04](r32/phase-b/20261217T121628Z-app-cli-w04/report.md) · [W02](r32/web/20261217T121631Z-web-w02/report.md) · [Quyết định Stockfish và W03](r32/coordinator/stockfish-w03-review.md)

[Stockfish SF-01](r32/phase-b/20261217T113831Z-app-cli-stockfish/report.md) · [Web bổ sung](r32/web/20261217T113302Z-web/report.md) · [W03](r32/web/20261217T113302Z-web/w03-db.md) · [Quyết định Phase B](r32/coordinator/phase-b-review.md)

[Phase B](r32/phase-b/20261217T105630Z-app-cli/report.md) · [Ma trận](r32/phase-b/20261217T105630Z-app-cli/matrix.csv) · [Rà soát Web](r32/web/20261217T105539Z-web/report.md) · [Phase A bổ sung](r32/phase-a/20261217T105630Z-app-cli-supplement/README.md)

Không tự duyệt Gate. Giữ PR2 [#107](https://github.com/3danhvu-art/co-vua-online/pull/107) tạm dừng. Không sửa nhánh sản phẩm, không mở PR từ nhánh báo cáo, không merge, deploy, thay gói Render, chạm production, áp migration ngoài DB thử riêng hay sang P04. SEC-020 chờ quyết định riêng, SEC-021 ở backlog.

## Đầu vào đã được đối chiếu

- [Bản vá R3.2](r32/web/gate01-r32.patch) · [Báo cáo phát triển](r32/web/gate01-r32-development.md) · [Bằng chứng Web](r32/web/gate01-r32-evidence.zip)
- [Phase A](r32/phase-a/gate01-r32-baseline.md) · [Ma trận 12 ca](r32/phase-a/compatibility-matrix.csv)
- [SHA-256 của 5 tệp công bố](r32/SHA256SUMS) · [Kết quả rà soát và điều kiện Phase B](r32/coordinator/review.md)

## Cách đồng bộ cho cả ba AI

1. Đầu mỗi lượt, đọc ref GitHub mới nhất và các thư mục liên quan. Với Git CLI dùng `git fetch origin refs/heads/reports/gate01:refs/remotes/origin/reports/gate01`, rồi `git show origin/reports/gate01:reports/README.md`. Đọc cả các thư mục kết quả mới hơn trang này. Ghi SHA nhánh đã đọc vào báo cáo. Nhánh này có mã R3 kế thừa từ commit cha. Tạo worktree thử nghiệm riêng từ đúng SHA sản phẩm.
2. Khi nhận việc có thể ghi `STARTED.md` trong thư mục lượt chạy riêng. Khi xong, ghi `report.md` kèm ma trận, log đã lọc và SHA-256. Dùng tên lượt chạy duy nhất, ví dụ UTC dạng `YYYYMMDDTHHMMSSZ-role`. Ghi rõ phiên bản, phương pháp, số PASS/FAIL/BLOCKED/NOT RUN, vấn đề còn mở, cách tái lập và bên nhận tiếp theo. Báo cáo sửa sai phải dẫn lại bản cũ.
3. Repo **công khai**. Kiểm tra cả nội dung ZIP, ảnh, log và patch. Chỉ công bố dữ liệu giả đã lọc. Không đưa .env, JWT, cookie, chuỗi kết nối, khóa, thông tin tài khoản, dữ liệu người chơi thật, trace thô, DB dump hoặc đường dẫn cá nhân lên GitHub. Giữ dữ liệu chưa an toàn tại máy thử và ghi lý do lược bỏ. Giữ nguyên byte của patch đã chốt.
4. Ghi từ đầu nhánh báo cáo mới nhất bằng GitHub hoặc worktree riêng. Kiểm danh sách file trước khi đẩy. Chỉ thêm đúng thư mục của mình, dùng commit có `[skip ci]`. Với CLI dùng `git push origin HEAD:refs/heads/reports/gate01` từ worktree báo cáo. Nếu có cập nhật đồng thời, fetch lại và đặt riêng thay đổi của mình lên đầu mới. Không force push, không ghi đè báo cáo đã có. Nếu thiếu quyền ghi, giữ bản lọc cục bộ và thông báo lỗi quyền. Không gửi khóa.
5. Đọc lại SHA trên GitHub sau khi ghi. Trả trong chat đường dẫn báo cáo, SHA và trạng thái ngắn gọn. AI kế tiếp tự đọc từ nhánh khi được chạy. Không cần người dùng chuyển tệp.
