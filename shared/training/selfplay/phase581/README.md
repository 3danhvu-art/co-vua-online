# Weird Chess 5.8.1 · Kiểm tra biến đánh và giữ thẻ

## Thay đổi trong Review

Khi chấm một lá đã đánh, engine thử sớm nước đáp từng hiệu quả ở nhánh gần đó. Gợi ý phải khớp danh sách ứng viên hiện tại, đúng phe, số lượt đã hoàn tất và trạng thái dùng thẻ. Nước thực tế vẫn được chấm trước với cửa sổ đầy. Engine chỉ công bố vòng so sánh sau khi tính xong cả hai nhánh nếu có thể giữ lá.

Với Thanh Tẩy, Phục Sinh và Lộ Diện, nhiều nhánh có cùng điểm tĩnh. Review lưu điểm này trong một lần phân tích. Engine kiểm tra lại kết thúc ván, lặp thế, chiếu, nước hợp lệ và các đòn chiến thuật trước khi dùng lại. Bỏ qua bộ nhớ này khi có lượt bỏ, đi giả, sương, quân ẩn, bước Xe thêm hoặc lựa chọn Phục Sinh. Khi không có địa hình hay dự báo và không quân nào vượt ba tầng cháy, điểm cháy được tách riêng và cộng lại theo từng phe. Các trường hợp còn lại giữ nguyên số tầng trong khóa.

Không đổi luật, trọng số, cách chọn thẻ ứng viên, bot, thanh điểm công khai hoặc Stockfish của cờ cơ bản. Giữ giới hạn thời gian Review trên trình duyệt là 4 giây. Các lần dùng lại điểm vẫn phải kiểm tra luật và thời gian. Giới hạn số lần dùng lại và số mục nhớ đều là giá trị nhỏ hơn giữa ngân sách nút và 4.096.

## Phát lại và đối chiếu

Đối chứng Git `055dd89`. Phát lại 800 ván đã lưu của 5.7.1, gồm 400 cặp đổi màu. Kiểm tra từng hành động, mã trạng thái đầu và cuối, lý do kết thúc và kết quả theo màu. Mỗi cặp lấy tối đa một thế công khai và một mẫu Review theo cách chọn của 5.8, ưu tiên hành động đánh thẻ. Có 393 mẫu mỗi loại, gồm 231 lần dùng thẻ trong Review. Đây là phép kiểm tra hồi quy, không đo Elo.

Đặt đồng hồ mô phỏng đứng yên để so tìm kiếm ở mức 3 lượt, 4.096 nút mở. Khi bản mới đi sâu hơn, chạy lại 5.8 với tối đa 32.768 nút ở cùng độ sâu. Kiểm tra điểm thế cờ, điểm hành động và điểm giữ lá. Với 7 thế giảm độ sâu của 5.8, kiểm tra thêm nhánh giữ lá bằng một lần chạy 5.8 độc lập nếu có nước đi quân.

| Chỉ số | 5.8 | 5.8.1 |
| --- | ---: | ---: |
| Hoàn tất 1 lượt | 8 | 8 |
| Hoàn tất 2 lượt | 64 | 50 |
| Hoàn tất 3 lượt | 321 | 335 |
| Nút mở | 496.330 | 448.668 |
| Lần trả ngay từ bộ nhớ điểm tĩnh mới | 0 | 37.335 |
| Tổng hai dòng trên | 496.330 | 486.003 |

14 thế đạt thêm một lượt. Cả 393 mẫu khớp điểm khi so ở cùng độ sâu. Kết quả thanh điểm giống hệt ở cả 393 mẫu. Còn 58 thế dưới 3 lượt. Bộ nhớ mới được dùng ở 80 mẫu. Có 12 mẫu vượt 4.096 nếu cộng cả số lần trả từ bộ nhớ. Số nút mở giảm không đồng nghĩa thời gian chạy giảm tương ứng.

| Mã | Lá | Nút mở | Dùng lại | Điểm tốt nhất | Đánh lá | Giữ lá |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 12263 | Hạ Nhiệt | 3.700 | 0 | −386 | −386 | −504 |
| 12399 | Trợ Quân | 3.224 | 0 | 2.178 | 2.178 | 1.568 |
| 12898 | Dời Ô | 3.749 | 0 | 99.998 | 99.998 | 99.996 |
| 12977 | Choáng | 2.604 | 0 | −1.545 | −1.614 | — |
| 13223 | Phục Sinh | 3.081 | 1.418 | 1.388 | 1.388 | 1.379 |
| 13431 | Thanh Tẩy | 3.439 | 1.952 | 383 | 377 | 383 |
| 13828 | Lộ Diện | 3.295 | 3.453 | 1.191 | 1.191 | 1.191 |

