# WeirdChess · Kết luận điều phối QA R

**19/12/2026 (UTC+7) · Gate 01 BLOCKED · 72/100 · Chưa duyệt merge hoặc triển khai**

| Phần kiểm | Kết luận | Việc tiếp theo |
| --- | --- | --- |
| F1/F1a, F kèm cảnh báo và đề xuất lưu của R (RP) | **BLOCKED** | Sửa báo đã lưu sai khi hai lệnh hoàn tất ngược thứ tự. Xử lý giới hạn 1.000 ID và điều kiện chặn ghi cũ tại dịch vụ. |
| SLIDE bước 1 | **Loại khỏi đề xuất phát hành** | Vẫn khởi động lại hoạt ảnh khi xoay giữa nước. Chỉ giữ làm đối chứng. |
| SLIDE cả hai bước (SS) | **Đủ trình xét riêng về hành vi desktop** | Trước khi xét lên web chung, kiểm độc lập thao tác qua Nhật ký ở 375 px. Cả hai bố cục dùng chung mã. |
| FLIP | Tách riêng theo [QA Q](qa-q-release-decision.md) | Chưa có thay đổi trên main. Không ghép vào SS. |

[Phiếu R](qa-r-main-handoff.md) · [Web 1b65120](https://github.com/3danhvu-art/co-vua-online/blob/1b65120c7bb90fcad2b5c9d9fc72a099a0bd3c05/reports/r32/web/20261219T084649Z-web-qa-r/report.md) · [App/CLI 767a815](https://github.com/3danhvu-art/co-vua-online/blob/767a815bd81b48c849e0e28c70ca0da8ab999b94/reports/r32/phase-b/20261219T084655Z-app-cli-qa-r/report.md) · [Phân công tiếp theo](qa-s-main-handoff.md)

## Đã kiểm gì

- [main](https://github.com/3danhvu-art/co-vua-online/commit/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d) ở `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`. Từ `c1cde8ffbceb7175078ef0082c30ce820cb9bd46` đến `767a815bd81b48c849e0e28c70ca0da8ab999b94` có đúng hai commit báo cáo. Đã kiểm 39 tệp, gồm 24/24 SHA-256 của Web, 13/13 của App và hai danh sách checksum. [Biên bản dọn QA](https://github.com/3danhvu-art/co-vua-online/blob/767a815bd81b48c849e0e28c70ca0da8ab999b94/reports/r32/phase-b/20261219T084655Z-app-cli-qa-r/cleanup.json) của App ghi nhận không còn container, mạng và listener QA.
- Dựng lại [9 bước của R](qa-r-inputs.tsv) trong chỉ mục Git riêng. Cả hai báo cáo khớp Git blob, SHA-256 và mã cây từng bước. Áp thêm [đề xuất lưu R](https://github.com/3danhvu-art/co-vua-online/blob/1b65120c7bb90fcad2b5c9d9fc72a099a0bd3c05/reports/r32/web/20261219T084649Z-web-qa-r/learning-save-state-proposal.patch) trên F kèm cảnh báo, ra cây `4adaf39ad2b54f58a6305fa570eee49dabcfd360`. SS giữ cây `f28455a4eddc4bcd9808c8177f3fe1d60ff0d6d7`.
- Điều phối chạy cục bộ Node 22.24.0, cùng lockfile, `npm run build -w web` và `npm test -w web -- --maxWorkers=2`. **SS build đạt, 1.091/1.091 trong 113 tệp. RP build đạt, 1.112/1.114 trong 117 tệp.** Hai ca thất bại nêu dưới đây. Các phép thử điều phối bổ sung được tính riêng. Số liệu trình duyệt và DB34 lấy từ bằng chứng hai nhóm. Điều phối không chạy lại Chrome, Docker hoặc production.

## F · Hai ca mới có thể báo đồng bộ sai

Điều phối dùng hook lưu, mã hợp nhất và bộ chuyển đổi dữ liệu của RP trong JSDOM, thay dịch vụ bằng đối tượng giả, không gọi mạng. Chạy 3 lượt, mỗi lượt **5/7 đạt**, cùng hai ca lỗi. Hai ca không có trong 1.114 test gốc.

| Dữ liệu giả | Quan sát | Phán quyết |
| --- | --- | --- |
| Cùng chủ, hai lần lưu lần lượt chứa 1 rồi 2 bài | Hoàn tất đúng thứ tự, hàng cuối và máy đều có 2 bài, trạng thái `saved` | Đối chứng đạt |
| Giữ lần thứ nhất **trước khi ghi** để lần thứ hai ghi trước | Thứ tự ghi 2 rồi 1. Hàng giả lập cuối chỉ còn 1 bài. Giao diện vẫn ở `saved` với 2 bài trên máy. | **FAIL ưu tiên cao**. Khác với giữ phản hồi sau khi đã ghi. |
| 999 hoặc 1.000 ID cục bộ, hoặc 999 từ máy chủ và 1 mới | Bản gửi chứa đủ ID, trạng thái `saved` | 3 đối chứng đạt |
| 1.001 ID chỉ có trên máy | 0 lần ghi, trạng thái `unknown` | Đạt riêng điều kiện không báo lưu thành công. Chưa có cách xử lý rõ ràng cho người dùng. |
| 1.000 ID máy chủ và 1 ID mới trên máy | Sau hợp nhất, máy có 1.001. Bản gửi có 1.000, thiếu 1 ID cũ từ máy chủ. Sau phản hồi giả lập thành công, trạng thái vẫn là `saved`. | **FAIL về mức độ xác nhận** |

Lỗi thứ nhất xuất hiện dù chỉ dùng hai ID. Bỏ qua callback cũ ở giao diện chưa ngăn được việc ghi đè theo thứ tự đến dịch vụ. Cần xử lý cả thứ tự ghi và xác nhận đúng phiên bản dữ liệu.

Giới hạn 1.000 ID trong mỗi danh sách là hành vi có chủ đích của [bộ chuyển đổi](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/lib/progressSync.ts#L22-L47), [kiểm thử cũ](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/lib/progressSync.test.ts#L55-L64) và [migration](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/supabase/migrations/20261211000000_harden_learning_progress.sql#L1-L25). Rủi ro là báo đã đồng bộ toàn bộ khi chỉ xác nhận một phần. Danh mục mặc định trên nền này có [26 câu đố](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/puzzles/data.ts) và [18 bài học](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/courses/data.ts). Đây là ca biên tổng hợp. Chưa có bằng chứng người chơi thật mất dữ liệu.

**Tái lập.** Lấy nguyên byte [7 ca điều phối](qa-r-save-probe.tsx.txt), SHA-256 `716485ca86d5dea7932846a487d08218fc9f5bbf6d07b2942af801b66cfdbf46`. Sau khi xác minh cây RP, chép vào bản tạm tại `web/src/lib/r-probe.test.tsx`. Chạy `npm test -w web -- --maxWorkers=1 --silent=false --reporter=verbose src/lib/r-probe.test.tsx`. Giữ kết quả gốc, bỏ tệp tạm trước khi chạy toàn bộ. Phép thử mô phỏng một dịch vụ ghi đè theo lần hoàn tất. Việc xác minh với DB34 là phần riêng.

## F · Phân định bằng chứng và quy tắc giao diện

- Đếm lại [16 chuỗi Web](https://github.com/3danhvu-art/co-vua-online/blob/1b65120c7bb90fcad2b5c9d9fc72a099a0bd3c05/reports/r32/web/20261219T084649Z-web-qa-r/evidence/source-events.json). Trên 8 ca F có 7 POST từ tab F sửa bài và 2 từ tab gốc. Trên 8 ca RP có 0 từ tab RP và 2 từ tab gốc. Tất cả yêu cầu bất thường đều bị bộ kiểm chặn, 0 chuyển tiếp. Chỉ tab sửa bài được đặt offline. Chưa xác định được nguồn yêu cầu ở Q từ các lượt khác. App R chưa dựng RP và chưa chạy lại kịch bản hỗn hợp có chỉnh sửa theo cách này.
- [App R](https://github.com/3danhvu-art/co-vua-online/blob/767a815bd81b48c849e0e28c70ca0da8ab999b94/reports/r32/phase-b/20261219T084655Z-app-cli-qa-r/learning-db.tsv) có 32 PASS, 3 FAIL, 3 BLOCKED và 3 NOT RUN. Có lưu đúng chủ trên F. Chưa xác nhận phản hồi sau đổi A sang B, cách dịch vụ khóa ghi cũ hay quay lui giữ tiến độ. Khi hết chỗ lưu, cảnh báo ở tổng quan chưa bảo vệ phần sửa trong RAM sau tải lại. [Catalog DB34](https://github.com/3danhvu-art/co-vua-online/blob/767a815bd81b48c849e0e28c70ca0da8ab999b94/reports/r32/phase-b/20261219T084655Z-app-cli-qa-r/db-contract.json) cho thấy quyền theo chủ hàng. Chưa có bằng chứng nó loại được phiên bản cũ.
- **Quy tắc cho QA S.** Mới mở màn hình, chưa có bằng chứng thì hiển thị chưa kiểm chứng. Chỉ báo đồng bộ khi dữ liệu hiện tại của đúng chủ và dự án được xác nhận đầy đủ. Tách dữ liệu đọc lại khớp với biên nhận ghi, trạng thái máy và máy chủ, đang chờ, đang gửi, chưa rõ và chỉ trong RAM.
- Hai lỗi trong `web/src/lib/learningSyncComponents.test.tsx` ở dòng 55 và 73 đều đòi “Đã đồng bộ ✓” ngay khi mở. Trên bản sao chẩn đoán, chỉ đổi hai kỳ vọng ban đầu sang “Chưa kiểm chứng bản lưu trên máy chủ.” thì 3/3 ca trong tệp đạt. **Chấp thuận cập nhật kỳ vọng trong bản vá kiểm thử đề xuất**, giữ đối chứng trước và sau xác nhận. Chưa thay tệp sản phẩm, chưa chuyển kết quả toàn bộ RP thành PASS.

## SS · Desktop có bằng chứng độc lập, màn hình hẹp còn một khoảng trống

- [Nhật ký Web](https://github.com/3danhvu-art/co-vua-online/blob/1b65120c7bb90fcad2b5c9d9fc72a099a0bd3c05/reports/r32/web/20261219T084649Z-web-qa-r/evidence/motion-events.json) ở 1280 và 375 px ghi SLIDE bước 1 có 4 lần khởi động cho 3 nước. SS có đúng 3/3 khi bấm ở +9,7 và +61,9 ms. [App Windows 1280](https://github.com/3danhvu-art/co-vua-online/blob/767a815bd81b48c849e0e28c70ca0da8ab999b94/reports/r32/phase-b/20261219T084655Z-app-cli-qa-r/motion-evidence.json) ghi SLIDE bắt đầu lại ở cùng quân sau click +11,7 ms. SS nhận click +14,1 ms, hủy ở +43,5 ms, không bắt đầu lại và chỉ lưu một nước. Giữ lượt FAIL đo hướng sớm tách khỏi lượt đạt sau khi ổn định.
- [Spec gốc](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/e2e/weird-motion.spec.ts) bấm thẳng Đi lại sau tải lại. Ở 375 px, [cụm thao tác](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/ui/weird-play.tsx#L382-L409) nằm trong mục Các nước đã đi · Nhật ký trận. [Web](https://github.com/3danhvu-art/co-vua-online/blob/1b65120c7bb90fcad2b5c9d9fc72a099a0bd3c05/reports/r32/web/20261219T084649Z-web-qa-r/motion.tsv) giữ FAIL nguyên bản, ca mở đúng mục rồi Đi lại đạt. [App](https://github.com/3danhvu-art/co-vua-online/blob/767a815bd81b48c849e0e28c70ca0da8ab999b94/reports/r32/phase-b/20261219T084655Z-app-cli-qa-r/motion.tsv) chưa kiểm xoay và hoàn tác ở chiều rộng đó. Chưa đủ cơ sở kết luận nút hỏng hoặc mobile đã đạt ở cả hai bên. Không có bằng chứng FPS vật lý.
- SS đổi `web/src/ui/board.tsx` và thêm một tệp kiểm thử, không có cơ chế tách triển khai desktop. Vì [workflow Web](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/.github/workflows/deploy-web.yml) chạy khi thay đổi Web được gộp vào main, giữ yêu cầu duyệt trước merge. Chưa mở PR sản phẩm.

D1 0/2, REC-09 FAIL, APP-N2 thật BLOCKED và W04-W01 còn mở. Không mở W05/W06, PR2 #107, P04 hoặc thử Cloud. Điểm giữ nguyên.
