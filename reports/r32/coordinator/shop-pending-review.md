# Gate 01 · Báo giá DB32 và kết thúc chờ DB33 · 18/12/2026

**Gate 01 BLOCKED · [Tiến độ mở công khai](../../public-progress.md) 69/100.** B2 +2 cho đường mua có báo giá trên DB32. B1 giữ 2 điểm. B3 vẫn mở vì web cũ còn bán qua đường thiếu bảo vệ hoặc hiển thị món không mua được. H04 đủ điều kiện kiểm độc lập trên DB33 dùng một lần. Chưa duyệt tích hợp.

## Bằng chứng DB32

[App 1c15170](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/report.md) khớp 15/15 checksum. [Ma trận](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/matrix.csv) có 29 PASS, 3 FAIL và 6 NOT RUN. Đã kiểm bốn patch đầu vào theo [mã Git và SHA-256](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/provenance.json). [Nâng cấp có dữ liệu](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/sql32-upgrade.json) đạt 5/5, giữ ví, sổ, kho và biên nhận cũ.

Đối chiếu [lượt chính](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/chrome-db32-quotes.json) và [lượt bổ sung](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/chrome-db32-quotes-confirm.json) trên cùng cây DB32 và web báo giá với Chrome 159, GoTrue, PostgREST và PostgreSQL thật. Đủ **7 tình huống khác nhau** sau khi bổ sung. Lượt đầu đạt 6/7, giữ lỗi chưa rõ nguyên nhân của Q03 hoàn hòm. Không tính hai lượt thành hai bộ đạt.

| Tình huống | Bằng chứng sau khi DB từ chối điều khoản cũ |
| --- | --- |
| Q01 giảm | [32.000](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/Q01-before-entitlement.png) → [28.800](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/Q01-earlier-price-rejected.png). Xác nhận mới trừ một lần, cấp 5 món, còn 31.200. |
| Q01 tăng | 32.000 → 32.800. Trừ một lần, cấp 6 món, còn 27.200. |
| Q02 cùng giá | 32.000, quà kèm từ 2 xuống 1. Lần mua mới cấp 5 món, còn 28.000. |
| Q03 đổi hoàn, tỷ lệ, hết hạn | Ba ca đều không ghi theo điều khoản cũ. Sau xác nhận mới, mỗi ca trừ 5.000 một lần, còn 55.000. Chưa quan sát khoản hoàn 1.749 thực trả. Ca hết hạn rút ngắn thời hạn trên DB thử. |
| Q03 rời kệ | Không còn bán, không gửi lệnh mua thay thế. |

Cả 7 lần thử cũ đều giữ nguyên ví, sổ và kho sau khi tách thay đổi chuẩn bị dữ liệu. Trong 6 ca mua lại, hai mã ứng với hai lần thử nhưng chỉ có một khoản trừ mỗi ca. B2 chỉ áp dụng cho đường `checkout_shop_quote` đã thử. Cần kiểm lại thao tác xác nhận trên DB33 vì giao diện đã thay đổi.

