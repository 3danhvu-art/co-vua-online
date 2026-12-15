# Weird Chess 5.1 · Tự đấu với thẻ v2

Bộ này dùng trực tiếp luật của nhánh đợt 5 tại `535493b` và các sửa đổi của đợt 5.1. Không dùng bản vá mô phỏng 4.2. Cờ Basic, trọng số đánh giá và ngân sách tìm kiếm trên web giữ nguyên.

## Kết quả tự đấu

| Chỉ số | Số lượng |
| --- | ---: |
| Ván đã phát lại và khớp SHA-256 của trạng thái cuối | 5.000 |
| Băng / Dung nham / Thiên tai | 1.668 / 1.666 / 1.666 |
| Hành động hợp lệ, gồm cả thẻ, đi giả và chọn ô | 811.970 |
| Lượt đánh thẻ, gồm đủ 11 loại | 91.173 |
| Ván kết thúc theo luật | 2.298 |
| Trắng thắng / Đen thắng / Hòa | 911 / 925 / 462 |
| Dừng sau 192 hành động, chưa xác định kết quả | 2.702 |
| Ván dừng vì thiếu hành động hợp lệ trong bộ tự đấu | 0 |

Mỗi cặp ván dùng cùng hạt giống và đổi màu cho hai bộ kỹ năng cùng hai bộ bài Cân bằng và Mưu mẹo. Cả 2.500 cặp đều xuất phát từ bàn đầy đủ. Bộ tạo ván luân phiên năm bộ kỹ năng trong `../kits.ts`. Lịch thời tiết sau đó còn phụ thuộc diễn biến từng ván.

Để khảo sát nhiều thế, chương trình chấm nhanh tối đa ba ứng viên nước bàn từ góc nhìn bên đi, thêm nhiễu có hạt giống và lấy mẫu thẻ cùng mục tiêu. Khi hết đề xuất, chương trình thử bỏ lượt và mục tiêu thẻ qua luật của giao diện. Mọi hành động đều phải qua `playAction`. Có 2.596 đề xuất bị từ chối, không được ghi thành nước đã đi. Chính sách này không chạy toàn bộ cây tìm của bot trình duyệt, không thử đổi bài và không dùng đồng hồ. Tập này dùng để tìm lỗi và xây dựng kiểm thử. Tỷ lệ kết thúc cùng cách lấy mẫu chưa đủ để suy ra Elo, cân bằng thẻ hoặc FPS.

Đã ghi nhận 10.940 lần Trợ Quân có đủ năm loại quân, 41.320 hành động đi giả, 1.396 lần tạm ngắt, 681 lần hồi sinh thành công và 663 sự kiện bỏ lượt sau hồi sinh. Số lượt bỏ có thể ít hơn số lần hồi sinh vì ngoại lệ giải chiếu hoặc ván dừng trước lượt kế. Luật áp dụng theo mã v2, gồm thời gian chờ Tốt/Mã/Tượng/Xe/Hậu lần lượt 1/3/5/5/8, Thanh Tẩy một quân, không có Time Plus.

## Ba tình huống đáng kiểm tra

Số ván là `id` và chỉ số `i` bắt đầu từ 0. Phát lại `actions.slice(0, i)` để lấy thế trước hành động.

- **Ván 80, i = 32.** Tượng Trắng f3 ăn Xe Đen a8 đã mang dấu. Xe c8 ăn lại trên a8 và Đen được chọn ô hồi sinh. Trước khi sửa, biến chiến thuật kết thúc ngay tại lời nhắc. Ở độ sâu một, engine từng xếp f3–a8 đứng đầu với −1.236 centipawn. Sau khi xét cả đặt quân và bỏ qua, nước đó được −1.751, còn b1–h1 được −1.327. Kiểm tra thêm với 32.768 nút hoàn tất độ sâu bốn, b1–h1 vẫn đứng đầu. Kiểm thử rút gọn trong `cardReview.test.ts` đối chiếu với điểm từng ô và phương án bỏ qua.
- **Ván 1909, i = 93.** Vua Đen h3 có vẻ đi được trên bàn bóng giả. Tất cả nước ấy bị luật thật cấm. Máy thử bỏ lượt bằng Vua sau khi hết ứng viên. Luật thật vẫn quyết định có cho phép hay không. Đã thêm kiểm thử trong `useWeirdBot.test.tsx`.
- **Ván 2657, i = 124.** Bộ tự đấu bỏ sót lá phá ô h6 khi bóng giả làm Vua có vẻ bị chiếu. Đã bổ sung đường dự phòng theo các mục tiêu thẻ hợp lệ. Hai ván 1909 và 2657 đều được chạy lại từ đầu, khớp lịch sử trước điểm kẹt và kết thúc bằng chiếu hết.

