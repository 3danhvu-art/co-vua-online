# WeirdChess 4.2 · kiểm chứng tự đấu và thanh Engine Point

Mốc trước thay đổi là `82eb8ae`. Thay đổi trong ứng dụng chỉ liên quan đến tìm kiếm công khai, cách trả điểm trong worker và các kiểm thử. Bộ tự đấu chạy ngoại tuyến. Tệp `lab.patch` chỉ áp dụng vào bản sao tạm của mã nguồn. Nhánh `fix/weird-card-rules` và commit `50a6903` chưa có trong môi trường kiểm tra nên không có kết luận về việc bản đó đã đạt hay chưa đạt.

## Cách tính điểm trong ứng dụng

- Chỉ dùng góc nhìn công khai của thế trước nước đi. Không có tay bài, bộ bài, hạt giống, lịch chưa thông báo hoặc kỹ năng chưa lộ trong đầu vào thanh điểm. Vẫn ẩn thanh trong giai đoạn thông tin bị che theo quy tắc giao diện hiện hành.
- Hai vòng đầu giữ cách tìm tĩnh của bản 4.1. Nếu vẫn cần tính tiếp khi dùng hết 768 nút, worker gửi kết quả vòng đã hoàn tất gần nhất, hoặc điểm tĩnh tại gốc nếu chưa xong vòng đầu. Worker bị hủy khi đổi thế cờ. Kết quả muộn của thế cũ không được dùng.
- Có thể tới 2.048 nút và ba lượt chính. Chỉ mở vòng thứ ba khi chưa thấy kết quả quyết định và có ít nhất một điều kiện sau đây. Hai vòng đầu dùng tối đa 320 nút, bên đi đang bị chiếu, hoặc điểm tuyệt đối đạt ít nhất giá trị Mã (310). Thời gian thực tế phụ thuộc thiết bị. Không nâng trần phân tích trong ứng dụng lên 65.536.
- Bộ đề xuất nước, bộ chấm nước đã chơi và trọng số tĩnh giữ nguyên. Các số liệu mới mô tả chất lượng đánh giá thế cờ. Chưa đo Elo, hiệu quả thi đấu của người chơi hay chất lượng của từng nước đánh bài.

## Cách chạy

Để tái tạo dữ liệu gốc bằng `--build`, chạy trên commit `2510f8d` vì chương trình lấy mã engine và luật chơi từ thư mục hiện tại. Xem [đợt 4.2.1](../phase421/README.md) để kiểm tra các sửa đổi tiếp theo trên cùng lịch sử.

Từ gốc dự án với Node 24, Python 3.11 trở lên và các phụ thuộc của dự án đã cài qua `npm ci`.

```sh
P=shared/training/selfplay/phase42
# Kiểm tra luật mô phỏng, kiểu TypeScript, phân tập, đối chứng, mã băm và thống kê lưu sẵn
python3 -B "$P/experiment.py"
# Tạo lại toàn bộ vào thư mục mới, bao gồm phát lại từng hành động
python3 -B "$P/experiment.py" --build /tmp/weird42-new --jobs 4
diff "$P/summary.json" /tmp/weird42-new/summary.json
```

Tệp nén lưu mỗi dòng một đối tượng JSON. So SHA-256 của nội dung đã giải nén để tránh phụ thuộc phiên bản gzip. Các số đo ngoài luồng chạy như thời gian thực không nằm trong mã băm.

| Tệp | Dữ liệu |
| --- | --- |
| `games.jsonl.gz` | 5.000 ván mới, lịch sử hành động, hạt giống, kết quả, SHA-256 của trạng thái cuối có lịch sử. |
| `probes.jsonl.gz` | Sự kiện khi phát lại, thông tin kẹt, một mẫu theo ván khi đủ điều kiện, so sánh kỹ năng, điểm và độ sâu. |
| `recovery.jsonl.gz` | Năm tình huống kẹt và kết quả thử gỡ riêng bóng giả. |
| `benchmark.jsonl.gz` | Điểm đối chứng trước và sau trên bộ 2.000 ván trước đây. ID trong tệp này thuộc bộ cũ. |
| `verification.jsonl.gz` | Kiểm tra chéo các kết quả quyết định còn bỏ sót của bộ cũ bằng tìm kiếm bot. |
| `summary.json` | Thống kê chi tiết, mã băm, các hệ số thử nghiệm và khoảng lấy mẫu lại. |