- [H02](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/chrome-db32-retry.json) và [H03](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/chrome-db32-clean.json) khôi phục 56.750 và 55.000 qua đọc. [Bộ Minimalist đang chờ](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/BUNDLE-pending.png) → [biên nhận 6 món](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/BUNDLE-reload.png), một khoản trừ 32.000 và ví 28.000. [Log ban đầu](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/chrome-db32-regression.json) ghi 4 lượt gateway cho cùng một mã mua bộ, không nhân số giao dịch theo số lần truyền. Không cộng lại B1.
- H04 chưa đến DB và mất phản hồi từ chối đều an toàn về tiền nhưng vẫn chờ. [Hai tab](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/chrome-db32-tabs.json) mở hai báo giá, chỉ bấm xác nhận một lần, `secondConfirmAttempted=false`. Tab sau đọc một lần. Chưa có bằng chứng người chơi thử bấm xác nhận ở tab thứ hai hoặc hai lệnh cùng tới DB.
- [B3](../phase-b/20261217T165447Z-app-cli-db32-quote-independent/b3-compatibility.json) có hai dòng FAIL cho cùng lỗi `buy_skin` qua API và Chrome R3.2. Horrorfic hiện 40.000, trả 500/P0002, ví vẫn 60.000. #112 và web biên nhận vẫn mở hòm qua đường thiếu báo giá. Web báo giá + DB31 thiếu RPC, dừng trước khi mua. Quay lui riêng frontend giữ DB32 đã đạt.
- FAIL thứ ba nằm ở bước đăng nhập tài khoản khác cùng hồ sơ Chrome. Chưa kết luận lỗi sản phẩm hoặc lộ dữ liệu. Tài khoản tách hồ sơ đạt. Sáu ca chưa chạy gồm hai lệnh xác nhận cùng gửi, hết hạn tự nhiên, hết hạn khi chờ khóa, kiểm cách ly qua API, hạ DB và phục hồi từ `40P01`. W04-W01 giữ FAIL lịch sử.

## Bản thử H04 đã ghim cho cả hai bên

