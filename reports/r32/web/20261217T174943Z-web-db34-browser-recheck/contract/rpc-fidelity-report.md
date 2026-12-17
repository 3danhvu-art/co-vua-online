# DB34 B3 · Đối chứng đúng hợp đồng cho dữ liệu giả lập v2

**Bằng chứng Web hỗ trợ, không kiểm DB hoặc API thật.** Phân công [869d3c8](https://github.com/3danhvu-art/co-vua-online/blob/869d3c83c0cfb312758e16c76207f03bddfa532f/reports/r32/coordinator/shop-compatibility-review.md). Gốc SQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, migration `20261217060000_shop_purchase_admission.sql` có SHA-256 `d2c980c4c5fae2d503a0acf7adddea612cfcf283a4896455c5fdcac71690a7ce`. Gốc Web đã chốt `9488e6029a32b4801474292bf529146c6e0e7b11`. Không sửa SQL, mã sản phẩm, tám patch hoặc hai lượt Browser FAIL trước đó.

Đọc SQL đã ghim để xác nhận thứ tự, sau đó thử hàm fixture [checkout-v2-contract.cjs](checkout-v2-contract.cjs). SHA-256 helper `8efd45deccdab713e0d34f406e26a568f698a3408e23469693e9b15b51a6056b`. [TAP](rpc-fidelity-source-and-mock.tap) đạt **10/10**, exit **0**, gồm **1 đối chiếu tĩnh SQL và 9 bài kiểm bộ giả lập in-memory**. Kết quả do Node 22.24.0 ghi; không phải phần tiếp theo của 11/11 PostgreSQL native trước đó, cũng không phải Web đang chạy với GoTrue/PostgREST.

| Ca | Điều fixture phải phản ánh |
| --- | --- |
| Trước mọi lookup | Người đăng nhập phải đúng với chủ dự kiến; trạng thái phiên thiếu/chủ khác trả 42501 và chưa đọc map. ID bắt buộc, không dùng sai chủ để tra cứu |
| Mã đã ghi, cùng chủ và sản phẩm | Trả nguyên UUID, vật phẩm, khoản trừ/hoàn và số dư lịch sử trong cả paused và sau mở lại. Không kiểm revision/hạn báo giá để phủ nhận kết quả cũ. Báo giá cùng sản phẩm có thể có quoteId khác |
| Hòm đã ghi, lịch sử chỉ có sổ | Hòm so chestId; dữ liệu cũ chỉ trả debit/refund và mã, không đoán quà. Lịch sử chỉ có sổ chỉ kết hợp được quote hòm, không suy SKU cũ |
| Hủy đã ghi | Trả đúng `{status:'cancelled',requestId}` trước pause/revision/hạn và không cần báo giá. Phép kiểm hỏng nếu fixture đánh rơi hoặc thay UUID |
| Mã trả tiền nhưng SKU/loại lệch | Từ chối 22023 ngay cả lúc paused; nếu báo giá không tồn tại/thuộc chủ khác, checkout không dùng biên nhận để xác nhận sản phẩm. Kênh đọc chính chủ vẫn trả kết quả gốc |
| Chưa có kết quả | Tạm dừng → `shop_paused`; mở nhưng chưa tìm thấy quote chính chủ → `unavailable`; có quote cũ → `quote_changed` với lý do `purchase_mode_changed`; chỉ quote đủ điều kiện mới đi tiếp tới phần kiểm hạn/điều khoản trong fixture Browser |
| Chủ khác, UUID giống nhau | Chỉ đọc kho dữ liệu của chủ đang đăng nhập. Một quote chính chủ B có thể tới bước kiểm tiếp, không hề trả kết quả cũ của A hay tự ghi giao dịch |
| Tính chỉ đọc của bộ đối chứng | So các map trước/sau; không có debit/grant, không tự gửi lại lệnh mua. Hàm chỉ mô hình quyết định, không mô phỏng lock, COMMIT, Web, TTL thực, restart hoặc giao dịch PostgREST |

Hàm kiểm xử lý callback tra cứu theo cặp chủ/mã; Browser phải giữ owner scope khi gắn callback. Đối với thời hạn/giá và hiệu ứng viết, Browser tiếp tục dùng logic fixture của mình **chỉ** khi helper trả `offer`. Không bổ sung RPC vào ứng dụng. Kiểm checkout thử trong unit không phải hành động tự gửi mua lại từ UI.

## Rà câu hiển thị (source-only)

Bản Web ghim dùng `shopv2.modeUnknown`: tiếng Việt “Chưa xác minh được chế độ mua. Shop hiện chỉ dùng để tra cứu.”, tiếng Anh “Purchase mode could not be verified. Shop is read-only for now.” Nếu người chơi vẫn có mã chờ và nút kết thúc chờ hoạt động, chữ “chỉ dùng để tra cứu/read-only” là không chính xác: họ có thể chủ động gọi resolve và DB34 có thể ghi dấu hủy, nhưng không tạo giao dịch mua mới. Hành vi UI cụ thể do lượt Browser kiểm riêng. Đề xuất sửa bản dịch khi được duyệt: “Chưa xác minh được chế độ mua. Chưa thể mua mới; bạn vẫn có thể kiểm tra giao dịch hoặc kết thúc chờ.” / “Purchase mode couldn't be verified. You can't make a new purchase, but you can still check a pending purchase or end waiting.” Không sửa product trong lượt này.

## Tái lập unit

Đặt hai tệp .cjs cùng cấp; dùng Node 22.24.0 và trỏ `DB34_SQL_SOURCE` tới SQL nguyên byte đã ghim (tệp local sau dựng đúng DB34, không cần container, credentials hay mạng). Chạy `DB34_SQL_SOURCE=/path/to/pinned-db34-migration.sql node --test verify-checkout-v2-contract.cjs`. Các bài kiểm nhận fixture synthetic, không tạo cơ sở dữ liệu. Gate 01/B3 không tự đổi.
