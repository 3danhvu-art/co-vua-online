# Các điểm còn mở của biên nhận

**Đề xuất chính sách để điều phối xem xét, không đổi hành vi đang bàn giao.**

- **`unknown` kéo dài:** giữ nguyên ID và chỉ đọc. Hiển thị mã để người chơi liên hệ hỗ trợ và cho phép chính chủ đọc lại; không tự mở lại, thử mua thay, hoàn tiền hoặc xóa ID. Chỉ đánh dấu hủy khi DB chứng minh ý định không thể còn ghi, ví dụ qua một trạng thái terminal được phân xử nguyên tử cùng đường nhận ghi. Không dùng timeout, tuổi của ID hoặc không thấy ledger làm bằng chứng hủy.
- **Thiếu Web Locks hoặc lưu trữ không đáng tin:** tiếp tục cho đọc biên nhận khi còn ID, nhưng chặn tạo giao dịch mới qua đường cần khóa. Không dùng localStorage như khóa đồng thời. Nếu cần hỗ trợ các trình duyệt đó, đề xuất một cổng nhận ý định do server kiểm để phân xử cùng tài khoản; cần rà độc lập trước khi bật.
- **Vòng đời:** rollback giao diện hoặc ngừng ghi không được xóa biên nhận/sổ đã commit. Chưa đặt TTL xóa. Nếu sau này lưu trữ dài hạn hoặc thực hiện yêu cầu xóa tài khoản, cần đánh giá quyền riêng tư và quy định lưu ledger, cung cấp đường đọc chính chủ phù hợp và giữ khóa chống lặp/tombstone đủ lâu để cùng ID không thành một debit mới. Không sao chép hoặc suy ra prize cho lượt cũ chỉ có ledger.

Tách tuổi thọ **báo giá chưa dùng** với biên nhận **đã ghi**. Việc xin báo giá có thể tạo metadata riêng, tuy không trừ Wpoint: cần hạn mức cấp báo giá theo tài khoản và dọn các báo giá không dùng bằng thiết kế giữ an toàn cho replay. Việc hết hạn để ngăn checkout không phải quyết định xóa dữ liệu.
