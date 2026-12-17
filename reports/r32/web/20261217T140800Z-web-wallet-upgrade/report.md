# Gate 01 · DB30 · Hồi quy snapshot đã ghim

**Đủ điều kiện bàn giao hai patch đề xuất để điều phối rà soát độc lập. Gate 01 vẫn BLOCKED.** Giữ W04-W01 FAIL và phục hồi đúng ca W04 NOT RUN. Không xác nhận đã chữa 40P01; không sửa R3.2, mã sản phẩm hay migration gốc. Không PR/merge/push sản phẩm/phát hành/W05/P04.

## Định danh và thứ tự

- Đầu vào báo cáo: `a8312c7743e88d3420069f54035f0fb58e2dc009`, [phiếu điều phối](https://github.com/3danhvu-art/co-vua-online/blob/a8312c7743e88d3420069f54035f0fb58e2dc009/reports/r32/coordinator/wallet-prototype-review.md). R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, tree `490357e7dd05c1a23489ae17b627cb2bed5b096b`. R3.2 tree `da0c1119c77e6cb381c0a1ec07481c92220bf996` giữ nguyên. Pinned main #106 `54037ac003ff38d615d791cb3815863294f73fc9` (20 SQL) và #110 `3ee0e95259cf0d43efb2e059c65d07918fbbbc94` (22 SQL). Đã đối chiếu từng đường dẫn/thứ tự và Git blob. Hai alias lịch sử 7/19 khác tên nhưng byte/hash không đổi; không dedupe theo timestamp đơn lẻ.
- [Manifest fixture](gate01-upgrade-lineages.json) gắn tên, thứ tự, SHA-256 từng SQL; Git blob cho 29 file có sẵn. Phép chạy không tự nhận tệp mới/chưa biết vào snapshot. Hai vùng history có phần đầu cụ thể: #106 = 1–19,23 rồi phần thiếu; #110 = 1–19,23,28–29 rồi phần thiếu. R1 pending seed trước #23 trong clean order; DB29 đã có dữ liệu chỉ thêm #30 khi arm cần. Oracle thực thi cả trước/sau restart, kiểm có hay không Shop ở đúng checkpoint. Đây là lịch sử SQL mô phỏng theo Git, không phải audit migration ledger hoặc trình tự triển khai DB đích.
- Hash manifest [DB29](db29.sha256) `4ef5633eb35f4ff4715ef777c66b503304b79970b1fc32404de81f6783d372c4`, [DB30](db30.sha256) `babf9d19d032e1b3615b395d610317785200ce82ba998e6b9d0dd63cb523abde`; 29 đầu giống byte. File 30 `20261217020000_wallet_settlement_profile_lock.sql` vẫn `314eeb546f2f5cdb7b9a6b6b8e2602c3d00b3b14ba327444d91c2a59d811fbee`, đúng mẫu đã ghim trước. Không thay nội dung SQL trong lượt sửa fixture.

## Hai patch tách biệt

| Tệp (review-only) | Phạm vi | SHA-256 |
|---|---|---|
| [wallet-upgrade-fixture-only.patch](wallet-upgrade-fixture-only.patch) | Chỉ `gate01-upgrade.test.cjs` và manifest fixture JSON. Dựng đúng hai lịch sử; giữ assertions cũ và thêm bằng chứng thực tế. | `ac6fa4bb7bd83625cfa7ab00160e646228691b0ae0d35f6f00921f7f311dcc1a` |
| [wallet-lock-proposal.patch](wallet-lock-proposal.patch) | Chỉ thêm SQL30; một thay đổi vào đúng câu khóa hồ sơ của trigger settlement, không sửa `record_game`. | `380710cafa9eb07a8140eb658ae692707956691e915238c3a56849659c6008e3` |

Gốc áp patch là **bản compose DB29** (R3 + đúng hai SQL Shop và test Shop nguyên bản từ #110), không phải bare R3 có 27 SQL. Đã `git apply --check --index` riêng từng patch lên gốc này, rồi áp chung ở Git index sạch khác; [kiểm lại](combined-apply-check.txt) đủ 30 hash và file test áp xong trùng byte test đã chạy. Fixture-only áp trước để chạy DB29 và giữ kết quả; SQL-only mới dùng để kiểm DB30. Hai tệp patch chỉ là hồ sơ trong nhánh báo cáo, chưa áp vào nhánh sản phẩm. Bản QA [rollback](rollback-trigger.qa.sql) chỉ phục hồi định nghĩa hàm cũ trong DB dùng một lần, không xóa migration, không hoàn/ngược giao dịch đã commit, không phải hướng dẫn rollout thật.

## Kết quả

| Bộ | DB29 | DB30 |
|---|---:|---:|
| Test nguyên trạng trước việc sửa fixture | 13/14; 1 FAIL legacy `P0002` | 12/14; `P0002` và lỗi xếp SQL30 trước R1 trong fixture main-only |
| Cùng suite với fixture đã sửa, Node 22.24.0 + native PostgreSQL 17.12; chạy DB29 trước DB30 | **15 PASS / 1 FAIL** | **15 PASS / 1 FAIL**, **không có FAIL mới** |
| 5 ca lineage có fixture đã sửa (tính trong 16 ở trên) | **5/5** | **5/5** |
| Shop nguyên trạng PGlite | **15/15**, bộ cũ giới hạn tại SQL29 | Bản đối chứng cũ vẫn chỉ SQL29; không tính vào DB30 |
| Shop bổ sung đủ 30 SQL, PGlite 0.6.3 | N/A | **15/15**, nguyên byte assertions Shop, check đủ 30 + trigger hiệu lực trong **mỗi** fixture |
| Native DB30 functional harness, chạy lại với cùng SQL hash | N/A trong lượt này | **13/13**, gồm nghiệp vụ bundle/item/chest, Elo liên hoàn, đổi màu, ví/sổ, thiếu tiền, thử lại, rollback trong QA |

FAIL chung được bảo lưu: test gốc `gate01-baseline.test.cjs` gọi `wpoint_shop_test.sql`, RPC `buy_skin` hiện trả `P0002 skin not for sale` do thiết kế Shop V2. Không skip, không đổi/khôi phục RPC để xanh. Log nguyên trạng trước chỉnh fixture còn nguyên, chỉ lọc đường dẫn. Hai lượt nháp khi viết fixture lộ lỗi import và giả định thiếu bước backfill #106; lượt kết luận đã sửa đúng fixture, không sửa SQL hay hạ assertion gốc.

- **Clean và R1 pending**: recorder chuẩn, quyền/RLS, đúng clock; ván pending không có thưởng trước review, chốt sau review và còn đúng sau restart. Không chốt lại ván cũ.
- **#106 → DB29/30**: ví, ledger mua cũ, một skin mua cũ, replay và khoản thưởng cũ giữ nguyên. [SQL Shop 010000](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/supabase/migrations/20261217010000_shop_v2_prices_chests.sql#L88-L93) thêm đúng hai quyền Sakura hợp lệ (avatar/frame), **không** debit thêm. Không được hiểu “giữ ownership” là cấm backfill theo thiết kế.
- **#110 → DB29/30**: đã có Shop tại checkpoint; ví, ledger, toàn bộ ownership và replay giữ nguyên sau nâng cấp/restart. Hai lineage giữ trạng thái `legacy` và khoản thưởng vốn có, retry đúng UUID không trả lặp.
- **DB29 đã có dữ liệu → DB30**: đối chiếu nguyên OID, owner/ACL, chế độ trigger, `SECURITY DEFINER`, `search_path` và thân hàm; chỉ câu khóa đổi. Sau restart hai game vẫn đúng, ván chờ chưa chi; review fixture rồi retry đúng UUID chỉ có hai dòng thưởng của ván đó, ván cũ không đổi. Kiểm lại phạm vi recorder và quyền ghi bảng/cột của test gốc.
- **Lock và scope**: PostgreSQL 17.12 (`170012`) native Linux, chỉ loopback/no routes; SQL thủ tục và dữ liệu giả, role/RLS thật nhưng không GoTrue, PostgREST, Stockfish hay browser lane. Không tái hiện đích W04, không thưởng bù, không khóa thủ công; các ca đồng thời cùng ví nếu có chỉ chạy với fingerprint bản phòng ngừa. Không suy từ việc không thấy 40P01 rằng đã sửa sự cố hoặc có thể phát hành.

## Đối chứng AI App độc lập

[App tại `36c944f`](https://github.com/3danhvu-art/co-vua-online/blob/36c944fb01be8aa41475096310e48e1e462b146a/reports/r32/phase-b/20261217T141230Z-app-cli-db29-baseline/report.md) xác nhận hai đường snapshot #106 và #110 tới **DB29 nguyên bản**; dữ liệu lịch sử, ví, ledger và quyền sở hữu giữ nguyên, cùng ID không trả lặp. App không áp DB30. **WP08–10 cùng ví trên DB29: NOT RUN**; App cho biết không chủ động dựng lại tình huống đồng thời đã biết và không có số đo overlap ở các ca này. Không gộp kết quả đó với native DB30 của Web hay gọi là đã đối chứng đầy đủ.

## Tái lập ở môi trường QA riêng

1. Từ clone đọc-only đã có đúng hai commit, lấy toàn thư mục `supabase/` ở R3 vào scratch `db29/`. Sao chép byte chính xác hai migration Shop và `supabase/tests/shop_v2.test.cjs` từ #110; kiểm từ `db29/` bằng `sha256sum -c ../db29.sha256`. Dùng Git index scratch khi dùng `--index`. Tạo bản kiểm sạch thứ hai nếu muốn xác minh hai patch riêng; không ghi lại bất kỳ branch nào.
2. Áp fixture-only vào `db29/`, sao chép bản đã áp sang `db30/` (không dùng chung filesystem/index nếu chạy đồng thời); áp SQL-only vào `db30/`, kiểm `sha256sum -c ../db30.sha256`. Tránh chuyển hướng văn bản PowerShell làm đổi byte. Lưu nguyên log test gốc trước khi áp fixture nếu chạy lại.
3. Xác nhận `node --version` trỏ đúng **22.24.0** trước khi chạy (không mặc định Node trên PATH), dùng gói native/wrapper **17.12.0-beta.19** đã ghim (xem [runtime](runtime.txt)), và `@electric-sql/pglite@0.6.3` trong scratch riêng. Ghim cả `embedded-postgres` và `@embedded-postgres/linux-x64` khi dùng npm Linux, xác minh native banner/integrity, đặt `EVENT_TEST_POSTGRES_DEPS` thành đường dẫn tuyệt đối đến prefix và `EVENT_TEST_PGLITE_PATH` thành đường dẫn tuyệt đối đến PGlite. Không dùng URL/credential thật. Runner bên dưới yêu cầu Linux với user/network namespaces và UID 1000 trong namespace; không giả định Windows hỗ trợ wrapper.
4. Tại thư mục cha của `db29` và `db30`, đặt các helper `*.qa.cjs`, `loopback-only.py` và `rollback-trigger.qa.sql` được kèm. Dùng shell Bash và chạy lần lượt, **giữ exit code 1 biết trước** của suite native khi duy nhất là P0002, không biến thành exit 0/“all passed”:

```sh
unshare --user --map-root-user --net python3 loopback-only.py node --test db29/supabase/tests/gate01-{baseline,draw,durable,settlement,upgrade}.test.cjs
unshare --user --map-root-user --net python3 loopback-only.py node --test db30/supabase/tests/gate01-{baseline,draw,durable,settlement,upgrade}.test.cjs
unshare --user --map-root-user --net python3 loopback-only.py node shop-full-chain.qa.cjs
QA_WALLET_ARM=db30 unshare --user --map-root-user --net python3 loopback-only.py node --test verify-wallet.qa.cjs
```

Giữ kết luận ở mức **đề xuất đủ điều kiện rà soát**. Việc xác minh độc lập trên stack có GoTrue/PostgREST/worker và điều kiện cutover/rollback thật vẫn thuộc điều phối; hòm/giá W04 vẫn mở. Không đặt SQL thử trực tiếp vào thư mục sản phẩm ở bất kỳ nhánh nào.
