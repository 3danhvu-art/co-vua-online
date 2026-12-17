# Gate 01 · Bản thử biên nhận mở hòm H01–H06

**Gate 01 BLOCKED.** Hai patch riêng để điều phối rà và cho phép kiểm độc lập, không phải bản phát hành. Không sửa candidate R3.2, 30 SQL đã ghim, nhánh sản phẩm, Render hay production. W05, PR2 và P04 vẫn dừng.

[Đầu vào đã ghim](inputs.md) · [Tương thích và quay lui](handoff.md) · [Ma trận](matrix.tsv) · [SHA-256](SHA256SUMS)

## Cơ chế

- DB ghi kết quả mở, đợt cấp vật phẩm, debit và refund trong cùng giao dịch, theo chủ tài khoản đã xác thực và UUID lần mở, ràng buộc loại hòm. Luồng cũ và mới dùng chung cơ chế quay với cùng khóa ví hiện có. Luồng mới đọc kết quả cũ trước kiểm kệ, không quay hoặc ghi thêm. Dữ liệu chỉ có ledger trả số tiền có thể đối soát, không phỏng đoán vật phẩm. Chỉ chủ tài khoản đọc qua RPC; không mở quyền đọc bảng riêng cho browser.
- Web lưu mã trước khi gửi, không fallback sang RPC cũ. Khi chưa rõ, khóa lần mở mới và thao tác kiểm tra chỉ đọc; đọc không thấy bản ghi không đồng nghĩa đã hủy. Biên nhận và số dư hiện tại tách riêng; ví, sổ, kho được đọc lại. Một lần mới cần xác nhận riêng. Tab cùng origin/tài khoản dùng Web Locks, không có cơ chế lưu an toàn thì không nhận lần mở mới. Không thay quote guard hay bố cục #112.

## Kết quả

**SQL DB31:** PostgreSQL 17.12, 7/7 kiểm biên nhận và 9/9 hồi quy ranked; PGlite 15/15 Shop trên đủ 31 migration. Đã kiểm DB30 có dữ liệu → DB31 và khởi động lại, quyền đọc, hai phiên bản cùng mã, rollback không còn biên nhận dở dang và tạm dừng ghi mà vẫn đọc được biên nhận đã chốt. [Patch SQL, cách dựng và kết quả](sql/sql-report.md).

**Web #112:** 1.092/1.092 kiểm thử, 111/111 tệp. Kiểm kiểu và build đều thoát mã 0. [Patch web](web/chest-receipt-web.patch) · [Báo cáo web](web/web-report.md).

**Chromium 158:** 9 nhóm kiểm đạt trên đúng cây web đề xuất; trình duyệt thật, dịch vụ/Auth giả lập loopback. Tải lại lấy đúng kết quả đã commit mô phỏng ở cả hai nhánh; hai tab chỉ gửi một lệnh cho lần xác nhận đang xét. Trường hợp không thấy biên nhận vẫn chờ; lần mở tiếp theo yêu cầu xác nhận riêng và không ghi đè khoản +25 mới. [Báo cáo trình duyệt](browser/browser-scope.md).

## Điều chưa xác nhận

Phân biệt PostgreSQL thật với cấu hình vai trò local, PGlite và Chromium dùng RPC giả lập. Chưa coi đây là kết quả xuyên GoTrue/PostgREST hay kiểm độc lập AI App. Chưa xử lý Q01–Q04, chưa đóng lỗi lịch sử W04, không thay điểm Gate. `unknown` vẫn chưa kết luận terminal; vòng đời biên nhận và hỗ trợ trường hợp thiết bị khác/xóa lưu trữ cần quyết định riêng.