## Thiết kế tự đấu

2.500 cặp dùng hạt giống mới, hai màu đổi bộ kỹ năng và cùng bốn nước khai cuộc. Mỗi cặp nằm trọn trong một tập. Có 3.000 ván huấn luyện, 1.000 ván xác thực và 1.000 ván kiểm tra. Mỗi nhóm có 1.000 ván.

| Nhóm | Cấu hình |
| --- | --- |
| `control` | Đổi màu các bộ trang bị chuẩn. |
| `combo` | Xáo tám kỹ năng, có hai kỹ năng trên cùng một quân. |
| `weather` | Ép lịch đợt thời tiết đầu tiên vào nhịp 14 hoặc 15. |
| `cards` | 20 lá mỗi bên, luật giả lập bên dưới, đồng hồ ban đầu 600 giây. |
| `special` | 500 thế trung cuộc và 500 thế tàn cuộc nhân tạo đối xứng, rút bớt quân từ bàn khởi đầu. |

Sau bốn hành động đầu, chọn ba ứng viên từ góc nhìn người đi theo ưu tiên chiến thuật cộng nhiễu có hạt giống. Chấm nhanh từng trạng thái kế tiếp, kèm nhiễu để đa dạng hóa. Nếu có bài thì thử đánh bài với xác suất 1/4 khi còn nước đi hoặc thử khi hết nước. Chỉ thử lại ứng viên nhìn thấy khi luật thật từ chối. Đây là chính sách tạo dữ liệu nhanh, khác cấu hình bot thi đấu. Hai bên dùng cùng chính sách. Ván có thể dừng vì chạm 192 hành động (`cap`) hoặc không còn ứng viên nào thử được (`blocked`). Cả hai không tính là hòa.

Phát lại mỗi ván bằng luật thật của môi trường thử, so khớp mã băm, lý do kết thúc và bên thắng. Lấy một thế ngẫu nhiên từ hành động thứ chín, bỏ giai đoạn có sương hoặc bóng giả, loại trùng theo SHA-256 của ảnh chụp công khai. Các chỉ số mỗi giai đoạn dùng số quân và chỉ số hành động tại lúc lấy mẫu, không suy ngược từ kết quả ván.

## Mô phỏng thẻ bài

| Lá | Cách kiểm tra |
| --- | --- |
| Hạ Nhiệt | Trừ hai tầng cháy, sàn bằng 0. Quân chưa cháy có bộ đếm lạnh ba lượt của chủ, giới hạn di chuyển và chiếu hai ô. Hiệu ứng trên quân di chuyển cùng quân. |
| Trợ Quân | Loại lá Lượt Ma trong bộ mới. Đồng hồ chờ và đi giả cùng bắt đầu ở lượt đặt. Tốt 1, Mã 2, Tượng 3, Xe 3, Hậu 5. Vua của người đặt bị chiếu đầu lượt thì dừng đi giả để giải chiếu. |
| Time Plus | Chỉ khi có đồng hồ. Tăng 10% quỹ ban đầu bên dùng, không đổi lượt hoặc đẩy lịch thời tiết. |
| Choáng | Mục tiêu không đi hai lượt của chính nó. |
| Thanh Tẩy | Chọn ô tâm kể cả ô trống. Xóa choáng, suy yếu, Fear, cháy và lạnh trên quân mình cách tâm tối đa một ô theo mỗi trục. Giữ bộ đếm chờ. |

