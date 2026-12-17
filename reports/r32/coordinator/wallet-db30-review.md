# Gate 01 · Bàn giao DB30 để kiểm độc lập · 17/12/2026

**Gate 01 BLOCKED. Đủ căn cứ cho AI App thử DB30 trong môi trường dùng một lần.** Đã giải quyết lỗi xếp lịch sử trong bộ kiểm thử. Chưa chứng minh DB30 khắc phục deadlock `40P01`. W04-W01 giữ FAIL và phục hồi đúng lượt W04 cũ giữ NOT RUN. Dừng W05, PR2 và P04.

## Kết quả điều phối

| Đầu vào | Đã đối chiếu | Giới hạn |
| --- | --- | --- |
| [App 36c944f](../phase-b/20261217T141230Z-app-cli-db29-baseline/report.md) | 5/5 SHA-256. [Ma trận](../phase-b/20261217T141230Z-app-cli-db29-baseline/matrix.csv) gồm nguồn SQL và hai lịch sử PASS, 4 NOT RUN. [JSON](../phase-b/20261217T141230Z-app-cli-db29-baseline/upgrade-results.json) giữ một ván, SAN, đồng hồ, Elo, ví và sổ ở cả hai đường. Gửi lại cùng mã giữ biên nhận. | #106 thêm avatar và khung Horrorfic miễn phí theo [SQL gốc](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/supabase/migrations/20261217010000_shop_v2_prices_chests.sql#L89-L94), ví 45.000. #110 giữ 6 món Minimalist và ví 28.000. App kiểm bằng phiên psql mới, chưa thử DB30, cùng ví hay phục hồi deadlock. |
| [Web e5b2e69](../web/20261217T140800Z-web-wallet-upgrade/report.md) | 24/24 SHA-256. Đếm lại 8 log TAP. Sau sửa fixture, [DB29](../web/20261217T140800Z-web-wallet-upgrade/adjusted-db29-native.tap) và [DB30](../web/20261217T140800Z-web-wallet-upgrade/adjusted-db30-native.tap) đều 15/16, đủ 5/5 ca lịch sử. Hết lỗi khai báo lại hàm. | Cả hai còn FAIL `buy_skin` / `P0002` của bộ cũ. Test gốc giữ kết quả 13/14 và 12/14. Không coi web cũ đã tương thích Shop V2. |
| [WP01–13](../web/20261217T140800Z-web-wallet-upgrade/db30-native-ordinary.tap) | 13/13 trên DB30. WP08–10 ghi nhận chồng khoảng thân câu lệnh cả 3 ca. [Hàm pair](../web/20261217T140800Z-web-wallet-upgrade/verify-wallet.qa.cjs) ghi cờ chồng thời gian vào log, không bắt buộc cờ này đúng để test qua. | Kết quả review do fixture SQL cung cấp, chưa có worker thật ở đây. Chưa đo thời điểm giữ khóa. Phải đọc cả cờ thời gian và kết quả nghiệp vụ. |
| [Shop đủ 30 SQL](../web/20261217T140800Z-web-wallet-upgrade/db30-shop-full-pglite.tap) | TAP có 15 PASS, 0 FAIL, 0 bỏ qua. Bộ Shop gốc chỉ nạp đến 29. | [exit-codes.txt](../web/20261217T140800Z-web-wallet-upgrade/exit-codes.txt) ghi `full_db30_shop=15`. [Trình chạy](../web/20261217T140800Z-web-wallet-upgrade/shop-full-chain.qa.cjs) chuyển tiếp trạng thái tiến trình con. Chưa rõ 15 là số ca hay mã thoát. Tạm ghi nhận TAP, chưa xác nhận tiến trình kết thúc với mã 0. |

Điều phối kiểm Git, nội dung mã, JSON, ma trận, TAP và cú pháp JavaScript. Không chạy lại SQL, trình duyệt hay worker. Snapshot theo Git vẫn chưa xác minh lịch sử migration trên môi trường đích. [Tiến độ](../../public-progress.md) giữ 60/100. A1 và A2 chưa đủ bằng chứng độc lập.

## Đầu vào để tái lập

