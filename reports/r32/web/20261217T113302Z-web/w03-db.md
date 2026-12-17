# W03 · Thử DB PostgreSQL cô lập cho Gate 01 R3.2

**Đường nâng cấp DB thử nghiệm: có bằng chứng dương. Một test gốc sau Shop vẫn FAIL đúng hợp đồng legacy. Gate 01 BLOCKED; không tích hợp hoặc phát hành.**

## Đầu vào và cách kiểm

- R3: `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, tree `490357e7dd05c1a23489ae17b627cb2bed5b096b`. Lấy nguyên 27 migration/test từ Git ở đúng revision.
- Main để lấy đúng 2 SQL và test Shop gốc: `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`. Không lấy toàn bộ thư mục migration của main (22 tệp / 20 timestamp; hai trùng).
- `20261217000000_shop_v2_bundles_singles.sql`: Git blob `93ba11820a8d2841ee46063e481fcd409266b8f0`, SHA-256 `226cb5970fb897f3fd586a3a67b9c6632006db683b57383d1a557a123a5daf62`.
- `20261217010000_shop_v2_prices_chests.sql`: Git blob `13b62d6d47ad2cc8489dcea84ba748be18c8c513`, SHA-256 `289b436eb234b1bb2da3a7c5e2f3c1154ffc1fb62f1dd959de7fb5b0ef3fa541`.
- Test Shop nguyên văn: `supabase/tests/shop_v2.test.cjs`, Git blob `a43ae4d2119f7b3bf6292111c5c68cec4bd62e8c`. Manifest kèm SHA-256 của cả 27 SQL R3 và 29 SQL trong chuỗi thử mới.
- Node v22.24.0 / npm 11.21.3. Binary native báo nguyên văn `postgres (PostgreSQL) 19.0`; gói phân phối `embedded-postgres@19.0.0-beta.20` và gói native cùng phiên bản đóng gói chỉ bind loopback, không dùng Unix socket, mỗi cluster/temp dir riêng, kiểm `fsync`, `full_page_writes`, `synchronous_commit` đều `on`. R3 harness tạo vai trò/bảng Auth giả, không có GoTrue/PostgREST; Shop gốc chạy riêng bằng `@electric-sql/pglite@0.6.3`; `SELECT version()` báo `PostgreSQL 19.0 (PGlite 0.6.3) on wasm32-unknown-emscripten`, Emscripten 6.0.13 (32-bit). Review trong phép đo W03 là fixture RPC, **không** phải lần chạy Stockfish. Không dùng dữ liệu, khóa, connection string hay hạ tầng dùng chung.

## Bằng chứng đo được

| Bộ hoặc mốc | Kết quả |
|---|---|
| Test R3 gốc trên đúng 27 migration (5 file baseline/draw/durable/settlement/upgrade) | **14/14**, gồm test legacy đã sửa assertion SEC-017 trước đó. |
| Ba DB dựng sạch riêng (27, 28, 29) + một DB 27 chứa dữ liệu nâng tuần tự 28 rồi 29 + tên/version | **5/5** case top-level của harness native riêng, không skip. Fresh 29 ghi và đọc lại SAN/5+3 đúng, một ván 19 ply với 10+0 không rated, ván 20 ply chờ review không cộng sớm. |
| Cùng test R3 gốc không sửa trên 29 migration | **13 PASS / 1 FAIL**, không skip. `gate01-baseline.test.cjs:42` gọi `wpoint_shop_test.sql`; `buy_skin` trả `P0002 skin not for sale`. Test này đòi hợp đồng mua cũ, Shop V2 chủ đích ngừng bán bằng RPC đó. Đã thấy fail thực tế; không đổi verdict thành PASS. |
| Bộ test Shop V2 gốc với cả hai SQL (PGlite) | **15/15**, không skip; giá/rotation, ownership, bundle/item, chest và quyền. |
| Nâng cấp đúng dữ liệu giả trên cùng DB | Mốc 27 có 3 game (1 không đủ ply, 1 đã settlement, 1 pending), 2 ownership, 5 dòng ledger. Hai migration không đổi các snapshot game/SAN/clock, Elo, ví, ledger, ownership. 4 trường loadout nhận đúng skin legacy sau chuyển đổi. `buy_skin` mua/equip thành công 1 lần mỗi route ở mốc 27 với đúng fixture bật SKU như test gốc; 0 giao dịch thành công sau Shop (4 lần gọi native, 2 checkpoint × 2 route, đều P0002); `get_shop` trả 2 bundle/6 món khi có schema, chest catalog chuyển từ bản trung gian sang bản cuối. |
| Sau nâng cấp 29 | Ván đã trả giữ đúng 2 dòng ledger. Ván pending giữ 0 ở 27/28/29 cho đến khi review fixture được xác nhận; sau hoàn tất và retry cùng UUID có 2 dòng cho ván đó, tổng game vẫn 3. Một mua Shop hợp lệ có đúng 1 bút toán trừ và 1 ownership; người khác không thấy ownership; tất cả ví bằng tổng ledger. Delta cụ thể phụ thuộc đối thủ/shop fixture; đây không phải ca Phase B kỳ vọng +25/+25. |
| Vai trò/schema | Từng mốc có đúng một `record_game` và `record_game_durable` 14 arg, chỉ service role, và worker RPC không grant public/anon/auth. Bảng game/ví/sổ/ownership có RLS và không grant write anon/auth. RPC Shop buyer cho authenticated, không anon/PUBLIC. Xác minh quyền bằng catalog và read owner thực, không chạy flow xâm nhập. |

Mốc **28 là schema trung gian, không thể phát hành riêng**. Lần tích hợp sau (nếu được duyệt) phải giữ bài kiểm tra mua legacy nguyên vẹn trên đúng mốc trước Shop và chạy native invariants/test Shop trên mốc hoàn chỉnh, không nới assertion để gộp xanh. Chưa kiểm lịch sử migration DB đích hay snapshot divergent không có nguồn gốc đã xác minh; không suy ra có thể sửa ledger migration theo timestamp. Kết quả W03 không chứng minh Supabase/Auth/PostgREST, readiness Stockfish của Phase B, UI, tích hợp main #108–110 hay an toàn chuyển tiến trình R3. Candidate R3.2 không được áp/thay đổi.

## Tái lập trên máy kiểm thử đã được phép

Dùng bản clone đọc riêng và thư mục tạm đã có trước; kiểm đúng hai commit. Không nạp `.env` dự án hoặc bất kỳ URL/khóa thật. Các lệnh dưới chỉ tạo file cục bộ và clusters giả loopback qua harness R3.

```bash
# Thực hiện từ repo chỉ đọc, sau khi có đúng hai commit từ Git.
R3=6ba0e71b3dfab25d5df29201c4aead58c51c7d82
MAIN=3ee0e95259cf0d43efb2e059c65d07918fbbbc94
git rev-parse "$R3^{tree}" # phải đúng tree trên
W03=$(mktemp -d)
DEPS=$(mktemp -d)
mkdir -p "$W03"/{r3,combined}
git archive "$R3" supabase | tar -xf - -C "$W03/r3"
cp -a "$W03/r3/supabase" "$W03/combined/"
for file in \
  supabase/migrations/20261217000000_shop_v2_bundles_singles.sql \
  supabase/migrations/20261217010000_shop_v2_prices_chests.sql \
  supabase/tests/shop_v2.test.cjs
do
  git show "$MAIN:$file" > "$W03/combined/$file"
  test "$(git hash-object "$W03/combined/$file")" = "$(git rev-parse "$MAIN:$file")"
done
# Từ một scratch khác, cài deps kiểm đúng phiên bản bằng Node 22:
npm install --prefix "$DEPS" embedded-postgres@19.0.0-beta.20 @electric-sql/pglite@0.6.3
export EVENT_TEST_POSTGRES_DEPS="$DEPS"
export EVENT_TEST_PGLITE_PATH="$DEPS/node_modules/@electric-sql/pglite"
cd "$W03"
# Đặt w03-native.test.cjs kèm báo cáo vào thư mục này.
node --test w03-native.test.cjs
node --test r3/supabase/tests/gate01-{baseline,draw,durable,settlement,upgrade}.test.cjs
node --test combined/supabase/tests/shop_v2.test.cjs
# giữ nonzero của phép kiểm legacy gốc sau Shop và lưu toàn bộ kết quả
node --test combined/supabase/tests/gate01-{baseline,draw,durable,settlement,upgrade}.test.cjs
```

Không có lần truy cập production/staging dùng chung, push, PR, deploy, thay candidate, viết migration hay sang P04 từ lượt DB này.

