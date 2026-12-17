# Gate 01 · H04: kết thúc chờ mà không mở lệnh mua mới

**Gate 01 BLOCKED.** Bản thử Web/SQL tách riêng để điều phối kiểm. Không thay bốn patch DB31/DB32 đã bàn giao, candidate R3.2, nhánh sản phẩm hoặc môi trường đích. Không chuyển W05/PR2/P04. Không tự chấm điểm B2/B3.

[Đầu vào và cách dựng](inputs.md) · [Ma trận](matrix.tsv) · [Checksum](SHA256SUMS)

## Cách xử lý

- `unknown` nghĩa là chưa xác định, không phải thất bại hoặc đã hủy. Tải lại và nút kiểm tra chỉ đọc. Không dùng tuổi giao dịch, tình trạng mạng hay hạn báo giá để cho phép mua lại.
- Chỉ khi người chơi bấm và xác nhận **Kết thúc chờ**, DB mới phân xử theo chủ tài khoản và cùng UUID, dùng khóa chung của các đường ghi có UUID. Nếu lệnh mua đã commit, trả lại biên nhận (hoặc số tiền đã biết đối với lịch sử chỉ có ledger). Nếu chưa commit, ghi trạng thái hủy bền vững; lệnh mua cùng UUID đến sau không được trừ/cấp. Không có hoàn tiền thủ công và không suy đoán vật phẩm.
- Chỉ mở lại thao tác mua mới khi đã đọc được kết quả cuối cho các ý định đang chờ. Mất phản hồi của chính lệnh kết thúc chờ không tự phát lệnh nào: tải lại/kiểm tra để đọc hoặc người dùng chọn lại **cùng lệnh kết thúc chờ**. Mua mới luôn cần một xác nhận riêng.

## Kết quả

**PostgreSQL 17.12:** H04 13/13, hồi quy biên nhận 7/7, báo giá 6/6. PGlite Shop 15/15 trên 33 SQL. Đã thử cả hủy trước và ghi trước trên hòm; kiểm đơn bộ/món qua checkout có UUID, đổi chủ, hết hạn, đọc độc lập, restart và tạm dừng ghi vẫn đọc được. [Patch SQL và chi tiết](sql/sql-report.md).

**Web:** TypeScript và build đạt; 1.109/1.109 ca Vitest. [Patch Web](web/shop-pending-web.patch) · [Báo cáo](web/web-report.md).

**Chromium thật, Auth/RPC giả lập loopback:** 8 nhóm đạt trên đúng cây Web cuối. Kiểm mất phản hồi lệnh kết thúc chờ, tải lại chỉ đọc, hai tab không tự gửi mua, giữ biên nhận đã ghi và không nhận kết quả nhầm tài khoản. [Bằng chứng trình duyệt](browser/).

## Tương thích và quay lui

[Ma trận client/RPC và thứ tự khóa](browser/compatibility-and-locks.md) · [Đối chiếu áp hai patch độc lập](root-apply-check.txt).

Các RPC cũ không mang UUID không thể được che chắn bằng quyết định hủy theo UUID. Không xem việc đóng nút ở giao diện mới là đã dừng toàn bộ client cũ. Phải có kế hoạch ngừng nhận thao tác mua mới và giữ đường đọc đúng chủ cho tab đang chờ. Khi quay lui, giữ biên nhận, ledger và trạng thái hủy đã commit; không quay lui bằng cách bỏ hàng rào DB, xóa dấu hủy hoặc đảo tiền. Việc sử dụng quyền, retention và chịu tải của môi trường thật chờ quyết định riêng.

Chưa kiểm xuyên Chrome → GoTrue/PostgREST → DB33 thật. Không tái hiện deadlock; kết quả không thay W04 lịch sử. Sau bàn giao, chờ phân công tiếp theo.
