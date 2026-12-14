# WeirdChess 4.2.1 · Engine Point và nước đi giả

Đối chứng là mã 4.2 tại `2510f8d`. Đợt này sửa tìm kiếm của thanh công khai và xử lý thế kẹt trong luật chơi chung. Trọng số tĩnh, điểm gợi ý và đánh giá sau ván giữ nguyên. Năm lá mới vẫn chạy trong bản sao tạm với `phase42/lab.patch` theo bảng luật đã duyệt. Chưa có mã `50a6903` để tích hợp hoặc xác nhận giao diện của hai chế độ.

## Khi đang chơi

- Nếu tìm kiếm còn tiếp tục sau 768 nút, thanh vẫn nhận điểm sớm từ vòng đã hoàn tất. Thanh có thuộc tính `aria-busy` trong lúc chờ và khi đang hiện điểm tạm. Xoay bàn giữ nguyên cách tính tỷ lệ của Trắng. Hai vòng đầu dùng chung trần 2.048 nút. Sau hai vòng, nếu chưa có kết quả quyết định, engine thử vòng thứ ba khi đã dùng tối đa 384 nút, đang bị chiếu hoặc độ chênh đạt giá trị Mã (310).
- Chỉ khi bên đi đã hơn ít nhất giá trị Xe (500), vòng thứ ba mới có thể dùng phần ngân sách còn lại đến 3.072 nút. Mọi giới hạn thấp hơn do bên gọi đặt vẫn có hiệu lực. Nếu hết ngân sách, thanh giữ kết quả vòng đã hoàn tất.
- Vòng ba ưu tiên thử lại nước phòng thủ vừa hiệu quả nếu hợp lệ. Engine bỏ qua nhánh không thể thắng sớm hơn phương án đã biết. Khi hai vòng trước đã loại trừ thắng trong hai hành động, ở gốc có thể dừng ngay khi tìm thấy cách thắng trong ba hành động.
- Khi có bóng giả của đối thủ, luật chơi kiểm tra các nước nhìn thấy theo cùng quy tắc với thao tác đi quân. Va chạm hợp lệ và ăn hụt vẫn tính là có nước. Nếu mọi lựa chọn đều bị cấm, bàn thật còn nước và không còn lá tính nước có thể dùng, hiệu ứng đi giả kết thúc. Kiểm tra lại sau khi dùng lá miễn phí hoặc đổi bài. Phe đi vẫn giữ lượt. Danh sách tô ô trên giao diện vẫn lấy từ góc nhìn người chơi.

## Đối chiếu điểm

| Đại lượng | Bộ cũ 4.2 | Bộ cũ 4.2.1 | Tập kiểm tra 4.2 trước sửa | Tập kiểm tra 4.2 sau sửa |
| --- | ---: | ---: | ---: | ---: |
| Thế đạt ba lượt chính | 758/1.983 | 911/1.983 | 662/999 | 786/999 |
| Trùng nước đầu tham chiếu | 1.038/1.243 | 1.079/1.243 | 857/998 | 903/998 |
| Bỏ sót kết quả quyết định | 16 | 0 | 17 | 2 |
| Báo quyết định trái với tham chiếu | 0 | 0 | 0 | 0 |
| Sai số tuyệt đối trung bình trên thanh (điểm phần trăm) | 0,6374 | 0,5672 | 0,3864 | 0,3048 |
| Nút trung bình | 1.309,0 | 1.461,9 | 1.059,9 | 1.066,0 |

Bộ cũ lấy 1.995 thế từ 2.000 ván, còn 1.983 sau khi loại trùng và bỏ các thế đã có trong 432 ván ban đầu. Bộ này dùng để điều chỉnh, gồm cả 16 thế đã biết. Từng thế trong 16 thế đều khớp điểm bot đã lưu và có biến đi hợp lệ tới chiến thắng trong góc nhìn công khai. Có 285 thế dùng hơn 2.048 nút.

