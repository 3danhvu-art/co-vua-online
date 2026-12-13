# Kiểm chứng WeirdChess sau đợt 4

Bộ dữ liệu chạy trên engine `9250c87`. Các chương trình trong thư mục này chỉ dùng để kiểm tra ngoại tuyến. Trò chơi không tải bộ dữ liệu và vẫn dùng cấu hình cũ.

## Cách dùng

Chạy ở thư mục gốc với Node 24, Python 3.11 trở lên và các gói đã cài bằng `npm ci`.

```sh
D=shared/training/selfplay
# Kiểm tra nhanh các tình huống đã lưu
npm test -w shared -- corpus.test.ts

# Kiểm tra mã băm, phát lại tất cả ván, đối chiếu sự kiện và chạy lại các lượt bất thường
python3 -B "$D/run.py"

# Xem thế công khai của ván 197 trước hành động thứ 23 và thử lại ba mức tìm kiếm
node_modules/.bin/esbuild "$D/inspect.ts" --bundle --platform=node --outfile=/tmp/inspect-weird.cjs
node /tmp/inspect-weird.cjs "$D/phase4.jsonl.gz" 197 22

# Tạo lại toàn bộ dữ liệu và nhãn ở thư mục khác, so sánh cả kết quả tìm sâu
python3 -B "$D/run.py" --build /tmp/weird-check --jobs 4
diff "$D/summary.json" /tmp/weird-check/summary.json
```

## Thiết kế thử nghiệm

Mỗi cặp có cùng seed, cùng bốn hành động mở đầu chọn ngẫu nhiên từ các nước thường không bắt quân, rồi hoán đổi bộ trang bị. Hai bên dùng `hint` với độ sâu 1, tối đa 384 nút, có mở rộng chiến thuật. Nếu hết ngân sách hoặc luật thật cấm nước được gợi ý, chương trình chọn nước đầu tiên từ góc nhìn người chơi mà luật thật cho phép. Các trường hợp này được đánh dấu để có thể loại ra khi học. Mỗi ván dừng khi có kết quả hoặc sau 192 hành động. Một hành động có thể là nước Xe thêm. Lượt tự động của Struggle được ghi thành sự kiện.

| Tập | Số ván | Mục đích |
| --- | ---: | --- |
| train | 216 | Chọn ngưỡng thử nghiệm và lấy ví dụ sai lệch |
| validation | 72 | Kiểm tra lựa chọn trên seed mới |
| test | 72 | Đối chứng độc lập trên ba bộ mẫu |
| challenge | 72 | Thử hai bộ riêng để kích hoạt Jump và Quick |

Ba bộ mẫu dùng từng cặp khác nhau, có đổi màu. Mỗi tập chia đều ba loại thời tiết. Mỗi seed và khai cuộc thuộc đúng một tập. Không có thẻ bài. Hai bộ riêng chỉ thay đổi vị trí lắp kỹ năng trong dữ liệu thử nghiệm. Jump cần quân trượt, còn Quick cho Vua trùng với cách di chuyển thông thường. Tần suất kích hoạt không đo sức mạnh kỹ năng.

## Dữ liệu và giới hạn

Mỗi dòng trong `phase4.jsonl.gz` là một ván JSON. `id`, chỉ số hành động `ply` và chỉ số bộ trang bị `white`, `black` trong `kits.ts` đều tính từ 0.

- `seed`, `moves` và trang bị cho phép phát lại bằng `replayWeird`. `hash` là SHA-256 của trạng thái cuối, gồm cả lịch sử lặp thế. `reason=cap` là ván chưa có kết quả.
- `fallback` ghi các lần không tìm xong độ sâu đầu tiên. `rejected` ghi đề xuất bị luật thật từ chối. `diagnostics` lưu phép thử lại. Đề xuất bị cấm không xuất hiện trong danh sách hành động đã đi.
- `probes` lấy một thế ở mỗi phần tư của đoạn từ hành động thứ 9 đến cuối ván, nếu có. `hash` của mẫu là SHA-256 góc nhìn công khai. `factors` gồm 13 khoản điểm ở hệ số ăn quân 1,00. `previous` là tổng điểm tĩnh nếu đặt lại hệ số 0,42 trên cùng engine. Điểm tính theo bên đến lượt, 100 đơn vị bằng một Tốt. Giá trị tuyệt đối từ 50.000 trở lên biểu thị kết quả quyết định.
- `base` và `more` tìm tối đa 2 lượt với 384 và 768 nút. Nếu lần đầu hoàn tất 2 lượt, lần sau có cùng kết quả vì cả hai ngân sách đều dùng cùng giới hạn mở rộng. `deep` tìm tối đa 3 lượt với 4.096 nút, được phép mở rộng chiến thuật thêm ở thế có thời tiết. Mọi mức đều dùng thông tin công khai. Chỉ dùng mẫu hoàn tất độ sâu 3 khi so điểm và nước tốt nhất. Điều này có thể thiên về thế đơn giản.
- `reviews` dùng thông tin đầy đủ cho một số nước có kỹ năng, thời tiết và các lượt dự phòng. Chỉ dùng để kiểm tra sau ván. Không đưa thông tin ẩn, điểm xem lại hay kết quả cuối vào đầu vào của thanh công khai.
- `summary.json` bỏ trùng góc nhìn công khai, thống kê mức hoàn thành và so với tìm sâu. `bar_mae` đo sai lệch tuyệt đối trung bình theo điểm phần trăm chiều dài thanh trước khi làm tròn. `cp_mae` loại thế có kết quả quyết định ở bất kỳ mức nào. `matches` đếm nước trùng lựa chọn đầu, kể cả kiểu đi và phong cấp. `cases` chứa 12 tình huống từ tập train có nước đầu khác nhau và thanh lệch nhiều nhất.
- `selective` thử nâng lên 768 nút khi số nước hợp lệ công khai đạt ngưỡng. Chọn ngưỡng cho sai lệch thanh nhỏ nhất trên tập train với số nút trung bình tăng tối đa 30% trên tập đó. Đây là phép thử ngoại tuyến. Số nút và thời gian chạy trên thiết bị là hai chỉ số riêng.

