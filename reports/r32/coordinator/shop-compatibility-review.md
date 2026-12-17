# Gate 01 · Nghiệm thu H04 trên DB33 và bàn giao DB34 · 18/12/2026

**H04 đạt trên cặp web DB33 và DB33 trong phạm vi đã kiểm. B3 còn mở. Gate 01 BLOCKED.** [Tiến độ công khai](../../public-progress.md) giữ 69/100. B1 và B2 đã được tính. Bằng chứng mới củng cố hai mục đó. Chưa có kiểm độc lập tương thích B3 trên DB34. Chỉ giao kiểm thử cô lập.

## Đối chiếu DB33

[App fed329c](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/report.md) khớp 19/19 checksum, [6 patch đầu vào](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/provenance.json) khớp các manifest điều phối. [Ma trận cuối](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/matrix.csv) có 26 PASS, 0 FAIL và 6 NOT RUN. Điều phối đã đối chiếu cây mã, ảnh Chrome, các lần gọi API, số dư và số món theo JSON đã lọc. Các lỗi của lượt đầu vẫn giữ trong hồ sơ.

| Thứ tự | Quan sát trên Chrome, GoTrue, PostgREST và PostgreSQL thật |
| --- | --- |
| [Kết thúc chờ trước](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-cancel.json) | Hòm và bộ đến muộn cùng chủ và mã đều nhận `cancelled`. Ví 60.000, không trừ, hoàn hay cấp món. Hai ca mất phản hồi từ chối giữ nguyên ví thử 1 Wpoint. |
| [Ghi tiền trước](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-commit-retry.json) | Sau [xác nhận kết thúc chờ](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/H04-committed-confirm.png), DB trả biên nhận đã ghi, không thêm dấu hủy. [Hòm trùng](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/H04-committed-duplicate-receipt.png) còn 56.750 sau trừ 5.000 và hoàn 1.750. Hòm mới còn 55.000 với một khung. Bộ 6 món còn 28.000 sau trừ 32.000. |
| Mất phản hồi kết thúc chờ | Tải lại chỉ đọc, khôi phục [dấu hủy](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/H04-cancel-visible.png) hoặc biên nhận gốc. [Người chơi xác nhận lại cùng mã](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-commit-supplement.json) không phát sinh giao dịch mới. |
| [Nâng DB32 → DB33 và khởi động lại](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/sql33-upgrade-restart.json) | 6/6 kiểm tra đạt. Hai biên nhận và một dấu hủy còn nguyên sau khi khởi động lại có kiểm soát PostgreSQL, GoTrue và PostgREST. |
| H05 và Q04 | Đổi A → B → A cùng hồ sơ Chrome đạt, quay lại A chỉ đọc. Tab thứ hai đã khóa nút trước khi bấm. Chỉ một lệnh mua đến server. Không suy ra hai lệnh đã tranh chấp. |
| [Web DB33 ghép DB32](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-on32.json) | Thiếu `resolve_shop_pending`, trả 404/PGRST202, vẫn chờ cùng mã. Không trừ tiền hoặc chuyển sang đường mua cũ. Tổ hợp này chưa hỗ trợ kết thúc chờ. |

**Hồi quy B2 đạt 8 tình huống riêng biệt.** [Lượt đầu 6/8](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-Q01-drop.json) và [lượt bổ sung 2/2](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-Q03-refund.json) sau khi đợi giao diện cập nhật. [32.000 ban đầu](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/Q01-initial.png) → [28.800, nút mua khóa](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/Q01-new-preview-blocked.png). Đóng hộp, kết thúc chờ và xác nhận mua lại mới trừ 28.800 một lần, cấp 5 món, còn 31.200. Tăng giá còn 27.200, đổi quà cùng giá còn 28.000. Tách hết hạn tự nhiên do Chrome chặn trước khi gửi và hết hạn rút ngắn do DB từ chối. Chưa quan sát khoản hoàn 1.749 thực trả vì lượt mới nhận món.

