# Weird Engine 5.9.1 · Review sau ván

Nhánh `feat/weird-engine-phase-5-9-1` xuất phát từ `d2f8042592b728ad130084a854db28d57c04fcb1`.
Đã tái lập 5.9 trước khi sửa. Cả `summary.json` và 400 dòng mẫu giải nén trùng từng byte với dữ liệu đã lưu.

## Kết quả

Dùng lại 800 ván của 5.7.1, gồm 400 cặp đổi màu. Kiểm tra các hành động, mã trạng thái, kết quả và lý do kết thúc. Phép đo Review dùng cấu hình browser, tối đa 3 lượt và 4.096 nút mở với đồng hồ đứng yên. Trong 393 mẫu có 231 lần đánh thẻ.

| Chỉ số | 5.9 | 5.9.1 |
| --- | ---: | ---: |
| Hoàn thành 3 lượt | 343 | 348 |
| Hoàn thành 2 lượt | 42 | 37 |
| Hoàn thành 1 lượt | 8 | 8 |
| Dừng vì thiếu nút | 5 | 0 |
| Nút mở | 416.395 | 397.760 |
| Trả ngay từ bộ nhớ điểm tĩnh | 73.922 | 89.673 |
| Tổng lượt truy cập | 490.317 | 487.433 |
| Mẫu trên 4.096 khi tính cả lần dùng lại | 15 | 11 |

Không có mẫu giảm độ sâu. Cả 45 trường hợp dừng sớm giữ nguyên kết quả, gồm 8 nước thắng ngay và 37 trường hợp thua bắt buộc theo kiểm chứng lượt. Cả 393 kết quả công khai khớp hoàn toàn. 304 thế chịu áp lực khớp `phase571/pressure.json`.

### Năm thế thiếu nút

Số nút 5.9 là chi phí để thực sự hoàn thành vòng 3 khi cho phép tối đa 32.768 nút chẩn đoán. Cột 5.9.1 dùng trần gốc 4.096. Cả ba điểm tốt nhất, đánh lá và giữ lá đều khớp đối chứng 5.9 cùng độ sâu. Một Tốt bằng 100 điểm.

| ID | Lá | Nút 5.9 | Nút 5.9.1 | Dùng lại | Tổng | Đánh | Giữ |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 9037 | Hạ Nhiệt | 4.413 | 3.851 | 793 | 4.644 | 72 | 36 |
| 12268 | Trợ Quân | 9.685 | 4.053 | 1.441 | 5.494 | 1.890 | 1.725 |
| 12514 | Thanh Tẩy | 4.527 | 4.069 | 1.892 | 5.961 | 2.370 | 2.364 |
| 12839 | Phục Sinh | 4.443 | 3.347 | 2.029 | 5.376 | 2.104 | 2.094 |
| 12842 | Phục Sinh | 5.787 | 3.204 | 2.290 | 5.494 | 2.760 | 2.760 |

### Nguyên nhân và cách xử lý

Trong lần chẩn đoán 5.9, số lượt gọi tìm kiếm ở nhánh giữ/đánh lần lượt là 2.347/2.066, 4.711/8.086, 3.528/3.021, 2.708/2.678 và 3.525/3.645 theo thứ tự bảng. Đây là số lần vào hàm tìm kiếm, gồm cả lần dùng lại điểm tĩnh. Kiểm tra nước chiếu riêng vẫn tính vào ngân sách.

- Với 32–45 nước bàn ở gốc, cả hai nhánh đều tốn nhiều công tìm nước đáp. Áp dụng Principal Variation Search cho gốc rộng có thể so sánh đánh và giữ. Mỗi gốc bắt đầu bằng cửa sổ đầy, các ứng viên tiếp theo được thăm dò với cửa sổ hẹp. Nếu có thể cải thiện, tìm lại với cửa sổ đầy của nút. Khi bị ngắt, chỉ dùng cặp kết quả hoàn tất trước đó.
- Hạ Nhiệt có những lá trùng điểm sau khi các hiệu ứng hết hạn hoặc quân rời bàn. Cho phép dùng lại điểm ở thế đủ điều kiện. Khóa vẫn giữ bộ đếm Băng Lạnh. Với Vua đơn độc ở 12514, thử sớm nước Vua tiến gần Vua đối phương khi các ưu tiên khác bằng nhau.
- Trợ Quân ở 12268 tốn nhiều lần lặp lại nước ăn quân chờ. Thử sớm nước đáp từng hiệu quả ở nhánh bên cạnh nếu nó còn trong danh sách của chính trạng thái này. Không gộp các ô giả khi sinh nước, xét lặp thế hay kiểm tra kết thúc. Cả hai bảng điểm tĩnh dùng chung giới hạn lưu và số lần trả ngay.
- Phục Sinh tạo nhiều lá giống nhau về khả năng đi nhưng khác dấu. Chỉ tách phần dự phòng do dấu của bên được chấm trong giá trị tĩnh. Lưu số điểm kỹ năng trước khi làm tròn, cộng lại 15 cho từng dấu còn hiệu lực rồi áp dụng trọng số một lần. Vẫn xét riêng lựa chọn hồi sinh, bỏ lượt, cháy, chiếu, kết quả và các biến chiến thuật. Khi cùng độ ưu tiên, thử ô tiến xa trước.
- Thử riêng trên 12268, chỉ đổi thứ tự đáp của đối thủ khi đang đi giả còn 5.067 nút. Thêm dùng lại điểm tĩnh ở bàn đủ điều kiện còn 4.345 nút. Vẫn cần kiểm tra các nhánh gốc bằng cửa sổ hẹp. Thử ưu tiên lịch sử nước đi trên toàn cây đã làm 12839 tăng từ 4.443 lên 4.988 nút nên không dùng.

