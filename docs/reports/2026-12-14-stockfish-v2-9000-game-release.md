# WeirdChess v2: phân tích nước đi, khởi động Bot và kiểm thử 9.000 lượt

Ngày 14/12/2026. Commit gốc: [`f05cc03`](https://github.com/3danhvu-art/co-vua-online/commit/f05cc03c58f58ab53a174086c09840d31336a6b1). Commit phát hành: [`3be42c4`](https://github.com/3danhvu-art/co-vua-online/commit/3be42c46fc59cb496b25db3f938040a0f1feeeb3).

## Thay đổi

- Cờ chuẩn: Bot nhắm depth 14–16, có giới hạn thời gian và giữ phân cấp Elo. Worker và cấu hình Bot sẵn sàng trước khi bàn cờ mở và đồng hồ chạy. Thanh ưu thế trong trận Bot thường dùng lại kết quả tìm kiếm của Bot.
- Trọng tài Stockfish không giới hạn Elo: depth 18 cho Huấn luyện viên và Xem lại, depth 20 cho bàn Phân tích. Chỉ lấy kết quả đủ sâu để chốt nhãn. Các nước khớp sách ECO trong tối đa 10 nước đầu mỗi bên được gắn Book Move trực tiếp. Khi đấu người, giao diện trong ván chỉ hiện Thiên tài.
- Weird tiếp tục dùng engine riêng cho kỹ năng, thẻ và thời tiết. Giới hạn riêng cho Bot, gợi ý và xem lại; thanh lợi thế trực tiếp không dùng thông tin ẩn. Chỉ gắn nhãn Thiên tài trong ván Weird khi có thể chứng minh bằng thông tin công khai.

## Kết quả trên bản v2

| Chế độ | Lượt đã ghi nhận | Kết thúc theo luật | Trắng thắng | Đen thắng | Hòa | Dừng ở giới hạn | Lỗi quan sát được |
|---|---:|---:|---:|---:|---:|---:|---:|
| Basic | 5.000 | 541 | 28 | 28 | 485 | 4.459 | 0 |
| Weird | 4.000 | 1.975 | 344 | 363 | 1.268 | 2.025 | 0 |

- **Basic:** 226.883 nửa nước. Có 1.500 lượt từ bàn chuẩn và 3.500 lượt từ thế kiểm thử dựng sẵn. Bộ chạy dùng luật thật và chọn nước hợp lệ theo seed, không dùng Stockfish trên toàn bộ 5.000 lượt. Mỗi lượt được phát lại bằng SAN để so FEN và trạng thái cuối. Ghi nhận 2.718 lần nhập thành, 386 lần bắt tốt qua đường và 1.516 lần phong cấp. Cap chẩn đoán là 48 nửa nước.
- **Weird:** 94.284 hành động được chấp nhận, 503 lượt phát lại toàn bộ và 8.795 lần kiểm tra che thông tin. Có 501 lượt bàn đầu, 835 thế tàn và 2.664 thế chiến thuật; cap lần lượt là 84, 42 và 16 hành động. Mô phỏng đã kích hoạt đủ 12 loại thẻ, 6 hiệu ứng thời tiết và 9/11 kỹ năng; bộ thế riêng kiểm đủ cả 11 kỹ năng.
- **Stockfish 19 Lite WASM, mẫu riêng:** 16 ván, 828 nửa nước do engine trả về, 4 chiếu hết, 12 chạm giới hạn và 0 lỗi. Mẫu dùng 64 node mỗi nước; không dùng số liệu này để suy ra Elo, tỷ lệ thắng hay khả năng luôn đạt depth mục tiêu.
- **Kiểm thử giao diện cục bộ:** mở Chromium với phiên mới, Bot Elo 400 trả nước hợp lệ từ Stockfish thật sau 2,09 giây kể từ lúc người chơi đi e4 đến khi nước đáp hiện lên. Đây là một lượt đo, không phải mức cam kết cho mọi thiết bị hay mọi thế cờ.
- **Bộ Shared:** khi chạy đồng thời với mô phỏng lớn, 346 test đạt, 2 ca dài vượt giới hạn thời gian và 1 bài tự đấu cũ được loại khỏi lượt chạy. Chạy lại riêng hai tệp `standard.test.ts` và `weather/replay.test.ts` khi không còn tải mô phỏng: 13/13 test đạt, bao gồm hai ca vượt thời gian trước đó.

### Giới hạn còn lại

Ngưỡng dừng không phải ván hòa hoặc thắng. Đây là kiểm thử luật, luồng hành động và replay, không phải 9.000 ván đấu engine ở độ sâu đầy đủ. Trong một mẫu Node Weird khi máy còn tải mô phỏng, gợi ý đạt depth 2/18 và xem lại đạt 3/20; chưa xác nhận được độ sâu mục tiêu hoặc độ trễ giao diện cho Weird. Đề xuất tiếp theo: đo lại Weird trên máy rảnh với tập thế cố định, tách thời gian tìm kiếm khỏi thời gian hiện nước trên trình duyệt.

## Triển khai

- [GitHub Actions](https://github.com/3danhvu-art/co-vua-online/actions/runs/49327622980) triển khai thành công tới Cloudflare Workers lúc 22:54 ICT (UTC+07:00), ngày 14/12/2026. Worker version: `90313452-6f75-47fe-8417-4df171265df3`.
- Kiểm tra [`/bot` trên live](https://co-vua-online.3danhvu.workers.dev/bot): HTTP 200; tệp JavaScript đang phục vụ có phần chuẩn bị Stockfish trước lượt đầu và cấu hình depth 14, tệp Stockfish WASM trả đúng định dạng. Đây là kiểm tra bản phát hành và tài nguyên, chưa phải lượt đo lại một ván trên production.
