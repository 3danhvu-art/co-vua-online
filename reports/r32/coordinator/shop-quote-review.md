# Gate 01 · Kết quả DB31 và kiểm độc lập DB32 · 17/12/2026

**Gate 01 BLOCKED · [Tiến độ mở công khai](../../public-progress.md) 67/100.** Ghi nhận B1 +2 cho hai ca DB đã mở hòm nhưng Chrome mất phản hồi trên bản thử DB31. B2 và B3 giữ +0. Giao App kiểm DB32 trên môi trường dùng một lần. Web xử lý riêng trường hợp chưa xác định được giao dịch. Giữ nguyên bốn tệp patch DB31 và DB32.

## Kết quả đã đối chiếu

[App cc45104](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/report.md) khớp 10/10 checksum. [Ma trận](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/matrix.csv) có 17 PASS, 2 FAIL và 7 NOT RUN. [Chrome 159, GoTrue và PostgREST thật](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/chrome-db31.json) chạy với web #112 đã áp patch biên nhận và DB31. Cả H02 và H03 đều có một xác nhận, một lần gửi từ ứng dụng và một mã yêu cầu. Gateway giữ lại cả hai phản hồi cùng mã. Trong lúc [đang kiểm tra](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/H02-pending.png), UI khóa mở thêm. Khi phục hồi, mỗi thao tác kiểm tra hoặc tải lại chỉ đọc một lần và không phát lệnh mua.

| Ca | Bằng chứng đối chiếu với ví ban đầu 60.000 Wpoint | Quyết định |
| --- | --- | --- |
| H02, món trùng | [Kiểm tra lại](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/H02-manual-receipt.png) hiện trừ 5.000, hoàn 1.750. Còn 56.750, không cấp thêm. | Đạt B1 cùng H03 |
| H03, món mới | [Tải lại](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/H03-reload-receipt.png) hiện đúng một khung Pet Board, trừ 5.000, hoàn 0. Còn 55.000. | Đạt B1 cùng H02 |
| H04, chưa chuyển tới DB | Không phát sinh giao dịch. Hai lượt đọc không giải quyết được trạng thái chờ. | Đạt yêu cầu không tự mua lại. Chưa có lối thoát an toàn. |
| H05, hai tab | Lượt đầu timeout. [Lượt bổ sung](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/chrome-db31-supplement.json) chỉ tab A xác nhận, B đọc một lần. Đổi tài khoản không hiện nhầm biên nhận. | Giữ FAIL gốc chưa rõ nguyên nhân. Hai tab cùng xác nhận vẫn NOT RUN. |
| H06, số dư hiện tại | 56.750 cộng 321 thành 57.071. Sau lần xác nhận mới còn 53.821. | Biên nhận cũ không ghi đè số dư mới. |

[Kiểm nâng cấp](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/sql-upgrade.json) đạt 5/5. Giữ dữ liệu cũ và đọc được khoản trừ, hoàn từ sổ khi chưa có biên nhận. Kiểm quyền qua catalog và luồng chính chủ. Chưa kiểm cách ly giữa hai chủ qua API ở lượt App này.

[Ma trận tương thích B3](../phase-b/20261217T161559Z-app-cli-db31-chest-independent/b3-compatibility.json) cho thấy #112 nguyên bản + DB31 mua được, nhưng mất bảng kết quả sau tải lại. Web có patch biên nhận + DB30 thiếu RPC, trả 404/PGRST202, giữ nguyên tiền và còn chờ. Quay lui frontend giữ DB31 đã đạt. R3.2 + DB31 còn niêm yết 40.000 nhưng `buy_skin` trả HTTP 500/P0002, ví vẫn 60.000. Đã kiểm hợp đồng API, chưa kiểm UI R3.2. B3 còn mở vì chưa có đường chuyển phiên bản khả dụng hoặc thông báo ngừng mua rõ ràng cho khách cũ. Không tự bật lại `buy_skin`.

## Đầu vào DB32 đã ghim

