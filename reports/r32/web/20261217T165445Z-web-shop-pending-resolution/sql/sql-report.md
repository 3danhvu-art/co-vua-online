# H04 · Đề xuất SQL DB33 kết thúc chờ theo mã mua

**Kết quả:** bản thử SQL H04, không phải phê duyệt Gate 01 hay phát hành. Không có thay đổi nhánh sản phẩm/CSDL thật. Mốc giao việc [df048e2](https://github.com/3danhvu-art/co-vua-online/blob/df048e2e2d7340387f98216b09642d3c0c72df36/reports/r32/coordinator/shop-quote-review.md). Giữ nguyên bốn patch DB31/32; không thay mã frontend trong bản vá SQL này.

| Đầu vào/ra | Định danh |
| --- | --- |
| DB32 gốc, chỉ cây có thư mục supabase | `6cdcc03fc4f104916cc8fb739b0134d95d91c1f4`, 32/32 migration đúng SHA-256 |
| DB33 sau áp đúng một migration | `218ef2242474880f7d103273df74ffc765018d69`, 33/33 đúng SHA-256, 32 tệp đầu giữ nguyên |
| Bản vá SQL | [db33-shop-resolution-sql.patch](db33-shop-resolution-sql.patch), SHA-256 `08311c0178dfbc1f805bc668f67d411786490c914a9759a72b1b14350432c2e4` |
| SQL mới 20261217050000_shop_pending_resolution.sql | blob `9eca6b0355a3e04bcad102c2af2093acd9ad37da`; SHA-256 `bc106aa65ef3d20c975562ec029d84b374d0aa10250682a92b482bffe967e570` |
| Việc áp bản vá | [db33-apply-check.txt](db33-apply-check.txt): `git apply --check --index` rồi áp vào bản sao thứ hai, mã cây và hai manifest khớp |

## Hợp đồng

`resolve_shop_pending(p_request_id uuid,p_expected_owner uuid)` là lệnh ghi **chủ động**. Kiểm `auth.uid()` trùng chủ đã lưu, không thể dùng tham số để chỉ định tài khoản khác. Tất cả cửa có UUID lấy lại khóa của **ví hiện có**, trước khi kiểm quyết định. Nếu đã có thanh toán, trả nguyên biên nhận `committed`, hoặc đúng dữ liệu cũ `legacy` với mã, trừ, hoàn; không suy vật phẩm. Nếu chưa có, ghi đúng một dấu hủy độc lập theo cặp (chủ tài khoản, UUID) và trả `{"status":"cancelled","requestId":"..."}`. Lặp cùng mã trả cùng quyết định, không trừ hoặc hoàn thêm. Thiếu ví không tạo ví hay dấu hủy; trạng thái vẫn không biết.

`get_shop_checkout_receipt` và `get_chest_receipt` chỉ đọc; cái thứ hai vẫn chỉ trả biên nhận hòm hoặc dấu hủy, không giả biên nhận bộ/món. Không thấy, lỗi mạng, `quote_expired`, `quote_changed` hoặc `unavailable` chưa chấm dứt một ý định. Đối với kết quả chưa rõ, chỉ kiểm tra hoặc cho chủ động gửi lại **lệnh kết thúc chờ** cùng mã; không tự gửi lại lệnh mua, xóa mã, đổi mã hay đảo tiền. Web chỉ cho tạo ý định khác khi chính chủ nhận được biên nhận hoặc xác nhận hủy đúng mã. Biên nhận lịch sử không thay số dư hiện tại.

**Khóa.** PostgreSQL `READ COMMITTED` là yêu cầu với các cửa UUID và lệnh resolve. Hàm từ chối isolation ảnh chụp cố định (SQLSTATE 25000) để lần đọc sau khi chờ không quyết định trên ảnh cũ. Khóa theo thứ tự ví → tra quyết định → (chỉ checkout) danh mục và quyền sở hữu theo DB32. Lệnh resolve không lấy khóa bảng danh mục/kho của DB32. Có thể vẫn phải chờ khóa ví; cơ chế này không đo p99, độ trễ giữa nhiều người, không xử lý deadlock W04 và không đổi bộ khóa bảng của DB32. Các cửa ghi nội bộ vẫn không cấp truy cập cho public/anon/authenticated/service_role; dấu hủy có RLS, không cung cấp REST bảng công khai. Phát hành cần xác nhận isolation/ACL/route thực tế và rà mức đồng thời; không dùng owner/DBA hoặc đường ghi mới bên ngoài các cửa đã kiểm.

## Cửa cũ và điều kiện chuyển

| Cửa | DB33 thử nghiệm | Điều kiện trước rollout/rollback |
| --- | --- | --- |
| `checkout_shop_quote` (Web DB32/33, hòm/bộ/món) | Báo giá vẫn cần; mã hủy trả đúng dấu hủy trước xử lý kệ; mã đã thanh toán giữ quyết định trong phạm vi sản phẩm; không mở lại hòm | Chỉ Web H04 hiểu hủy. Không chuyển sang lệnh mua cũ khi thấy hủy hoặc RPC thiếu |
| `open_chest_with_receipt` (Web DB31) | Tuân theo mã hủy; giữ biên nhận cũ; UUID đã ràng buộc với bộ/món bị từ chối | Vẫn không có chốt báo giá; client DB31 cũ có thể tiếp tục hiển thị chưa rõ khi thấy hủy |
| `open_chest` (#112/v2 cũ) | Tiếp tục shape thành công cũ; ID hủy cùng chủ bị từ chối P0H04, ID đã dùng P0005; ví thiếu fail closed | Có UUID nhưng không có expected_owner hay báo giá; không bảo đảm tính liên tục tài khoản nếu tab rất cũ đổi thực thể đăng nhập trước khi gửi. Chặn ghi cũ và cho tải lại đúng cặp; không tự mở đường thay thế |
| `buy_bundle`, `buy_shop_item` (Web Shop V2 cũ) | Không UUID, không có cam kết kết thúc chờ/báo giá, giữ nguyên định nghĩa | Cần ngừng nhận mua từ client cũ trong cutover; không tạo tombstone thay cho mã chưa từng có |
| `buy_skin` (R3.2/Shop cổ) | Không UUID; stub Shop V2 P0002 như trước | Không bật lại. Cần trạng thái tạm ngừng rõ ràng, không giả khả dụng |

Nếu dừng bản thử, giữ DB33 và tất cả biên nhận/dấu hủy. Chặn nhận lệnh mới, giữ đọc cho chính chủ và không đưa lại writer DB32/DB31 bỏ kiểm dấu hủy. Nếu phải quay frontend cũ, khóa đường ghi cũ và không mở lại mua từ tab cũ chưa xử lý. Đã thử freeze quyền thực thi bảy RPC ghi/resolver **chỉ trên fixture**; biên nhận và dấu hủy vẫn đọc được. Không có kế hoạch drop/downgrade SQL hoặc hoàn tiền lịch sử. Dấu hủy sở hữu theo cặp chủ/mã và giữ qua khởi động lại. Chưa duyệt tốc độ nhận/lưu, hạn mức, cleanup, xử lý xóa tài khoản hay lưu lâu dài; xóa dấu hủy khi lệnh muộn còn có thể đến là không an toàn. Không tự dọn dữ liệu.

## Bằng chứng và giới hạn

- Bài H04 native: 8 nhóm cấp cao + 5 ca con, **13/13**, bao gồm 2 thứ tự ghi/hủy, bấm lại hai session, từ chối hết hạn, chỉ đọc trước khi đến, rollback rồi đọc và restart, chủ sai, không có ví, isolation khác, upgrade có dữ liệu DB30/31/32 và freeze ghi. Đối chiếu số dư bằng tổng sổ, số/từng dòng sổ, món/skin, số biên nhận và dấu hủy. Trường hợp hai session gửi tự nhiên có đúng một quyết định; không đo chồng SQL hay tạo lịch khóa. Kiểm mất trả lời bằng bỏ qua kết quả gọi và đọc từ session khác/giả lập xác nhận bất định ở mức giao dịch: không cắt mạng hoặc thay gateway.
- Kiểm lại **7** ca biên nhận DB31 và **6** ca báo giá DB32 trên cây DB33; runner chỉ đổi vị trí/mốc migration. Shop gốc **15** ca trên PGlite với 33 migration, giữ byte phần assert; đổi mốc fixture và xác nhận RPC DB33 tồn tại trước khi cấp dữ liệu. Xem [exits](final-exits.txt) và các TAP.
- Bản thử trước của runner bị lỗi dựng kệ chỉ có hòm, rồi thiếu tên hiển thị fixture. Một lần chuyển runner hồi quy áp DB31 hai lần. Giữ các lượt nháp riêng, không tính vào lượt cuối; SQL không đổi giữa các lượt. Không bỏ hoặc hạ điều kiện assert nghiệp vụ.
- Node v22.24.0, PostgreSQL 17.12 (`server_version_num=170012`; cả `fsync`, `synchronous_commit`, `full_page_writes` bật), PGlite 0.6.3. Linux network namespace chỉ `lo`, 0 route IPv4. Đây là SQL native direct với vai trò Auth giả, không phải GoTrue/PostgREST, Chrome hay mạng thật. Kiểm thử Web và nâng cấp xuyên suốt thuộc lane khác, không suy ra từ kết quả này. Gate 01, B2/B3, W04/W05, PR2 và P04 không đổi.

## Tái lập trên bản sao

Dựng đúng cây DB32 đã ghim theo quyết định, kiểm 32 SQL. Ở thư mục mới có cây này tên `db33/` với index sạch, áp và kiểm patch bằng `git -C db33 apply --check --index ../db33-shop-resolution-sql.patch` rồi `git -C db33 apply --index ../db33-shop-resolution-sql.patch`. Kiểm manifest từ gốc `db33/` với `sha256sum -c ../db33.sha256`. Đặt các runner, manifests và `loopback-only.py` cùng cấp `db33/`. Dùng bản cài tách biệt: Node **22.24.0**, `embedded-postgres@17.12.0-beta.19` và `@embedded-postgres/linux-x64@17.12.0-beta.19` ghim riêng, PGlite 0.6.3. Đặt `EVENT_TEST_POSTGRES_DEPS` là đường dẫn tuyệt đối tới prefix thử và `EVENT_TEST_PGLITE_PATH` tới gói PGlite tuyệt đối. Linux cần hỗ trợ user/network namespace, writable scratch và Python 3; không thay bằng DB gắn sẵn. Không cần URL, khóa hay tài khoản thật.

```sh
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db33-pending.qa.cjs
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db31-receipts-on-db33.qa.cjs
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db32-quotes-on-db33.qa.cjs
unshare --user --map-root-user --net python3 loopback-only.py node verify-shop-db33.qa.cjs
```
