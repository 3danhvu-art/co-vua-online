# Weird Chess 5.6 · 800 ván đổi màu, ưu tiên thế bí

**Chưa có bằng chứng bản mới mạnh hơn.** Bản mới đạt 402,5/800 điểm (50,31%). Trong 400 cặp, bản mới hơn điểm ở 20 cặp, bằng ở 362 và kém ở 18. Kiểm định dấu hai phía trên 38 cặp khác điểm cho p = 0,8714. Khoảng ước lượng 95% theo cặp là 49,38–51,25%. Giữ nguyên trọng số, độ sâu và thời gian chơi trên trình duyệt.

## Kết quả theo thế xuất phát

| Điểm bắt đầu | Số thế | Bản mới thắng | Hòa | Thua | Tỷ lệ điểm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bị chiếu, còn 2–4 nước đi quân | 152 | 114 | 79 | 111 | 50,49% |
| Bị chiếu, còn đúng 1 nước đi quân | 51 | 51 | 2 | 49 | 50,98% |
| Không bị chiếu, còn 1–4 nước đi quân | 88 | 79 | 14 | 83 | 48,86% |
| Hết nước đi quân, còn thẻ cứu lượt | 13 | 13 | 0 | 13 | 50,00% |
| Sau khi đánh Sương Mù | 40 | 34 | 15 | 31 | 51,88% |
| Sau khi đặt Trợ Quân và đi giả | 40 | 33 | 14 | 33 | 50,00% |
| Khai cuộc từ đầu | 16 | 16 | 1 | 15 | 51,56% |
| **Tổng** | **400** | **340** | **125** | **335** | **50,31%** |

Mỗi thế chơi hai ván đổi màu engine. Có 32 ván chơi từ khai cuộc và 768 ván tiếp diễn từ thế có lịch sử hợp lệ. Bốn dòng đầu là 608 ván thế khó, đạt 257 thắng, 95 hòa, 256 thua, tương ứng 50,08% điểm (khoảng 95% từ 49,34% đến 50,91%). Số nước trên bàn tính theo hành động hợp lệ trên bàn thật, gồm cả biến thể kỹ năng hoặc phong cấp. Trong 304 thế này có 212 thế đang bị chiếu, 42 thế có thể đánh lá tính nước. Trạng thái ẩn có thể khiến số nước người chơi nhìn thấy khác với bàn thật.

| Thời tiết | Ván | Bản mới thắng | Hòa | Thua | Tỷ lệ điểm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Thiên tai | 400 | 176 | 54 | 170 | 50,75% |
| Băng | 200 | 89 | 25 | 86 | 50,75% |
| Dung nham | 200 | 75 | 46 | 79 | 49,00% |

Hai bảng phân nhóm cùng 800 ván. Có 658 ván chiếu hết, 17 ván Vua rơi hố, 107 ván lặp thế, 13 ván thiếu quân, 4 ván hết nước không bị chiếu và 1 ván hòa theo luật 50 nước. Không ván nào chạm trần 192 lần gọi bot. Phát lại đủ 47.723 hành động dựng thế và 28.338 hành động đối kháng, gồm 1.694 lần đánh đủ 11 loại lá trong phần đối kháng. Mã băm thế xuất phát và cuối ván đều khớp.

## Khi cầm bên đang bị ép

Mỗi engine cầm bên phải tìm cách thoát đúng một lần trên mỗi thế khó. Bản mới thắng 30, hòa 46, thua 228. Bản cũ thắng 28, hòa 49, thua 227. Cả hai thua trong hai nước đầu ở 40/304 thế. Chỉ 2/304 thế có chuỗi hành động đầu tiên khác nhau giữa hai engine ở ngân sách 96 nút. Ở cả 13 thế chỉ có thẻ cứu lượt, mỗi bản đều dùng được thẻ và thắng 1, thua 12 khi cầm bên kẹt.

### Kiểm tra riêng nước đầu

Chạy lại quyết định đầu với 384 nút cho mỗi lần tìm kiếm ở cả 304 thế, giữ nguyên kết quả 800 ván gốc. Kiểm tra từng nước đáp nhìn thấy được của đối thủ bằng luật thật sau lượt bot, gồm cả thời tiết. Chỉ dùng bàn thật trong lúc kiểm chứng. Loại 15 thế có thông tin ẩn ngay ở gốc khỏi phép đếm mối đe dọa này. Bên đi vẫn được dùng thẻ khi lập lượt.

Trong 289 thế còn lại, ở mức 96 nút có 40 thế cho phép đối thủ thắng ngay bằng một nước đi quân. Mức 384 nút còn 37. Ở mỗi mức có lần lượt 15 và 14 kết quả chưa phân loại được, ví dụ do bước đi tạo sương. Một nước thắng nhìn thấy trong sương vẫn được ghi nhận. Cả hai phiên bản đều tránh được ba lỗi sau khi tăng ngân sách.

| ID | Phe | 96 nút | Đáp chiếu hết | 384 nút và bot Khó theo giờ |
| --- | --- | --- | --- | --- |
| 12709 | Đen | g7–h6 | c7–h7 | g7–g8 |
| 12905 | Đen | a5–a4 | e6–a6 | a5–b5 |
| 13872 | Trắng | b1–c2 | g3–d3 | b1–a1 |