Điểm tham chiếu do cùng engine tìm sâu hơn. Kết quả đo độ ổn định, chưa chứng minh Elo hay xác suất thắng. Những ván tự đấu có nước dự phòng và hai bên cùng thuật toán không đại diện cho phân bố ván người chơi.

## Kết quả lần chạy trên 9250c87

432 ván có 34.507 hành động. Có 319 ván chiếu hết, 110 ván hòa lặp thế, 2 ván kết thúc vì Vua rơi hố và 1 ván chạm giới hạn. 144 ván cho mỗi loại thời tiết. Đã ghi nhận cả 11 kỹ năng và 6 hiệu ứng thời tiết. Hai bộ riêng tạo ra 113 nước Jump và 82 nước Quick. Dữ liệu ghi nhận 205 lần Force Castle và 15 lần Struggle.

Sau khi loại 11 mẫu trùng còn 1.705 thế công khai. Trong đó có 1.027 thế hoàn tất 3 lượt, 673 thế chỉ hoàn tất 2 lượt và 5 thế chỉ hoàn tất 1 lượt ở mức 4.096 nút. Bảng dưới dành riêng cho 72 ván đối chứng `test`. Cột hoàn tất và chi phí dùng cả 284 thế, chỉ so nước đầu và sai số thanh trên 162 thế hoàn tất 3 lượt, sai số điểm quân dùng 160 thế không có kết quả quyết định ở các mức so sánh.

| Ngân sách | Hoàn tất 2 lượt | Nút trung bình | Trùng nước đầu | Sai số thanh | Sai số điểm quân |
| --- | ---: | ---: | ---: | ---: | ---: |
| 384 | 121/284 | 314 | 101/162 | 1,78 | 44,43 |
| 768 từ 35 lựa chọn, còn lại 384 | 169/284 | 404 | 101/162 | 1,70 | 44,76 |
| 768 | 224/284 | 455 | 105/162 | 1,65 | 46,43 |

Mức 768 tiêu tốn thêm khoảng 45% số nút trung bình trên tập test. Thanh điểm sát kết quả tìm sâu hơn một chút, sai lệch tính theo đơn vị 1/100 Tốt tăng nhẹ. Thanh nén điểm khi một bên có lợi thế lớn nên hai chỉ số có thể thay đổi khác chiều. Chưa có cơ sở thay ngân sách mặc định. Riêng khi so điểm **tĩnh** trên 160 thế, hệ số ăn quân 1,00 của đợt 4 giảm sai số từ 131,59 xuống 107,97 so với 0,42. Chỉ 35 thế trong số đó thay đổi điểm tĩnh.

### Các tình huống nên giữ để kiểm tra

- Ván 197, `ply=22`, Thảm Họa, Trắng đi. Ba mức lần lượt chọn h2–h3 (−1,80), d3–g6 (−1,31) và f3–d4 (+1,82). Đây là ví dụ thanh điểm đổi phía khi tìm sâu hơn.
- Ván 88, `ply=19`. Tìm gợi ý một lượt với 768 nút trả được nước. Cấu hình gợi ý 2.048 nút chưa hoàn tất lượt đầu vì ở mức này engine cho phép chuỗi chiến thuật dài hơn. Trong 87 lượt hết ngân sách lúc tự đấu, 79 lượt tìm được nước hợp lệ khi thử cấu hình 2.048 nút. Cần kiểm tra phương án dự phòng trước khi tăng độ sâu.
- Ván 83, `ply=44`. Nước c3–d4 bị cấm bởi hiệu ứng Pawn Boom chưa lộ. Cả 6 đề xuất bị luật thật từ chối trong bộ dữ liệu đều gặp kỹ năng này. Bảo toàn góc nhìn người chơi khi thử nước khác.
- Ván 4, 27, 70, 390, 415 và 427 lần lượt ở `ply` 74, 97, 124, 64, 68 và 108. Cả hai mức 384 và 768 đã nhận ra bên có lợi nhưng chưa tìm thấy kết quả quyết định mà mức 4.096 phát hiện trong góc nhìn công khai.
