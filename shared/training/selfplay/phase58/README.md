# Weird Chess 5.8 · Phân tích chiến thuật nhiều lượt

## Phạm vi

- Sau ván, khi còn nước đi quân, Review có thể thử thêm Rút Ngắn, Thanh Tẩy, Hạ Nhiệt và Choáng từ tay thật. Thử tối đa hai lựa chọn ở lượt đáp đầu và một ở lượt kế tiếp. Ưu tiên cứu quân sắp cháy, giải hiệu ứng, dỡ địa hình sắp hết hạn và hạn chế quân có tầm xa hoặc kỹ năng còn dùng được. Thu hẹp các đòn chủ động ở thế đông quân. Mọi hành động đều phải qua luật của ván.
- Không tốn thêm độ sâu cho thao tác dùng thẻ miễn phí. Tính nốt nước đi quân, bước Xe thêm và yêu cầu Phục Sinh. Giữ cách xử lý riêng cho sương, đi giả và hết nước bàn. Khi cần, hiển thị cả biến của hành động đã chơi và biến đề xuất. Không gán nhãn nước bàn cho biến có thẻ. Các biến này chỉ là dự báo, không chứng minh đã vét hết các cách đổi và đánh thẻ.
- Thanh điểm ưu tiên đòn chiếu mà mọi nước đáp trên bàn đều đi tới ô thí quân. Khi quân có thể cháy đến tầng thứ năm trên thảm còn hiệu lực, engine xét thêm cả nước rời thảm và lượt đáp trong giới hạn mở rộng cũ. Dữ liệu công khai vẫn loại tay bài, kỹ năng chưa lộ và hạt giống.
- Khi xem lại một biến thí quân, việc bị ăn ngay có thể chỉ gây thiệt quân tạm thời. Nếu tiếp tục ăn lại và tổng giá trị quân cuối biến tốt hơn ban đầu, hiển thị giải thích riêng. Giữ nguyên tiêu chí Thiên tài và điểm của nước đi.
- Giữ nguyên cấu hình trình duyệt, luật, cách chọn nước của bot và Stockfish của cờ cơ bản. Chỉ bật lựa chọn thẻ mới khi phân tích mặc định sau ván với ít nhất 1.024 nút. Các phép chấm tùy chỉnh vẫn dùng đường tính cũ.

## Đối chiếu với 5.7.1

Phát lại 800 ván lưu ở `../phase571/games.jsonl.gz` từ 400 cặp đổi màu. Kiểm tra mọi hành động, mã trạng thái gốc và cuối ván, lý do kết thúc và kết quả theo màu. Không phát sinh ván tự đấu mới hay ước lượng Elo.

Mỗi cặp lấy tối đa một mẫu cho mỗi phép đo, duyệt ván Trắng trước rồi ván Đen. Chọn thế công khai đầu tiên cho thanh điểm. Với Review, ưu tiên lần dùng thẻ đầu tiên đủ điều kiện, nếu thiếu thì lấy nước bàn đầu tiên. Cả hai đều tránh mốc giữa lượt Xe, khi vừa đánh lá và mốc bị che. Có 393 cặp đủ điều kiện. Trong 393 mẫu Review có 231 lần đánh lá. Bản đối chứng được đóng gói từ Git `89f69b6`.

| Phép đo | 5.7.1 | 5.8 |
| --- | ---: | ---: |
| Tổng nút thanh điểm | 160.951 | 162.455 |
| Thanh điểm hoàn tất 3 lượt | 338 | 338 |
| Tổng nút Review | 475.178 | 496.330 |
| Review hoàn tất 3 lượt | 328 | 321 |
| Review hoàn tất 2 lượt | 57 | 64 |
| Review hoàn tất 1 lượt | 8 | 8 |

Thanh điểm giữ nguyên điểm và độ sâu ở cả 393 mẫu. Trong số này có 13 thế độ sâu 0 vì hết nước trên bàn công khai, Worker không công bố điểm khi đó. Không có bằng chứng thanh điểm chính xác hơn trên toàn bộ mẫu.