Các nước thay thế chỉ được xác minh là tránh thua ngay trước nước đáp trên bàn. Chưa biết có giữ hòa hoặc thắng được hay không. Việc thử thêm thẻ trong tay và hàng chờ ở các thế còn lại chưa tìm được đường tránh tương tự. Phép thử không vét cạn mọi hoán vị đổi bài, nước nối tiếp hoặc phản công bằng thẻ, nên chưa thể kết luận 37 thế đó đều thua bắt buộc.

Thế 13337 là ví dụ cần lưu ý. Ở 384 nút và trong lần đo bot Khó với ngân sách thật 2,8 giây, Trắng đánh Sương Mù. Đen vẫn có thể chiếu hết bằng f2–h2 hoặc a6–h6. Tệp `timing.json` ghi lại bốn lần chạy Node theo đồng hồ thực, mỗi thế một lần. Đây là kiểm tra chẩn đoán riêng, phụ thuộc phần cứng.

## Sương Mù và Trợ Quân

Với 40 thế cho mỗi lá, dùng lại cả hai cách phân vai engine để so sánh 80 lượt dùng lá với 80 nhánh giữ lá. Từ ngay trước khi đánh lá, nhánh đối chứng yêu cầu bot chọn một nước đi quân rồi cho phép dùng bài bình thường ở các lượt sau. Mốc so sánh là sau lượt kích hoạt và 5 lượt tiếp của chủ sương, hoặc số lượt chờ tương ứng của quân được đặt. Dừng sớm khi kết thúc ván. Các nhánh ngắn này không cộng vào 800 ván.

- **Sương Mù** gây 51 lần đối thủ va vào quân ẩn trong 20/80 nhánh dùng lá. Có 73 cặp nhánh cùng còn chơi ở mốc đo. Trung vị chênh lệch cán cân quân lực của chủ sương so với giữ lá là +1 Tốt. Có 3 trường hợp giữ lá thắng sớm hơn trong cửa sổ đo.
- **Trợ Quân** có 8 thế cho mỗi loại quân, mỗi thế đổi màu. Trong 80 nhánh dùng lá, quân chờ hiện hình 63 lần, mất trước khi hiện 10 lần và 7 ván kết thúc khi vẫn đang chờ. Chủ quân đi giả thêm 244 lượt sau lượt đặt. Với 64 cặp nhánh cùng còn chơi, trung vị chênh lệch quân lực là −0,5 Tốt. Trong 5 trường hợp, nhánh giữ lá đã thua khi nhánh dùng lá vẫn còn chơi. Hai trường hợp giữ lá thắng sớm hơn.

Quân lực tính theo giá trị quân trên bàn từ góc nhìn người dùng lá, kể cả quân chờ. Chỉ đo chênh lệch ở cặp nhánh cùng còn chơi và đạt đúng mốc. Các thế có sẵn và nước đặt quân do bộ sinh tạo, mỗi thế được dùng hai lần. Kết quả này chưa đủ để đổi trực tiếp thành điểm thưởng thẻ hoặc xếp hạng từng quân.

## Phương pháp và chạy lại

- Bản đối chứng dùng bốn mô-đun đánh giá, yếu tố điểm, chiến thuật và dự báo thời tiết từ `c69f994`. Bản mới dùng `ff92485`. Các phần còn lại giống nhau, gồm luật v3, bot Khó, giới hạn thông tin, cách áp dụng hành động và xử lý nước dự phòng trên web.
- Chọn 384 thế từ 640 ván mô phỏng v3, mỗi hạt giống chỉ góp một thế. Ưu tiên thời tiết đang hoạt động hoặc có cảnh báo, tình huống khẩn cấp và tàn cuộc. Cân đối bên tới lượt trong từng nhóm khi có thể. Không dùng kết quả thắng thua để chọn thế. 16 cặp khai cuộc dùng hạt giống riêng.
- Mỗi lần tìm kiếm được tối đa 96 nút, kể cả từng phương án thẻ. Đây là giới hạn thí nghiệm, không phải độ sâu 96. Hai lượt đổi màu giữ nguyên thế, bài, thời tiết ban đầu và nguồn số ngẫu nhiên theo lượt. Khoảng 95% lấy mẫu lại 10.000 lần theo cặp trong từng nhóm thế và thời tiết, cố định tỷ trọng. Mẫu thiên về thế khó và Thiên tai, không đại diện cho tỷ lệ thắng toàn bộ người chơi hoặc Elo.
- `games.jsonl.gz` chứa lịch sử dựng thế, kết quả từng cặp và mã băm. `probes.jsonl.gz` lưu quyết định 384 nút hoặc nhánh giữ lá. `summary.json` tổng hợp kết quả theo từng nhóm, tình huống chiến thuật và mã SHA-256 của dữ liệu giải nén. Tất cả chỉ dùng ngoại tuyến.

Chạy tại thư mục gốc với Node 24, Python 3 và các phụ thuộc dự án. Lệnh đầu kiểm tra dữ liệu đã lưu. Lệnh thứ hai tạo lại các ván và nhánh đối chứng rồi so với dữ liệu đã lưu, cần lịch sử Git có `c69f994` và thư mục tạm riêng cho phiên bản hiện tại.

```sh
P=shared/training/selfplay/phase56
python3 -B "$P/report.py" --jobs 4
python3 -B "$P/reproduce.py" "$(mktemp -d)" --jobs 4
node_modules/.bin/tsx "$P/timing.ts" "$P/games.jsonl.gz"
```