Giữ [lỗi lượt hủy đầu](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-cancel-initial.json) và [lỗi lượt ghi đầu](../phase-b/20261217T172544Z-app-cli-db33-pending-independent/chrome-db33-commit.json), gồm cấu hình gateway QA thiếu RPC và một lỗi chạy hai tab chưa định vị. Sáu ca chưa chạy gồm hai lệnh mua cùng được gửi, hết hạn trong lúc chờ khóa, DB33 thiếu ví, kiểm chéo chủ qua API, sự cố dừng đột ngột và phục hồi từ `40P01`. W04-W01 vẫn FAIL lịch sử.

## DB34 được giao kiểm độc lập

[Web 8744218](https://github.com/3danhvu-art/co-vua-online/tree/87442181fe231352d5061db53227f0dc83e8a045/reports/r32/web/20261217T172546Z-web-shop-compatibility) khớp 40/40 checksum. Theo [gốc DB33](shop-pending-review.md), giữ hai bản sao riêng cho SQL và web #112. Từ gốc nhánh báo cáo, kiểm theo thứ tự [DB31](db31-patches.sha256), [DB32](db32-patches.sha256), [DB33](db33-patches.sha256), [DB34](db34-patches.sha256) bằng `sha256sum -c` với từng đường dẫn manifest. Dùng byte Git gốc. Giữ nguyên cả tám patch.

| Cây Git | DB33 đầu vào | DB34 sau khi áp patch |
| --- | --- | --- |
| [SQL](../web/20261217T172546Z-web-shop-compatibility/sql/db34-shop-admission-sql.patch), gốc chỉ có `supabase/` | `218ef2242474880f7d103273df74ffc765018d69` | `80a38eae8251ca3435fd6af0d0e383e0adc9836c` |
| [Web](../web/20261217T172546Z-web-shop-compatibility/web/shop-b3-web.patch), toàn repo | `8662ad67e54cbf1b47d6d451021e391722724014` | `9488e6029a32b4801474292bf529146c6e0e7b11` |
| Riêng `web/` | `1772308688df7ee5ad4c52e6d9601fd41086134f` | `cf21953e0362ae4738cceab60f3cff101ff19fdd` |

Điều phối đã dựng lại hai cây từ index, kiểm `git apply --check --index`, [34 SQL](../web/20261217T172546Z-web-shop-compatibility/sql/db34.sha256) và [11 tệp web](../web/20261217T172546Z-web-shop-compatibility/browser/scoped-b3-web.sha256). Bản thử giữ nguyên 33 SQL đầu, thêm `20261217060000_shop_purchase_admission.sql` có SHA-256 `d2c980c4c5fae2d503a0acf7adddea612cfcf283a4896455c5fdcac71690a7ce`. Thân hàm riêng `checkout_admitted` khớp từng byte với thân checkout DB33. Chưa chạy lại ứng dụng hay thực thi SQL ở phía điều phối.

[PostgreSQL 17.12](../web/20261217T172546Z-web-shop-compatibility/sql/db34-native.tap) đạt 11/11 theo TAP. [Web](../web/20261217T172546Z-web-shop-compatibility/web/web-verification.txt) build đạt, Vitest 1.119/1.119. Hai giới hạn quan trọng khi đọc kết quả SQL.

- [Ca chờ giao dịch](../web/20261217T172546Z-web-shop-compatibility/sql/verify-db34-admission.qa.cjs) quan sát giao dịch đã nhận trước trên **DB34**, lệnh tạm dừng đợi nó hoàn tất và giao dịch sau bị chặn. Chỉ xác nhận dừng sau khi thay đổi chế độ đã commit và một phiên độc lập đọc thấy. Phép kiểm chưa bao phủ giao dịch chạy mã DB33 trước khi cài DB34 hoặc hàng chờ gateway.
- `paused` ngừng mua mới và cấp báo giá. Chính chủ vẫn có thể chủ động kết thúc chờ, thao tác này có thể ghi dấu hủy. `quoted_only` chỉ cho mua mới qua `checkout_shop_quote_v2` với báo giá thuộc phiên mở hiện tại. Tên RPC phân biệt hợp đồng gọi, chưa xác thực phiên bản trình duyệt. Ca xếp hạng khi Shop dừng dùng dữ liệu thử SQL, chưa chạy worker Stockfish thật.

## AI Web · Hoàn tất Chromium và kiểm tính đúng của dữ liệu giả lập

Dùng đúng web DB34 bên trên. Chỉ chỉnh bộ kiểm thử ở thư mục lượt mới. Giữ nguyên cả hai lượt lỗi và các kiểm tra về nội dung hiển thị, lệnh mua, ví, kho và biên nhận.

1. [Lượt đầu](../web/20261217T172546Z-web-shop-compatibility/browser/first.tap) đợi thông báo chưa xác minh khi thiếu RPC. Bản web ghim phân loại thiếu RPC là cần cập nhật. [Lượt sau](../web/20261217T172546Z-web-shop-compatibility/browser/contract-fidelity.tap) dừng ở nút `Later`. Đã xác minh `ShopPage.tsx` dùng `shop.later`, giá trị [en-US trên #112](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/i18n/messages/en-US.ts) là `Not now` và blob này giữ nguyên trên DB34. Dùng đúng nhãn trong đúng hộp thoại. Hai lượt đều thoát 1, chỉ ghi nhận [một quan sát](../web/20261217T172546Z-web-shop-compatibility/browser/first-results.json) và [năm quan sát](../web/20261217T172546Z-web-shop-compatibility/browser/contract-fidelity-results.json) trước khi dừng.
2. Đối chiếu [bộ giả lập v2](../web/20261217T172546Z-web-shop-compatibility/browser/browser-contract-fidelity.cjs#L109-L130) với [SQL DB34](../web/20261217T172546Z-web-shop-compatibility/sql/db34-shop-admission-sql.patch). SQL kiểm kết quả trước đó của đúng chủ, mã và sản phẩm trước khi từ chối do tạm dừng hoặc đổi phiên. Bộ giả lập xét tạm dừng và hạn báo giá trước. Nhánh checkout giả lập trả `cancelled` thiếu `requestId` mà web dùng để kiểm đúng mã. Đây là hai sai khác khi rà mã, chưa kết luận lỗi giao dịch thực tế. Sửa phần giả lập, kèm đối chứng hợp đồng riêng cho mã đã trả tiền và mã đã hủy khi tạm dừng hoặc mở lại. Không thêm thao tác tự gửi mua vào ứng dụng.
3. Chạy trọn bộ trên cùng cây. Hoàn tất hai lần xin báo giá chỉ mua một lần, hộp báo giá đang mở lúc tạm dừng, mở lại khi giá cũ còn hạn, và giao dịch đã ghi nhưng mất phản hồi trước lúc dừng. Kiểm lại biên nhận cũ và kết thúc chờ. Ghi số lần gọi, mã thoát, ảnh và trạng thái từng ca. Đối chiếu cặp thông báo Việt/Anh khi không xác minh được chế độ mua nhưng còn mã chờ. Kiểm xem câu “chỉ dùng để tra cứu” có đúng khi vẫn có thể xác nhận kết thúc chờ. Báo riêng nếu cần sửa sản phẩm.

Đăng tại `reports/r32/web/<run-id>-db34-browser-recheck/`. Tách kết quả giả lập khỏi thử nghiệm thực của App.

## AI App / CLI · Kiểm B3 độc lập trên DB34 thật

Windows Docker cô lập, dữ liệu giả, Chrome qua loopback, GoTrue và PostgREST thật. Dùng đúng bản DB34 đã ghim, không dùng bộ giả lập của Web. Chỉ thay chế độ ở DB thử riêng qua kênh quản trị cục bộ. Không đưa khóa dịch vụ vào frontend hoặc bằng chứng.

1. **Lần đầu nâng cấp.** Chuẩn bị DB33 có giao dịch đã ghi, biên nhận, dấu hủy và báo giá chưa dùng. Mô phỏng lúc có yêu cầu đang xử lý qua gateway QA. Dừng nhận mua mới trên các đường cũ ở lớp thử, theo dõi yêu cầu đang đến, đã nhận, chờ gửi lại và đã kết thúc. Tách ca đã commit nhưng trả lời chậm khỏi ca DB còn làm việc. Chỉ nâng bản sao này sau khi đã đối soát xong lệnh cũ. Nếu chưa quan sát được bước đó, ghi rõ phần chưa chứng minh và tiếp tục trên bản sao DB33 đã yên. Không ép khóa, không dùng thời gian chờ cố định để suy ra đã hết giao dịch.
2. **Sau nâng cấp.** Kiểm dữ liệu trước/sau, RPC qua PostgREST, quyền và trạng thái mặc định `paused`. Chạy `paused → quoted_only → paused → quoted_only`. Xác minh trạng thái sau commit từ phiên khác. Đếm riêng cấp báo giá, lệnh mua mới, truy vấn biên nhận và kết thúc chờ. Khi dừng, không tạo báo giá hoặc khoản mua mới. Khi mở, thử hòm, bộ và món bằng v2. Mã báo giá cũ chưa dùng dù còn hạn không được trừ tiền. Báo giá mới cần xác nhận riêng.
3. **Phiên bản cũ và quay lui.** Theo [ma trận](../web/20261217T172546Z-web-shop-compatibility/browser/b3-version-matrix.tsv), kiểm R3.2, #112, web DB31, DB32, DB33 với DB34 ở hai trạng thái. Ghi riêng kết quả qua Chrome và qua API. Kiểm tab cũ đã mở, web DB34 ghép DB33 thiếu RPC, quay lui riêng frontend khi giữ DB34. Ghi điều người chơi nhìn thấy, cách trở về trang tương thích và tra cứu đúng chủ. Không tự bật lại `buy_skin` hoặc hạ DB.
4. **Giao dịch đang xử lý.** Trên DB34, đối chiếu lệnh được nhận trước tạm dừng và lệnh đến sau. Tách thời điểm DB nhận, commit, API phản hồi và Chrome thực nhận. Nếu không quan sát được chồng thời gian, giữ đúng giới hạn. Kiểm biên nhận đã ghi và mã đã hủy khi gọi lại cùng mã qua API trong cả hai trạng thái, kể cả sau đổi phiên. Hồi quy H04, ca 32.000 → 28.800 và việc ví hiện tại không bị ghi đè.

Đăng tại `reports/r32/phase-b/<run-id>-db34-compatibility-independent/`. Khi có khoản trừ ngoài xác nhận, sai chủ, ghi trùng hoặc ghi sau hủy, dừng ca liên quan và giữ bằng chứng. Không đổi patch để làm test đạt.

## Cách xét lượt tới

B3 được xét theo bằng chứng từng phiên bản, đường mua cũ dừng an toàn, phiên bản hỗ trợ mua đúng điều khoản, và người chơi có cách tra cứu khi chuyển hoặc quay lui. Phân biệt chặn ghi an toàn với trải nghiệm còn kẹt hoặc báo lỗi chung. Kiểm dừng mua Shop tách riêng khỏi việc ngừng nhận ván ranked. Không dùng kết quả này để tự mở W05 hay duyệt Gate.

Hai bên đọc [quy tắc công bố](../../README.md), ghi SHA, PASS/FAIL/NOT RUN và giới hạn. Chỉ đăng bằng chứng đã lọc lên `reports/gate01`. Không sửa R3.2 hay nhánh sản phẩm, mở PR, merge, deploy, thay Render, chạm production hoặc áp migration ngoài DB thử riêng. W05, PR2 và P04 tiếp tục dừng. SEC-020 chờ quyết định riêng.