## Trợ Quân và chiếu hết

Khi còn tối đa bốn hành động đi giả, xét nước chiếu đáp lại từng phương án có thể cải thiện điểm, kể cả bỏ qua. Xác thực trên bàn thật và góc nhìn được phép, áp dụng hành động rồi kiểm tra chiếu hết. Mỗi nước chiếu thử có tính phí. Việc mở rộng này không tăng số lượt hoàn tất được công bố.

Ở 12772, Trắng đặt Hậu b2. Hậu còn chờ và chưa thể bảo vệ Vua. Sau bỏ nước giả, Vua đen d4–d3, bỏ nước giả, Xe a2–a1 chiếu hết. Điểm đánh lá đổi từ −2.037 thành −99.996. Giữ lá đạt −2.267 ở vòng 3, đối chứng vòng 4 đạt −2.273. Vòng 3 xếp giữ lá cao hơn.

Sáu hành động có biến thua mới gồm 12442, 12772, 13108, 13453, 13535 và 13601. Cả sáu được phát lại đến chiếu hết và khớp điểm hành động ở vòng 4 của 5.9. Ở 13108, cả đánh và giữ đều đạt −99.996. Đây là các biến hợp lệ trong phạm vi tìm kiếm, chưa phải bằng chứng bao quát mọi tổ hợp thẻ.

- Phát lại thành công cả 26 biến thua đã xác minh ở 5.9. Kiểm tra thêm chuỗi đầy đủ của 12781, 12977, 13457, 13815 và hai điểm thắng 99.997 ở 12711, 13383.
- 12591, 12743, 13717 giữ nhãn tốt nhất khi mọi phương án được chấm bằng nhau. 13071 và 13751 đổi nước đề xuất giữa hai nước cùng thắng ngay.
- 16 thế kiểm tra riêng từ hạt giống mới có ít nhất 24 nước gốc. Tất cả khớp điểm ở độ sâu chung. Số thế hoàn tất ba lượt tăng từ 11 lên 12. Bốn thế vẫn dừng ở vòng 2. Đây là các thế lấy từ chuỗi nước hợp lệ, không phải 16 ván tự đấu hoàn chỉnh. Chưa đo Elo.

## Kiểm thử và tích hợp

Node 24.24.0. Shared đạt 594/594, Web Weird đạt 188/188. Cả hai build thành công. Bộ Web có trường hợp hủy Worker và bỏ kết quả cũ sau khi đóng rồi mở lại. Chưa thử tải nhiều Worker dài hạn.

Không đổi Stockfish Basic, gameplay, trọng số hoặc giới hạn Worker. Review trình duyệt vẫn tối đa 16 lượt, 120.000 nút và 4 giây. Nhánh main tại `3ee0e95` đã thay thời gian chờ Trợ Quân, luật Tốt, Vua giả và xử lý thế kẹt. Nhánh này giữ đúng luật tại `d2f8042`. Trước khi tích hợp cần đối chiếu phiên bản luật, dữ liệu phát lại và kiểm thử cả hai bộ luật trên nhánh riêng. Chưa merge hoặc triển khai.

### Phép đo trang thật

Chạy riêng từng bản với Chromium headless 158.0.8127.0, Playwright và Vite. Bài thử tính từ lúc khởi tạo Worker đến khi trình duyệt nhận phản hồi, gồm cả truyền dữ liệu. Thời gian tổng có thể vượt 4.000 ms. Mỗi thế chạy một lần trên trang thực, nên chênh lệch nhỏ chưa đủ kết luận nhanh hơn.

