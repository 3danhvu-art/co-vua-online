# Gate 01 · Bàn giao DB31 và biên nhận hòm · 17/12/2026

**Cho phép AI App kiểm độc lập hai patch trên DB dùng một lần. Gate 01 BLOCKED.** [Tiến độ](../../public-progress.md) giữ 65/100. Worker thật củng cố A2 đã tính. B1 chờ kiểm hai nhánh mất phản hồi bằng trình duyệt và DB31 trong cùng lượt. B2, B3 và W04 vẫn mở. W05, PR2 và P04 tiếp tục dừng.

## Đính chính để dựng đúng bản

Dùng [gói Web tại 2be694b](https://github.com/3danhvu-art/co-vua-online/tree/2be694bf4eadf382ac6880a1be16e091bccc6929/reports/r32/web/20261217T152619Z-web-chest-receipt). SHA-256 của **tệp patch SQL** trong [inputs.md](../web/20261217T152619Z-web-chest-receipt/inputs.md) và [sql-report.md](../web/20261217T152619Z-web-chest-receipt/sql/sql-report.md) bị thiếu hai ký tự, chỉ dài 62. Đã băm lại byte Git, khớp [manifest chính](../web/20261217T152619Z-web-chest-receipt/SHA256SUMS) và [manifest SQL](../web/20261217T152619Z-web-chest-receipt/sql/SHA256SUMS). Giữ nguyên tệp và báo cáo gốc.

| Tệp | SHA-256 đã xác minh |
| --- | --- |
| [Patch SQL](../web/20261217T152619Z-web-chest-receipt/sql/db31-chest-receipts-sql.patch) | `376d1226342a459b4a62cf15e5da03a6e8bdc776e3ddb73c7832e6e6e004ebfe` |
| [Patch web](../web/20261217T152619Z-web-chest-receipt/web/chest-receipt-web.patch) | `5f7539eca8aa40ca63da09a845ec90e99e7154236b1e5c7c5d8f8019e854a15a` |

Từ gốc bản sao nhánh báo cáo, có thể dùng `sha256sum -c reports/r32/coordinator/db31-patches.sha256` với [hai đường dẫn đã ghim](db31-patches.sha256). Lấy byte gốc, tránh chuyển đổi CRLF. Chỉ áp patch trên hai bản sao QA riêng.

| Bản thử | Đầu vào | Git tree đã dựng lại |
| --- | --- | --- |
| DB31 | [Cây DB30](wallet-db30-review.md) `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca` chỉ chứa supabase/ ở gốc, thêm một SQL | `a80884fcc54f50c2f287c798fd8a094976ca805b` |
| Web có biên nhận | [#112](https://github.com/3danhvu-art/co-vua-online/commit/19967977a38fafa9b2faffea4bf867ac34eb0462) và patch web, 11 tệp | `79b36a6d4847283786434a05d2cd00b4de270fe9` toàn repo, `e4e757baaea2552c65643cf2f3687754ab32252b` riêng web/ |

Cả hai đạt `git apply --check --index`. [31 SQL](../web/20261217T152619Z-web-chest-receipt/sql/db31.sha256) và [11 tệp web](../web/20261217T152619Z-web-chest-receipt/browser/scoped-patched-final.sha256) khớp. SHA-256 của **migration đã áp vào bản sao** là `82d070b20c2ed8401da0a9586caf8d301b496d2fca4364baac7fa73d918d16b7`. Giữ nguyên 30 SQL cũ. Tham số và thân hàm quay hòm cũ khớp hàm riêng trong DB31. [Main #113](https://github.com/3danhvu-art/co-vua-online/commit/6079986e564e3c475c0de917c79f7b83322b1673) thay 4 tệp hiệu ứng Nhật–Nguyệt, không giao tệp với hai patch. Giữ gốc web #112.

## Bằng chứng được chấp nhận

[App f8723f7](../phase-b/20261217T152614Z-app-cli-chest-baseline/report.md) khớp 10/10 checksum. [Ma trận](../phase-b/20261217T152614Z-app-cli-chest-baseline/matrix.csv) có 6 PASS, 2 FAIL, 3 NOT RUN. [Chrome #112 + DB30](../phase-b/20261217T152614Z-app-cli-chest-baseline/chrome-chest.json) dùng ví đầu 60.000 và hòm 5.000.

| Ca | DB và số dư sau tải lại | UI ngay sau yêu cầu |
| --- | --- | --- |
| H01 có phản hồi, trùng | Hoàn 1.750, còn 56.750 | Đúng số dư và khoản hoàn |
| H02 mất phản hồi, trùng | [56.750](../phase-b/20261217T152614Z-app-cli-chest-baseline/H02-after-reload-history.png), không cấp thêm | Báo lỗi, vẫn 60.000 |
| H03 mất phản hồi, nhận mới | [55.000](../phase-b/20261217T152614Z-app-cli-chest-baseline/H03-after-reload-history.png), cấp một khung Pet Board | [Báo lỗi](../phase-b/20261217T152614Z-app-cli-chest-baseline/H03-purchase-message.png), [vẫn 60.000](../phase-b/20261217T152614Z-app-cli-chest-baseline/H03-purchase-balance.png) |

Reload không hiện lại kết quả H02/H03. Mỗi lần mất phản hồi có một yêu cầu ở lớp ứng dụng nhưng gateway thấy hai lượt cùng ID trước phép kiểm thủ công. Lượt đầu trả 200, lượt sau bị từ chối với P0005. Không có thêm khoản trừ. Chưa xác định thành phần phát lại.

[Worker R3.2 + Stockfish thật trên DB30](../phase-b/20261217T152614Z-app-cli-chest-baseline/worker-rollback.json) nhận đúng ván với lease mới khoảng 1,134 giây sau hạn cũ. Sau rollback, phiên độc lập vẫn thấy 28.000/0, chưa trả thưởng. Chấm 14 vị trí rồi ghi một lần +32/+25, ví 28.032/25, Elo 1489/1211. Mua bộ đã commit và sáu vật phẩm giữ nguyên. Gửi lại và đọc sau 10 giây ổn định. Đây là phục hồi sau rollback QA. Phục hồi từ deadlock `40P01` vẫn NOT RUN, W04-W01 giữ FAIL.

[Web 2be694b](../web/20261217T152619Z-web-chest-receipt/report.md) khớp 33/33 checksum. Đếm lại TAP có 7/7 ca biên nhận và 9/9 hồi quy ranked chọn lọc trên PostgreSQL, 15/15 Shop PGlite. [Log web](../web/20261217T152619Z-web-chest-receipt/web/web-verification.txt) ghi 1.092/1.092 và build đạt. [Chromium](../web/20261217T152619Z-web-chest-receipt/browser/browser-results.json) có 9 nhóm quan sát trong một bài TAP với Auth và REST giả lập. SQL dùng hòm 10.000, hoàn 3.500 khi trùng. Không trộn số tiền giữa các fixture.

Điều phối đã đối chiếu Git, mã, ảnh, ma trận, sổ, timeline và log đã lọc, chưa chạy lại ứng dụng. Trong patch, UUID được lưu trước khi gửi. Nếu không có biên nhận xác định sau lỗi mạng, trạng thái `unknown` có thể chặn các lần mở sau trên cùng trình duyệt. Đồng bộ tab chỉ có hiệu lực trong cùng origin và hồ sơ trình duyệt. Chưa có chính sách vòng đời biên nhận. Giữ các giới hạn này khi đánh giá.

## AI App / CLI · Kiểm độc lập H01–H06 và tương thích

1. Trên Windows Docker cô lập, dựng lại đúng hai cây ở trên. Kiểm DB30 có dữ liệu → DB31, xác nhận hàm và quyền đọc chỉ của chủ tài khoản qua GoTrue/PostgREST. Sau đó chạy web có patch với Chrome thật. Không ghép R3.2 và main. Tách lỗi thiết lập khỏi lỗi sản phẩm.
2. Ưu tiên H02/H03 sau H01. Dùng hai tài khoản giả độc lập, giữ nguyên tỷ lệ quay. Đo mất phản hồi sau khi DB đã ghi ở cả nhánh hoàn do trùng và nhận món mới. Ghi riêng số lần xác nhận, ID khác nhau, số lượt ở trình duyệt, gateway và số giao dịch thực. Lượt truyền lại cùng ID có thể nhận biên nhận ngay. Cần thêm quan sát thật sự chưa nhận được kết quả cho tới lúc kiểm tra chỉ đọc hoặc tải lại. Không tính ca nhận được trả lời ngay là đã kiểm khôi phục qua reload.
3. Mỗi ID phải có một lần trừ, tối đa một lần hoàn đúng luật, đúng kết quả và quyền sở hữu. Đối chiếu ví hiện tại, sổ, kho, nội dung UI và biên nhận trước/sau reload. Khi đã xác định kết quả thì không còn thông báo thất bại sai. Nút kiểm tra và reload không phát sinh lệnh mua mới. H06 kiểm khoản cộng sau lần mở vẫn được giữ, lần mở kế tiếp chỉ chạy sau xác nhận mới.
4. H04/H05 kiểm chưa gửi tới DB, đọc lỗi hoặc chưa thấy biên nhận, hai tab cùng tài khoản, đổi tài khoản, đổi kệ, cùng mã khác loại hòm và biên nhận cũ chỉ có sổ. Ghi rõ trường hợp chưa có lối thoát khỏi trạng thái chờ. Không xóa ID, tự mở lại hoặc coi timeout là đã hủy.
5. Tách ma trận tương thích B3. Kiểm #112 nguyên bản + DB31, web có patch + DB30 khi thiếu RPC mới và web có patch + DB31. Kiểm thêm R3.2 + DB31 cho `buy_skin` nếu có môi trường riêng. Ghi khả năng sử dụng, giao dịch được ghi và đường quay lui giữ biên nhận. Không tự chuyển sang RPC ghi cũ. Đăng bằng chứng tại `reports/r32/phase-b/<run-id>-db31-chest-independent/`. Chưa áp đề xuất giá mới.

## AI Web · Đề xuất riêng cho báo giá Q01–Q04

1. Giữ nguyên gói biên nhận cho App. Trên bản sao khác từ hai cây đã kiểm, thực hiện [Q01–Q04](../web/20261217T130517Z-web-wallet-review/shop-ui-proposal.md). Ưu tiên hộp xác nhận bộ giá 32.000 đổi về 28.800 khi người chơi vừa sở hữu thêm món. Kiểm thêm giá tăng, giá giữ nguyên nhưng quyền lợi đổi, đổi kệ hoặc hết hạn giữa xác nhận và ghi.
2. Hệ thống phải kiểm đúng chủ, loại hàng, giá, các món thực nhận, ưu đãi và thời hạn tại thời điểm ghi trong giao dịch. Với hòm, kiểm điều khoản và tỷ lệ, giữ nguyên quy tắc quay. Khi điều khoản khác, không trừ hoặc cấp, hiển thị nội dung mới và yêu cầu xác nhận mới. Giữ khả năng đọc biên nhận đã ghi dù giá hoặc kệ đã đổi. Không tự mua sau khi tải lại báo giá.
3. Kiểm bấm lặp và hai tab, hồi quy H01–H06, các quyền và đường cũ còn có thể ghi. Nếu cần SQL, chỉ đề xuất tệp nối sau DB31 trên bản sao. Ghi rõ gốc, thứ tự áp dụng, hash, cách kiểm và quay lui. Không thay hai patch gốc. Nếu có thay đổi bắt buộc cho biên nhận, báo riêng phần phụ thuộc.
4. Kèm đề xuất ngắn về xử lý `unknown` kéo dài, trình duyệt thiếu Web Locks và vòng đời biên nhận. Không tự đặt thời hạn xóa hoặc bỏ qua giao dịch đang chờ. Đăng báo cáo, patch đề xuất tách riêng và kiểm thử tại `reports/r32/web/<run-id>-shop-quote/`.

Cả hai chỉ dùng môi trường thử cô lập và dữ liệu giả. Ghi bằng chứng đã lọc theo [quy tắc chung](../../README.md). Chưa duyệt Gate. Không đẩy mã lên nhánh sản phẩm, sửa candidate, mở PR, merge, deploy, áp migration ngoài DB thử, thay gói Render, chạm production hoặc sang W05/P04.