Các giả định cần đối chiếu khi có mã gốc gồm những quy tắc sau. Hạ Nhiệt tính lượt hiện tại khi kết thúc lượt. Thanh Tẩy chỉ xóa lạnh gắn trên quân, không xóa ô thời tiết. Tường Băng vẫn tạm dừng choáng. Khi phải giải chiếu, hiệu ứng đi giả dừng còn quân mới tiếp tục chờ. Vẫn giữ quy tắc cũ về giới hạn lá mỗi lượt, điều kiện đặt quân và bóng giả tan khi bắt đầu lượt kế của chủ. Mỗi lượt chơi tiêu 5 giây mô phỏng. Giới hạn hành động thấp hơn số lượt cần để hết giờ trong mô hình này nên không suy ra giá trị thắng do Time Plus.

## Đối chiếu và hiệu chỉnh

Tập cũ loại các thế trùng với bộ 432 ván và trùng nhau. Có 1.983 mẫu để tính số nút và độ sâu. So nước đầu và sai số thanh trên 1.243 mẫu mà bản tham chiếu 4.096 nút hoàn tất ba lượt. Sai số là độ lệch tuyệt đối trung bình theo điểm phần trăm chiều dài thanh, trước khi làm tròn. Tái lấy mẫu 2.000 lần theo cặp hạt giống. Tham chiếu cùng họ engine nên mức trùng nước phụ thuộc cách tìm kiếm. Điểm thanh chưa được diễn giải thành tỷ lệ thắng.

Trong bộ mới, mỗi 50 đợt lấy một đợt đủ năm nhóm và hai màu, so 100 thế với 16.384 nút ở độ sâu ba. Mười thế đã định trước chạy thêm 65.536 nút ở độ sâu bốn. Mức 2.048 cố định tìm ba lượt trong phép so sánh, khác với thanh tự chọn độ sâu. Các giới hạn này chỉ áp dụng ngoại tuyến.

Phân tích kỹ năng lấy góc nhìn bên đi, bỏ thử từng kỹ năng chưa dùng của chính họ rồi đo phần điểm mất đi và số nước chênh lệch. Khi có hai kỹ năng trên một quân, đo thêm hiệu ứng chung trừ tổng hai hiệu ứng riêng. Tệp tổng hợp tách theo giai đoạn, có hay không có cảnh báo hoặc ô thời tiết, có hay không có bộ bài. `spent` chỉ đếm kỹ năng đã tiêu trên quân còn đứng trên bàn. Sự kiện kích hoạt trong cả ván được đếm riêng. Các chênh lệch này mô tả mô hình định giá từng thế, không phải bằng chứng rằng trang bị một kỹ năng làm tỷ lệ thắng thay đổi tương ứng.

Thử riêng từng nhóm trọng số ở 0,75, 1 và 1,25 lần. Chọn trên tập huấn luyện theo sai số bình phương của dự báo điểm kết quả ván. Dùng phép biến đổi (1 + tanh(cp/700)) / 2 riêng cho thí nghiệm, thắng bằng 1, hòa bằng 0,5 và thua bằng 0. Loại ván chưa xong và thế đã có điểm quyết định ở mốc 768. Kiểm tra tiếp trên hai tập độc lập và so với tham chiếu sâu. Các ước lượng chịu thiên lệch do tỷ lệ chạm giới hạn cao và chính sách tự đấu. Không học từ lá đối phương hoặc lịch chưa công bố.

## Kết quả và giới hạn

### Bộ đối chứng 2.000 ván

| Chỉ số | 4.1 | 4.2 |
| --- | ---: | ---: |
| Hoàn tất ít nhất hai lượt trên 1.983 mẫu | 1.720 | 1.971 |
| Hoàn tất ba lượt | 0 | 758 |
| Số nút trung bình | 377,7 | 1.309,0 |
| Trùng nước đầu với tham chiếu trên 1.243 mẫu | 863 | 1.038 |
| Sai số thanh trên 1.243 mẫu | 1,5409 | 0,6374 |
| Sai số thanh trên 249 mẫu kiểm tra có tham chiếu | 1,6548 | 0,8427 |
| Kết quả quyết định bị bỏ lỡ | 30 | 16 |

