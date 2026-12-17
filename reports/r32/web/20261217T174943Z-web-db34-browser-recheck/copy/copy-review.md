# B3 · Rà câu thông báo khi chưa xác minh được chế độ mua

**Phát hiện về câu chữ, không phải lỗi cho phép mua hay thay đổi quyền.** [Phân công 869d3c8](https://github.com/3danhvu-art/co-vua-online/blob/869d3c83c0cfb312758e16c76207f03bddfa532f/reports/r32/coordinator/shop-compatibility-review.md), đúng cây Web DB34 `9488e6029a32b4801474292bf529146c6e0e7b11`. Không sửa sản phẩm, không sửa hai lượt lỗi Chromium trước.

## Kết quả

- [Thông báo VI/EN](https://github.com/3danhvu-art/co-vua-online/blob/87442181fe231352d5061db53227f0dc83e8a045/reports/r32/web/20261217T172546Z-web-shop-compatibility/web/shop-b3-web.patch#L24-L49) nói “Shop hiện chỉ dùng để tra cứu” hoặc “Shop is read-only for now”. Điều này đúng nếu hiểu **không mua mới**, nhưng quá rộng vì người có giao dịch đang chờ vẫn được chủ động kết thúc chờ. [Điều kiện khóa Shop](https://github.com/3danhvu-art/co-vua-online/blob/87442181fe231352d5061db53227f0dc83e8a045/reports/r32/web/20261217T172546Z-web-shop-compatibility/web/shop-b3-web.patch#L405-L422) dùng để chặn mua, không để chặn đối soát.
- [Luồng xác nhận riêng](https://github.com/3danhvu-art/co-vua-online/blob/2b36f1e40573ba30712f06335b276ace70c0cdce/reports/r32/web/20261217T165445Z-web-shop-pending-resolution/web/shop-pending-web.patch#L362-L382) không phát lệnh lúc mở hoặc đóng hộp. Chỉ sau xác nhận mới gọi [RPC cùng mã và chủ](https://github.com/3danhvu-art/co-vua-online/blob/2b36f1e40573ba30712f06335b276ace70c0cdce/reports/r32/web/20261217T165445Z-web-shop-pending-resolution/web/shop-pending-web.patch#L780-L795). [SQL](https://github.com/3danhvu-art/co-vua-online/blob/2b36f1e40573ba30712f06335b276ace70c0cdce/reports/r32/web/20261217T165445Z-web-shop-pending-resolution/sql/db33-shop-resolution-sql.patch#L80-L102) trả lại quyết định đã có; nếu chưa ghi và đủ điều kiện, có thể **lưu dấu hủy**. Đây không phải mua, khấu trừ, cấp món hay hoàn điểm.
- [Fixture Web](db34-copy-review.qa.test.tsx) dùng component thật và RPC giả trong mạng loopback. [Bốn ca](copy-review-results.tsv): cả hai ngôn ngữ với hòm và bộ đang chờ. Mỗi ca có đúng hai lần đọc biên nhận (mở trang, bấm kiểm tra), một lời gọi kết thúc chờ (sau xác nhận), **0 lần cấp báo giá, 0 lần mua**. Hai nút mua vẫn khóa cả sau khi nhận dấu hủy giả vì chế độ mua chưa xác minh. Đóng bằng **Để sau / Not now** không gọi RPC kết thúc chờ. [Log lọc](copy-review-verification.txt) 4/4, exit 0. Chưa chạy PostgreSQL, GoTrue hoặc PostgREST trong fixture này.
- Fixture chọn lỗi mạng của phép đọc chế độ để hiện trạng thái *chưa xác minh*; thiếu RPC (PGRST202) là *cần cập nhật*, không phải nhãn này. Mode/RPC/cờ không hợp lệ bị chặn ở UI; revision chỉ là tín hiệu cho UI khi có, còn DB V2 kiểm epoch có thẩm quyền. Không suy ra bảo mật hay quyền ghi từ banner.

## Đề xuất chỉnh riêng nếu được duyệt

- **VI:** “Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.”
- **EN:** “Purchase mode could not be verified. New purchases are unavailable for now.”

Có thể thêm câu riêng cạnh giao dịch chờ: “Bạn có thể kiểm tra biên nhận hoặc yêu cầu kết thúc chờ.” / “You can check for a receipt or request to end the wait.” Giữ xác nhận riêng và các chốt hiện tại. Chỉ sửa câu chữ, không tính là hoàn tất B3 hoặc bằng chứng triển khai.