| ID | Phản hồi đầu 5.9 → 5.9.1 (ms) | Hoàn tất 5.9 → 5.9.1 (ms) | Độ sâu hai bản | FPS 5.9.1 |
| --- | --- | --- | ---: | ---: |
| 12711 | 286 → 260 | 2.934 → 2.662 | 16 | 60,0 |
| 12977 | 762 → 888 | 4.111 → 4.139 | 5 | 57,6 |
| 13383 | 192 → 204 | 335 → 400 | 16 | 55,0 |
| 13457 | 261 → 306 | 4.123 → 4.155 | 5 | 58,3 |

Bốn điểm chiến thuật ở lượt 3 đều đúng. Ở 12977, Worker công khai vẫn trả điểm rỗng và độ sâu 0. Chi tiết từng chế độ nằm ở `browser-59.jsonl` và `browser.jsonl`.

### Công việc của CPU và bộ nhớ

Đo bằng Node sau một vòng làm nóng. Đổi thứ tự hai phiên bản trong bốn lần lặp. Từng lần phân tích năm thế mục tiêu và 12772 với trần 4.096 nút, đồng hồ tìm kiếm đứng yên. Số liệu trong `timing.json` đo thời gian thực, CPU của tiến trình và heap JavaScript. Đây là phép đo sáu thế có chủ đích.

| Chỉ số cho một nhóm sáu thế | 5.9 | 5.9.1 |
| --- | ---: | ---: |
| Trung vị thời gian thực (ms) | 5.425 | 5.763 |
| Lần lâu nhất (ms) | 5.725 | 5.947 |
| Trung vị CPU (ms) | 6.566,5 | 6.840,5 |
| Heap cao nhất ghi nhận cuối nhóm trước GC (MiB) | 93,40 | 129,34 |
| Heap lớn nhất sau GC (MiB) | 19,11 | 19,05 |

Ở cùng trần nút, trung vị thời gian thực tăng 6,2% và CPU tăng 4,2%. Riêng 12268 lên từ 777 lên 1.382,5 ms trong khi độ sâu tăng từ 2 lên 3. Ngược lại, 12839 giảm từ 1.088,5 xuống 861 ms và 12842 từ 1.194,5 xuống 977 ms. Tính trên toàn bộ 393 mẫu, nút mở giảm 4,48% và tổng truy cập giảm 0,59%. Việc tạo khóa, tra cứu bộ nhớ đệm và kiểm tra trạng thái vẫn tốn CPU. Số đo heap cuối nhóm không đại diện cho đỉnh bộ nhớ hay kiểm thử rò rỉ dài hạn.

Phép đối chiếu thứ hai chỉ dùng năm thế thiếu nút. Cả hai bản đều hoàn tất 3 lượt với trần chẩn đoán 32.768 nút. Đo riêng với V8 CPU profiler, bốn lần sau làm nóng. Không so trực tiếp thời gian của loạt này với loạt sáu thế trên.

| Chỉ số cho năm thế cùng độ sâu | 5.9 | 5.9.1 |
| --- | ---: | ---: |
| Trung vị thời gian thực (ms) | 11.383 | 6.190 |
| Lần lâu nhất (ms) | 13.076 | 6.550 |
| Trung vị CPU (ms) | 13.881,5 | 7.586,5 |

Trung vị thời gian thực giảm 45,6% trong phép đối chiếu này. Hai hàm chiếm nhiều mẫu CPU trực tiếp nhất trong mã engine là `isAttacked` và `applyMove`. Số mẫu ở `staticProjection` tăng từ 760 lên 1.038, còn `ghostLeafKey` giảm từ 260 xuống 79. Nên đo tiếp chi phí tạo khóa trước khi mở rộng bộ nhớ đệm. Tệp `matched.json` lưu kết quả từng lần chạy.

### Giới hạn CPU trong Chromium

Đo riêng Worker Review đã đóng gói trên trang trống, khác bài thử trên giao diện ở trên. Chromium chạy trong nhóm tiến trình riêng trên Linux. Chương trình chia thời gian hoạt động và tạm dừng cả nhóm theo chu kỳ. Phép hiệu chuẩn trong Worker độc lập xác nhận mức chậm thực tế, bao gồm sai số lập lịch. Kết quả mô phỏng thời gian được cấp CPU, không đại diện cho một mẫu điện thoại cụ thể.

Sáu thế, ba lần mỗi thế tại mỗi mức. Hai cột thời gian ghi trung vị và giá trị lớn nhất. P95 và P99 là phân vị thời gian khung hình cao nhất trong 18 lần đo. Xem dữ liệu gốc trong `cpu-benchmark.json`, `cpu-repeat.json` và thống kê từng thế trong `cpu-summary.json`.

