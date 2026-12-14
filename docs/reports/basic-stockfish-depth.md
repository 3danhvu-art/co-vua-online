# Độ sâu Stockfish trong cờ Basic

Bản này tích hợp cơ chế khởi động máy, đồng hồ, sách khai cuộc và phân tích riêng của `3be42c4`. Các mức dưới đây áp dụng cho cờ chuẩn. Weird dùng bộ luật và engine riêng.

| Chức năng | Độ sâu | Điều kiện |
|---|---:|---|
| Bot chọn nước thường | 14–16 | Theo mức Elo, có giới hạn thời gian |
| Bot gặp thế khó | 18 | Còn 4–6 nước hợp lệ, đang bị chiếu, có thể phong cấp, hoặc vừa có nước chiếu vừa có thể bắt quân khác Tốt trên ít nhất hai ô |
| Bot bị bó hẹp | 20 | Còn 2–3 nước hợp lệ, hoặc bị chiếu và chỉ có 2–5 cách thoát |
| Thanh đánh giá | Từ 18 | Chỉ nhận điểm của Stockfish phân tích độc lập, có thể cập nhật trong lúc máy tiếp tục tính |
| Phân tích, huấn luyện viên, chấm nước và xem lại trên web | 20, 22 hoặc 24 | Mặc định 20, tối đa 3 nhánh. Chọn ở **Phân tích thế cờ → Độ sâu phân tích và xem lại**. Trình duyệt lưu lựa chọn |
| Máy chủ chấm ván đủ điều kiện | 18 | Tìm nước tốt nhất và kiểm tra riêng nước đã đi nếu khác nước tốt nhất |

## Khi bot đi quân

Các điều kiện ở mức 20 được xét trước mức 18. Bot trong ván ưu tiên nước bắt buộc và sách khai cuộc khi phù hợp. Bot có thể dành tối đa 5 giây cho mức 18 hoặc 7,5 giây cho mức 20. Khi còn tối đa 45 giây trên đồng hồ, bot giữ mức thông thường và giảm thời gian suy nghĩ. Stockfish có thể trả lời sớm hơn độ sâu mục tiêu khi hết thời gian. Các giới hạn thời gian này chỉ áp dụng khi chọn nước.

## Khi chấm điểm

Trong lượt bot, trình duyệt tạm dừng máy phân tích riêng. Khi chỉ bật thanh điểm, Stockfish chỉ cần tính thế hiện tại. Khi chấm nước gần nhất, bộ chấm cần cả thế trước và sau nước đi. Huấn luyện viên và màn hình xem lại dùng lại các kết quả đã hoàn tất nếu cùng thế xuất phát, lịch sử nước đi, độ sâu và số nhánh. Kết quả thiếu thông tin độ sâu hoặc sai mức đã chọn không được lưu.

Thứ tự các phương án có thể thay đổi khi Stockfish còn tính. Nhãn đánh giá của Stockfish chỉ xuất hiện sau khi đạt mức đã chọn và kết thúc tìm kiếm. Nước khớp nhánh số 1 được tính mất 0 điểm phần trăm cơ hội thắng. Khi so sánh các nhánh có điểm centipawn, bộ chấm dùng cùng lần phân tích ở thế trước nước đi. Thế kết thúc, đòn chiếu hết mới và nước ngoài danh sách được kiểm tra theo kết quả sau nước đi. Các nhãn theo sách ECO có thể hiện ngay và không tạo điểm giả. Nước chiếu hết được xếp tốt nhất kể cả khi có trong sách.

Máy chủ chạy riêng khi đã cấu hình Stockfish và hàng đợi. Máy chủ chỉ chấp nhận điểm đúng độ sâu, đúng nước, không phải giới hạn trên hoặc dưới. Khi xử lý lâu, tiến trình gia hạn quyền xử lý mỗi 25 giây. Nếu mất quyền, tiến trình dừng và bỏ kết quả. Thời hạn chấm tối đa là 10 phút mỗi lần thử. Điểm chính xác trên máy chủ và giao diện có thể khác do độ sâu, cách chọn mẫu và tổng hợp khác nhau. Elo xếp hạng người chơi vẫn theo kết quả ván và chính sách xếp hạng hiện có.

## Kiểm tra lại

Chạy từ thư mục gốc sau khi cài các phụ thuộc.

```sh
npm run build
npm test -w web
npm test -w server
npx tsx web/scripts/check-basic-analysis.ts
npm run test:e2e -w web -- basic-chess.spec.ts --workers=1
```

Bài kiểm tra Stockfish dùng 18 thế và 52 phương án ở mức mặc định. Mỗi phương án được đi thử rồi phân tích lại để đối chiếu nhãn và kiểm tra mức trừ của nước đứng đầu. Mẫu này không đo sức mạnh Elo.
