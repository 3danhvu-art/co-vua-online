# Kiểm tra điểm cơ hội ăn quân trong WeirdChess

Chạy từ thư mục gốc sau khi cài các gói của dự án.

```sh
node_modules/.bin/esbuild shared/training/calibrate-weird.ts --bundle --platform=node --outfile=/tmp/calibrate-weird.cjs
node /tmp/calibrate-weird.cjs
```

## Cách đọc kết quả

Bộ đo dùng các ván có thời tiết và bộ kỹ năng mẫu, không dùng thẻ bài. Mỗi ván chạy tối đa 32 hành động. Hai bên tìm một lượt với ngân sách 384 nút và trọng số gốc 0,42. Từ hành động thứ 10, cứ ba hành động lấy một thế trước khi đi, bỏ qua lúc Xe đang nợ nước sau Force Castle.

Trên cùng góc nhìn của bên đi, công cụ so sánh điểm tĩnh của sáu trọng số với điểm tham chiếu khi tìm hai lượt, tối đa 1.536 nút. Điểm tham chiếu luôn dùng trọng số gốc. Cột bỏ qua gồm các lần tìm chưa đủ hai lượt hoặc đã thấy kết quả thắng thua bắt buộc. Sai số tuyệt đối trung bình (MAE) tính bằng phần trăm giá trị một Tốt. Cột thay đổi đếm các thế mà trọng số ảnh hưởng đến điểm.

| Tập | Seed | Số ván | Thế được tính | Thay đổi | Bỏ qua | MAE với 0,42 | MAE với 1,00 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chọn trọng số | 11–26 | 16 | 99 | 38 | 25 | 169,81 | 91,93 |
| Kiểm tra riêng | 101–108 | 8 | 48 | 16 | 14 | 167,54 | 113,75 |

Trọng số 1,00 áp dụng cho lợi ích ròng ước tính của **một** nước ăn tốt nhất của bên đến lượt trong ván có thời tiết. Phép tính vẫn trừ rủi ro bị bắt lại và giới hạn giá trị còn lại của quân đã bị thời tiết đe dọa. Ván không có thời tiết giữ hệ số 0,42. Chỉ có 16 thế trong tập kiểm tra nhạy với trọng số này. Kết quả đo mức gần nhau giữa hai cách tính điểm trong cùng engine. Muốn kết luận về sức chơi hoặc Elo cần đối chứng thêm bằng các trận đấu độc lập.

## Chấm nước đã chơi ở đợt 4

Xem [đợt 5](selfplay/phase5/README.md) để biết cách chấm hiện tại, gồm cả so sánh đánh và giữ thẻ theo luật v2.

Ở chế độ xem lại, engine so sánh nước người chơi chọn với nước tốt nhất trong cùng vòng tìm kiếm hoàn tất. Mỗi bên có thể dùng kỹ năng khi đi quân. Các lần đánh bài, đổi bài, hành động Lượt Ma và thế đang có sương hoặc bóng giả được bỏ qua khi gắn nhãn. Cây tìm kiếm chưa xét các lựa chọn đánh thẻ bài.

Điểm trên giao diện luôn quy về Trắng. Điểm ngay sau lượt tính cả phương án Xe tốt nhất nếu còn nước thêm của Force Castle. Hành động tiếp theo của Xe được chấm riêng ở bước kế. Điểm dự kiến dùng chuỗi nước máy tìm được, có thể khác diễn biến thật của ván. Nhãn thí quân, bẫy và phản công chỉ phản ánh biến máy đã xét ở độ sâu hiển thị.
