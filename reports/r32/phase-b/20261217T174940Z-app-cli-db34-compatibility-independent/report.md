# Gate 01 R3.2 · Kiểm độc lập tương thích Shop trên DB34

**Gate 01 vẫn BLOCKED.** [Ma trận](matrix.csv): **27 PASS, 1 FAIL, 7 NOT RUN**. FAIL là khả năng mua Horrorfic của R3.2, không phải khoản trừ sai. Đây là kiểm App/CLI trên staging, không phải duyệt phát hành hoặc tự đóng B3. [Quyết định điều phối 869d3c8](https://github.com/3danhvu-art/co-vua-online/blob/869d3c83c0cfb312758e16c76207f03bddfa532f/reports/r32/coordinator/shop-compatibility-review.md) là đầu nhánh đã đọc trước khi bắt đầu. Không đổi patch, mã/ngữ cảnh candidate, nhánh sản phẩm, Render hoặc production. Không merge, deploy, hạ schema hay chuyển W05/PR2/P04.

## Đầu vào và môi trường

Đã đối chiếu [8/8 patch nguyên byte Git với SHA-256](provenance.json), thực hiện thêm một lượt xác minh trên Windows. SQL DB33 `218ef2242474880f7d103273df74ffc765018d69` → DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. Manifest 33 SQL đầu không thay đổi; SQL mới `20261217060000_shop_purchase_admission.sql` SHA-256 `d2c980c4c5fae2d503a0acf7adddea612cfcf283a4896455c5fdcac71690a7ce`. Web #112 `19967977a38fafa9b2faffea4bf867ac34eb0462` áp lần lượt DB31–DB34, cây cuối `9488e6029a32b4801474292bf529146c6e0e7b11` (riêng `web/` `cf21953e0362ae4738cceab60f3cff101ff19fdd`).

Windows Docker cô lập, PostgreSQL 17.12, GoTrue và PostgREST thật, Chrome qua loopback. Tài khoản giả; chỉ đổi chế độ của DB dùng một lần từ kênh quản trị cục bộ. Báo cáo tách chứng cứ Chrome, API đã xác thực, catalog và đọc mã. Không tính kết quả mock của Web vào App.

## Nâng DB33 → DB34 và đối soát trước khi đổi

[SQL/API độc lập: 6/6 đạt](sql34-populated-upgrade.json). Native DB33 có một biên nhận hòm (trừ 5.000, một món, ví 55.000), một biên nhận bộ (trừ 32.000, sáu món, ví 28.000), một dấu hủy và một báo giá chưa dùng. Băm dữ liệu nghiệp vụ trên cùng DB trước/sau migration cho kết quả như nhau; báo giá cũ giữ nguyên, chưa gắn phiên mở DB34.

**Giới hạn phép thoát hàng chờ:** lớp nhận thử nghiệm chuyển một lệnh mua hợp lệ tới PostgREST thật, sau đó ngừng nhận lệnh cũ mới. Một lần gửi lại bị chặn tại lớp thử, không đến DB. RPC upstream đã trả và một phiên chính chủ độc lập đã đọc được biên nhận trong khi ACK phía khách bị giữ. Khi trả nốt ACK, bộ đếm lệnh đã nhận về 0 rồi mới nâng schema. Đây là đối soát **một đợt đã biết, đã commit trước nâng cấp**, không phải chứng cứ DB33 đang chạy đồng thời với migration hay hàng đợi gateway production đã rỗng.

DB34 mặc định `paused`, revision 0. Một phiên PostgreSQL khác và PostgREST đã đăng nhập đọc độc lập **sau commit** chuỗi `paused(0) → quoted_only(1) → paused(2) → quoted_only(3)`. Khi dừng không cấp báo giá; qua các lần đổi vẫn đọc đúng hai biên nhận và dấu hủy. Quyền quản trị chế độ chỉ ở role dịch vụ trong DB thử, không đưa khóa vào Chrome. Kiểm catalog không có quyền app truy cập trực tiếp bảng riêng; RLS và `READ COMMITTED` được đối chiếu.


## Web DB34: tạm dừng, mở lại, báo giá và số dư

| Ca Chrome DB34 | Kết quả đối chiếu |
| --- | --- |
| Đổi chế độ và báo giá cũ còn hạn | Một phiên độc lập xác nhận `paused(6) → quoted_only(7) → paused(8) → quoted_only(9)`. Khi dừng, một lần gọi cấp báo giá đối chứng trả `shop_paused`, không sinh hàng báo giá; checkout cũ không ghi. Khi mở lại, chính báo giá đó **vẫn còn hạn theo thời gian** nhưng v2 trả `quote_changed / purchase_mode_changed`. Chỉ xác nhận mới trên UI gửi một v2 mới, hòm trừ 5.000 một lần, cấp một món, còn 55.000. Lượt xác nhận ổn định dùng tải lại sau đổi chế độ, không chứng minh hộp đang mở tự cập nhật mà không reload. |
| Món lẻ | Mua thật qua v2: một xác nhận, một khoản trừ 4.000, một món, còn 56.000. |
| Bộ giảm giá | 32.000 → [28.800 nhưng nút mua đang khóa](Q01-new-preview-blocked.png). Báo giá cũ không viết. Đóng bằng **Not now**, xác nhận kết thúc chờ mã cũ rồi mới xác nhận mua mới: hai ID, hai lần thử checkout nhưng một khoản trừ 28.800, năm món, còn 31.200. |
| Ví hiện tại | Hòm trùng còn 56.750 sau trừ 5.000/hoàn 1.750. Cộng hợp lệ 321 trong fixture rồi tải lại, ví vẫn **57.071**; một lần đọc biên nhận và không có lệnh ghi mới. |

Giữ đủ [lượt đầu](chrome-db34-primary-B3-policy-cycle.json), [lượt tiếp](chrome-db34-primary-B3-policy-cycle-retry.json) và [lượt chu kỳ ổn định](chrome-db34-primary-B3-policy-cycle-stable.json). Hai lượt đầu có assertion chưa hoàn tất ở hộp báo giá hoặc đếm lượt đọc khi reload; không gán lỗi sản phẩm cho những bước đó.

## Đã ghi trước tạm dừng, Chrome nhận sau hoặc mất phản hồi

[Timeline Chrome/API thật](chrome-db34-inflight.json) ở một ca bộ Minimalist, lấy lúc gửi upstream làm mốc 0 ms: đọc hết phản hồi PostgREST ở 3.329 ms, phiên khác đối chiếu ví/sổ ở 5.599 ms, lệnh tạm dừng trả ở 8.038 ms và phiên độc lập thấy `paused` ở 9.427 ms. Chrome vẫn chưa có kết quả lúc đó; chạy lỗi vận chuyển ở 9.536 ms. **DB đã commit trước pause**; không đo thời điểm DB nhận nội bộ hoặc thực thi chồng lên lệnh pause.

Trong Chrome [tạm dừng](DB34-paused-notice.png), **Kết thúc chờ** trả [đúng biên nhận bộ](DB34-paused-recovered-bundle.png): một khoản trừ 32.000, sáu món, còn 28.000. Không ghi thêm, không biến giao dịch đã trả tiền thành hủy. Khi `paused` và sau mở lại, gọi API cùng ID của chính chủ qua **cả v1 lẫn v2**: mã đã ghi trả nguyên biên nhận, mã đã hủy trả `cancelled` **kèm đúng requestId**. Kiểm này dùng một dấu hủy đã tạo trước khi pause, chưa thử **tạo mới** dấu hủy trong khi paused. Báo giá và checkout mới bị chặn lúc dừng; mã báo giá chưa dùng của phiên cũ bị từ chối khi mở lại dù chưa hết thời gian.

## Phiên bản cũ, tab mở sẵn và quay lui frontend

[Bằng chứng 10 tổ hợp Windows Chrome](versions-aggregate.json): cả 10 giữ nguyên ví 60.000, sổ và kho; PASS là **chặn ghi an toàn**, không phải mua được hay giao diện báo rõ.

| Web trên DB34 | `paused` | `quoted_only` |
| --- | --- | --- |
| R3.2 | Horrorfic niêm yết 40.000 nhưng `buy_skin` trả HTTP 500/P0002. | Cùng lỗi. Không khôi phục đường mua cũ. |
| #112 nguyên bản | Một `open_chest` trả HTTP 500/P0B30, UI báo lỗi chung. | Cùng hành vi, không ghi. |
| Web biên nhận DB31 | `open_chest_with_receipt` trả `shop_paused`; UI vẫn chờ. | `shop_update_required`; UI vẫn chờ. |
| Web báo giá DB32 | Lấy báo giá trả `shop_paused`, không xác nhận; UI báo không đọc được báo giá, chưa gửi mua. | Có thể xin được báo giá, nhưng lệnh cũ v1 trả `shop_update_required`; UI vẫn chờ. |
| Web kết thúc chờ DB33 | Tương tự DB32. | Tương tự DB32; API tra cứu/kết thúc chờ không phải đường mua mới. |

Tab DB33 đã mở báo giá khi Shop mở, sau khi một phiên độc lập thấy pause vẫn bấm được xác nhận; **một lệnh tới DB** và nhận `shop_paused`, không thay đổi dữ liệu. Quay lui riêng frontend **DB34 → DB33 → #112**, giữ schema DB34: giao dịch v2 đã ghi một lần (hòm 5.000, còn 55.000) vẫn có biên nhận. DB33 hiển thị lại, #112 không có bảng phục hồi; API chính chủ trả kết quả không đổi, ví/sổ/kho không đổi. Không hạ DB và không mở lại RPC cũ để hỗ trợ quay lui.

## Web DB34 ghép DB33 và hai điểm lệch mock

- [Chrome ghép DB33 thật](chrome-db34-on33.json) nhận 404/PGRST202 từ RPC chế độ, hiện **“Cần cập nhật”** ở cả tiếng Việt và Anh ([ảnh tiếng Việt](B3-DB34-needs-update-vi.png)). Chrome khóa nút mua, không xin báo giá/mua/kết thúc chờ trong các ca này. Một biên nhận cũ của chính chủ vẫn đọc được; lịch sử Chrome khớp hai dòng sổ, ví 55.000. [Lượt khởi tạo tunnel lỗi](on33-setup-first.json) dừng trước khi Chrome chạy, giữ riêng.
- Đối chứng mất kết nối riêng lúc đọc chế độ hiện [“Purchase mode could not be verified. Shop is read-only for now.”](B3-DB34-network-unverified-en.png), **khác** thiếu RPC. Không suy ra toàn Shop chỉ đọc: phiên bản có resolver vẫn có thể phân xử yêu cầu cũ khi chủ tài khoản chủ động chọn, và thao tác đó có thể ghi dấu hủy. Ca mất kết nối của App kiểm không có mã đang chờ; không đo tạo dấu hủy ở đúng trạng thái này.
- **Nhãn đúng là “Not now”**, khớp `shop.later` gốc #112 và [hộp thoại Chrome thật](Q01-new-preview-blocked.png). Kết quả API thật ở trên đối chiếu phát hiện thứ hai: kết quả đã ghi/hủy được trả trước khi từ chối theo pause hoặc phiên báo giá, và phản hồi `cancelled` có đúng mã. [Lượt điều chỉnh bộ giả lập của AI Web](https://github.com/3danhvu-art/co-vua-online/blob/ec83b1a7694ab0feff94ca7cdb55421c741b8a0c/reports/r32/web/20261217T174943Z-web-db34-browser-recheck/report.md) tách riêng; không dùng 12 ca mock đó để tính kết quả App.

## Tái lập và giới hạn phát hành

1. Dùng đúng tám patch đã ghim, kiểm `git apply --check --index` và manifest ở bản sao SQL/web riêng. Dựng DB33 có dữ liệu với tài khoản giả. Đối chiếu lệnh cũ đã biết qua lớp thử, tách DB commit khỏi ACK, rồi mới nâng bản sao đã đối soát. Không suy ra hết giao dịch chỉ từ một thời gian chờ.
2. Trên DB34, kiểm chế độ từ phiên khác sau commit. Đếm độc lập cấp báo giá, checkout, đọc và resolver. So hàng sổ/ví/kho trước/sau; kiểm báo giá từ phiên trước và xác nhận mới, tế nhị lưu nguyên các lượt chạy lỗi.
3. Chuyển frontend trên cùng DB34 để tra cứu; không hạ schema. Các ca legacy dùng đường hòm quan sát được hoặc `buy_skin` của R3.2, chưa đo từng đường mua bộ/món cũ trên Chrome. Chưa chứng minh hàng đợi gateway thật, giao dịch DB cũ còn đang xử lý khi cắt chuyển, hai tác vụ DB34 chạy chồng nhau hoặc Worker ranked thật. W04-W01 lịch sử không đổi.
4. Chỉ công bố bằng chứng đã lọc và [SHA256SUMS](SHA256SUMS). Đã dọn toàn bộ tài nguyên QA riêng; staging sẵn có vẫn khỏe. Bàn giao điều phối, chưa tự đóng B3 hay duyệt Gate.
