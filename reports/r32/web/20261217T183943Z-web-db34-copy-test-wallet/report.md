# Gate 01 · AI Web · DB34: kỳ vọng test và đối soát WP08–10

**Gate 01 BLOCKED. Điều phối đã nghiệm thu B3 ở mốc 70/100. Lượt này không cộng điểm; W04 còn mở.**

Đầu vào và HEAD khi bắt đầu: [ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/coordinator/db34-handoff-review.md), tree 0b797ae615ca30902821b1c32ec031f9e8cbe666. [Đối chiếu byte Git](provenance/pinned-patches.tsv): tám patch DB31–34, hai patch DB30 và patch câu chữ đều khớp SHA-256. Hai bộ thử dùng bản sao riêng; phần SQL không áp patch Web.

## 1. Patch test Web tách riêng

[Patch test](web/db34-mode-unknown-test-only.patch) chỉ đổi một dòng khai báo unknownText trong web/src/shop/ShopPage.test.tsx thành “Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.” Hai ca malformed/network vẫn so khớp nguyên văn và kiểm đúng biên nhận theo mã, nút mua khóa, đúng RPC đọc và không xin báo giá. Patch test không sửa từ điển, logic hoặc bất kỳ assertion nào. [Patch câu chữ ban đầu](../20261217T181920Z-web-db34-copy-handoff/copy/db34-mode-unknown-copy.patch) giữ nguyên.

| Đầu vào / đầu ra | SHA |
| --- | --- |
| Cây Web DB34 gốc (toàn repo) | 9488e6029a32b4801474292bf529146c6e0e7b11 |
| Cây toàn repo sau patch câu chữ | f020bb3376b4ba57ae4f26dbdf2d5847630b8d26 |
| Cây toàn repo sau patch câu chữ rồi patch test | 15af7511d2db3d0926220da6e632bd6c5240b0d0 |
| Cây con web/ cuối | cd0051bd5f4b0287c55c8d44941f55a0f5711e37 |
| SHA-256 patch test | ec6ee90e4f5faa7786609af6a27f7359b9eb322251efa492fbedee0debbf265a |

[Báo cáo Web và cách tái lập](web/web-copy-test-report.md) · [Log và mã thoát](web/verification.txt) · [Kiểm áp patch](web/apply-check.txt).

Trên Node 22.24.0, lần đầu ở đúng cây cuối: Shop **47/47**, Web **1.119/1.119 (111/111 tệp)**, prebuild/TypeScript/Vite đều thoát 0. Giữ nguyên kết quả lịch sử 47/47 trên DB34 gốc và **45/47, exit 1** trên cây chỉ đổi câu chữ. Hai test thất bại trước vì còn chờ chính xác câu cũ; log lịch sử không được thay bằng kết quả mới.

## 2. WP08–10: PostgreSQL, mua v2 và chốt ranked cùng ví
[Báo cáo SQL và cách tái lập](sql/wp34-native-report.md) · [Ma trận](sql/wp34-matrix.tsv) · [TAP](sql/wp34-native.tap) · [Số liệu từng ca](sql/wp34-results.json).

**6/6 PASS, exit 0** trên PostgreSQL 17.12 và cây SQL DB34 80a38eae8251ca3435fd6af0d0e383e0adc9836c, đủ 34 migration. Mỗi nghiệp vụ có một đối chứng tuần tự và một cặp chạy đồng thời tự nhiên, trên fixture độc lập. Cả sáu dùng báo giá mới, checkout_shop_quote_v2 trong quoted_only và ván hòa ranked 20 lượt đơn (5+3). Kết quả engine review dùng fixture; không chạy worker hoặc engine thật.

| Ca | Ví A/B sau commit (Wpoint) | Chồng khoảng SQL đo được |
| --- | ---: | ---: |
| WP08 · bộ, trừ 32.000 | 28.025 / 25 | 7,562 ms |
| WP09 · món, trừ 4.000 | 56.025 / 25 | 9,684 ms |
| WP10 · hòm, trừ 5.000, hoàn 0 | 55.025 / 25 | 11,987 ms |

Phiên đọc độc lập xác nhận 12 commit chính: mỗi ca có một ván, Elo 1200/1200, chính chủ nhận đúng vật phẩm và biên nhận, một lần trừ tiền, mỗi tài khoản chỉ có một dòng thưởng +25. Gửi lại cùng mã không phát sinh ghi thêm. Khoảng đo SQL có chồng, nhưng ACK commit phía client không chồng; không đo trực tiếp thời điểm commit DB hoặc khoảng giữ khóa. Không quan sát 40P01 trong sáu ca; phục hồi từ lỗi 40P01 vẫn **NOT RUN**. Không dùng DB29 để dựng lại lỗi lịch sử.

## 3. Giới hạn và bàn giao

Giữ nguyên FAIL lịch sử 40P01 W04-W01 và FAIL mua Horrorfic cũ trên R3.2. Kết quả SQL trên dữ liệu giả không kiểm hàng chờ gateway đích, GoTrue/PostgREST, Chrome hay worker/Stockfish thật. AI App phụ trách luồng worker độc lập; không gộp bằng chứng hai bên. Giữ W05, PR2, P04 tạm dừng; SEC-020 chờ quyết định riêng. Chưa tích hợp patch test hoặc patch câu chữ, không sửa candidate/nhánh sản phẩm, không tạo DB35, không merge/deploy/thay Render hay truy cập production.

Chỉ công bố các tệp được lọc trong thư mục này. Dùng sha256sum -c SHA256SUMS từ thư mục tải về để kiểm.
