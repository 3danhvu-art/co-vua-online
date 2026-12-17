# Gate 01 · Đối chiếu DB34 và phân công kiểm tương thích Shop · 18/12/2026

**B3 còn mở · 69/100 · Gate 01 BLOCKED.** Cả 10 tổ hợp cũ giữ nguyên ví, sổ và kho trên đường đã thử. Còn thiếu kiểm mua bộ và món bằng hai bản web cũ, cùng bằng chứng người chơi đang chờ có thể chuyển sang web hỗ trợ để đối soát. Giữ nguyên [cách tính](../../public-progress.md) và [tiêu chí lượt trước](shop-compatibility-review.md).

## Kết quả đã đối chiếu

Từ [869d3c8](https://github.com/3danhvu-art/co-vua-online/commit/869d3c83c0cfb312758e16c76207f03bddfa532f) đến [e03d3ce](https://github.com/3danhvu-art/co-vua-online/commit/e03d3ce66580206155f1d52415dd73186126080c) chỉ thêm 49 tệp trong hai thư mục báo cáo. Đã đối chiếu blob Git, SHA-256 [Web 31/31](../web/20261217T174943Z-web-db34-browser-recheck/SHA256SUMS), [App 16/16](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/SHA256SUMS) và [8/8 patch](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/provenance.json) với các manifest điều phối. Đã xem ảnh, ma trận, log, dữ liệu đã lọc và mã liên quan. Điều phối không chạy lại ứng dụng hoặc migration.

| Phạm vi | Kết luận |
| --- | --- |
| [App · Chrome, GoTrue, PostgREST và PostgreSQL thật](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/matrix.csv) | 27 PASS, 1 FAIL, 7 NOT RUN. Giữ [lượt đầu](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/chrome-db34-primary-B3-policy-cycle.json) và [lượt thử lại](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/chrome-db34-primary-B3-policy-cycle-retry.json) riêng khỏi [lượt ổn định có tải lại](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/chrome-db34-primary-B3-policy-cycle-stable.json). |
| [DB33 có dữ liệu → DB34](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/sql34-populated-upgrade.json) | Đối soát xong một yêu cầu đã ghi và trả nốt phản hồi trước khi nâng bản sao. Dữ liệu nghiệp vụ giữ nguyên. Phiên khác đọc được `paused(0) → quoted_only(1) → paused(2) → quoted_only(3)` sau commit. Chưa có bằng chứng hàng chờ môi trường đích đã hết. |
| Web hỗ trợ mua v2 | Khi dừng không cấp báo giá. Sau mở lại, báo giá cũ còn hạn bị từ chối do đổi phiên. Xác nhận mới mua hòm còn 55.000, món lẻ còn 56.000. [Bộ giảm từ 32.000 xuống 28.800](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/Q01-new-preview-blocked.png) bị khóa ở lần xác nhận cũ. Xác nhận mới chỉ trừ một lần, còn 31.200 và cấp 5 món. |
| [Phản hồi bị giữ](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/chrome-db34-inflight.json) | Phiên khác đọc ví và sổ ở 5.599 ms, thấy trạng thái dừng ở 9.427 ms, Chrome mất phản hồi ở 9.536 ms. Đã ghi trước khi dừng. [Biên nhận bộ](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/DB34-paused-recovered-bundle.png) đúng 32.000, 6 món, còn 28.000. Cả v1 và v2 trả đúng kết quả đã ghi hoặc đã hủy. Dấu hủy có sẵn từ trước khi dừng. |
| [Đổi frontend và quay lui](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/versions-aggregate.json) | Giữ DB34, web DB33 hiển thị được biên nhận đã ghi từ web DB34. #112 thiếu bảng phục hồi. Ở chiều ghép [web DB34 với DB33](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/chrome-db34-on33.json), thiếu RPC hiện [cần cập nhật](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/B3-DB34-needs-update-vi.png), khác [lỗi mạng](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/B3-DB34-network-unverified-en.png). |
| [Web · Chromium với RPC giả lập](../web/20261217T174943Z-web-db34-browser-recheck/browser/matrix.tsv) | [12/12, mã thoát 0](../web/20261217T174943Z-web-db34-browser-recheck/browser/browser.tap) sau khi sửa bộ kiểm. Có 7 lần xin báo giá, 4 lần gọi v2, 9 lần đọc biên nhận, 3 lần chủ động kết thúc chờ, 0 lần ghi qua RPC cũ. Giữ [11/12 lần đầu đợt này](../web/20261217T174943Z-web-db34-browser-recheck/browser/first-recheck.tap) và hai lần lỗi trước. [Đối chứng hợp đồng](../web/20261217T174943Z-web-db34-browser-recheck/contract/rpc-fidelity-report.md) đạt 10/10. Tách riêng bộ Sakura 5 món giả lập với bộ Minimalist 6 món của App. |

### Phạm vi 10 tổ hợp

[Ma trận phiên bản](../web/20261217T172546Z-web-shop-compatibility/browser/b3-version-matrix.tsv) và [chi tiết Chrome](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/versions-aggregate.json) cho thấy 5 bản web × 2 chế độ, mỗi ca còn 60.000 Wpoint.

- R3.2 gọi `buy_skin` và nhận `500/P0002` cả hai chế độ. Giữ FAIL khả năng mua Horrorfic. Giá 40.000 theo [báo cáo App](../phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/report.md), hai dòng JSON không lưu giá. [Migration Shop V2](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/supabase/migrations/20261217000000_shop_v2_bundles_singles.sql#L613-L622) đã ngừng bán qua RPC này. Không bật lại.
- #112 gọi `open_chest` và báo lỗi chung. DB31 gọi `open_chest_with_receipt` rồi vẫn chờ. Cả hai còn đường mua bộ và món không có mã yêu cầu. [SQL DB34](../web/20261217T172546Z-web-shop-compatibility/sql/db34-shop-admission-sql.patch) chặn hai đường này, chưa có đủ kiểm qua Chrome.
- DB32 và DB33 khi dừng chỉ gọi xin báo giá. Khi mở, checkout v1 nhận `shop_update_required` nhưng giao diện vẫn chờ. Tab DB33 có sẵn báo giá bị từ chối sau khi dừng. Chưa chứng minh việc khôi phục khi cập nhật chính tab đang chờ.

### Cách tính B3

Xét **B3 +1 lên 70/100** khi hai nhóm ưu tiên 1 và 2 của App bên dưới xác minh đường cũ dừng an toàn và người chơi chuyển qua bản hỗ trợ để đối soát được theo khả năng lưu mã. Dùng lại bằng chứng v2 và quay lui ở trên. Ghi rõ ngoại lệ của client đã phát hành. Không yêu cầu biến lỗi mua R3.2 cũ thành PASS. Nếu mất dấu yêu cầu, sai chủ hoặc không có đường đối soát thì giữ B3 mở.

Trong 7 NOT RUN, giao App bổ sung đường ghi cũ, tạo dấu hủy khi dừng và thử hộp đang mở. Giữ riêng 4 giới hạn còn lại. Không ép chuyển schema trong lúc DB33 đang bận. Hàng chờ môi trường đích chưa được phép kiểm. [Lượt SQL Web](../web/20261217T172546Z-web-shop-compatibility/sql/db34-native.tap) đã quan sát lệnh dừng chờ giao dịch trên DB34, App chưa quan sát chồng thời gian qua gateway. Worker ranked và deadlock `40P01` thuộc W04. Dừng mua Shop và dừng nhận ván là hai việc riêng.

## Phân công song song

Đọc [quy tắc công bố](../../README.md) và [cây đầu vào](shop-compatibility-review.md). Kiểm lần lượt [DB31](db31-patches.sha256), [DB32](db32-patches.sha256), [DB33](db33-patches.sha256), [DB34](db34-patches.sha256). Giữ nguyên 8 patch, SQL `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, web toàn repo `9488e6029a32b4801474292bf529146c6e0e7b11`. Chỉ dùng dữ liệu giả, loopback và bản sao cô lập. Hai bên có thể bắt đầu ngay.

### AI App / CLI · Kiểm bổ sung trên DB34 đã ghim

Windows Docker, Chrome, GoTrue và PostgREST thật. Không áp đề xuất câu chữ của Web. Không cần chạy lại trọn bộ 10 tổ hợp.

1. **Bộ và món cũ.** #112 gốc và web DB31 × `buy_bundle` và `buy_shop_item` × `paused` và `quoted_only` thành 8 ca. Mỗi ca dùng tài khoản đủ tiền, chưa sở hữu món. Ghi thao tác, nút, RPC thực gửi, phản hồi, ví, ledger, kho trước và sau. Nếu UI chặn trước khi gửi, tách kết quả UI khỏi kiểm API độc lập. Đối chiếu không ghi mới và không chuyển sang đường mua khác.
2. **Cập nhật cùng phiên.** Giữ cùng origin, hồ sơ Chrome và tài khoản, đổi bản web phục vụ rồi tải lại. Không xóa hoặc tự thêm mã vào bộ nhớ trình duyệt. Thử hòm chờ DB31, lệnh v1 bị từ chối trên DB32 và DB33 rồi chuyển sang web DB34. Đối chiếu cùng chủ và mã, tải lại chỉ đọc. Với yêu cầu chưa ghi, xác nhận **Kết thúc chờ** khi đang `paused`, kiểm dấu hủy mới ở phiên khác, tải lại và kiểm lệnh đến muộn cùng mã sau mở lại không ghi tiền. Với một giao dịch có biên nhận đã ghi trước đó, kiểm chỉ khôi phục đúng kết quả, giữ số dư hiện tại. Với R3.2 và #112, ghi cách người chơi cập nhật, xem ví, sổ và kho. Nếu bản cũ không lưu mã, không suy diễn biên nhận hoặc hủy theo UUID. Tách giới hạn cũ khỏi kết quả sau cập nhật.
3. **Bổ sung nếu chạy được.** Giữ hộp báo giá mở trên web DB34, chuyển dừng rồi mở, không tải lại. Đợi phiên khác xác nhận từng trạng thái và quan sát lần đọc chế độ khi tab nhận lại focus hoặc hiện lại. Ghi revision, trạng thái nút và số lần mua. Báo giá cũ không được ghi, mua mới phải có xác nhận riêng. Ghi NOT RUN nếu thiếu quan sát, không suy từ thời gian chờ.

Đăng tại `reports/r32/phase-b/<run-id>-db34-legacy-handoff/`. Nếu phát hiện sai chủ, trừ ngoài xác nhận, ghi sau hủy hay ghi trùng, dừng ca liên quan và lưu bằng chứng đã lọc.

### AI Web · Câu thông báo và hướng dẫn cập nhật

1. [Bốn ca Việt/Anh](../web/20261217T174943Z-web-db34-browser-recheck/copy/copy-review-results.tsv) cho thấy nút mua bị khóa nhưng chủ tài khoản vẫn có thể xác nhận kết thúc chờ và tạo dấu hủy. Chuẩn bị **một patch đề xuất riêng chỉ đổi nội dung** `shopv2.modeUnknown` trên cây web DB34. Dùng [nghĩa đã đề xuất](../web/20261217T174943Z-web-db34-browser-recheck/copy/copy-review.md) “Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.” và “Purchase mode could not be verified. New purchases are unavailable for now.” Đồng bộ 5 tệp định nghĩa khóa này gồm vi, en-US, de, zh-CN, zh-TW. Kiểm ngôn ngữ dùng bản dịch dự phòng. Giữ nguyên thông báo cần cập nhật, tạm dừng, nút xác nhận, logic, SQL và test gốc.
2. Kiểm diff giới hạn đúng khóa, SHA-256, cây trước/sau, build và kiểm giao diện tập trung. Phân biệt thiếu RPC với lỗi mạng, đóng hộp với xác nhận kết thúc chờ, không tự mua. Giữ mọi lỗi test gốc, để bộ kiểm bổ sung ngoài patch. Đánh dấu rõ kết quả giả lập. App vẫn dùng bản chưa đổi chữ.
3. Viết ngắn cách chuyển khỏi tab R3.2, #112 hoặc DB31–33 đang chờ. Đối chiếu mã nào từng bản thực sự lưu qua tải lại, cách xem sổ khi thiếu mã và cách cập nhật mà không mua lại. [#112](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/shop/shopV2.ts) có tạo UUID cho hòm, tách khỏi hai RPC mua bộ và món không nhận UUID. Không hứa khôi phục chính xác vật phẩm chỉ từ số tiền. Ghi riêng nếu giao diện cũ không thể hiển thị hướng dẫn.

Đăng tại `reports/r32/web/<run-id>-db34-copy-handoff/`. Không gộp patch vào tám đầu vào. Không tạo DB35.

**Giới hạn chung.** Chỉ ghi báo cáo, bằng chứng đã lọc và patch đề xuất dạng tệp trong thư mục riêng trên `reports/gate01`. Ghi rõ SHA đã đọc, PASS/FAIL/NOT RUN và cách tái lập, kiểm lại từ GitHub. Giữ R3.2 và nhánh sản phẩm nguyên trạng. Không mở PR, merge, deploy, đổi Render, chạm production hoặc chạy migration ngoài DB thử riêng. W05, PR2 và P04 tiếp tục dừng. SEC-020 chờ quyết định riêng.
