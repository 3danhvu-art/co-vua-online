# WeirdChess 4.2.2 · rà soát tàn cuộc và hiệu ứng ẩn

Mốc đối chiếu là `2281b2f`. Đợt này chỉ điều chỉnh thứ tự tìm và giới hạn của thanh công khai, xử lý kẹt do sương, kiểm tra lại mô phỏng năm lá và bổ sung kiểm thử. Bộ gợi ý, chấm nước sau ván và các trọng số tĩnh giữ nguyên.

## Những thế đã tìm lại

| Ván | Nước đầu | Điều quyết định |
| ---: | --- | --- |
| 4336 | Xe b4–b7 | Sau khi giải chiếu, Đen bị ép vào ô g8 có Sụp Đổ trong biến chính. Kết quả đến sau bốn hành động. |
| 4579 | Hậu h3–g4 | Đen chiếu, tiếp tục ép bằng Xe và chiếu hết sau năm hành động trong biến chính. |
| 3237 | Hậu f5–c8 | Nước đầu không chiếu. Cả hai nước đáp đều cho Trắng chiếu hết ngay sau đó. |
| 4373 | Tốt e5–e4 | Hai nước bằng điểm ở ba lượt, nhưng ở bốn lượt bot đánh giá e5–e4 hơn f4–d3 23 centipawn. Giữ thứ tự cũ khi cây tìm kiếm hẹp. |
| 4059 | Hậu b7–c8 | Thế đối chứng trung cuộc. Ưu tiên mọi nước chiếu ở mọi giai đoạn từng khiến tìm kiếm dừng ở độ sâu hai. Bản cuối giữ đủ ba lượt. |

Ở tàn cuộc còn tối đa 12 quân, vòng đầu ghi nhận nước chiếu hoặc nước chỉ để đối thủ tối đa hai cách đáp. Dùng lại danh sách nước hợp lệ đã tính. Vòng ba chỉ ưu tiên các nước này khi bên đi hơn ít nhất giá trị một Hậu và số nút đã dùng cộng bình phương số nước gốc vượt 2.048. Bình phương số lựa chọn là ước lượng sơ bộ độ rộng của hai lượt bên đi. Nếu vẫn trong ngân sách cơ bản, giữ nước tốt vòng trước làm ưu tiên đầu. So sánh dựa trên ảnh chụp công khai, không truy cập tay bài, kỹ năng chưa lộ hay bộ sinh số ngẫu nhiên.

Điểm tạm vẫn phát ở 768 nút nếu còn tìm tiếp. Trần thông thường là 2.048 nút, có thể lên 3.072 ở vòng ba khi bên đi hơn ít nhất giá trị Xe. Chỉ ở nhóm tàn cuộc nêu trên, khi đã tìm thấy một phương án thắng và cần xét các phương án khác, mới mở tới 4.096 nút. Trần thấp hơn do bên gọi đặt vẫn được tôn trọng. Hết ngân sách giữa vòng thì giữ kết quả vòng gần nhất đã hoàn tất.

## Số liệu đối chiếu

| Chỉ số | Bộ cũ 4.2.1 | Bộ cũ 4.2.2 | Tập kiểm tra 4.2.1 | Tập kiểm tra 4.2.2 |
| --- | ---: | ---: | ---: | ---: |
| Số thế hoàn tất ba lượt | 911/1.983 | 912/1.983 | 786/999 | 788/999 |
| Trùng nước đầu tham chiếu | 1.079/1.243 | 1.079/1.243 | 903/998 | 904/998 |
| Bỏ sót kết quả quyết định | 0 | 0 | 2 | 0 |
| Báo quyết định trái với tham chiếu | 0 | 0 | 0 | 0 |
| Sai số thanh trung bình, điểm phần trăm | 0,5672 | 0,5672 | 0,3048 | 0,3048 |
| Nút trung bình trên mỗi thế | 1.461,88 | 1.462,39 | 1.065,96 | 1.064,54 |

Bộ cũ gồm 1.995 mẫu lấy từ 2.000 ván. Giữ cách loại trùng và tiêu chí tham chiếu của 4.2.1. Trong hai bộ, không thế nào mất độ sâu so với 4.2.1. Chỉ ván 1587 ở bộ cũ và các ván 4336, 4579 ở tập kiểm tra cần hơn 3.072 nút. Cả 16 thế quyết định đã khắc phục trong 4.2.1 vẫn đúng điểm bot đã lưu. Hai nước đầu thay đổi khi tham chiếu cũ chưa hoàn tất được đối chiếu riêng ở độ sâu bốn, trần 65.536 nút. Ván 987 có hai cách thắng cùng điểm. Ván 1587 tìm thêm đòn g2–c2 thắng sau bảy hành động. Xem `crosscheck.jsonl`.

Tập kiểm tra 1.000 ván có 999 thế riêng biệt. Trong đó 998 thế đã có tham chiếu hoàn tất ở 16.384 nút. Hai thế từng bỏ sót nay trùng nước đầu và điểm tham chiếu, còn ván 4790 đổi sang nước khác cùng điểm thắng sau ba hành động. Cả hai đòn thắng đã có lợi thế lớn trước sửa nên sai số trên thanh sau khi làm tròn bốn chữ số không đổi. Ván 4744 hoàn thành tham chiếu sau 22.905 nút khi chạy ngoại tuyến. Thêm thế này vào mẫu thì số nước đầu trùng đạt 904/999 và sai số thanh là 0,3080 cho cả hai phiên bản. Tách kết quả này trong `completed_panel` để không đổi mẫu đối chứng cũ.

