# Độ sâu Stockfish trong cờ Basic

Stockfish Basic trên trình duyệt tìm tối đa 19 nửa nước. Weird dùng bộ luật và engine riêng.

| Chức năng | Độ sâu mục tiêu | Điều kiện |
|---|---:|---|
| Bot ở thế thường | 14 | Elo 400–1500 |
| Bot ở thế thường | 15 | Elo 1800–3600 |
| Bot ở thế khó | 16 | Mọi mức Elo khi bị chiếu, còn 2–6 nước hợp lệ, có thể chiếu hết, phong cấp hoặc có nhiều lựa chọn chiến thuật |
| Bot phòng thủ trong bài tập tàn cuộc | 15 hoặc 16 | Dùng cấu hình Elo 2200 |
| Bàn **Phân tích thế cờ** | 18–19 | Mặc định tự động, tối đa 3 nhánh. Chọn 18 để cố định độ sâu trên bàn phân tích. Các giá trị cũ 14/15/16 và 20/22/24 chuyển về tự động |
| Xem lại, huấn luyện viên, chấm nước khi chơi và thanh điểm trong ván trên web | 18–19 | Tự động theo từng thế, độc lập với cài đặt của bàn phân tích |
| Máy chủ chấm ván đủ điều kiện | 18 | Tìm nước tốt nhất và kiểm tra riêng nước đã đi nếu khác nước tốt nhất |
| Đối chiếu ngoại tuyến | 20 | Script `web/scripts/check-basic-analysis.ts` dùng cấu hình độc lập, không xuất hiện trong trình duyệt |

## Khi bot đi quân

Bot ưu tiên nước bắt buộc và sách khai cuộc khi phù hợp. Không tìm nước khi thế cờ đã kết thúc. Stockfish có thể dừng sớm hơn độ sâu mục tiêu nếu hết giờ.

- Ở thế thường, bot có 1,8–3 giây để tính tùy Elo. Bot có thể đi nước theo sách hoặc bắt buộc sau 0,5 giây. Nước thường đợi ít nhất 1,5 giây khi còn đủ giờ.
- Bot có tối đa 7,5 giây khi thế bị bó hẹp và 5 giây ở các thế khó khác.
- Khi đồng hồ còn tối đa 45 giây, bot vẫn nhắm cùng độ sâu nhưng rút ngắn thời gian tìm kiếm. Hạn chót mỗi lượt là 8 giây hoặc ngắn hơn nếu sắp hết giờ. Khi máy không trả lời kịp, bot dùng nước hợp lệ dự phòng.

## Khi chấm điểm

Chế độ tự động chọn độ sâu 19 khi còn 2–3 nước hợp lệ hoặc khi bị chiếu và còn 2–5 cách thoát. Các thế khác dùng 18, kể cả khi chỉ còn một nước bắt buộc. Thế đã kết thúc được xử lý theo luật. Mỗi thế chỉ cần một lượt tìm đến độ sâu đã chọn. Nếu chuyển giữa 18 và 18–19, bàn phân tích dùng lại kết quả 18 ở thế thường.

Trong lượt bot, trình duyệt tạm dừng máy phân tích riêng. Khi chỉ bật thanh điểm, Stockfish chỉ cần tính thế hiện tại. Khi chấm nước gần nhất, bộ chấm cần cả thế trước và sau nước đi. Huấn luyện viên và màn hình xem lại dùng lại các kết quả đã hoàn tất nếu cùng thế xuất phát, lịch sử nước đi, độ sâu và số nhánh. Kết quả thiếu thông tin độ sâu hoặc sai mức đã chọn không được lưu.

Bàn phân tích cập nhật các phương án tạm cách nhau ít nhất 180 ms. Các màn hình chỉ cần điểm cuối không đăng ký cập nhật tạm. Kết quả hoàn tất luôn được xử lý ngay. Thứ tự phương án có thể thay đổi trong lúc tìm kiếm. Thanh đánh giá chỉ hiện điểm đã chốt. Điểm và nhãn đánh giá xuất hiện khi máy tính xong ở độ sâu đã chọn cho thế đó. Nước khớp nhánh số 1 được tính mất 0 điểm phần trăm cơ hội thắng. Khi so sánh các nhánh có điểm centipawn, bộ chấm dùng cùng lần phân tích ở thế trước nước đi. Thế kết thúc, đòn chiếu hết mới và nước ngoài danh sách được kiểm tra theo kết quả sau nước đi. Chẳng hạn, sau `Kf2` trong thế tàn cuộc Xe bên dưới, máy tìm thấy đòn chiếu hết trong 12 nước. Nhãn phương án thứ ba chuyển từ tốt sang thiếu chính xác. Các nhãn theo sách ECO có thể hiện ngay và không tạo điểm giả. Nước chiếu hết được xếp tốt nhất kể cả khi có trong sách.

Máy chủ chạy riêng khi đã cấu hình Stockfish và hàng đợi. Máy chủ chỉ chấp nhận điểm đúng độ sâu, đúng nước, không phải giới hạn trên hoặc dưới. Khi xử lý lâu, tiến trình gia hạn quyền xử lý mỗi 25 giây. Nếu mất quyền, tiến trình dừng và bỏ kết quả. Thời hạn chấm tối đa là 10 phút mỗi lần thử. Điểm chính xác trên máy chủ và giao diện có thể khác do độ sâu, cách chọn mẫu và tổng hợp khác nhau. Elo xếp hạng người chơi vẫn theo kết quả ván và chính sách xếp hạng hiện có.

## Kiểm tra lại

Chạy từ thư mục gốc sau khi cài các phụ thuộc.

```sh
npm run build
npm test -w web
npm test -w server
npx tsx web/scripts/check-basic-analysis.ts --browser
npx tsx web/scripts/check-basic-analysis.ts
npm run test:e2e -w web -- basic-chess.spec.ts --workers=1
```

Ca hồi quy `/bot` dùng thế `4r1k1/8/8/8/8/8/8/4K3 w - - 0 1`. Trắng đang bị chiếu và có bốn cách thoát. Với Elo 2200 và 3600, trình duyệt đều phải gửi `go depth 16 movetime 7500`, rồi đi đúng một nước hợp lệ. Bộ kiểm thử đơn vị kiểm tra cả 13 mức Elo, kể cả khi sắp hết giờ.

Tham số `--browser` kiểm tra cấu hình trình duyệt bằng Stockfish WASM chạy trong Node trên 19 thế, gồm cả thế trên. Bài đối chiếu mặc định dùng 18 thế và 52 phương án ở độ sâu 20 ngoài trình duyệt. Mỗi phương án được đi thử rồi phân tích lại để đối chiếu nhãn và kiểm tra mức trừ của nước đứng đầu. Mẫu này không đo sức mạnh Elo.

Với Stockfish 19 Lite WASM và `--browser`, 19/19 phương án đầu có mức mất điểm bằng 0. Có 54/55 nhãn trùng khớp. Trường hợp `Kf2` được kiểm tra riêng để bảo đảm máy ghi nhận đòn chiếu hết vừa tìm thấy.
