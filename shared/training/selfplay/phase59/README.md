# Weird Chess 5.9 · Độ sâu theo nguy cơ chiếu hết

## Phân loại trước khi tăng độ sâu

Đối chứng Git `b5c8fac` của 5.8.1. Trong 58 mẫu Review dừng dưới 3 lượt, 8 mẫu tìm thấy nước thắng ngay và 37 mẫu đã chứng minh thua bắt buộc trong phạm vi kiểm tra lượt. Giữ nguyên 45 kết quả dừng sớm này. Chỉ 13 mẫu đã chạm trần 4.096 nút khi chưa hoàn tất lượt thứ ba.

## Cách tìm

- Trong Review có thẻ, nếu hết nước đi quân và phải dùng lá tính lượt ở ranh giới tìm kiếm từ lượt thứ ba, thử thêm một nước chiếu của đối thủ. Khi điểm bất lợi ít nhất bằng một Hậu, kiểm tra cả trường hợp chỉ có một nước quân. Khi đánh giá nước đi quân ở thế gốc có 1–4 lựa chọn trên bàn, áp dụng kiểm tra này cho cả các phương án thay thế đang bất lợi. Với lá đã đánh, hai nhánh đánh và giữ lá đều dùng quy tắc xét nước bắt buộc.
- Chỉ xác nhận chiếu hết sau khi khớp nước với góc nhìn của bên đi, thực hiện bằng `playAction` và kiểm tra kết quả thật bằng `weirdStatus`. Từng nước chiếu thử đều tốn một nút và tuân thủ hạn thời gian. Nếu dở vòng, giữ kết quả vòng hoàn tất trước đó. Một biến được xét thêm nước chiếu không làm tăng độ sâu toàn cây.
- Ở tàn cuộc tối đa 12 quân nhưng từ 24 nước gốc, ưu tiên biến chiếu và biến hạn chế đối thủ dựa trên các thế con đã mở ở vòng trước. Khi đã có đường thắng, bỏ qua nhánh không thể thắng nhanh hơn. Trong thế đông quân có Phục Sinh, thử lại nước đáp từng hiệu quả nếu còn hợp lệ.
- Khi phân tích Trợ Quân, hai vị trí bóng giả khác nhau có thể cùng điểm tĩnh. Chỉ dùng lại điểm tại lá đã dừng tìm sau khi xét trạng thái kết thúc và lặp thế. Khóa giữ bàn thật, lượt, quyền nhập thành, bắt qua đường, thời tiết và dữ liệu thẻ kể cả thời gian chờ. Không dùng khóa này cho nước hợp lệ, kết quả ván hay các nhánh còn tìm tiếp.
- Giữ nguyên trọng số, luật ván, bot, thanh điểm công khai và Stockfish Basic. Giới hạn Review trình duyệt vẫn là 4 giây, 120.000 nút, tối đa 16 lượt. Phép thử 4.096 nút dưới đây dùng đồng hồ mô phỏng đứng yên.

## Đối chiếu

Phát lại 800 ván của 5.7.1 từ 400 cặp đổi màu. Kiểm tra mã trạng thái, nước hợp lệ, nguyên nhân và kết quả cuối ván. Mỗi cặp lấy tối đa một mẫu mỗi loại theo cách chọn của 5.8.1. So lại từng mẫu với kho lưu của 5.8.1. Có 393 mẫu Review, gồm 231 lần dùng lá. Đây là kiểm thử hồi quy trên dữ liệu cũ, không đo Elo.

Khi độ sâu tăng, chạy lại bản cũ ở cùng độ sâu với trần 32.768 nút. Khi điểm thay đổi ở cùng độ sâu, chạy thêm bản cũ ở 4 lượt, tối đa 120.000 nút. So sánh riêng điểm thế cờ, điểm nước đã chơi và điểm giữ bài. Những phép chẩn đoán riêng này không thay đổi điểm được công bố.

| Chỉ số | 5.8.1 | 5.9 |
| --- | ---: | ---: |
| Hoàn tất 3 lượt | 335 | 343 |
| Hoàn tất 2 lượt | 50 | 42 |
| Hoàn tất 1 lượt | 8 | 8 |
| Nút mở | 448.668 | 416.395 |
| Lần dùng lại điểm tĩnh | 37.335 | 73.922 |
| Tổng hai dòng trên | 486.003 | 490.317 |
| Mẫu vượt 4.096 nếu cộng cả lần dùng lại | 12 | 15 |

