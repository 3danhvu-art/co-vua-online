# WeirdChess: sửa phân tích Lượt Ma và Sương Mù

**Bản gốc:** WeirdChess v2, commit mã `3be42c46fc59cb496b25db3f938040a0f1feeeb3`. Bản sửa này kiểm tra cục bộ, không thay đổi máy chủ hoặc triển khai production.

## Thay đổi

- **Lượt Ma:** Search không đọc nước đi quân thật như hành động hợp lệ trong trạng thái còn Lượt Ma. Cả lượt của chủ bài và lượt đối thủ có thể gặp bóng giả đều được đánh dấu tạm không hỗ trợ. UI không đưa nước bàn, điểm hay nhãn ở đó. Khi hiệu ứng đã kết thúc, phân tích nước bàn hoạt động lại.
- **Sương Mù:** Nếu bàn Hint đang bị đối thủ che, phần phân tích dừng trước khi xác định kết quả trên bàn thiếu quân. UI báo thiếu thông tin; worker không trả điểm hòa hoặc độ sâu giả, và không nhận thêm quân ẩn/hạt giống. Review dùng bàn thật sau ván nên không cần khóa chỉ vì Sương Mù.
- **Chỉ có hành động thẻ:** Phân biệt với hòa hết nước; hiển thị thông báo chưa hỗ trợ thay vì coi như ván đã hết. Chưa triển khai cây tìm kiếm cho mọi thẻ hay nước giả.
- **Thứ tự tìm kiếm:** Worker tương tác thử trước đường tốt của vòng hoàn tất trước đó. Nước thực tế vẫn được xét đầu tiên với cửa sổ điểm đầy ở gốc để giữ đúng điểm chấm; không thay đổi trần depth, ngân sách giờ hoặc logic tìm nước của Bot.

## Số đo thứ tự tìm kiếm

Dùng cùng bộ đánh giá và giới hạn cố định, so thứ tự cũ với thứ tự ưu tiên đường chính trên 11 thế Review. Điểm và điểm nước thực tế khớp ở độ sâu so sánh. Trong 10 thế hai phiên hoàn tất cùng độ sâu (d2–3), số nút giảm từ **7.229 xuống 6.049 (-16,3%)** tổng cộng. Không tính thế mate một nước vì worker tương tác dừng ngay khi chứng minh được thắng. Đây là số nút trên tập mẫu, không phải mức giảm độ trễ chung.

## Kiểm thử

- Build Shared, Server, Web thành công; 322/322 test Shared Weird, 154/154 test Web Weird và 5/5 test Chromium qua giao diện (gồm cả hai lỗi và hồi quy kéo thẻ).
- Chạy lại 14 thế trên Worker Chromium: không còn chuỗi Review phạm luật trong tập đo. Hai trạng thái Lượt Ma không trả nước; Hint ở Sương Mù không trả điểm; Review vẫn phân tích được bàn thật Sương Mù. Hi sinh chiến thuật và mate một nước vẫn giữ nhãn tương ứng.
- 30 đối chiếu điểm tại d1–2 với minimax vét cạn và 200 biến thể kiểm tra thông tin ẩn đều qua.
- Review cao nhất d12 trong tập đo, 0/14 đạt d18. Trần d18–20 vẫn là mục tiêu. Hai thay đổi giới hạn dữ liệu ở đây áp dụng cho Review/Hint; Bot vẫn đi theo luật trận đấu và không đổi ngân sách.

Xem log và mã tái hiện trong bộ bản vá.
