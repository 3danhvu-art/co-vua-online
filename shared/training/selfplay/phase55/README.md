# Đợt 5.5 · Đối kháng Weird với luật đếm lượt v3

## Quy ước áp dụng từ 44a36ce

Hiệu ứng có ngay khi kích hoạt. Lượt kích hoạt không làm giảm thời hạn vừa đặt. Mỗi bộ đếm vẫn dùng đơn vị riêng theo luật của nó.

| Hiệu ứng | Thời điểm giảm |
| --- | --- |
| Sương Mù | Kết thúc mỗi lượt kế tiếp của bên đánh lá. Bắt đầu ở 5, đối thủ đi vẫn là 5, chủ sương đi còn 4. Đánh lại đặt về 5. Ngoại lệ giải kẹt góc nhìn vẫn áp dụng. |
| Băng Lạnh từ Hạ Nhiệt | Ba lượt tiếp theo của bên có quân trúng lá. Nếu dùng lên quân mình rồi di chuyển quân đó, cuối lượt vẫn còn 3. |
| Dấu Phục Sinh | Hai lượt tiếp theo của chủ quân. Sau khi quân bị bắt, cửa sổ ăn lại vẫn là ba lượt của người bị bắt quân. |
| Trợ Quân | Đi giả ngay khi đặt. Sau đó Tốt chờ 1, Mã 3, Tượng 5, Xe 5, Hậu 8 lượt của chủ. Bộ đếm quân và pha đi giả giảm cùng lúc. |
| Choáng và kỹ năng quân cờ | Choáng giảm sau lượt bên trúng lá. Confident, Fear, Shield và Zombie được áp dụng sau bước giảm bộ đếm hoặc lên bên chưa tới lượt. Fear vẫn theo quy tắc riêng của loại quân. |
| Thời tiết | Ô đang hoạt động giảm sau mỗi nước hoàn tất. Ô mới sinh sau bước giảm nên giữ đủ thời hạn. Dời Ô di chuyển hiệu ứng đã có. Rút Ngắn vẫn trừ trực tiếp 4 nước. |

Đổi lá và bước chọn ô hồi sinh không tạo lượt mới. Nước Xe bổ sung khi nhập thành bắt buộc nằm trong cùng lượt. Lượt bị bỏ tự động vẫn là một lượt. Ván đã lưu với `cardRules: 2` tiếp tục dùng luật v2. Bộ 5.000 ván đợt 5.1 được phát lại theo v2 và khớp toàn bộ mã băm cuối ván.

## Đối kháng

Hai bên cùng dùng bộ luật v3, hàm lập lượt của bot Khó, thông tin được phép thấy và hàm áp dụng hành động của giao diện. Bản đối chứng lấy bốn mô-đun đánh giá, yếu tố điểm, chiến thuật và dự báo thời tiết từ đợt 5.1 (`c69f994`). Bản mới dùng các mô-đun ở `44a36ce`. Phần chấm nhãn sau ván và thanh điểm không tham gia chọn nước.

Mỗi cặp chơi hai ván, đổi màu của hai engine và giữ nguyên bộ kỹ năng, thẻ, hạt giống và chuỗi ngẫu nhiên theo lượt. Dùng 96 nút cho mỗi lần tìm kiếm, gồm cả các lần thử phương án thẻ. Đồng hồ tìm kiếm được thay bằng hằng số. Giới hạn 192 lần gọi bot mỗi ván. Ván chạm trần được tách riêng. Thời gian Node trong `summary.json` được đo khi chạy song song và chỉ mang tính tham khảo.

| Thời tiết | Bản mới thắng | Hòa | Bản mới thua |
| --- | ---: | ---: | ---: |
| Băng | 7 | 1 | 4 |
| Dung nham | 6 | 0 | 6 |
| Thiên tai | 5 | 1 | 6 |
| Tổng | 18 | 2 | 16 |

Cả 36 ván kết thúc theo luật, gồm 34 chiếu hết và 2 lặp thế. Phát lại khớp 3.087 hành động, gồm 384 lần đánh đủ 11 loại lá và 19 lần đánh Sương Mù. Bản mới đạt 19/36 điểm. Tính theo cặp, bản mới hơn điểm ở 5 cặp, bằng ở 10 và kém ở 3. Trắng thắng 25/36 ván. Mẫu nhỏ và ngân sách tìm kiếm thấp, chưa đủ kết luận tăng sức chơi hoặc quy đổi Elo.

## Chạy lại từ thư mục gốc

```sh
node shared/training/selfplay/phase55/run.mjs 18 96 3
node_modules/.bin/tsx shared/training/selfplay/phase55/verify.ts
WEIRD_BENCH=1 npm run test:e2e -w web -- weird-benchmark.spec.ts --workers=1
```

Lệnh đầu cần lịch sử Git chứa đợt 5.1 và ghi lại dữ liệu. Lệnh thứ hai chỉ phát lại dữ liệu đã lưu, đối chiếu kết quả, mã băm, số cặp và tổng hành động. Bài đo trình duyệt chạy riêng khi máy rảnh. Chỉ định `PLAYWRIGHT_CHROMIUM_EXECUTABLE` khi dùng Chromium của hệ thống.

## Đo trên trình duyệt

Chromium 156 không hiển thị cửa sổ, máy chạy Linux, Vite ở chế độ phát triển. Lấy ván đầu tiên của mỗi thời tiết có bản mới cầm Trắng. Sau ít nhất 12 nước, chọn thế đầu tiên có thể hiện điểm công khai, không ở giữa lượt đánh lá hoặc nước Xe bổ sung. Mỗi Worker chạy riêng một lần trên trang có bàn cờ. Đơn vị thời gian là mili giây, từ lúc tạo Worker đến khi nhận kết quả.

| Thế | Thanh điểm lần đầu | Thanh điểm cuối | Bot Khó | Xem lại lần đầu | Xem lại cuối | Độ sâu Xem lại |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Băng, nước 15 | 408 | 424 | 2.924 | 206 | 4.171 | 5 |
| Dung nham, nước 12 | 333 | 596 | 2.907 | 134 | 4.092 | 4 |
| Thiên tai, nước 12 | 396 | 748 | 2.910 | 266 | 4.151 | 3 |

Khi để yên, nhịp khung hình đạt 59,3–60 FPS. Khi chạy từng Worker, nhịp đạt 59,5–60 FPS, không ghi nhận khoảng cách giữa hai khung vượt 50 ms. Xem lại trả gợi ý sớm nhưng cả ba thế chỉ đạt độ sâu 3–5 trong ngân sách trình duyệt. Số liệu chi tiết nằm trong `browser.json`. Phép đo dùng `requestAnimationFrame` trên bàn đứng yên, chưa phản ánh điện thoại yếu, hiệu ứng động hay nhiều Worker chạy đồng thời.
