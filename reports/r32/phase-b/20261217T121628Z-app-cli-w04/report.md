# W04 · Windows staging: Shop, hòm và ví ranked

**Kết luận W04: FAIL. Gate 01 vẫn BLOCKED.** Một lỗi chốt thưởng khi có giao dịch Shop đồng thời, một lỗi giao diện báo thất bại sau khi hòm đã ghi giao dịch, và một lệch giá hiển thị khi báo giá đã cũ. Không sửa candidate, không nhập vào main, không deploy, không chạm production và không chuyển P04.

## 1. Shop: sáu tổ hợp Chrome × schema

| Web | DB | Giá và hành vi thấy trong Chrome | Giao dịch / Wpoint | Kết luận tương thích |
|---|---:|---|---|---|
| R3.2 | 27 | Horrorfic 15.000, xác nhận được | `buy_skin` 200, 60.000 → 45.000, 1 skin, 1 debit | Mua được |
| Pinned main | 27 | Không tải được danh mục, không xác nhận được | `get_shop` 404/PGRST202; không ghi ví hay vật phẩm | Không tương thích |
| R3.2 | 28 | Horrorfic 15.000, xác nhận được rồi báo không bán | `buy_skin` 500/P0002; không trừ tiền, không cấp skin | Không tương thích; chẩn đoán |
| Pinned main | 28 | Minimalist 12.000, xác nhận được | `buy_bundle` 200, 60.000 → 48.000, 1 debit, 1 skin, 4 parts | Ca thử mua được; **28 chỉ chẩn đoán** |
| R3.2 | 29 | Horrorfic 40.000, xác nhận được rồi báo không bán | `buy_skin` 500/P0002; không trừ tiền, không cấp skin | Không tương thích |
| Pinned main | 29 | Minimalist 32.000, xác nhận được | `buy_bundle` 200, 60.000 → 28.000, 1 debit, 1 skin, 4 parts + 2 extras | Ca thử mua được |

6/6 quan sát khớp đối chứng; **không** có nghĩa 6/6 tương thích. Kết quả W03 legacy `buy_skin` FAIL được bảo lưu. Giá cũ: một thay đổi quyền sở hữu chỉ ở tài khoản giả làm giá thực giảm 32.000 → 28.800 trong lúc hộp xác nhận vẫn hiện 32.000. Thực tế trừ 28.800 một lần, reload thấy 31.200 và đủ vật phẩm. **PASS đối soát tiền, FAIL giao diện giá**; không phát hiện trừ thừa.

## 2. Hòm trên Chrome, pinned main + DB29

| Ý định | Wpoint | Kết quả |
|---|---:|---|
| A1 · xác nhận được | 60.000 → 55.000 | Trừ 5.000 một lần, thêm một khung. |
| A2 · mất phản hồi sau commit | 55.000 → 51.750 | PostgREST 200; gateway thử nghiệm bỏ phản hồi sau khi nhận thành công. Một khoản trừ 5.000, hoàn 1.750 do trùng, không thêm vật phẩm. UI báo lỗi chung và giữ 55.000. |
| A2 · tải lại | 51.750 | Số dư và 4 dòng lịch sử đối soát đúng; không tự mở lại; kết quả mở hòm cũ không được hiện lại. Vẫn có thể xác nhận lần mua mới. |
| A3 · xác nhận chủ động lần mới | 51.750 → 46.750 | ID mới, trừ 5.000 một lần, thêm một bàn; không phải trừ lặp do replay. |
| B1 · một ví giả khác, chắc chắn trùng | 60.000 → 56.750 | Trừ 5.000, hoàn 1.750 (35%), không thêm quyền sở hữu; lịch sử khớp sau tải lại. |

Phát lại từng ID A1/A2/B1 riêng biệt: HTTP 500/P0005, không đổi ví, ledger hay quyền sở hữu. Harness hòm ghi PASS vì xác nhận được chính xác kết quả kiểm thử; **trạng thái giao diện A2 là FAIL**. A2 chỉ quan sát nhánh vật phẩm trùng, không ngoại suy sang mất phản hồi khi thật sự nhận món mới. Hai lần dừng sớm của harness (giả định mã HTTP và chọn nhầm sự kiện ACK cũ) được giữ riêng, không tính là lỗi sản phẩm mới.

## 3. Shop đồng thời chốt thưởng ranked: FAIL

PostgreSQL trả `40P01` (deadlock) ở nhánh chốt thưởng. Mua Minimalist thành công, ví 60.000 → 28.000, đúng một dòng trừ 32.000 và đủ quyền sở hữu. Ván vẫn pending, Elo không đổi và không có dòng thưởng +25 cho bên nào. Không quan sát thấy trừ lặp hoặc chứng minh mất điểm vĩnh viễn. **Khôi phục ván này: NOT RUN**; không đánh dấu PASS từ một lần chạy hay fixture khác. Dữ liệu review là tổng hợp; đây là kiểm định giao dịch DB thật, không phải xác minh Stockfish. Lần dừng harness trước giao dịch được giữ riêng; không đảo kết quả FAIL thật.

Khuyến nghị điều phối giữ chặn tích hợp: xử lý tính nhất quán khi cập nhật ví/thưởng đồng thời, xác nhận phục hồi pending theo đường hỗ trợ, và làm rõ trạng thái mua chưa chắc chắn trước khi cho rằng người chơi nên mua lại. Không tự áp dụng sửa đổi.

## 4. Quyền trên cả 27/28/29

Mỗi mốc: 24/24 kiểm tra EXECUTE cho 6 RPC đạt, chỉ service_role có quyền theo ACL kiểm thử; 16/16 kiểm tra quyền ghi trực tiếp trên bảng và 208/208 quyền ghi theo cột của `games` bị từ chối đúng như kỳ vọng; RLS bật. Xem [số liệu ACL](acl-summary.json). Đây không phải phê duyệt Security Gate. Kết quả composite FAIL Phase B R3.2 trước đó không thay đổi.

## Bằng chứng và phạm vi

- [Ma trận](matrix.csv), [Chrome Shop](shop-matrix.json), [ca giá cũ](shop-stale-price.json), [log hòm](chest-result-final.jsonl), [ví ranked đã lọc](wallet-concurrency.json), [ACL](acl-summary.json).
- [Nguồn và môi trường](provenance.md), [checksum bản công bố](SHA256SUMS). Chỉ lưu dữ liệu giả, ID bí danh, trạng thái và số tiền cần đối soát; không đính kèm HAR, token hay trace chi tiết qua mạng. Không có ảnh chụp trong lượt W04; bằng chứng UI là snapshot có cấu trúc từ Chrome.

Ma trận: **16 PASS, 3 FAIL, 0 BLOCKED, 1 NOT RUN** (20 hàng; một PASS quan sát từ chối không phải là tương thích). Đọc bàn giao ở `0fe26a175eebd8f58988c41b2b3ff18b72f9c816`; cập nhật hồ sơ trên nhánh báo cáo tại đầu nhánh mới nhất. Bên nhận tiếp theo: **AI điều phối**, đối chiếu W02; không tự duyệt phát hành.

Tái kiểm tra chức năng: dựng ba DB riêng theo [nguồn migration và phiên bản](provenance.md), mở Chrome với context sạch theo từng cặp web/schema, dùng tài khoản giả mới, đối chiếu giá trên hộp xác nhận, RPC, ví, ledger và quyền sở hữu trước/sau reload. Kiểm tra checksum bản tải từ nhánh bằng `sha256sum -c SHA256SUMS`. Không có công thức kích hoạt deadlock hoặc trace thô trong báo cáo công khai.
