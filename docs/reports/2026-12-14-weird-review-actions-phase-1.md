# Weird Review: hỗ trợ Lượt Ma và thẻ, phần 1

Mốc gốc: bản đang phục vụ tại commit `52853695b866c67c4c9ef52f80c548d46f768369`. Phần này là bản vá cục bộ; chưa push hoặc triển khai.

## Hành vi mới

- Review có thể đưa nước giả và bỏ nước giả vào cùng chuỗi với nước đi thường. Đối thủ của chủ bài có thể gặp va chạm hoặc ăn hụt bóng giả; chuỗi mô phỏng xử lý hậu quả qua chính API luật dùng trong trận.
- Khi bàn thật không có nước đi nhưng ván chưa hết nhờ lá tính nước, Review xét mục tiêu hợp lệ và đánh lá đó. Với Trợ Quân, mô phỏng giữ cả loại quân được chọn; với Dời Ô, giữ cả ô nguồn và ô đích.
- Panel hiển thị riêng hành động đã chơi và chuỗi đề xuất, kể cả khi hành động không phải nước bàn. Không gắn nhãn tốt/xấu cho nhánh có Lượt Ma hoặc thẻ được mô hình hóa một phần. Không giả định rằng đánh lạc hướng bằng nước giả tốt hơn bỏ qua chỉ vì điểm bàn giống nhau.
- Hint trong ván vẫn chạy trên snapshot đã che và không nhận dữ liệu Review đầy đủ. Không thay đổi luật ván, bộ tìm nước Bot hay ngân sách tìm kiếm.

## Kiểm chứng

- Phát lại 134 chuỗi bằng `playAction` trong 14 thế chuẩn đối chiếu và 20 khai cuộc có Lượt Ma (120 snapshot từ các khai cuộc). Cả 267 hành động được chấp nhận, gồm 40 nước giả, 62 lần bỏ nước giả và một lượt đánh thẻ giải thế hết nước bàn. Có 262 hành động trên các bàn có thời tiết. Kiểm thêm 123 snapshot thuộc Lượt Ma/Sương Mù không trả chuỗi hay điểm từ Hint.
- Các bài kiểm thử riêng bao gồm ăn hụt bóng giả, hết hiệu ứng và trở lại nước thật, Trợ Quân ở thế hết nước bàn, Dời Ô giải chiếu, không tính nhầm lá không tính nước và không gắn nhãn khi mô hình chưa đầy đủ.
- Ca Chromium qua giao diện xác nhận Review hiển thị nước giả hoặc bỏ qua; Sương Mù vẫn báo thiếu thông tin. Ca Chromium qua Worker thật kiểm tra chuỗi bắt đầu bằng Trợ Quân và Hint không nhận chuỗi đó.

## Ngoài phạm vi phần 1

Chưa duyệt mọi cách đánh thẻ/đổi bài ở các thế vốn còn nước bàn, chưa đánh giá chiến thuật đánh lừa của Lượt Ma, chưa tối ưu độ sâu/caching (phần 2), chưa làm đợt xác nhận phát hành (phần 3). Số liệu phát lại xác nhận tính hợp lệ của các chuỗi mẫu, không dùng để kết luận chất lượng chơi hay độ sâu d18–20.