[Gói Web 37587f4](https://github.com/3danhvu-art/co-vua-online/tree/37587f4691bab36974284f3132872e6577e61202/reports/r32/web/20261217T161601Z-web-shop-quote) khớp 37/37 checksum. Từ gốc nhánh báo cáo, kiểm [hai tệp DB31](db31-patches.sha256) trước, rồi [hai tệp DB32](db32-patches.sha256) bằng `sha256sum -c` với đường dẫn manifest tương ứng. Dùng byte Git gốc. [Đính chính DB31](chest-receipt-review.md) vẫn có hiệu lực. Hai bản sao QA tách biệt, không dùng mã sản phẩm kế thừa trên nhánh báo cáo.

| Phần | Gốc DB31 | Kết quả sau khi áp riêng patch DB32 |
| --- | --- | --- |
| [SQL](../web/20261217T161601Z-web-shop-quote/sql/db32-shop-quote-sql.patch), gốc chỉ có `supabase/` | `a80884fcc54f50c2f287c798fd8a094976ca805b` | `6cdcc03fc4f104916cc8fb739b0134d95d91c1f4` |
| [Web](../web/20261217T161601Z-web-shop-quote/web/shop-quote-web.patch), toàn repo từ [#112](https://github.com/3danhvu-art/co-vua-online/commit/19967977a38fafa9b2faffea4bf867ac34eb0462) có patch biên nhận | `79b36a6d4847283786434a05d2cd00b4de270fe9` | `31dce51c085c834af462dfbcf3b3bcc23169a034` |
| Riêng thư mục `web/` | `e4e757baaea2552c65643cf2f3687754ab32252b` | `e8c8b1bf3c142b2805284d94850ba9aa716074bf` |

Điều phối đã kiểm byte Git, dựng lại các cây từ index và các tệp liên quan, kiểm `git apply --check --index`, so [32 SQL](../web/20261217T161601Z-web-shop-quote/sql/db32.sha256) và [9 tệp web](../web/20261217T161601Z-web-shop-quote/browser/scoped-web-quote.sha256). Giữ nguyên 31 SQL trước. [Mã cây web ở gốc báo cáo](../web/20261217T161601Z-web-shop-quote/root-apply-check.txt) ứng với thư mục con, [mã ở web/apply-check.txt](../web/20261217T161601Z-web-shop-quote/web/apply-check.txt) ứng với toàn repo. Chỉ rà mã, ảnh, log và bằng chứng đã lọc. Điều phối chưa chạy lại ứng dụng hoặc thực thi SQL.

[Log SQL](../web/20261217T161601Z-web-shop-quote/sql/sql-report.md) ghi 6/6 báo giá và 7/7 biên nhận trên PostgreSQL 17.12, 15/15 Shop trên PGlite. [Lượt web cuối](../web/20261217T161601Z-web-shop-quote/web/web-verification.txt) đạt 1.099/1.099 và build đạt. Giữ lỗi mời phòng Casual ở lượt trước, chưa xác định nguyên nhân. [Bảy nhóm Chromium](../web/20261217T161601Z-web-shop-quote/browser/browser-results.json) thuộc một bài kiểm với Auth và RPC giả lập. Giá tăng ở fixture SQL và trình duyệt khác nhau. Chưa có ca đi xuyên suốt DB32 thật.

Ba giới hạn ảnh hưởng tới B2 và B3.

- Chỉ đường `checkout_shop_quote` kiểm lại báo giá. Các đường `buy_bundle`, `buy_shop_item`, `open_chest` và `open_chest_with_receipt` vẫn cần kế hoạch cho client cũ. Lỗi `buy_skin` của R3.2 là vấn đề tương thích riêng.
- DB32 lấy khóa ví rồi khóa bảng danh mục và quyền sở hữu. Hai lượt mua khác tài khoản có thể phải chờ nhau. Chưa đo độ trễ, hết hạn trong lúc chờ hoặc độ chồng với chốt thưởng thật. W04-W01 vẫn FAIL, chưa chứng minh phục hồi từ `40P01`.
- Cả hòm và mua bộ/món đều có thể giữ trạng thái chờ nếu mất yêu cầu trước khi ghi hoặc mất phản hồi từ chối. Hết hạn báo giá, không thấy biên nhận và lỗi mạng đều chưa đủ để kết luận giao dịch đã hủy. [Ghi chú vòng đời](../web/20261217T161601Z-web-shop-quote/receipt-notes.md) chưa phải chính sách lưu trữ đã duyệt.

## AI App / CLI · Kiểm xuyên suốt DB32, ưu tiên Q01–Q04

1. Dựng đúng hai cây trên Windows Docker riêng với dữ liệu giả, kết nối trình duyệt qua loopback. Nâng DB31 có dữ liệu lên DB32 trước, giữ biên nhận cũ, sổ, ví và kho. Dùng Chrome, GoTrue và PostgREST thật. Ghi SHA các đầu vào, phiên bản, tình trạng từng dịch vụ. Không áp thử nghiệm tiếp theo của Web.
2. **Q01–Q03.** Giữ hộp xác nhận bộ 32.000, thay quyền sở hữu hợp lệ để còn 28.800. Kiểm cả tăng giá, cùng giá nhưng đổi món, hòm đổi khoản hoàn hoặc tỷ lệ, đổi kệ và hết hạn. Phân biệt UI tự làm mới với DB trực tiếp từ chối báo giá cũ. So trước và sau từng thao tác, tách khoản do chuẩn bị dữ liệu. Báo giá cũ phải tạo 0 khoản trừ và 0 quyền mới. Chỉ ghi đúng một lần theo điều khoản mới sau xác nhận riêng. Nếu không còn bán thì dừng. Đếm riêng lần lấy báo giá và lệnh mua.
3. **Q04 và hồi quy.** Kiểm bấm lặp, hai tab cùng xác nhận, cùng mã gửi lại và hai ý định khác nhau. Ghi số ID riêng, số lần xác nhận, lượt tới ứng dụng và gateway, dòng sổ, vật phẩm, số dư hiện tại. Kiểm H02/H03 sau khi mất toàn bộ phản hồi ghi, thêm một ca bộ hoặc món. Kiểm H04 trước khi DB nhận và khi mất phản hồi từ chối. Theo dõi lệnh đọc khi tải lại. Giữ riêng H05 cũ. Dùng hai tài khoản thử để kiểm người dùng chỉ thấy biên nhận của mình.
4. **B3.** Sau nhóm chính, kiểm web báo giá với DB31 thiếu RPC, web biên nhận và #112 nguyên bản với DB32, UI R3.2 với DB32 trên bản sao riêng. Đối chiếu điều người chơi thấy, khả năng ghi qua đường cũ, ví và kho. Kiểm quay lui riêng frontend trong khi giữ DB32. Không tự chuyển sang RPC cũ, hạ DB hoặc trộn các nhánh. Ghi NOT RUN và nguyên nhân nếu chưa làm được.

Đăng báo cáo và bằng chứng tại `reports/r32/phase-b/<run-id>-db32-quote-independent/`. Nếu thấy khoản trừ ngoài xác nhận, ghi trùng hoặc nhầm tài khoản, dừng ca đó, bảo toàn bằng chứng và báo điều phối. Không sửa patch để đổi kết quả.

## AI Web · Ưu tiên H04, rà đường mua cũ song song với App

1. Trên bản sao riêng của hai cây DB32, mô tả vòng đời một yêu cầu theo chủ tài khoản và ID. Tách hòm DB31, hòm DB32 và bộ/món DB32. Kiểm yêu cầu chưa đến, yêu cầu đến muộn, mất phản hồi từ chối, đã ghi nhưng mất phản hồi và dữ liệu cũ chỉ có sổ.
2. Thử phương án cho người chơi **chủ động kết thúc chờ**. Chỉ cho phép mua mới sau khi DB trả biên nhận cũ hoặc đã xác nhận nguyên tử rằng mã chưa ghi không thể bị trừ về sau. Lệnh đến muộn và mọi đường ghi nhận cùng mã phải tuân theo quyết định đó. Nếu đã ghi, giữ nguyên kết quả và trả lại biên nhận. Nút kiểm tra và tải lại vẫn chỉ đọc. Không tự hủy theo giờ, xóa ID, mở lại, hoàn tiền hay suy ra vật phẩm từ sổ.
3. Kiểm hai thứ tự ghi trước và kết thúc chờ trước, mất phản hồi khi kết thúc chờ, yêu cầu lặp, hai tab, đổi chủ, báo giá hết hạn và mã cũ. Đối chiếu sổ, ví, kho, quyền đọc và UI. Nếu làm được, giao patch thử SQL nối tiếp DB32 và patch web tách biệt kèm mã băm, gốc, test, cách quay lui. Nếu đường cũ chưa bảo đảm được, giữ chờ an toàn, nêu chính xác điểm thiếu và cách người chơi tra cứu.
4. Kèm ma trận ngắn cho từng RPC ghi cũ, client nào còn gọi, điều kiện dừng nhận mua mới, cách giữ đọc biên nhận và phương án cho tab cũ khi chuyển hoặc quay lui. Rà tĩnh thứ tự khóa và rủi ro khóa bảng trên các đường liên quan. Không thay quyền thực tế, không dựng lại deadlock, không tự quyết thời hạn xóa dữ liệu.

Đăng tại `reports/r32/web/<run-id>-shop-pending-resolution/`. Ưu tiên kết quả H04 và rủi ro tương thích. Giữ nguyên patch đã bàn giao cho App.

Cả hai đọc [quy tắc công bố](../../README.md), ghi rõ SHA đã đọc và chỉ đăng bằng chứng đã lọc trên `reports/gate01`. Không sửa R3.2 hay nhánh sản phẩm, mở PR, merge, triển khai, chạm production, thay Render hoặc áp migration ngoài DB thử dùng một lần. W05, PR2 và P04 tiếp tục dừng. SEC-020 chờ duyệt riêng.