8/13 mẫu hết ngân sách đạt thêm một lượt. Cả 8 khớp điểm với 5.8.1 khi bản cũ được cấp đủ nút để đạt cùng độ sâu. Không có mẫu nào giảm độ sâu. Số nút mở giảm 7,2%, tổng số lần truy cập kể cả bộ nhớ tăng 0,9%. Từng lần trả từ bộ nhớ vẫn tiêu tốn thời gian và được giới hạn riêng. Không suy ra tăng tốc thực tế từ số nút mở.

5 mẫu vẫn dừng sau 2 lượt. Khi kiểm tra riêng với trần 32.768 nút, cả 5 đạt 3 lượt và khớp điểm bản cũ. Số nút mở của 5.9 lần lượt là 4.413 ở 9037, 9.685 ở 12268, 4.527 ở 12514, 4.443 ở 12839 và 5.787 ở 12842.

## Tác động chiến thuật

38 mẫu đổi ít nhất một trong ba điểm ở cùng độ sâu. Đã so cả 38 với 5.8.1 ở 4 lượt. Có 25 thế, 26 hành động đã chơi và 4 nhánh giữ lá chuyển từ điểm thông thường sang điểm thua trong biến tìm thấy. Ba nhóm có giao nhau. Từng điểm thua mới đều khớp đối chứng 4 lượt. Cả 26 biến mới của hành động đã chơi đều được phát lại đến chiếu hết.

- 12711 có thể giữ Trợ Quân và đi a1–a3, c3–b2, f1–c1 chiếu hết. Ở 13383, cả đánh và giữ Phục Sinh đều đạt 99.997.
- 12977 có biến Choáng f7, Xe a1–d1, Suy Giảm, Xe d1–d8 chiếu hết. 13457 có biến e6–f5, a1–g1, Sương Mù, g1–g5 chiếu hết.
- 12591, 12743 và 13717 đều có điểm nước đã chơi bằng điểm tốt nhất, cùng bằng −99.996 như đối chứng 4 lượt. Bộ kiểm tra yêu cầu giữ nhãn tốt nhất khi không tìm thấy phương án tốt hơn.
- Vẫn có giới hạn khi phối hợp nhiều thẻ hoặc đi giả. Ở 12772, vòng 3 chấm Trợ Quân −2.037 trong khi đối chứng 4 lượt tìm thấy biến thua −99.996. Phép mở rộng chọn lọc không thay được toàn bộ vòng 4. Một biến kết thúc bằng chiếu hết chưa chứng minh mọi lựa chọn hợp lệ đều thua.

Thanh điểm công khai khớp bản cũ ở toàn bộ 393 mẫu. Kết quả kiểm tra 304 thế chịu áp lực trùng với `phase571/pressure.json`.

## Chromium 156

Đo riêng từng Worker trên một máy. Đơn vị thời gian là mili giây tính từ trình duyệt, gồm khởi tạo, truyền và nhận dữ liệu.

| Thế | Phản hồi Review đầu | Cuối | Độ sâu cuối | FPS khi Review | Khoảng khung hình trên 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 12711 | 261 | 2.227 | 16 | 58,7 | 1 |
| 12977 | 796 | 4.134 | 5 | 59,5 | 0 |
| 13383 | 156 | 318 | 16 | 60,0 | 0 |
| 13457 | 242 | 4.117 | 5 | 59,8 | 0 |

Tại 12977, bên đi chỉ có thể dùng thẻ riêng. Phép thử kiểm tra thanh công khai trả điểm rỗng và độ sâu 0 trong khi Review có thể phân tích. Cả bốn mẫu đều xác nhận điểm chiến thuật của vòng 3. Chưa đo trên thiết bị yếu hoặc khi nhiều Worker chạy đồng thời.

## Tái lập

Từ thư mục gốc với Node 24, phụ thuộc đã cài và lịch sử Git chứa `b5c8fac`. Chạy phép đo Chromium riêng khi CPU rảnh. Dữ liệu từng cặp ở `samples.jsonl.gz`, báo cáo ở `summary.json` và số liệu trình duyệt ở `browser.jsonl`.

```sh
S=shared/training/selfplay
Q=$S/phase59
scratch=$(mktemp -d)
node "$S/phase58/run.mjs" "$scratch" 3 59
node "$Q/report.mjs" "$scratch/samples.jsonl" > "$scratch/summary.json"
diff -u "$Q/summary.json" "$scratch/summary.json"
gzip -dc "$Q/samples.jsonl.gz" | cmp - "$scratch/samples.jsonl"
node_modules/.bin/tsx "$S/phase57/verify.ts" "$S/phase56" > "$scratch/pressure.json"
diff -u "$S/phase571/pressure.json" "$scratch/pressure.json"
npm test -w shared -- --maxWorkers=1
npm test -w web -- src/weird --maxWorkers=1
WEIRD_DANGER_BENCH=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e -w web -- weird-benchmark.spec.ts --workers=1
```