Review dùng giới hạn 3 lượt và 4.096 nút, tắt đồng hồ. Điểm thế cờ đổi ở 15 mẫu, trong đó 11 mẫu cùng độ sâu. Điểm hành động thực đổi ở 10 mẫu cùng độ sâu. Số nút tăng 4,45%. Có 7 thế giảm từ 3 xuống 2 lượt. Kiểm tra riêng 7 thế này với trần ngoại tuyến 32.768 nút, cả 7 hoàn tất 3 lượt trong tối đa 13.282 nút. Mốc 12953 giữ được đòn thắng sau 3 lượt. Bộ kiểm tra riêng 304 thế khó và 42 thế bị đe dọa cho kết quả trùng với 5.7.1.

## Tình huống kiểm tra

- Ván 12781 ở độ sâu 3. Sau Choáng a7, bên kia có Thanh Tẩy a7, Xe h8–b8, Vua b5–a5, Tốt a7–a8 phong Hậu chiếu hết. Đã phát lại đến trạng thái kết thúc. Đây là một biến hợp lệ, chưa đủ để nói mọi cách chống đỡ đều thua.
- Thế dựng `5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1`. Với 512 nút, bản cũ dừng sau hai lượt ở +5,54. Bản mới thấy Qg8+ Rxg8 Nf7# sau 174 nút. Dùng cấu hình thanh điểm thông thường, bản cũ cũng tìm được đòn này sau 1.904 nút.
- Thế dựng có tường băng a5. Khi Mã b1–c3, Rút Ngắn cho phép Xe a8–a1, Mã c3–d1, Xe a1–d1. Nếu Mã có Shield, kỹ năng đỡ được nước ăn cuối. Bộ kiểm thử còn có trường hợp Xe rời thảm trước tầng cháy thứ năm và thí Xe để ăn lại Hậu.

## Đo trên trình duyệt

Chạy Chromium 156 headless trên Linux với Vite, lần lượt đo khi nghỉ, thanh điểm, bot Khó và Review trên cùng một trang. Mỗi lượt đo dùng Worker riêng. Thời gian tính bằng ms, bao gồm khởi động Worker. Phản hồi đầu có thể là tạm tính.

| Ván | Thanh điểm đầu / cuối | Review đầu / cuối | Độ sâu Review cuối | FPS khi Review |
| --- | ---: | ---: | ---: | ---: |
| 12781 · băng | 287 / 287 | 155 / 4126 | 5 | 59,8 |
| 12953 · thiên tai | 208 / 208 | 147 / 4123 | 4 | 59,3 |
| 13431 · dung nham | 366 / 604 | 270 / 4198 | 3 | 59,5 |

Đã kiểm tra phản hồi ở độ sâu 3 của cả ba ván. Thanh điểm đạt 60 FPS trên cả ba mẫu. Trong 9 lần chạy Worker, không ghi nhận khoảng giữa hai khung hình trên 50 ms. Đây là phép đo nhỏ trên một máy, chưa đại diện cho thiết bị yếu hoặc nhiều Worker chạy đồng thời.

## Tái lập

Chạy từ gốc dự án với Node 24, phụ thuộc đã cài và có lịch sử Git chứa `89f69b6`. Chạy riêng các phép đo thời gian khi CPU rảnh. Tệp `samples.jsonl.gz` chứa kết quả theo từng cặp. Tệp `summary.json` tổng hợp đối chiếu và `browser.jsonl` lưu phép đo Chromium.

```sh
S=shared/training/selfplay
Q=$S/phase58
scratch=$(mktemp -d)
node "$Q/run.mjs" "$scratch" 4
node "$Q/report.mjs" "$scratch/samples.jsonl" > "$scratch/summary.json"
diff -u "$Q/summary.json" "$scratch/summary.json"
node_modules/.bin/tsx "$S/phase57/verify.ts" "$S/phase56"
npm test -w shared -- --maxWorkers=2
npm test -w web -- src/weird --maxWorkers=2
WEIRD_TACTICS_BENCH=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e -w web -- weird-benchmark.spec.ts --workers=1
```
