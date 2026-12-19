# Các quyết định dịch vụ còn cần phê duyệt

**Giữ F1/F1a, SF2 và mẫu T chưa phát hành.** Bản mẫu UI chỉ là phòng thử với thẩm quyền mô phỏng; không thay endpoint hay bảng. Nó cho thấy điều kiện nào đủ để hiển thị kết quả cũ, không xác nhận triển khai hay bảo mật trên dịch vụ thật.

1. Quyền nguồn ghi: dịch vụ dùng phiên hợp lệ để xác định chủ và dự án; đóng đường ghi trực tiếp cũ và kiểm lại mọi phiên bản được hỗ trợ, cả yêu cầu đã gửi trước lúc chuyển đổi. Web Locks không ràng buộc JavaScript cũ, hồ sơ khác hay thiết bị khác.
2. Một giao dịch nhận mã thao tác và phiên bản dữ liệu (revision) dự kiến; có operation đã biết thì kiểm toàn bộ nội dung trước, trả **chính biên nhận cũ** không ghi thêm. Với thao tác mới, yêu cầu đúng revision; xung đột không ghi. Kết quả, revision mới và receipt phải bền vững cùng nhau. RLS sở hữu bản ghi không tự cung cấp tính chất này.
3. Đối soát là đọc bằng mã thao tác đã biết, đúng chủ/dự án và toàn bộ snapshot tại thời điểm gửi, không thay bằng thời gian chờ, số lượng bài hay GET bằng nội dung. Phân biệt xác nhận bản cũ với dữ liệu mới đang chờ. Nếu receipt thiếu, sai hoặc hết thời hạn: giữ dữ liệu, giải thích và chuyển quy trình đối soát; không tự xóa, đoán, gửi lại hay đổi chủ. Không tự đặt thời hạn cho receipt.
4. Hướng khôi phục cho SF2/phiên cũ: cần quyết định giữ/liên kết dấu thao tác lịch sử thiếu định danh dịch vụ thế nào; không cấp xác nhận ngược khi không có bằng chứng. Trước cutover kiểm restore/rollback trên kho đã cấp phép, không mở lại writer cũ, giữ nguyên bản chờ theo dự án/chủ. Dữ liệu chỉ trong RAM có thể mất khi trình duyệt bị hủy; không hứa khôi phục.
5. Khi có ủy quyền riêng mới làm chứng cứ end-to-end cho write fence, revision, transaction, receipt và đọc đúng quyền trên dịch vụ. Quyết định schema/ACL/API, rollout, chính sách xử lý xung đột và release thuộc điều phối/chủ dự án. Không áp bất kỳ đề xuất nào trong QA T.

