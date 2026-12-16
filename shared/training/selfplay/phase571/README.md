# Weird Chess 5.7.1 · Phân biệt đổi bài và nước đi sau đó

Phần xem lại đã giải quyết ba thế còn thiếu ở 5.7. Giữ nguyên luật chơi, bot, trọng số, độ sâu và ngân sách tính của 5.7. Không đổi Stockfish của cờ cơ bản.

## Kiểm tra thế bí

Phát lại lịch sử từ 5.6, dùng hành động cũ làm mốc cần xem lại. Khi phân tích tối đa 4.096 hành động mỗi mốc, không giới hạn thời gian, cả 42 thế có đòn thắng đã biết đều khớp kết luận đối chiếu. Trong đó có 38 thế buộc thua, 1 thế bỏ lỡ hòa (12946) và 3 thế có nước tránh thua trong lượt đáp (12709, 12905, 13872). Kết luận chỉ xét đến hết lượt đáp của đối phương.

| Thế | Số hành động thử ở mốc đầu | Kết quả |
| --- | ---: | --- |
| 12709 | 824 | Sau g7–h6, đối thủ có c7–h7 chiếu hết. Đi g7–g8 tránh được đòn thắng ngay. |
| 12730 | 971 | Vẫn buộc thua dù đổi bài, dùng Trợ Quân và đi giả. |
| 13872 | 38 | Sau lần đổi đầu tiên vẫn có b1–a1. Kiểm tra riêng sau 5 lần đổi cho thấy b1–c2 mới cho phép g3–d3 chiếu hết. |

Ở 13872, giao diện chỉ đường đi tiếp sau đổi bài. Thuật toán vẫn xét các cách phòng thủ còn lại nếu chưa thấy nước an toàn. Phần xem lại chỉ gộp các lựa chọn tương đương trong điều kiện giới hạn, chẳng hạn khi bên thủ đã dùng hết 10 lá và thứ tự đổi bài của bên công không ảnh hưởng đến khả năng thắng trong lượt. Các nước được phát lại bằng luật thật. Nếu hết ngân sách khi chưa đủ bằng chứng, engine tiếp tục đánh giá thông thường.

`pressure.json` lưu phép kiểm tra cố định trên 304 thế khó, gồm 42 thế trên. `timing.jsonl` lưu lần đo riêng trong Node 24 với cấu hình thời gian của trình duyệt. Cả 42 mốc đầu có kết luận, gồm 38 buộc thua, 1 bỏ lỡ hòa, 2 có đường thoát và 1 còn cách đi tiếp sau đổi bài. Mốc cuối của 13872 được kiểm tra thêm trong Chromium. Kết quả cũ trong `../phase57/summary.json` ứng với commit `a7192c4`.

## Đấu lại 800 ván

So sánh bot Khó từ nhánh này với 5.6 (`6bc8276`), cùng 400 thế và hạt giống của 5.6. Hai bot đổi màu trong mỗi cặp. Có 304 thế khó, 40 thế Sương Mù, 40 thế Trợ Quân và 16 thế khai cuộc. Đây là phép so sánh tích lũy từ 5.6, bao gồm thay đổi bot ở 5.7. Mỗi lần tìm kiếm dùng 96 nút. Bot mới còn được thử thêm tối đa 384 hành động chiến thuật riêng, nên tổng chi phí tính có thể khác nhau.

| Mẫu | Thắng | Hòa | Thua | Điểm |
| --- | ---: | ---: | ---: | ---: |
| 800 ván | 337 | 127 | 336 | 400,5/800 |
| Trong đó 608 ván từ thế khó | 258 | 93 | 257 | 304,5/608 |

Tỷ lệ điểm 50,0625% chưa cho thấy sức mạnh tăng. Chỉ 5 cặp có chuỗi hành động khác nhau, 399 cặp bằng điểm. Ở 12946, bot mới thắng khi cầm Trắng và hòa khi cầm Đen. Không có cặp kém điểm. Cả 800 ván kết thúc theo luật, không chạm ngưỡng dừng 192 lượt. Kiểm tra độc lập 47.723 hành động dựng thế và 28.443 hành động thi đấu (1.656 lần dùng lá) khớp mã trạng thái, kết quả và lý do kết thúc. Xem `games.jsonl.gz` và `summary.json`.

## Đo trên Chromium

Chromium 156 chạy headless trên Linux, Vite, trang Weird đã nạp thế cờ. Đo riêng từng Worker và một lượt chờ, theo dõi khoảng cách giữa các lần gọi `requestAnimationFrame`. Mỗi hàng dưới đây là một lần đo ở bản cuối. Thời gian tính bằng ms, gồm cả khởi động Worker. Phản hồi đầu có thể là kết quả tạm.

| Thế và số hành động đã phát | Thanh điểm | Bot Khó | Xem lại lần đầu | Xem lại hoàn tất | FPS khi xem lại |
| --- | ---: | ---: | ---: | ---: | ---: |
| 12709 · 125 | 248 | 2965 | 370 | 4152 | 60,0 |
| 12730 · 177 | 167 | 2952 | 623 | 623 | 60,0 |
| 13872 · 190 | 170 | 2892 | 146 | 4124 | 59,5 |
| 13872 · 195 | 169 | 2901 | 139 | 4112 | 58,8 |

Trong 12 lần chạy Worker, FPS trung bình từng lần đạt 58,7–60,0. Phân vị 95 của khoảng cách khung hình tối đa 16,8 ms. Ở mốc 195 có 1 khoảng trên 50 ms khi chờ, 1 khi chạy bot và 2 khi xem lại. Các mốc khác không có khoảng nào trên 50 ms. Mẫu nhỏ trên một máy, chưa bao quát điện thoại, máy yếu hoặc nhiều Worker đồng thời. Xem `browser.jsonl`.

## Chạy lại

Từ thư mục gốc, dùng Node 24 với các gói đã cài và có lịch sử Git chứa `6bc8276`. Tệp nén có sẵn đủ để chạy hai lệnh kiểm tra đầu. Hai lệnh cuối tạo rồi kiểm tra bộ ván mới trong thư mục tạm trống. Chạy các phép đo thời gian riêng khi CPU rảnh.

```sh
S=shared/training/selfplay
P=$S/phase56
Q=$S/phase571
node_modules/.bin/tsx "$Q/verify.ts" "$Q"
node_modules/.bin/tsx "$S/phase57/verify.ts" "$P"
node_modules/.bin/tsx "$S/phase57/timing.ts" "$P/games.jsonl.gz" "$P/pressure.jsonl"
WEIRD_PRESSURE_BENCH=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e -w web -- weird-benchmark.spec.ts --workers=1
scratch=$(mktemp -d)
node "$Q/run.mjs" "$scratch" 4
node_modules/.bin/tsx "$Q/verify.ts" "$scratch" "$P"
```