Cả 7 thế từ 2 lên 3 lượt. Điểm nhìn từ phe đang đi, 100 điểm bằng một Tốt. Điểm gần 100.000 mã hóa khoảng cách tới thắng. Ở 12977, không có nước đi quân để giữ lá. Choáng a1 tốt hơn Choáng f7 ở độ sâu 3, với Thanh Tẩy f7 trong biến đáp trả của nước đã chơi.

## Kiểm tra chiến thuật

Tăng độ sâu kiểm chứng lên 4 lượt cho 7 thế mục tiêu và 8 mẫu có biến riêng chứa thẻ đáp trả, tổng cộng 12 thế sau khi khử trùng. Cả hai phiên bản dùng tối đa 120.000 nút, đồng hồ mô phỏng đứng yên. Cả 12 đạt 4 lượt và khớp điểm giữa hai phiên bản. Độ sâu 4 thay đổi điểm thế cờ của 11/12 mẫu so với độ sâu 3.

- 12781 giữ nguyên biến thua sau Choáng a7. Thanh Tẩy a7 giúp Tốt phong Hậu và chiếu hết trong biến này.
- 12977 từ −1.614 xuống −99.996 cho Choáng f7. Trắng đáp Thanh Tẩy f7 và Xe a1–b1, Đen dùng Suy Giảm, Trắng đi Xe b1–b8 chiếu hết. Đề xuất Choáng a1 đạt −1.611.
- 13457 từ −2.242 xuống −99.996 cho nước e6–f5. Trong biến này, Sương Mù không ngăn được g1–g5 chiếu hết.
- 13431 ở độ sâu 3, giữ lá đạt 383 và Thanh Tẩy đạt 377. Sang độ sâu 4 cả hai đạt 407.

Đã phát lại các biến đến chiếu hết của 12781, 12977 và 13457. Review vẫn giới hạn ứng viên thẻ và độ sâu. Biến hợp lệ kết thúc bằng chiếu hết chưa đủ chứng minh mọi cách phòng thủ đều thua. Bộ kiểm tra 304 thế chịu áp lực cho kết quả giống tệp `phase571/pressure.json`.

## Trình duyệt

Chạy riêng từng Worker trên Chromium 156. Thời gian tính bằng mili giây từ phía trình duyệt, gồm cả khởi tạo và truyền kết quả.

| Mã | Thanh điểm đầu / cuối | Review đầu / cuối | Độ sâu Review cuối | FPS khi Review |
| --- | ---: | ---: | ---: | ---: |
| 12781 | 282 / 282 | 174 / 4.149 | 5 | 59,5 |
| 12953 | 198 / 198 | 229 / 4.177 | 4 | 59,5 |
| 13431 | 363 / 630 | 196 / 4.121 | 3 | 58,8 |

Không ghi nhận khoảng giữa hai khung hình vượt 50 ms trong ba mẫu. Chưa đo trên máy yếu hoặc nhiều Worker đồng thời. Các phép so điểm với đồng hồ mô phỏng không bảo đảm thiết bị thực sẽ đạt cùng độ sâu.

## Tái lập

Chạy từ gốc dự án với Node 24, các phụ thuộc đã cài và lịch sử Git chứa `055dd89`. Tệp `samples.jsonl.gz` lưu từng cặp. Tệp `summary.json` tổng hợp các phép đối chiếu. Tệp `browser.jsonl` lưu kết quả Chromium. Nên đo trình duyệt khi CPU rảnh.

```sh
S=shared/training/selfplay
Q=$S/phase581
scratch=$(mktemp -d)
node "$S/phase58/run.mjs" "$scratch" 4 581
node "$Q/report.mjs" "$scratch/samples.jsonl" > "$scratch/summary.json"
diff -u "$Q/summary.json" "$scratch/summary.json"
gzip -dc "$Q/samples.jsonl.gz" | cmp - "$scratch/samples.jsonl"
node_modules/.bin/tsx "$S/phase57/verify.ts" "$S/phase56" > "$scratch/pressure.json"
diff -u "$S/phase571/pressure.json" "$scratch/pressure.json"
npm test -w shared -- --maxWorkers=2
npm test -w web -- src/weird --maxWorkers=2
WEIRD_TACTICS_BENCH=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e -w web -- weird-benchmark.spec.ts --workers=1
```