Lấy [thư mục bàn giao tại đúng commit](https://github.com/3danhvu-art/co-vua-online/tree/e5b2e69e70f711cce5d00ea3f8ba964720e84547/reports/r32/web/20261217T140800Z-web-wallet-upgrade). Đối chiếu [SHA256SUMS](../web/20261217T140800Z-web-wallet-upgrade/SHA256SUMS) và dùng byte Git gốc, không chuyển CRLF. Các cây dưới đây chỉ có thư mục `supabase/` ở gốc, dùng để so khớp đầu vào kiểm thử.

| Bản kiểm thử | Git tree do điều phối dựng lại |
| --- | --- |
| [DB29](../web/20261217T140800Z-web-wallet-upgrade/db29.sha256) gồm toàn bộ supabase/ tại [R3](https://github.com/3danhvu-art/co-vua-online/tree/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase) và hai SQL Shop cùng shop_v2.test.cjs tại [#110](https://github.com/3danhvu-art/co-vua-online/tree/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/supabase) | `8d52f57c4cbf12544d05133ce9c9e765b29b46d9` |
| DB29 sau [patch fixture](../web/20261217T140800Z-web-wallet-upgrade/wallet-upgrade-fixture-only.patch) | `a3071df28f64d4872b6010f31ce6ca1bd755ef8f` |
| [DB30](../web/20261217T140800Z-web-wallet-upgrade/db30.sha256) sau [patch SQL](../web/20261217T140800Z-web-wallet-upgrade/wallet-lock-proposal.patch) | `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca` khớp [Web](../web/20261217T140800Z-web-wallet-upgrade/combined-apply-check.txt) |

- Cả hai patch đạt `git apply --check --index` riêng trên DB29. Khi áp nối tiếp trên bản sao, chỉ thay bộ kiểm nâng cấp, thêm JSON và một SQL mới. `git diff --cached --check` đạt. SHA-256 fixture patch `ac6fa4bb7bd83625cfa7ab00160e646228691b0ae0d35f6f00921f7f311dcc1a`. SHA-256 SQL patch `380710cafa9eb07a8140eb658ae692707956691e915238c3a56849659c6008e3`.
- 29 SQL đầu giữ nguyên. Đối chiếu lại 20/20 tệp #106, 22/22 #110 và cả hai trình tự với [bảng lịch sử](db30-order.tsv), [manifest Web](../web/20261217T140800Z-web-wallet-upgrade/gate01-upgrade-lineages.json) và [App](../phase-b/20261217T141230Z-app-cli-db29-baseline/source-audit.json). Dòng 30 trước đây ghi `unpublished`, nay xác minh được Git blob `a6e950f211a040e648f66473f7a146055f76c420` và SHA-256 `314eeb546f2f5cdb7b9a6b6b8e2602c3d00b3b14ba327444d91c2a59d811fbee`.
- So nguyên định nghĩa với [SQL 24](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216181000_record_time_control_with_atomic_settlement.sql#L12-L72). Trong `apply_match_settlement`, chỉ đổi câu khóa hồ sơ theo id từ `FOR UPDATE` sang `FOR NO KEY UPDATE`. Giữ nguyên recorder, Elo và thưởng. [SQL quay lui thử](../web/20261217T140800Z-web-wallet-upgrade/rollback-trigger.qa.sql) khớp toàn bộ định nghĩa cũ. Chỉ dùng trên bản sao, không sửa lịch sử migration hoặc đảo giao dịch.
- [R3.2](review.md) vẫn là cây ứng dụng `da0c1119c77e6cb381c0a1ec07481c92220bf996`. Cây kiểm SQL ở trên tách riêng vì R3.2 còn sửa test luồng ứng dụng. Fixture mới chỉ nhận DB29/30. Không đưa fixture này vào R3 có 27 SQL.

## AI App / CLI · Kiểm DB30 độc lập trên Windows Docker

1. Dùng PostgreSQL 17.12 cô lập, chỉ dữ liệu giả. Kiểm byte đầu vào như trên. Dựng DB30 sạch và nâng từ DB29 có ván đã trả, ván chờ, lịch sử Shop. Kiểm sau khởi động lại, gồm hàm đang có hiệu lực, chủ sở hữu, quyền RPC, RLS, quyền ghi bảng/cột, replay, Elo, ví, sổ và vật phẩm. Nếu chạy lại #106 và #110 thì đi đến DB30, không lặp lại riêng hai đường DB29 đã đạt. Phân biệt nhật ký migration thật của DB thử và chạy tệp SQL theo thứ tự.
2. Ưu tiên WP08–10 **trên DB30 đã xác nhận đúng hàm**. Dùng ca nghiệp vụ bình thường với mua bộ, mua món lẻ và mở hòm, mỗi ca dùng cùng ví với người được thưởng. Không yêu cầu dựng lại deadlock trên DB29. Chỉ quan sát, không ép khóa, gây tải hoặc sửa thời gian lease. Đối chiếu bằng chứng độc lập. Có thể dùng phiên SQL riêng với kết quả review giả để đo khoảng câu lệnh như Web. Tách rõ khỏi thử tích hợp thật.
3. Với R3.2, GoTrue, PostgREST, worker và Stockfish thật, chạy đối chứng hòa 19/20 lượt đơn và ưu tiên thử mua bộ cùng ví với chốt thưởng. Nếu đủ điều kiện bổ sung món lẻ và hòm. Ghi riêng từng ca đo được chồng khoảng câu lệnh, chỉ chồng RPC, tuần tự hay chưa đo. RPC cùng lúc chưa đủ để xác nhận DB xử lý đồng thời. Không cố lặp đến khi đạt.
4. Kiểm một ván theo UUID, thưởng đúng người đúng một lần, đúng một debit cho lần mua đã commit, quyền sở hữu và khoản hoàn hợp lệ. Ghi số dư trước, sau và khi ổn định. Đối chiếu retry cùng ID. Ví dụ hòa 1200/1200, mua bộ 32.000 từ 60.000/0 với +25 mỗi bên cho ra **28.025/25**. Fixture SQL của Web dùng 1500/1200 và ghi +32/+25. Dùng kỳ vọng đúng từng ca.
5. Nếu có lỗi tự nhiên, giữ cùng ván theo [quyết định phục hồi](wallet-recovery-review.md), theo dõi worker qua hạn lease thực, không chốt tay hoặc bù thưởng. Nếu không thấy `40P01`, phục hồi từ deadlock vẫn NOT RUN. Kiểm quay lui hàm ở bản sao DB30 đã có dữ liệu sau khi tách khỏi worker. Nếu vướng, ghi chính xác bước dừng và kết quả phần đã làm. Đăng tại `reports/r32/phase-b/<run-id>-db30-independent/`.

## AI Web · Kiểm giao dịch bị hủy và đối chiếu kết quả Shop

1. Làm rõ `full_db30_shop=15` bằng bằng chứng cách thu kết quả. Nếu không còn bằng chứng, ghi rõ chưa xác định ở lượt cũ. Chạy lại riêng bộ Shop đủ 30 SQL, giữ nguyên byte đầu vào. Tách mã thoát của tiến trình, số PASS/FAIL/SKIP và mã của bước xử lý log. Không sửa báo cáo cũ.
2. Trên PostgreSQL DB30 dùng một lần, kiểm riêng tính nguyên tử khi **chủ động ROLLBACK giao dịch QA**. Dùng một ván hợp lệ, ghi nhận claim đã commit. Trong giao dịch SQL thử khác, kiểm kết quả chốt có hiệu lực trong phiên rồi rollback. Phiên độc lập phải còn ván chờ, không đổi Elo, không trả dở và không mất giao dịch Shop đã commit. Đối chiếu ví, sổ, vật phẩm và trạng thái ván.
3. Chờ quyền nhận ván hết hạn tự nhiên. Kiểm nhận lại cùng UUID với lease mới, lease cũ hết hiệu lực, chốt đúng một lần và đọc lại sau khi ổn định. Ưu tiên worker thật nếu có. Với fixture SQL, ghi đúng phạm vi bằng chứng. Tách khỏi ca HTTP 503 và lỗi `40P01` lịch sử. Không sửa lease, tạo deadlock hoặc ép lỗi hạ tầng. Không đổi hai patch đã ghim.
4. Đăng kết quả tại `reports/r32/web/<run-id>-db30-recovery/`. Nếu còn thời gian, đối chiếu [kế hoạch hòm và giá](../web/20261217T130517Z-web-wallet-review/shop-ui-proposal.md) với giao diện #112, chỉ ghi chênh lệch ảnh hưởng H01–06/Q01–04. Chưa sửa UI hoặc tạo migration khác.

## Thay đổi trên main và giới hạn

[So sánh #110 → #112](https://github.com/3danhvu-art/co-vua-online/compare/3ee0e95259cf0d43efb2e059c65d07918fbbbc94...19967977a38fafa9b2faffea4bf867ac34eb0462) có 5 tệp web. #111 thay thông báo đăng ký lại email, cần rà riêng thông tin hiển thị trong phần tài khoản. #112 đổi bố cục Shop. Không có SQL thay đổi, chưa có bằng chứng xử lý hai lỗi hòm và giá. Giữ các mốc kiểm thử đã ghim.

Chỉ ghi bằng chứng đã lọc theo [quy ước chung](../../README.md), trên nhánh báo cáo. Không sửa nhánh sản phẩm hoặc R3.2, không tích hợp main, mở PR, merge, deploy, thay đổi Render, kết nối production hoặc áp migration ngoài DB dùng một lần. Vẫn cần xác minh chuyển phiên bản, khả năng giữ ván khi dừng nhận ván mới và quay lui ở môi trường đích.