Trong tập xác thực, chọn riêng 173 tàn cuộc có điểm ở 768 nút từ +9,00 trở lên, chưa báo thắng. Đối chiếu với tham chiếu ba lượt, trần 65.536 nút. Bản mới trùng 164 nước đầu, tìm đủ 26 kết quả quyết định và không báo thêm kết quả quyết định sai. Mốc so sánh ở đây là 768 nút, khác mốc 4.2.1 của hai cột trên. Các thế đã dùng để rà soát và điều chỉnh, bao gồm ván 3237. Đây là kiểm thử hồi quy, chưa đo Elo hay tỷ lệ thắng trên các ván mới.

## Kẹt khi có Sương Mù

Trong thế thử, Đen thấy ba ô đi Vua đều bị quân ẩn khống chế. Xe a8 trông như đang ghim Tượng a3, nhưng Tốt a2 trong sương chặn đường ghim. Luật hiện kiểm tra thực tế từng lựa chọn trước khi quyết định giữ sương. Vẫn có thể va chạm hoặc dùng lá tính nước thì chưa gỡ hiệu ứng. Khi đổi bài hoặc dùng lá miễn phí làm mất lựa chọn cuối, kiểm tra lại ngay và giữ nguyên bên đi, số lượt cùng số lần ghi nhận thế cờ. Giao diện không nhận danh sách nước đã lọc theo quân ẩn.

## Phạm vi thẻ bài

Chưa có mã `50a6903` của `fix/weird-card-rules`. Nhóm năm lá tiếp tục chạy trong bản sao tạm của mã nguồn theo bảng luật ở [đợt 4.2](../phase42/README.md). Chưa xác nhận giao diện và luật mới trong hai chế độ chơi. Phần sửa Sương Mù áp dụng trong luật chung của ứng dụng.

Trong mô phỏng, các ô mất do Băng Lạnh trên quân được ghi vào hạn chế di chuyển, tách khỏi độ cơ động cơ bản. Xe a1 trong thế thử mất sáu ô. Khi đồng thời đứng trên ô lạnh, bỏ riêng hiệu ứng trên quân không tăng số ô hay điểm. Kiểm tra Time Plus cho cả Trắng và Đen với quỹ giờ ban đầu khác nhau. Dùng lá giữ nguyên lượt và nhịp thời tiết, thay đổi đúng đồng hồ bên đánh.

## Các ván từng kẹt do bóng giả

Phát lại toàn bộ 1.000 ván thẻ với luật mô phỏng. Đối chiếu từng bản ghi với 4.2.1, kể cả số lần gỡ hiệu ứng và kết quả chạy tiếp của năm ván từng kẹt. Ba ván chạm trần 192 hành động được chạy lại cùng hạt giống, kiểm tra mã băm ngay mốc 192 rồi cho tiếp tục tối đa 512 hành động hoặc đến khi một bên hết giờ mô phỏng.

| Ván | Hành động cuối | Kết quả |
| ---: | ---: | --- |
| 1786 | 275 | Trắng hết giờ mô phỏng, Đen còn 5 giây. Không gán kết quả thắng thua. |
| 1916 | 257 | Hòa do hết nước đi. |
| 2397 | 210 | Đen chiếu hết. |

Không có ván nào trong ba ván này kẹt trở lại. Kết quả riêng được lưu trong `extended.jsonl`. Quỹ ban đầu mỗi bên là 600 giây, mỗi lần đổi lượt trừ 5 giây và Time Plus cộng 60 giây. Đây là quy ước tự đấu, chưa đo khả năng quản lý thời gian của người chơi.

## Kiểm thử giao diện

Trong thế mở đầu của kiểm thử Weird hai người, thanh tạm ở 768 nút là 50, còn kết quả cuối ở 812 nút là +0,57 cho Trắng, tương ứng 58 trên thanh. Kiểm thử cũ phụ thuộc vào việc trình duyệt kịp đọc điểm tạm. Kiểm thử mới chờ `aria-busy=false`, rồi so kết quả cuối với bàn cờ cùng vị trí khi không gắn kỹ năng ẩn. Giá trị thanh không phải tỷ lệ thắng.

## Chạy lại

Từ gốc kho đã cài phụ thuộc bằng `npm ci`, dùng Node 24 và Python 3.11 trở lên.

```sh
P=shared/training/selfplay/phase42
R=shared/training/selfplay/phase422
python3 -B "$P/experiment.py"
python3 -B "$R/audit.py"
python3 -B "$R/audit.py" --build /tmp/weird422-new --jobs 4
diff "$R/summary.json" /tmp/weird422-new/summary.json
npm test -w shared -- phase422.test.ts phase421.test.ts hidden.test.ts ghost.test.ts
```

`experiment.py` kiểm tra các lá trong mô phỏng cùng lưu trữ 4.2. `audit.py` mặc định đối chiếu số liệu lưu sẵn. Tùy chọn `--build` tạo lại bằng mã hiện tại trong thư mục mới và so kết quả phát lại thẻ với từng bản ghi 4.2.1. `positions.jsonl.gz` lưu năm thế công khai để chạy kiểm thử trong ứng dụng. Mã băm của từng thế được so với mẫu gốc 4.2.