## Kiểm tra 198 thế

- Với 1.000 ván đầu, duyệt theo thứ tự nhóm `id % 4` rồi `id`. Chọn 48 thế cách thao tác chọn ô Phục Sinh đầu tiên hai hành động, khi chỉ số của thao tác đó ít nhất là 3. Ở độ sâu một, 15/48 biến tốt nhất trước sửa dừng giữa lượt. Sau sửa, không biến nào còn chờ chọn ô.
- Lấy 150 thế từ 4.000 ván sau, mỗi thế từ một cặp khác nhau. Mỗi tổ hợp màu và thời tiết có một thế cho từng loại thẻ, sáu thế đặc biệt và tám thế nước bàn. Các trường hợp đặc biệt gồm nước giả, pha đi giả bị ngắt, chọn ô hồi sinh, ăn lại mở lựa chọn, lượt phải bỏ và Force Castle.
- So sánh 66 lần đánh thẻ với phân tích giữ thẻ độc lập ở đúng độ sâu. Cả 66 khớp nước đầu và điểm giữ. Đánh có lợi hơn trong 15 thế, giữ có lợi hơn trong 33 thế, 18 thế bằng điểm. Chỉ so sánh đúng lá và mục tiêu thực tế với đi ngay trên bàn.
- Trong 57 thế nước bàn có nhãn của engine, chấm lại nước số một cho kết quả tốt nhất và chênh lệch 0 centipawn ở cả 57. Không gắn nhãn nước bàn cho các nhánh đặc biệt. Đây là kiểm tra nội bộ, giao diện còn yêu cầu đủ độ sâu hoặc nhãn ước lượng ổn định.
- Thanh công khai được kiểm tra ở 66 thế có thể hiển thị, gồm 59 thế hoàn tất ba lượt và 7 thế hoàn tất hai lượt. Kiểm tra dữ liệu đầu vào sau khi xóa bài riêng, tổng điểm hiện tại và dự báo theo hướng Trắng, cùng 42 kết quả tạm.

Để tái lập, tắt giới hạn thời gian trong phép đo. Review dùng tối đa 4.096 nút và một đến ba lượt chính tùy nhóm, có mở rộng chiến thuật. Đối chứng cùng độ sâu dùng tối đa 32.768 nút. Thanh công khai dùng giới hạn thích ứng của web. Trong `probes.jsonl.gz`, các trường điểm đều theo bên đi, kể cả `live.score` trước khi giao diện đổi sang góc nhìn Trắng.

## Chạy lại

Dùng Node 24, Python 3.11 trở lên và phụ thuộc dự án đã cài. Chạy từ gốc kho trên commit đợt 5.1. Thư mục đích khi tạo mới phải chưa tồn tại.

```sh
P=shared/training/selfplay/phase51
# Phát lại, kiểm tra mã băm, chạy lại các thế và đối chiếu số liệu đã lưu
python3 -B "$P/experiment.py" --jobs 4
# Tạo lại từ hạt giống
python3 -B "$P/experiment.py" --build /tmp/weird51-new --jobs 4
diff "$P/summary.json" /tmp/weird51-new/summary.json
# Kiểm tra kiểu cho các chương trình ngoại tuyến
node_modules/.bin/tsc --ignoreConfig --target es2022 --module esnext --moduleResolution bundler --types node --strict --skipLibCheck --noEmit "$P"/*.ts
```

`games.jsonl.gz` lưu lịch sử đầy đủ, hạt giống, trang bị, kết quả và mã băm trạng thái mỗi ván. `summary.json` lưu thống kê và SHA-256 của hai tệp JSONL sau giải nén. Không gửi dữ liệu tự đấu tới trình duyệt.