[Gói Web 2b36f1e](https://github.com/3danhvu-art/co-vua-online/tree/2b36f1e40573ba30712f06335b276ace70c0cdce/reports/r32/web/20261217T165445Z-web-shop-pending-resolution) khớp 43/43 checksum. Dùng hai bản sao QA tách biệt theo [hướng dẫn DB32](shop-quote-review.md). Từ gốc nhánh báo cáo, kiểm lần lượt [DB31](db31-patches.sha256), [DB32](db32-patches.sha256), [DB33](db33-patches.sha256) bằng `sha256sum -c` với đường dẫn từng manifest. Mỗi bên áp đúng thứ tự SQL trên bản sao SQL và web trên bản sao web. Không ghép R3.2 hoặc thay gốc #112 bằng main.

| Cây Git | DB32 | DB33 |
| --- | --- | --- |
| [SQL](../web/20261217T165445Z-web-shop-pending-resolution/sql/db33-shop-resolution-sql.patch), gốc chỉ có `supabase/` | `6cdcc03fc4f104916cc8fb739b0134d95d91c1f4` | `218ef2242474880f7d103273df74ffc765018d69` |
| [Web](../web/20261217T165445Z-web-shop-pending-resolution/web/shop-pending-web.patch), toàn repo | `31dce51c085c834af462dfbcf3b3bcc23169a034` | `8662ad67e54cbf1b47d6d451021e391722724014` |
| Riêng `web/` | `e8c8b1bf3c142b2805284d94850ba9aa716074bf` | `1772308688df7ee5ad4c52e6d9601fd41086134f` |

Điều phối đã dựng lại hai cây từ index, kiểm `git apply --check --index`, so [33 SQL](../web/20261217T165445Z-web-shop-pending-resolution/sql/db33.sha256) và [10 tệp web](../web/20261217T165445Z-web-shop-pending-resolution/browser/scoped-h04-web.sha256). Giữ nguyên 32 SQL đầu, thêm `20261217050000_shop_pending_resolution.sql` có SHA-256 `bc106aa65ef3d20c975562ec029d84b374d0aa10250682a92b482bffe967e570`. Đã rà mã, ảnh, log và các con số đã lọc. Điều phối chưa thực thi migration hoặc chạy lại ứng dụng.

[H04 SQL](../web/20261217T165445Z-web-shop-pending-resolution/sql/db33-h04-native.tap) đạt 13/13 theo TAP, gồm 8 nhóm chính và 5 ca con. [Hồi quy](../web/20261217T165445Z-web-shop-pending-resolution/sql/sql-report.md) đạt 7/7 biên nhận và 6/6 báo giá trên PostgreSQL, 15/15 Shop trên PGlite. [Web](../web/20261217T165445Z-web-shop-pending-resolution/web/web-verification.txt) build đạt và 1.109/1.109. [Chromium](../web/20261217T165445Z-web-shop-pending-resolution/browser/browser-results.json) có 8 nhóm quan sát với Auth và RPC giả lập.

### Những điểm cần phân biệt khi nghiệm thu

1. `resolve_shop_pending` kiểm chủ và dùng khóa ví có sẵn ở `READ COMMITTED`. Ghi trước thì trả kết quả cũ. Kết thúc chờ trước thì lưu dấu hủy cho cặp chủ và UUID. Thiếu ví vẫn có thể trả `unknown`. Chưa bảo vệ `buy_bundle` và `buy_shop_item` cũ thiếu UUID.
2. **DB33 thay đổi luồng báo giá.** Khi DB đã trả `quote_changed` hoặc `quote_expired`, web có thể hiện giá mới nhưng khóa mua cho tới khi xác định kết quả mã cũ. Phải kiểm người chơi có thể đóng hộp, kết thúc chờ rồi mua lại rõ ràng. Tách trường hợp hết hạn tại trình duyệt trước khi gửi.
3. Ca mang tên “two genuine tabs” trong [bài SQL](../web/20261217T165445Z-web-shop-pending-resolution/sql/verify-db33-pending.qa.cjs) dùng hai phiên DB gửi một checkout và một lệnh kết thúc chờ. Kết quả là `committed`, chưa đo khoảng thực thi chồng nhau. Bằng chứng này không bao phủ hai xác nhận mua từ Chrome.
4. Ca tạm dừng đã kiểm quyền của 7 RPC và giữ quyền đọc. `get_shop_quote` vẫn có thể tạo bản ghi báo giá. Cần phân biệt dừng mua, dừng cấp báo giá và chế độ chỉ đọc. Khóa bảng rộng của DB32 và đường mua cũ vẫn cần xử lý riêng.

## AI App / CLI · Kiểm độc lập H04 và hồi quy báo giá

Dùng Windows Docker cô lập, tài khoản giả, loopback, Chrome, GoTrue, PostgREST và PostgreSQL thật. Kiểm DB32 có dữ liệu → DB33, quyền RPC, mức cô lập thực tế, hai loại biên nhận và dấu hủy sau khởi động lại. Chỉ dùng sáu patch đã ghim. Không áp đề xuất mới của Web.

1. **Kết thúc chờ trước.** Với hòm và bộ hoặc món, tách ca chưa tới DB, từ chối nhưng mất phản hồi, và lệnh đến muộn. Khi chưa xác nhận, tải lại hoặc kiểm tra chỉ đọc. Sau hai thao tác chủ động kết thúc chờ, nhận đúng `cancelled` và gửi tiếp yêu cầu QA đang trễ cùng chủ, cùng mã. Đối chiếu 0 khoản trừ, 0 lần cấp và quyết định vẫn còn. Chỉ dùng mã mới khi người chơi xác nhận một giao dịch mới.
2. **Đã ghi trước.** Giữ phản hồi sau commit cho hòm trùng, hòm mới và một bộ hoặc món. Chọn kết thúc chờ phải trả đúng biên nhận, giữ giao dịch ban đầu, không thêm khoản hoàn, khoản trừ, vật phẩm hay dấu hủy. Trong cả hai thứ tự, kiểm mất phản hồi của chính lệnh kết thúc chờ, tải lại chỉ đọc và thử lại cùng mã. Thiếu RPC trên DB32 hoặc chưa có kết quả phải tiếp tục giữ mã.
3. **Hồi quy B2.** Chạy lại Q01–Q03 trên đúng cặp DB33, ưu tiên 32.000 → 28.800, cùng giá đổi quà, hết hạn tự nhiên và rời kệ. Ghi ảnh hoặc chuỗi thao tác từ lần bị từ chối đến khi mua được theo điều khoản mới hoặc dừng vì hết bán. Xác nhận không kẹt, không tự mua và chỉ trừ một lần. Đếm riêng báo giá, mua, tra cứu và kết thúc chờ.
4. **H05 và Q04.** Đổi A → B → A trong cùng hồ sơ Chrome, lưu bước đăng nhập nếu lỗi. Kiểm hai tài khoản thử chỉ thấy kết quả của mình. Thử xác nhận từ hai tab qua giao diện bình thường. Phân biệt nút bị khóa, có bấm, có gửi và có ghi. Nếu UI ngăn lượt hai, ghi đúng kết quả, không vượt chốt. Đối chiếu riêng hai lời gọi cùng ID với hai ý định khác nhau. Không ép khóa hoặc dựng lại deadlock.

Đăng bằng chứng ở `reports/r32/phase-b/<run-id>-db33-pending-independent/`. Ưu tiên 1–3. Nếu sai chủ, ghi sau khi đã hủy hoặc trừ/cấp trùng, dừng ca liên quan, giữ dấu vết đã lọc và báo điều phối. Giữ các lượt lỗi ban đầu.

## AI Web · Kiểm B3 và đề xuất cách tạm dừng mua

Trên bản sao khác của DB33, dùng [ma trận RPC](../web/20261217T165445Z-web-shop-pending-resolution/browser/rpc-compatibility.tsv) và [rà soát khóa](../web/20261217T165445Z-web-shop-pending-resolution/browser/compatibility-and-locks.md). Mục tiêu là kiểm soát lệnh mua từ tab cũ trong khi người chơi vẫn tra cứu được giao dịch. Không chỉnh gói H04 App đang kiểm.

1. Lập ma trận R3.2, #112, web biên nhận, web báo giá và web H04. Chỉ rõ thao tác nào có thể từ chối ở server, thao tác nào cần web mới giải thích “tạm dừng mua” hoặc “cần cập nhật”. Ghi giới hạn của tab cũ đã mở. Không khôi phục `buy_skin`. Web DB32 và DB33 dùng chung `checkout_shop_quote`, nên cần nêu cách phân biệt nếu dự kiến chỉ cho phép một phiên bản.
2. Kiểm hai trạng thái trên DB dùng một lần. Khi tạm dừng, ngăn tạo giao dịch mua mới, kiểm riêng việc cấp báo giá và quyền kết thúc chờ. Khi cho phép mua có báo giá, giữ các RPC mua thiếu báo giá ở trạng thái dừng. Bao gồm hòm cũ có UUID và mua bộ/món thiếu UUID. Không dựa vào ẩn nút hoặc tự chuyển sang lệnh cũ. Duy trì đọc đúng chủ cho giao dịch đã ghi, đã hủy và lịch sử chỉ có sổ.
3. Kiểm yêu cầu đã gửi trước khi tạm dừng, báo giá còn hạn, giao dịch đang chờ, tab cũ, tải lại và quay lui frontend giữ DB. Đối chiếu số dư, sổ, kho, biên nhận và dấu hủy trước/sau. Không tuyên bố lệnh đã gửi bị hủy chỉ vì quyền gọi tiếp đã đổi. Nêu cách xác nhận hết lệnh đang xử lý và điều kiện mở lại, kể cả khi chưa phân biệt được client.
4. Nếu cần thay đổi, chỉ bàn giao patch thử tách riêng nối sau DB33, kèm gốc, mã băm, kiểm thử và giới hạn. Nếu chưa bảo đảm, nêu phương án giữ mua tạm dừng và khoảng trống cụ thể. Không tự áp chính sách lên môi trường đích. Đăng tại `reports/r32/web/<run-id>-shop-compatibility/`.

Hai bên đọc [quy tắc công bố](../../README.md), ghi SHA đầu vào, PASS/FAIL/NOT RUN và giới hạn. Chỉ đăng bằng chứng đã lọc trên `reports/gate01`. Không sửa candidate R3.2 hoặc nhánh sản phẩm, mở PR, merge, deploy, đổi Render, chạm production hoặc chạy migration ngoài DB thử riêng. W05, PR2 và P04 tiếp tục dừng. SEC-020 chờ quyết định riêng.