Khoảng 95% của thay đổi sai số thanh trên toàn bộ mẫu đối chứng là [−1,1435, −0,7108] điểm phần trăm. Trong 16 thế còn sót, cả 16 đều là đòn thắng của bên đi. Bộ tìm kiếm bot xác nhận cùng điểm với tham chiếu trong cả 16 thế, 14 thế xong bốn lượt và hai thế xong ba lượt. Mục tiêu tối đa 15 lần bỏ lỡ chưa đạt. Tìm kiếm dùng trung bình 3,47 lần số nút cũ. Việc gửi kết quả sớm không làm giảm tổng chi phí tính toán.

### Bộ 5.000 ván mới

Có 766.511 hành động, 1.932 lần chiếu hết, 35 lần kết thúc vì rơi hố và 814 ván hòa theo luật. Còn 2.214 ván chạm giới hạn và 5 ván kẹt. Có 4.996 mẫu công khai sau lọc. Tất cả 11 kỹ năng và 6 hiệu ứng thời tiết đều xuất hiện. Hạ Nhiệt giảm cháy 73 lần và gây lạnh 2.223 lần. Có 2.305 lượt đặt Trợ Quân, 5.920 hành động giả, 2.232 lượt Time Plus, 2.171 lượt Choáng và 808 lượt Thanh Tẩy. Tần suất này phụ thuộc cách bot chọn lá.

Các ván 217, 1526, 1786, 1916 và 2397 đều còn một nước hợp lệ trên bàn thật. Mọi nước từ góc nhìn người chơi đều bị từ chối và không còn lá nào dùng được. Ván 217 còn bị chiếu mà góc nhìn không thể hiện chiếu. Mã cũ kiểm tra còn nước hiển thị trước khi thử tính hợp lệ thật. Thử kết thúc đi giả trên bản sao của năm vị trí cho thấy cả năm đều có thể tiếp tục. Giữ nguyên kết quả gốc là kẹt. Nên kiểm tra lại năm ca này trên nhánh thẻ bài thực trước khi quyết định đổi luật. Không đưa nước thật hoặc nguyên nhân ẩn vào gợi ý.

Hệ số 0,75 cho nhóm khả năng di chuyển và hạn chế ô giảm sai số bình phương dự báo kết quả trên tập kiểm tra từ 0,1101649 xuống 0,1097602. Tuy nhiên sai số điểm tĩnh so với tham chiếu sâu ở tập kiểm tra cũ tăng từ 5,3834 lên 5,3841. Tác động nhỏ và chưa nhất quán. Giữ nguyên trọng số để tránh tối ưu theo riêng chính sách tự đấu.

Trong lần chạy thứ hai trên toàn bộ 5.000 ván, có 2.732 mẫu phát điểm tạm. Mọi mẫu này đều khớp điểm, nước đầu và độ sâu của lần chạy 768 nút riêng. Số nút của phản hồi tạm là 768, kể cả khi lần chạy riêng đã đủ hai lượt và dừng sớm hơn. Sau khi loại trùng còn 3.389 mẫu đạt ba lượt, 1.601 mẫu đạt hai lượt và 6 mẫu đạt một lượt.

| Cấu hình trên 100 thế mới | Hoàn tất ba lượt | Trùng nước đầu với 16.384 nút | Sai số thanh |
| --- | ---: | ---: | ---: |
| 768 nút, tối đa hai lượt | 0 | 62 | 0,7587 |
| 4.2 tự chọn độ sâu | 67 | 87 | 0,3903 |
| 2.048 nút, thử đủ ba lượt | 72 | 89 | 0,3554 |
| 4.096 nút | 93 | 96 | 0,0632 |
| 16.384 nút | 100 | 100 | 0 |

Cả 10 thế thử thêm 65.536 nút đều xong bốn lượt. Có 7 nước đầu trùng mức 16.384. Khi điểm 4.2 nghiêng từ 2,50 đến 3,49 về một bên, bên đó thắng 66, hòa 41 và thua 44 trong 151 ván có kết quả (43,71% thắng). Còn 119 ván chạm giới hạn và 2 ván kẹt cùng khoảng điểm. Chưa thể dùng tần suất này để quy đổi +3 thành xác suất thắng của người chơi.
