# Web · Kiểm lại thông báo Shop DB34

**PASS cho đề xuất test riêng. Gate 01 vẫn BLOCKED.** Phần này chỉ kiểm Web; không kết luận về W04, PostgreSQL, worker hoặc môi trường phát hành.

Theo [phân công tại `ffad9e0`](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/coordinator/db34-handoff-review.md), giữ nguyên [patch câu chữ đã công bố](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/web/20261217T181920Z-web-db34-copy-handoff/copy/db34-mode-unknown-copy.patch). [Patch test riêng](db34-mode-unknown-test-only.patch) chỉ cập nhật dòng 107, hằng `unknownText` trong `web/src/shop/ShopPage.test.tsx`. Kỳ vọng vẫn là câu Việt ghi trực tiếp trong test, không lấy từ từ điển chạy thật và không nới so khớp. [Bảng tình huống và assertion](assertions-unchanged.txt) giữ nguyên byte: tìm đúng câu, hiện biên nhận của đúng mã, khóa nút mua, chỉ đọc biên nhận đúng mã một lần và không xin báo giá.

| Đầu vào / đầu ra | Mã |
| --- | --- |
| Cây Web DB34 gốc (toàn repo) | `9488e6029a32b4801474292bf529146c6e0e7b11` |
| SHA-256 patch câu chữ giữ nguyên | `6ce38e2625b790fd3815f9d2044a30fc5384698536805baeeb95220dbd0c074f` |
| Cây sau patch câu chữ | `f020bb3376b4ba57ae4f26dbdf2d5847630b8d26` |
| SHA-256 patch test riêng | `ec6ee90e4f5faa7786609af6a27f7359b9eb322251efa492fbedee0debbf265a` |
| Cây cuối (toàn repo) | `15af7511d2db3d0926220da6e632bd6c5240b0d0` |
| Cây cuối (thư mục web) | `cd0051bd5f4b0287c55c8d44941f55a0f5711e37` |

[Kiểm áp patch](apply-check.txt): trên bản sao sạch, chạy `git apply --check --index` rồi `git apply --index` cho patch câu chữ, ghi cây trung gian, sau đó lặp lại cho patch test. Cả hai vượt kiểm tra whitespace. Giữa cây trung gian và cây cuối chỉ khác một dòng test. [Kiểm đầu vào](input-checks.tsv) xác nhận 8/8 patch DB31–34 và 2/2 patch DB30, cùng patch câu chữ đã chốt; không sửa các tệp đó.

| Lượt | Kết quả |
| --- | --- |
| Đối chứng DB34 gốc, Shop không sửa, lượt trước | 47/47, exit 0 |
| Chỉ áp câu chữ, Shop không sửa, lượt trước | **45/47, exit 1**. Hai ca `malformed response` và `network` vẫn tìm câu cũ. Không ghi đè hoặc đổi kết quả này. |
| Áp nối tiếp patch câu chữ và patch test, Shop | **47/47, exit 0**. Hai ca trên đã chạy qua cả các assertion hành vi. |
| Cùng cây cuối, trọn bộ Web Vitest | **111 tệp, 1.119/1.119 ca, exit 0** |
| Cùng cây cuối, prebuild Stockfish, TypeScript `--noEmit`, Vite build | **0 / 0 / 0** |

[Log đã lọc và mã thoát](verification.txt) dẫn đủ hai FAIL cũ và PASS mới. [Log đã công bố của lượt trước](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/web/20261217T181920Z-web-db34-copy-handoff/copy/copy-verification.txt) vẫn nguyên. Mỗi bước trên cây cuối chạy lần đầu, không có lần chạy lại. Log gốc giữ cục bộ, không đưa trace thô vào repo công khai.

**Cách kiểm lại:** dùng phụ thuộc từ lockfile và Node 22.24.0 đã có sẵn, chạy trong bản sao chỉ có loopback. Từ thư mục `web/`, chạy `../node_modules/.bin/vitest run src/shop/ShopPage.test.tsx --reporter=verbose`, rồi `../node_modules/.bin/vitest run --maxWorkers=4 --reporter=default`. Build dùng các bước tương ứng script Web: `node scripts/copy-stockfish.mjs`, `../node_modules/.bin/tsc --noEmit`, `../node_modules/.bin/vite build`. Không chạy Chromium, PostgREST/Auth hoặc worker cho thay đổi test này; việc copy tài nguyên Stockfish trong prebuild không phải kiểm worker.

Không thay mã sản phẩm, bản dịch, SQL hoặc nhánh sản phẩm trong phần này. Không tích hợp, phát hành hay thay quyết định Gate 01.
