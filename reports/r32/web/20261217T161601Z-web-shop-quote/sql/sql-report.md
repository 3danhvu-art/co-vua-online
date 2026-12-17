# Gate 01 · Q01–Q04 · Đề xuất SQL DB32

**QA SQL đạt; chỉ để rà soát độc lập. Gate 01 vẫn BLOCKED.** Không gộp vào sản phẩm hoặc báo cáo hòm DB31, không xác nhận triển khai. Không thay W04, W05, PR2 hoặc P04. API web được kiểm và đóng gói riêng.

## Định danh và phạm vi

- Đầu vào điều phối: [4182b85](https://github.com/3danhvu-art/co-vua-online/blob/4182b854a8b02edf5a08a9ab9ccc5fb2adca776e/reports/r32/coordinator/chest-receipt-review.md). DB31 đã ghim `a80884fcc54f50c2f287c798fd8a094976ca805b`; [31 hash](db31.sha256) kiểm byte, 31 dòng đầu giữ nguyên. Hai patch DB31 không thay.
- [Patch SQL-only](db32-shop-quote-sql.patch) SHA-256 `1903b141bb9bd3ec84b873035e85587fd073294412475318b547670c5c1d4ade`. Chỉ thêm `20261217040000_shop_checkout_quotes.sql`, SHA-256 `5a144dbddf0740f0f1d70e706271d6149c4d4aa36cb843afa818b0a7f4ab301c`. `git apply --check --index` và áp thử clean index đạt, toàn bộ [32 hash](db32.sha256) đúng. Cây DB32 `6cdcc03fc4f104916cc8fb739b0134d95d91c1f4`.
- Node **22.24.0**, Linux x86_64, PostgreSQL native **17.12** (`170012`, wrapper/native Linux x64 17.12.0-beta.19) và PGlite 0.6.3 cho Shop. Chỉ loopback namespace không có route ngoài, fixture Auth/dữ liệu giả. Không chạy GoTrue/PostgREST, browser, worker/Stockfish thật, hoặc kiểm 40P01/W04 ở lane này. Không tiếp xúc production.

## Hợp đồng và ranh giới nhất quán

- `get_shop_quote(p_kind text,p_item_id text,p_expected_owner uuid)` dùng loại `bundle|item|chest`, kiểm `auth.uid()` khớp chủ. Trả quoted với quoteId, itemId, loại, giá, các món mới và extras, ưu đãi, thời hạn và serverNow; hoặc unavailable. Có bảng riêng để lưu điều khoản thẩm quyền server, **không** ghi ví/sổ khi xem lại giá. TTL tối đa 120 giây, ngắn hơn nếu hết lượt kệ trước. Với hòm, ghi pool/grantable/owned parts cùng odds và **tỷ lệ hoàn exact**; BPS là hiển thị, `duplicateRefundWp` là `floor(giá × tỷ lệ thực)`. Không hứa trước kết quả quay.
- `checkout_shop_quote(p_quote_id uuid,p_request_id uuid,p_expected_owner uuid)` kiểm chủ, gắn cùng ID vào cùng loại/món, một lần tiêu thụ quote cho mỗi ý định được ghi. Không đổi giá/đồ/ưu đãi trong im lặng: `quote_changed`, `quote_expired` hoặc `unavailable` không debit/grant; phải có báo giá mới và xác nhận mới. Hai phiên cùng ID nhận cùng receipt, không mua lại. Nếu gọi lại bằng quote thuộc chủ còn lưu, biên nhận đã commit và hòm DB31 được kiểm **trước hết hạn/kệ**, còn `get_chest_receipt` đọc độc lập với quote. `balanceAfter` thuộc thời điểm giao dịch, không phải ví mới nhất.
- `get_shop_checkout_receipt(p_request_id uuid)` chỉ đọc theo chủ hiện tại; biên nhận đã commit hoặc các trạng thái DB31 legacy/unknown, không nhận chọn user khác, không suy đoán giải cũ và không dùng unknown làm bằng chứng rollback. Bảng private/RLS, không grant trực tiếp; ba RPC chỉ authenticated. Các endpoint DB31 giữ nguyên, **V1/V2 cũ vẫn có thể ghi không cần báo giá**. Bảo đảm của DB32 chỉ cho checkout được bảo vệ. Nếu yêu cầu mọi thao tác đều có báo giá, cần gate/ngừng các đường cũ và test cache/tab trước phát hành, không coi nâng SQL là tự xử lý tương thích.
- Điểm quyết định dùng một `clock_timestamp()` **sau** khóa ví và các barrier theo thứ tự khi checkout, dùng lại chính `p_at` ở việc đối chiếu và ba writer. Các bản timed dùng logic mua/quay đã ghim và chỉ thay nguồn thời gian kiểm kệ; không đụng RPC cũ/odds. Check hết hạn trước ghi và sau khoản chi/grants; nếu hết hạn trong đoạn này, subtransaction phải rollback cả debit, món và receipt. Đối soát lượng trừ và danh sách món thực cấp để fail closed khi không đúng terms.
- **Giới hạn về hiệu năng/điều hành**: bản thử dùng khóa tương thích đọc ở các bảng catalog và khóa cả bảng quyền sở hữu sau khóa ví để chặn cả thay đổi lẫn chèn hàng mới giữa kiểm và ghi. Nó tuần tự nhiều checkout khác tài khoản và chặn thay đổi catalog/ownership trong cửa sổ ngắn. Chưa đánh giá toàn bộ writer quản trị, thứ tự khóa tổng thể, wait/latency hoặc production. Đây là **điểm chặn phát hành**, không phải khuyến nghị triển khai cấu hình khóa đó vào production ngay.

## Bằng chứng

| Nhóm | Kết quả SQL |
|---|---|
| Q01 | Giá bộ **32.000 → 28.800 → 29.600**. Hai quote cũ từ chối không đổi ví/sổ/kho. Chỉ lần tự xác nhận điều khoản cuối mới ghi. |
| Q02 | Giữ 32.000 nhưng extras từ 2 còn 1. Quote cũ bị từ chối; nhận đúng bộ mới khi xác nhận lại. |
| Q03 | Các thay đổi kệ, odds và hoàn đã commit **sau lúc issue, trước khi gọi checkout**; cả ba bị từ chối. Thử 0,35 → 0,35001, vẫn cùng BPS hiển thị nhưng khác rate exact. Check DB wall clock nhận hết hạn dù transaction đã mở trước đó và `now()` không đổi; fixture rút ngắn deadline riêng, không đổi TTL sản phẩm hay ép khóa. Không có debit hoặc grant. Bài này quan sát hết hạn trước checkout; **chưa đo hết hạn trong lúc chờ khóa hay trong lúc ghi/commit**. Guard rollback muộn chỉ được rà nguồn, không ép thời gian để kích hoạt. |
| Q04 | Hai yêu cầu hợp lệ cùng ID tạo một debit/receipt. ID khác không dùng lại quote đã tiêu thụ. Người khác không đọc được; tài khoản không khớp bị từ chối. Một mua bộ + một chốt ván bình thường cùng ví ra **28.025/25**, ledger có đúng hai khoản +25 và một debit, retry không thêm. Chỉ gửi đồng thời bằng hai phiên; **không đo khoảng SQL chồng nhau**, không chứng minh phục hồi worker hay deadlock. |
| DB31 → DB32 | Giữ nguyên receipt DB31 đã có; dùng lại cùng mã sau hết hạn và đổi kệ không mở thêm. H01–H06 trên DB32 giữ hai nhánh trúng/hoàn, rollback, đọc theo chủ, cũ/mới và restart. |

- [Native Q](db32-quote-native.tap) **6/6**, [native H trên DB32](db32-receipt-native.tap) **7/7**, [Shop đủ 32 SQL](db32-shop-full-pglite.tap) **15/15**, giữ nguyên bytes assertions Shop. Ba process exit **0**, không skip. Không dùng nguyên fixture lịch sử cũ vốn chỉ nhận DB29/30 để tuyên bố full regression DB32. Bản nháp Q gặp postcondition do cách ghép JSON trong code thử, rollback an toàn; sửa ngoặc, chạy lại đúng SQL cuối. Không có bản nháp được coi là PASS.

## Unknown, vòng đời, quay lui và tái lập

Đọc lại/kiểm tra chỉ đọc; không tạo UUID mới để giải tỏa unknown. Thiếu Web Locks không phải bằng chứng có thể mua lại: khóa DB bảo vệ **cùng ID**, nhưng không tự đồng nhất hai ID người dùng/browser tạo khác nhau. Ưu tiên giữ pending theo tài khoản/origin, khi thiếu cơ chế phối hợp thì đóng thao tác ghi nếu chưa rõ. Không tự xóa receipt hoặc bỏ qua pending. Trước release cần quota/rate limit phát quote và kiểm dung lượng. TTL xác định có được ghi, **không phải** chính sách xóa. Chỉ xem xét dọn quote hết hạn không dùng sau khi xác nhận không có giao dịch đang ghi; giữ receipt và định danh/tombstone của ý định đã ghi để tra cứu không phụ thuộc việc dọn quote. Không tạo chính sách xóa receipt trong patch.

Quay lui UI hoặc tạm ngừng các endpoint ghi, giữ cả hai đường đọc receipt, ledger, ownership và metadata chống lặp. Không drop/restore đè bảng hoặc bù điểm tự động. Đường cũ nếu còn mở không được viện dẫn là có quote guard; mọi vận hành cần quyết định riêng và không thực hiện trong lượt này.

Dựng `db31/` đúng tree/manifest, copy thành `db32/`, áp patch bằng index scratch và kiểm `sha256sum -c ../db32.sha256` trong bản sao. Dùng Node/gói PG17/PGlite theo phiên bản trên. `EVENT_TEST_POSTGRES_DEPS` là prefix tuyệt đối; `EVENT_TEST_PGLITE_PATH` trỏ cài PGlite. Đặt các harness và `loopback-only.py` ở thư mục cha. Không dùng URL/token sản phẩm.

```sh
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db32-quotes.qa.cjs
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db31-receipts-on-db32.qa.cjs
unshare --user --map-root-user --net python3 loopback-only.py node verify-shop-db32.qa.cjs
```

Không push, PR, merge, deploy hoặc sửa nhánh/candidate. Chờ kiểm độc lập; không tự duyệt Gate.
