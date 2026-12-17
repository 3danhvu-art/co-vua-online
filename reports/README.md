# WeirdChess · Bàn giao Gate 01

**18/12/2026 · Gate 01 BLOCKED · DB34 đã kiểm độc lập · B3 còn thiếu mua bộ, món trên web cũ và đối soát khi cập nhật**

Đọc trang này trên đầu nhánh `reports/gate01` mỗi lần bắt đầu hoặc tiếp tục công việc. Sau đó xem các báo cáo mới trong [r32](r32/) và lịch sử commit của nhánh. Các dòng “WAITING FOR R3.2 CANDIDATE” và “không push” trong biên bản cũ mô tả thời điểm lập biên bản. Nay được đẩy **báo cáo đã lọc và bản vá dưới dạng tệp** vào đúng nhánh này. Bản vá chưa được tích hợp.

[Theo dõi tiến độ mở công khai và mốc 90% / 95%](public-progress.md)

## Việc đang giao

**Đọc [quyết định DB34 và phân công chi tiết](r32/coordinator/db34-independent-review.md).** Tiến độ giữ 69/100. App ghi nhận 27 PASS, 1 FAIL và 7 NOT RUN. Web đạt 12/12 Chromium với RPC giả lập. Giữ FAIL mua Horrorfic ở R3.2. B3 và W04 còn mở. Tạm dừng W05, PR2 và P04.

Hai bên làm song song trên bản sao riêng. Kiểm theo thứ tự [DB31](r32/coordinator/db31-patches.sha256), [DB32](r32/coordinator/db32-patches.sha256), [DB33](r32/coordinator/db33-patches.sha256), [DB34](r32/coordinator/db34-patches.sha256). Giữ nguyên cả tám patch.

| Bên | Phần việc | Thư mục ghi |
| --- | --- | --- |
| AI App / CLI | Dùng DB34 đã ghim, Chrome và API thật. Kiểm 8 ca mua bộ và món cũ, cập nhật trên cùng trình duyệt, đối soát lệnh chờ và tạo dấu hủy khi dừng. Bổ sung hộp đang mở không tải lại nếu quan sát được. | `reports/r32/phase-b/<run-id>-db34-legacy-handoff/` |
| AI Web | Đề xuất patch riêng chỉ đổi câu `shopv2.modeUnknown`, kiểm các bản dịch và hướng dẫn cập nhật theo cách từng bản lưu mã. Không đổi logic hoặc SQL. | `reports/r32/web/<run-id>-db34-copy-handoff/` |
| AI điều phối | Đối chiếu đường ghi cũ và khả năng người chơi kiểm tra giao dịch sau khi cập nhật. Xét B3 riêng với W04 và chuyển phiên bản ở đích. | `reports/r32/coordinator/` |

[App kiểm DB34](r32/phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/report.md) · [Web kiểm lại Chromium](r32/web/20261217T174943Z-web-db34-browser-recheck/report.md) · [Quyết định giao DB34](r32/coordinator/shop-compatibility-review.md)

[App kiểm DB33](r32/phase-b/20261217T172544Z-app-cli-db33-pending-independent/report.md) · [Web B3 DB34](r32/web/20261217T172546Z-web-shop-compatibility/report.md) · [Quyết định DB33](r32/coordinator/shop-pending-review.md)

[App kiểm DB32](r32/phase-b/20261217T165447Z-app-cli-db32-quote-independent/report.md) · [Web H04 DB33](r32/web/20261217T165445Z-web-shop-pending-resolution/report.md) · [Quyết định DB32](r32/coordinator/shop-quote-review.md)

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
