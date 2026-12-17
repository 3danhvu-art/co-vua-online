# B3 · Đề xuất SQL DB34 cho chế độ tạm dừng và chỉ mua có báo giá

**Kết quả thử nghiệm, chưa duyệt phát hành. Gate 01/B3 không đổi.** Đầu vào [bàn giao 11e0832](https://github.com/3danhvu-art/co-vua-online/blob/11e0832/reports/r32/coordinator/shop-pending-review.md). Không thay sáu patch đã ghim, R3.2, gốc Web H04 hay bất cứ migration nào trong 33 tệp DB33. Không ghi nhánh sản phẩm, môi trường thật hoặc chính sách thật.

| Mục | Định danh |
| --- | --- |
| DB33, cây chỉ có supabase | `218ef2242474880f7d103273df74ffc765018d69`, so 33/33 SQL |
| DB34 cây SQL thử | `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, so 34/34 SQL; 33 tệp đầu giữ nguyên |
| [Patch DB34](db34-shop-admission-sql.patch) | SHA-256 `71a9c66c6e79018e66d58fe1441422a033f9518c00a7686f3e0e26d089d59dd2` |
| Migration thêm `20261217060000_shop_purchase_admission.sql` | blob `f78bc3fa7ce32e85abd1c1a782998ca0690e850d`; SHA-256 `d2c980c4c5fae2d503a0acf7adddea612cfcf283a4896455c5fdcac71690a7ce` |
| [Manifest DB34](db34.sha256) | SHA-256 `d7f54317558033444de48ab5159c1b6139c0bf1b8b80c7766bea69935fd6ea76`; bản sao thứ hai [apply/check](db34-apply-check.txt) |

## Hợp đồng thử

| Chức năng | paused, mặc định DB34 | quoted_only |
| --- | --- | --- |
| `get_shop_purchase_mode()` | Auth, chỉ đọc: mode, revision, checkoutRpc, quotesEnabled=false, resolveEnabled=true | Auth, cùng shape; quotesEnabled=true. Gợi ý UI, không cấp quyền mua |
| `get_shop()` và hai RPC đọc biên nhận | Giữ đọc; ví/kho phía server không đổi. Kết quả chính chủ trả paid/cancelled/legacy/unknown theo DB33 | Như paused |
| `get_shop_quote` | `shop_paused`; không cấp/lưu báo giá mới | Cấp báo giá mang revision hiện tại. Tab cũ cũng có thể xin báo giá, nhưng không thể ghi bằng cửa checkout cũ |
| `checkout_shop_quote_v2` | Auth + expected_owner. Trả chứng cứ có sẵn theo đúng mã/sản phẩm hoặc `shop_paused`; không ghi mới | Cửa duy nhất thử nhận mua. Gọi lại đúng dữ liệu cho mã đã ghi. Báo giá chưa tiêu từ revision trước hoặc DB33 bị `quote_changed`, lý do `purchase_mode_changed`; kể cả còn hạn. Phải dùng báo giá mới và xác nhận lại |
| `resolve_shop_pending` | H04 tiếp tục, chỉ do người chơi yêu cầu; kiểm bằng chứng hoặc ghi dấu hủy cùng mã; không mua, không hoàn tiền | Như paused; không suy từ lỗi tạm dừng/hết hạn rằng đã hủy |
| `set_shop_purchase_mode` | Chỉ service_role; không cấp quyền runtime sang anon/authenticated, không đưa vào frontend | Như paused, thay revision mỗi lần đổi thật |

Mã đã thanh toán hoặc kết thúc chờ không bị lão hóa vì đổi chế độ. Mọi lookup kiểm chính chủ. Nếu báo giá của biên nhận không còn, dùng RPC đọc theo UUID, không đoán từ SKU. Dữ liệu lịch sử chỉ có sổ vẫn chỉ trả mã/trừ/hoàn, không suy vật phẩm. `shop_paused` và `shop_update_required` là từ chối nhận, **không** chứng minh một lần gọi trước chưa ghi; không được mở khóa một UUID cũ dựa riêng vào chúng. Gửi một ý định mới chỉ sau kết quả cuối của mã cũ và xác nhận mới. Nếu mode/RPC không hỗ trợ, giao diện mới chỉ đọc, không fallback sang mua cũ.

## Năm cửa cũ và tương thích năm Web

| Client | Cửa ghi theo source | Kết quả server đề xuất | Khả năng thông báo cần kiểm riêng |
| --- | --- | --- | --- |
| R3.2 | `buy_skin` | Giữ P0002 đang có; không đưa lại bán | Có thể vẫn thấy thẻ/giá cũ; tab này không tự hiểu tạm dừng |
| #112 nguyên bản | `buy_bundle`, `buy_shop_item`, `open_chest` | Mã mới bị P0B30 cả hai mode; hòm đã hủy vẫn P0H04, đã dùng P0005 | Không hứa thông báo thân thiện, reload theo quy trình bảo trì |
| Web DB31 biên nhận | `open_chest_with_receipt` còn cũ; mua bộ/món dùng các cửa không báo giá | Mã mới trả shop_paused/shop_update_required; biên nhận/dấu hủy vẫn đọc được; bộ/món cũ bị chặn | Decoder cũ có thể hiểu là chưa rõ; không retry mua |
| Web DB32 báo giá | `checkout_shop_quote` dùng chung với DB33 | Không tạo giao dịch mới; biên nhận đúng mã vẫn trả theo hợp đồng | Không tự nhận đúng phiên bản chỉ vì mua cũ từ chối |
| Web DB33 H04 | Cùng `checkout_shop_quote`; `resolve_shop_pending` | Ghi mua bị chặn như DB32, resolve/tra cứu giữ nguyên | Giữ pending chính chủ, không đẩy sang cửa không báo giá |
| Web DB34 B3 | `checkout_shop_quote_v2` | Mua mới chỉ khi quoted_only, báo giá revision hiện hành và điều khoản còn khớp | Thông báo pause/update, hiểu lại báo giá và giữ đối soát |

V2 là biên hợp đồng mới, **không phải chứng thực phiên bản hay một API bí mật**. Server không tin user-agent, header phiên bản hay frontend hiển thị nút; server tự kiểm quyền chủ, trạng thái và báo giá. Không thay giá, công thức thưởng hay nội dung Shop. Đường tính phí riêng tư giữ byte body DB33, trừ tên hàm để đặt vào schema riêng; không đi qua các RPC công khai hiện bị khóa.

## Cơ chế chờ giao dịch hoàn tất và giới hạn

1. Cấp báo giá và checkout v2 lấy khóa `FOR SHARE` trên dòng policy ở đầu giao dịch ở READ COMMITTED. Checkout sau đó kiểm biên nhận, revision và đi tiếp theo thứ tự **policy → ví → danh mục → quyền sở hữu** của DB33. Cửa cũ không còn nhánh ghi, không cần khóa ví hay policy để trả chứng cứ. Resolve vẫn dùng ví riêng, không lấy policy; công cụ chuyển mode chỉ lấy policy. Không thay hệ thống thưởng game/RLS cũ.
2. Setter lấy `FOR UPDATE`, chờ các giao dịch đã được nhận rời khóa. Theo SQL, **chỉ COMMIT thành công rồi đọc lại độc lập mới xác nhận đã tạm dừng**, không lấy giá trị chưa commit làm bằng chứng. Lệnh được nhận trước có thể trả biên nhận hợp lệ, không bị hủy. Lệnh tới trong lúc đổi trạng thái chờ rồi đọc pause; lệnh tới khi paused không ghi mới. Kiểm trực tiếp `pg_blocking_pids` cho hai cạnh chờ thật trong giao dịch chức năng bình thường; không đặt khóa tay, chỉnh timeout hay tái tạo deadlock. Cấp báo giá dùng cùng fence theo mã, chưa đo tình huống đang cấp khi pause. Khóa rộng DB32 vẫn còn; chưa đo p99, starvation, hiệu năng hay phối hợp với các giao dịch nhiều RPC của client đặc quyền.
3. **Chuyển lần đầu từ DB33 không nằm trong fence mới.** Đổi thân hàm không dừng lệnh còn chạy bản cũ. Kế hoạch yêu cầu chặn tiếp nhận ở mọi cổng và client/role có thể ghi, kiểm hàng đợi gateway và giao dịch đang xử lý đến khi không còn writer cũ; đối soát mã/ví/sổ/kho/biên nhận. Không dựa vào ẩn nút, TTL, thu quyền tức thời hay snapshot truy vấn đơn lẻ để chứng minh hết việc. Nếu chưa có log từ mọi đường hoặc không thể dừng writer cũ, không áp patch/không mở lại. Đề xuất này không hạ quyền thực tế và chưa kiểm hạ tầng đích.
4. Rollback frontend: giữ DB34 và toàn bộ bằng chứng, đặt paused bằng đường admin đã duyệt, xác nhận commit và đọc revision riêng rồi để trang quản lý/tra cứu hoạt động. Không đưa writer DB33 trở lại, không xóa dấu hủy, không hoàn/trừ lại lịch sử. Web cũ có thể không hiểu trả về mới; phải giữ người chơi ở trạng thái bảo trì hoặc yêu cầu cập nhật, không mở khả năng thanh toán cho tab cũ. Sau khi kiểm đủ cặp Web/DB và đối soát, thao tác mở lại phải là quyết định riêng; báo giá trước pause không tiêu lại được.

## Kết quả và tái lập

[PostgreSQL native 17.12](db34-native.tap) **11/11, exit 0**, gồm 8 nhóm và 3 ca con. Chạy Node 22.24.0, 33→34 upgrade dữ liệu giả + clean 34, loopback namespace có 0 route ngoài; cấu hình fsync/synchronous_commit/full_page_writes bật. Có đối chứng thực tế cho hòm/bộ/món v2; cổng legacy 0 ghi, transaction trước pause đúng 1 khoản và sau pause 0; biên nhận/dấu hủy cũ đọc được sau restart; một hồi quy B2 32.000→28.800 giữ ví trước lần xác nhận mới, và thao tác hoàn thành review qua SQL trong khi Shop paused vẫn cộng sổ hai bên +25/+25. So ví với tổng sổ, mua với đúng debit/refund và cấp đúng vật phẩm. Bài ranked dùng thực thi RPC worker bằng fixture SQL, không chạy Stockfish. Không dùng suite Shop lịch sử để tuyên bố pass khi hợp đồng ghi cũ của suite đã bị dừng có chủ đích.

Không có GoTrue/PostgREST/Chrome thật trong nhánh kiểm này, không kiểm gateway/cutover/ứng dụng trưởng thành, không kiểm fault trong hạ tầng. Bằng chứng UI ở lane riêng; B3/H04 chỉ thay theo nghiệm thu độc lập. Giữ W04/W05/P04/PR2 và production ngoài phạm vi.

1. Dựng đúng cây DB33 từ các đầu vào đã ghim và đặt bản sao sạch có index tên `db34/`. Kiểm `(cd db34 && sha256sum -c ../db33.sha256)`, dùng `git -C db34 apply --check --index ../db34-shop-admission-sql.patch`, rồi `git -C db34 apply --index ../db34-shop-admission-sql.patch`. Kiểm `(cd db34 && sha256sum -c ../db34.sha256)`.
2. Đặt runner và `loopback-only.py` cùng cấp db34. Dùng Node 22.24.0, ghim cả `embedded-postgres@17.12.0-beta.19` và `@embedded-postgres/linux-x64@17.12.0-beta.19` vào prefix riêng với `EVENT_TEST_POSTGRES_DEPS` là đường dẫn tuyệt đối. Không cần URL, khóa, tài khoản hay DB có sẵn.
3. Trong Linux hỗ trợ unshare: `unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db34-admission.qa.cjs`.
