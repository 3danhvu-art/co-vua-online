# Gate 01 · Đề xuất DB31 · Biên nhận mở hòm

**SQL QA đạt: biên nhận 7/7, hồi quy ranked đã chọn 9/9, kiểm Shop đủ 31 SQL 15/15. Gate 01 vẫn BLOCKED.** Chỉ bàn giao để rà soát. H01–H06 có bằng chứng ở mức SQL; không gộp với kết quả UI hay tuyên bố đã chạy toàn stack. Không thay báo giá bộ/món (Q01–Q04), W05, PR2 hoặc P04.

Theo [phiếu điều phối](https://github.com/3danhvu-art/co-vua-online/blob/eddfee297aee32e79d60e2bf51281bf4c0272c05/reports/r32/coordinator/db30-independent-review.md) và [đề xuất H01–H06](https://github.com/3danhvu-art/co-vua-online/blob/eddfee297aee32e79d60e2bf51281bf4c0272c05/reports/r32/web/20261217T130517Z-web-wallet-review/shop-ui-proposal.md). Web #112 `19967977a38fafa9b2faffea4bf867ac34eb0462` có patch/bằng chứng riêng.

## Đầu vào và patch

- DB30 tree `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca` đã xác minh cùng [30 SHA-256](db30.sha256); không đổi byte của lịch sử hay fixture đã ghim.
- [Patch chỉ SQL](db31-chest-receipts-sql.patch), SHA-256 `376d1226342a459b4a62cf15e5da03a6e8bdc776e3ddb73c7832e6e004ebfe`. Thêm một migration `20261217030000_shop_chest_receipts.sql`, SHA-256 `82d070b20c2ed8401da0a9586caf8d301b496d2fca4364baac7fa73d918d16b7`, Git blob `02a9132a35da20921395ac80c9230d3505a08f95`.
- [Apply check](db31-apply-check.txt): `git apply --check --index`, áp vào bản sao khác, `git diff --cached --check`, xác minh đủ 31 SHA và 30 tệp đầu không đổi. DB31 tree `a80884fcc54f50c2f287c798fd8a094976ca805b`; [manifest 31 tệp](db31.sha256), SHA-256 `c717fe30d978de2d2a5544cdced8a0065c6891fd82b83e9ad4aab0757d38f81e`.

## RPC và tính tương thích

| RPC | Hành vi |
|---|---|
| `open_chest_with_receipt(p_chest_id text,p_request_id uuid,p_expected_owner uuid)` | So tài khoản của ý định với `auth.uid()` trước đọc/ghi. Không khớp: `42501`, không ghi. Cùng mã đã commit trả đúng receipt trước kiểm kệ; khác loại hòm trả `22023` không ghi. Nếu chưa thấy receipt, đọc lại sau khi khóa ví có sẵn rồi mới mở khi vẫn chưa có dữ liệu. |
| `get_chest_receipt(p_request_id uuid)` | Chỉ đọc theo chủ xác thực; không có tham số chọn tài khoản khác. Trả `{status:'committed',receipt:{requestId,chestId,chest,skinId,prize,items,debit,refund,balanceAfter}}`, hoặc `{status:'legacy',requestId,debit,refund}` nếu có đúng khoản ledger lịch sử nhưng thiếu biên nhận, hoặc `{status:'unknown'}`. Không đoán loại hòm, giải hoặc grants lịch sử; dữ liệu cũ mơ hồ không cho phép tự mở thêm. |
| `open_chest(p_chest_id text,p_request_id uuid)` | Giữ tên, signature/OID/owner/ACL, JSON và lỗi nghiệp vụ cũ. Cùng mã vẫn `P0005` nếu hòm còn bán. **Lần mở mới từ bản cũ sau DB31 cũng ghi receipt**, không phục dựng giải từ ledger trước DB31. |

Hai writer dùng cùng bản thân [hàm quay DB30](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/supabase/migrations/20261217010000_shop_v2_prices_chests.sql#L286-L365) trong schema kín; giữ nguyên thân hàm, giá, odds và luật hoàn. Receipt được ghi trong **cùng giao dịch** với debit, refund và grants, lấy giá trị thực từ ledger/outcome. Khóa ví hiện hữu, guard ledger và khóa duy nhất (chủ, mã) phối hợp giữa hai phiên bản. Không thêm FK hay khóa hồ sơ, không đổi settlement DB30. Biên nhận theo ứng dụng chỉ insert; bảng private, RLS bật, không grant trực tiếp cho anon/authenticated/service_role. Không quyết định chính sách xóa theo vòng đời tài khoản trong patch.

`balanceAfter` là số dư **tại giao dịch**, không phải ví hiện tại. UI làm mới ví/hòm thư đồ riêng. Không có receipt lúc đọc hoặc lỗi mạng không chứng minh giao dịch đã hủy.

## Kết quả SQL

Môi trường Linux x86_64, Node 22.24.0, PostgreSQL native **17.12** (`170012`, wrapper/Linux native `17.12.0-beta.19`), fsync/full_page_writes/synchronous_commit on. Chỉ loopback và không có route ngoài, role/dữ liệu QA. Không GoTrue, PostgREST, Chromium, Stockfish hay gateway mất phản hồi trong lane này.

| Hạng mục | Chứng cứ |
|---|---|
| H01–H03 · nhận món/trùng | Native: mỗi ý định đúng một debit 10.000; nhận mới 1 món/hoàn 0, trùng hoàn 3.500/không cấp thêm. Phiên chủ khác của cùng tài khoản đọc đúng outcome đã commit. Chỉ chứng minh đối soát SQL, không phải browser mất mạng. |
| H04 · QA rollback | Phiên độc lập thấy unknown khi giao dịch chưa commit. Sau rollback không receipt, debit hoặc cấp món dở. Không suy rộng rằng unknown luôn là rollback. |
| H05 · hai tab / hai phiên bản | Cùng ID giữ một debit/receipt; đọc lại sau đổi kệ vẫn đúng. Chủ khác không thấy dữ liệu; khẳng định tài khoản đã đổi bị chặn không ghi. SKU khác bị từ chối. Bản cũ lặp vẫn P0005. |
| H05 · nâng tại chỗ | Hòm hợp lệ trước nâng DB30 chỉ đối soát được ledger và không tạo giải; dùng lại intent không trừ mới. Cùng đường legacy sau DB31 ghi biên nhận hoàn chỉnh nhưng trả shape cũ; kiểm OID/owner/ACL không đổi. |
| H05 · chặn ghi thử | Tạm ngừng cả hai writer trên DB giả, chủ vẫn đọc receipt; dữ liệu ví/ledger/ownership giữ nguyên. Không chạy thay đổi quyền này trên máy thật. |
| H06 · lần mở khác | Xác nhận riêng với ID mới có debit khác. +25 phát sinh sau lần đầu không thay receipt cũ; cả hai outcome vẫn đọc đúng sau restart. |
| Shop và ranked | PGlite 0.6.3 nạp **31 migration**, xác minh RPC receipt và trigger DB30 ở mọi fixture; giữ nguyên byte assertions Shop, 15/15. PostgreSQL native 9/9 ở các module draw/durable/settlement (19/20, UUID, quyền/nghiệp vụ review phù hợp). Fixture lịch sử DB29/30 cố ý chỉ nhận 29/30, giữ nguyên và không ghi nhận là đã chạy trên 31. |

Ba process exit **0**, 0 skip trong các bài trên. Nháp đầu lỗi alias ở dữ liệu fixture đồ đã sở hữu; chỉ sửa setup, SQL nguyên byte. Không cố tái hiện W04 hoặc kích hoạt deadlock; không ngoại suy sang lỗi cũ hay triển khai.

## Quay lui và tái lập

Rollback UI hoặc tắt checkout không được xóa receipt. Khi chưa xác minh đồng bộ client, giữ ngừng **cả V1 lẫn V2 ghi** nếu cần, nhưng giữ đường đọc theo chủ, receipt, ledger và ownership. Không drop SQL31, restore đè hoặc tự hoàn/đoán kết quả. Không cho tab cũ tạo ID mới dưới danh nghĩa thử lại. Kiểm soát triển khai thật và mọi migration nối tiếp phải được duyệt riêng; patch không kèm destructive down.

Dựng `db30/` đúng cây hợp thành R3 + đúng hai SQL Shop + hai patch DB30 đã rà, tạo bản sao `db31/` và áp patch bằng Git index scratch. Từ `db31/`, chạy `sha256sum -c ../db31.sha256`. Đặt hai runner, `db30.sha256` và `loopback-only.py` bên cạnh. Dùng Node 22.24.0, `EVENT_TEST_POSTGRES_DEPS` là prefix tuyệt đối của embedded PostgreSQL 17.12, `EVENT_TEST_PGLITE_PATH` là đường tuyệt đối đến PGlite 0.6.3. Không dùng credential hoặc URL thật.

```sh
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db31-chest.qa.cjs
unshare --user --map-root-user --net python3 loopback-only.py node verify-shop-db31.qa.cjs
unshare --user --map-root-user --net python3 loopback-only.py node --test db31/supabase/tests/gate01-{draw,durable,settlement}.test.cjs
```

Tất cả thử trên DB mới, không thay nhánh, không push, PR, merge, deploy hoặc kết nối production. Chờ rà soát và kiểm độc lập trước bất kỳ quyết định phát hành nào.
