# WEB-03 · Phát hiện về giao diện

| ID | Mức | Dự kiến | Quan sát | Gợi ý dành cho đợt được phép sửa |
| --- | --- | --- | --- | --- |
| WEB03-UX-01 | Thấp, điều hướng bàn phím | Sau Escape, người dùng quay lại nút mở hộp xác nhận. | Hộp đóng, không mua. Với bộ desktop 1440×900, focus không về nút trong cả hai lượt. Với món tablet 768×1024, lượt đầu về nút, lượt chẩn đoán còn ở `BODY`; chưa kết luận ổn định cho tablet. Hòm 390×844 và 320×640 đều về nút trong lượt chẩn đoán. | Cân nhắc lưu nút mở hộp và đưa focus về khi đóng mà không mua, nếu nút còn tồn tại và còn dùng được. Kiểm riêng đóng bằng Escape và nút Để sau. |

Không gộp hai quan sát về focus với xác nhận mua. Trên cùng lượt chẩn đoán, bộ desktop, món tablet và hòm mobile đều chỉ gửi một checkout v2 **sau** xác nhận mới; không ghi tại Escape hoặc bấm Để sau. Chỉ kiểm giao diện với fixture, không suy ra hiệu lực phía DB.

Ở hai ca hòm, lượt đầu sáu thao tác không quan sát đủ cả hai nút vì vùng điều khoản còn có phần tử `summary` và thứ tự Tab thay đổi theo hướng. Lượt chẩn đoán quan sát được cả nút xác nhận lẫn nút đóng qua hai hướng. Không thấy nút nền nhận focus trong các mẫu chẩn đoán; một số bước có `BODY`, không phải nút nền. Giữ nguyên cả hai thất bại ban đầu, không báo cáo lỗi “không thể dùng bàn phím” từ chúng.

Các vùng thông báo và các hộp kiểm không tràn ngang theo kích thước đo, gồm hòm tiếng Đức 320 px khi mục chi tiết đang thu gọn. Đây không phải audit WCAG, zoom 200%, VoiceOver, Safari hay kiểm tất cả trang.