Kiểm tra tiếp trên 1.000 ván thuộc tập test của 4.2 với điểm lấy mẫu đã chốt từ trước. Sau khi loại trùng còn 999 thế, trong đó 96 thế dùng hơn 2.048 nút. Nhóm mô phỏng thẻ bài có mặt ở cả kiểm tra điểm và kiểm tra kẹt. Không cộng số ván hai phép thử này.

Độ sâu và chi phí tính trên mọi thế riêng biệt. So sánh điểm và nước đầu chỉ dùng tham chiếu hoàn tất ba lượt chính, tối đa 4.096 nút ở bộ cũ và 16.384 nút ở tập kiểm tra. Ván 4744 chưa hoàn tất tham chiếu nên không tính vào 998 thế. Sai số đo trên thanh trước khi làm tròn. Khoảng 95% của thay đổi sai số, lấy mẫu lại 2.000 lần theo cặp hạt giống, là [−0,1414, −0,0096] ở bộ cũ và [−0,1231, −0,0467] ở tập kiểm tra. Đây là mức khớp với tìm kiếm sâu hơn trên cùng thông tin công khai. Không suy ra Elo hay xác suất thắng.

Hai thế còn bỏ sót đều dừng sau hai vòng ở 3.072 nút. Bộ tìm kiếm bot ở độ sâu bốn, trần 65.536 nút, xác nhận đòn thắng từ b4 đến b7 ở ván 4336 (chỉ số 77) và h3 đến g4 ở ván 4579 (chỉ số 63). Giữ nguyên cấu hình sau khi đo tập kiểm tra.

## Phát lại 1.000 ván thẻ bài mô phỏng

995 ván có cùng mã băm trạng thái cuối. Năm ván sau giữ nguyên toàn bộ chuỗi hành động đã ghi, sau đó máy chơi tiếp với cùng hạt giống và phát lại để kiểm tra lần nữa.

| Ván | Nước hợp lệ sau khi gỡ bóng | Số hành động thêm | Kết thúc |
| ---: | --- | ---: | --- |
| 217 | e6–f6 | 24 | Trắng chiếu hết |
| 1526 | h6–h7 | 10 | Hòa do hết nước đi |
| 1786 | e1–f1 | 82 | Chạm giới hạn 192 |
| 1916 | h8–g8 | 46 | Chạm giới hạn 192 |
| 2397 | f2–g2 | 54 | Chạm giới hạn 192 |

Ba ván chạm giới hạn chưa có kết quả. Dữ liệu thẻ cần kiểm tra lại trên mã nguồn thật khi có nhánh cập nhật.

## Chạy lại

Dùng commit `2281b2f` khi chạy `--build` để tái tạo đúng mã 4.2.1. Phiên bản sau kiểm tra lại những thế này trong [đợt 4.2.2](../phase422/README.md).

Dùng Node 24, Python 3.11 trở lên và phụ thuộc cài bằng `npm ci` từ gốc kho. Lệnh đầu kiểm tra dữ liệu lưu sẵn, lệnh thứ hai chạy lại phân tích và phát lại trong thư mục mới.

```sh
Q=shared/training/selfplay/phase421
python3 -B "$Q/compare.py"
python3 -B "$Q/compare.py" --build /tmp/weird421-new --jobs 4
diff "$Q/summary.json" /tmp/weird421-new/summary.json
npm test -w shared -- phase421.test.ts ghost.test.ts engine.test.ts
```

`benchmark.jsonl.gz` chứa kết quả ứng dụng trên bộ cũ. `cards.jsonl.gz` ghi các lần gỡ bóng và kết quả tiếp tục chơi. `panel.jsonl.gz` ghi điểm tập kiểm tra và tham chiếu. `audit.jsonl.gz` ghi đối chiếu bot. `summary.json` chứa thống kê và SHA-256 nội dung giải nén. Hai chương trình `panel421.ts` và `recheck421.ts` nằm trong thư mục mô phỏng 4.2 để dùng chung trình biên dịch và luật thẻ riêng.