| Mức | Hệ số đo trên Worker | Đạt ≥3 lượt | Phản hồi đầu (ms) | Tổng (ms) | FPS trung vị | P95 / P99 (ms) | Khung >50 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Thường | 0,97–1,02 | 18/18 | 143 / 659 | 4.012,5 / 4.046 | 60 | 16,8 / 16,8 | 0 |
| 2× | 1,94–2,34 | 18/18 | 272 / 880 | 4.028,5 / 4.054 | 60 | 16,8 / 16,8 | 1 |
| 4× | 4,07–4,08 | 9/18 | 600,5 / 1.135 | 4.071 / 4.133 | 59,5 | 16,8 / 33,4 | 1 |
| 6× | 6,45–7,08 | 9/18 | 787 / 1.400 | 4.107 / 4.233 | 41,45 | 33,4 / 49,9 | 0 |

Ở 4× và 6×, 12711, 12977 và 12268 dừng ở vòng 2. Cả ba lần đo tại mỗi mức, 12772 vẫn hoàn thành tối thiểu vòng 3 và thấy biến chiếu hết. Mức 6× có FPS thấp nhất 39,6. Vì toàn bộ nhóm Chromium bị điều tiết, không thể quy toàn bộ mức giảm FPS cho engine.

## Việc cần làm trước khi phát hành

1. Tách việc tích hợp luật trên main khỏi kết quả đo tại 5.9.1. Kiểm tra thử bằng `git merge-tree` giữa 5.9 và main cho thấy 22 tệp xung đột, gồm các tệp luật, engine, giao diện và bản dịch. Cần kiểm thử lại các phiên bản replay sau khi giải quyết xung đột.
2. Ưu tiên thời gian phản hồi trên thiết bị yếu ở 12711, 12977 và 12268. Đo thêm trên thiết bị thật, nhiều Worker và phiên xem lại dài. Giữ nguyên giới hạn sản phẩm.

## Cách kiểm tra lại

Từ gốc repo, dùng Node 24, phụ thuộc cài từ `package-lock.json` và lịch sử Git chứa `d2f8042`. Runner 591 đóng gói bản đối chứng từ Git và dùng lại bộ chọn mẫu 5.9. Chạy lần lượt để phép đo trình duyệt không tranh CPU với kiểm thử khác. Tệp nén có thể so sánh sau giải nén. Thời gian và số nút đạt được theo đồng hồ thực có thể khác giữa các máy.

```sh
S=shared/training/selfplay
Q=$S/phase591
tmp=$(mktemp -d)
git cat-file -t d2f8042
npm ci
node "$S/phase58/run.mjs" "$tmp" 6 591
node "$Q/report.mjs" "$tmp/samples.jsonl" > "$tmp/summary.json"
diff -u "$Q/summary.json" "$tmp/summary.json"
gzip -dc "$Q/samples.jsonl.gz" | cmp - "$tmp/samples.jsonl"
node --import tsx "$S/phase57/verify.ts" "$S/phase56" > "$tmp/pressure.json"
diff -u "$S/phase571/pressure.json" "$tmp/pressure.json"
node --import tsx "$Q/holdout.mjs" "$tmp" > "$tmp/holdout.json"
diff -u "$Q/holdout.json" "$tmp/holdout.json"
npm run build -w shared
npm run build -w web
npm test -w shared -- --maxWorkers=1
npm test -w web -- src/weird --maxWorkers=1
node --expose-gc --import tsx "$Q/timing.mjs" "$tmp" > "$tmp/timing.json"
node --cpu-prof --cpu-prof-dir="$tmp" --expose-gc --import tsx "$Q/timing.mjs" "$tmp" matched > "$tmp/matched.json"
WEIRD_DANGER_BENCH=1 npm run test:e2e -w web -- weird-benchmark.spec.ts --workers=1
node --import tsx "$Q/cpu.mjs" . 1 > "$tmp/cpu.json"
node --import tsx "$Q/cpu.mjs" . 2 > "$tmp/repeat.json"
node "$Q/cpu-summary.mjs" "$tmp/cpu.json" "$tmp/repeat.json"
```

Nếu dùng Chromium cài riêng, đặt `PLAYWRIGHT_CHROMIUM_EXECUTABLE` trỏ tới tệp thực thi trước hai bài trình duyệt. Phép đo giới hạn CPU yêu cầu Linux, Chromium do Playwright khởi chạy trong nhóm tiến trình riêng và quyền điều tiết nhóm này. Mỗi lần chạy tự kiểm tra mức chậm trên Worker. Dữ liệu đối chứng trang thật được tạo trong worktree 5.9 riêng với cùng bản Chromium.
