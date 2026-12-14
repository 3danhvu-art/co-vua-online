# Độ sâu Stockfish trong cờ Basic

Chế độ nhẹ áp dụng cho Stockfish Basic trên trình duyệt. Không thay đổi giới hạn chuyên dùng trên máy chủ hoặc cho kiểm thử offline. Weird dùng bộ luật và engine riêng.

| Chức năng | Độ sâu mục tiêu | Điều kiện |
|---|---:|---|
| Bot chọn nước ở thế thường | 14 | Elo 400–3200 |
| Bot chọn nước ở thế khó | 15 | Elo 400–3200; bị chiếu, ít nước hợp lệ, có nước chiếu hết/phong cấp hoặc nhiều lựa chọn chiến thuật |
| Bot Elo 3600 | 16 | Cả thế thường và thế khó |
| Bot phòng thủ trong bài tập tàn cuộc | 14 hoặc 15 | Cùng quy tắc chọn nước trên, dùng cấu hình Elo 2200 |
| Bàn **Phân tích thế cờ** | 14, 15 hoặc 16 | Mặc định 16, tối đa 3 nhánh. Nếu đã lưu 20/22/24 thì dùng 16. Mức 14/15 hiện điểm và đường đi, không chấm nước theo điểm |
| Xem lại, huấn luyện viên, chấm nước khi chơi và thanh điểm trong ván trên web | 16 | Không bị đổi theo mức xem nhanh trên Bàn phân tích |
| Máy chủ chấm ván đủ điều kiện | 18 | Tìm nước tốt nhất và kiểm tra riêng nước đã đi nếu khác nước tốt nhất |
| Đối chiếu ngoại tuyến | 20 | Script `web/scripts/check-basic-analysis.ts` dùng cấu hình độc lập, không xuất hiện trong trình duyệt |

## Khi bot đi quân

Bot ưu tiên nước bắt buộc và sách khai cuộc khi phù hợp. Không tìm nước khi thế cờ đã kết thúc. Stockfish có thể dừng sớm hơn độ sâu mục tiêu nếu hết giờ.

- Bình thường: ngân sách tìm kiếm 1,8–3 giây theo Elo. Nước theo sách hoặc bắt buộc có thể đi sau 0,5 giây; nước thường đợi ít nhất 1,5 giây khi còn đủ giờ.
- Thế bị bó hẹp (2–3 nước hợp lệ, hoặc bị chiếu với 2–5 cách thoát): tối đa 7,5 giây. Các thế khó khác: tối đa 5 giây.
- Khi đồng hồ còn tối đa 45 giây, Bot giảm ngân sách thời gian, không nâng độ sâu. Trong ván với Bot, hạn chót mỗi lượt là 8 giây hoặc ngắn hơn nếu sắp hết giờ; khi máy không trả lời kịp, dùng nước hợp lệ dự phòng.

## Khi chấm điểm

Trong lượt bot, trình duyệt tạm dừng máy phân tích riêng. Khi chỉ bật thanh điểm, Stockfish chỉ cần tính thế hiện tại. Khi chấm nước gần nhất, bộ chấm cần cả thế trước và sau nước đi. Huấn luyện viên và màn hình xem lại dùng lại các kết quả đã hoàn tất nếu cùng thế xuất phát, lịch sử nước đi, độ sâu và số nhánh. Kết quả thiếu thông tin độ sâu hoặc sai mức đã chọn không được lưu.

Thứ tự các phương án có thể thay đổi khi Stockfish còn tính. Đường đi tạm hiện trước, nhưng không hiện điểm tạm trên thanh đánh giá. Điểm số xuất hiện khi hoàn tất mức đang xem; nhãn dựa trên điểm chỉ xuất hiện khi hoàn tất d16. Mức này có thể bằng Bot Elo 3600, không phải lúc nào cũng sâu hơn. Nước khớp nhánh số 1 được tính mất 0 điểm phần trăm cơ hội thắng. Khi so sánh các nhánh có điểm centipawn, bộ chấm dùng cùng lần phân tích ở thế trước nước đi. Thế kết thúc, đòn chiếu hết mới và nước ngoài danh sách được kiểm tra theo kết quả sau nước đi. Các nhãn theo sách ECO có thể hiện ngay và không tạo điểm giả. Nước chiếu hết được xếp tốt nhất kể cả khi có trong sách.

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

Ca hồi quy `/bot` dùng thế `4r1k1/8/8/8/8/8/8/4K3 w - - 0 1`. Trắng đang bị chiếu và có bốn cách thoát. Với Elo 2200 và 3600, trình duyệt phải gửi lần lượt `go depth 15 movetime 7500` và `go depth 16 movetime 7500`, rồi đi đúng một nước hợp lệ. Bộ kiểm thử đơn vị kiểm tra cả 13 mức Elo, kể cả khi sắp hết giờ.

Bài kiểm tra Stockfish dùng 18 thế và 52 phương án ở độ sâu 20 ngoài trình duyệt. Mỗi phương án được đi thử rồi phân tích lại để đối chiếu nhãn và kiểm tra mức trừ của nước đứng đầu. Mẫu này không đo sức mạnh Elo.
