# 2.000 ván tự đấu bổ sung cho WeirdChess

Bộ kiểm chứng sử dụng engine đợt 4 ở `9250c87`. Mọi thay đổi nằm trong công cụ ngoại tuyến. Trọng số, giao diện, bộ trang bị mặc định và luật chơi vẫn giữ nguyên. Dữ liệu này độc lập với 432 ván ban đầu và không có thẻ bài.

Xem [kết quả đối chiếu đợt 4.1](phase41.md) để tái lập phép đo trên engine mới với cùng lịch sử ván.

## Thiết kế

Có 1.000 cặp. Hai ván trong một cặp dùng chung hạt giống thời tiết, bốn hành động khai cuộc và hai bộ trang bị đổi màu. Lịch loại bỏ các khai cuộc đã có trong bộ 432 ván, dùng hạt giống mới và không lặp khai cuộc giữa các cặp. Các nhóm được xếp xen kẽ. Mỗi cặp thuộc duy nhất một tập. Có 1.200 ván huấn luyện, 400 ván xác thực và 400 ván kiểm tra.

| Nhóm | Ván | Cách tạo |
| --- | ---: | --- |
| `control` | 800 | Hai trong ba bộ mẫu đợt 4. Khai cuộc chọn nước thường không bắt quân. |
| `boom` | 400 | Tấn công gặp Phòng thủ. Cả hai Tốt cột e có Pawn Boom. Cho đi e4, e5 trước hai nước ngẫu nhiên. |
| `mobility` | 400 | Jump trên Tượng hoặc Xe và Quick trên Mã hoặc Tượng, dùng bộ 3 và 4 trong `../kits.ts`. |
| `early` | 400 | Bộ mẫu với đợt thời tiết đầu tiên ở nhịp 14 hoặc 15. |

Có 668 ván Kỷ Băng Hà, 666 Dung Nham và 666 Thảm Họa. Cùng hạt giống có thể dẫn đến ô thời tiết khác nhau nếu quân đã đi khác. Các nhóm có thể khác cả trang bị và khai cuộc. Chênh lệch giữa nhóm chỉ mô tả những ván đã chạy, chưa đủ để gán nguyên nhân cho riêng một kỹ năng.

Từ hành động thứ năm, hai bên chọn nước theo góc nhìn `hint` với tối đa một lượt tìm chính và 384 nút, có mở rộng chiến thuật. Đây là thiết lập tự đấu của bộ 432 ván. Nếu không có đề xuất hoặc luật thật từ chối, lấy nước hợp lệ đầu tiên từ danh sách người chơi nhìn thấy. Ghi lại tất cả lần dùng dự phòng. Giới hạn 192 hành động, kể cả nửa nước Xe thêm. Ván chưa kết thúc có `reason=cap`, không tính hòa.

## Đọc dữ liệu

Mỗi dòng nén trong `phase4-2000.jsonl.gz` là một đối tượng JSON. Định danh `id` chỉ có ý nghĩa trong tệp hiện tại. Dùng cả tên bộ dữ liệu và `id` khi ghép với 432 ván cũ. `ply` bắt đầu từ 0, chỉ thế **trước** hành động tương ứng.

- `moves`, `seed`, `white`, `black` và các bộ trang bị cố định cho phép dựng lại ván. `hash` là SHA-256 của trạng thái cuối, gồm lịch sử. Chương trình phát lại mỗi ván sau khi tự đấu và phát lại lần nữa để kiểm tra sự kiện, nhịp thời tiết và kết quả.
- `probe` lấy một thế ngẫu nhiên mỗi ván từ hành động thứ 9 trở đi. Ván ngắn hơn không gán nhãn. Giữ các bản ghi gốc nhưng loại mẫu trùng theo mã băm góc nhìn công khai khi tính điểm, kể cả mẫu từng có ở bộ trước. `factors` chứa 13 khoản điểm tĩnh nhìn từ phía đến lượt. Đơn vị bằng 1/100 giá trị một Tốt. `previous` là điểm tĩnh nếu đặt lại hệ số ăn quân 0,42.
- `base` và `more` thử thanh điểm công khai ở mức 384 và 768 nút, tối đa 2 lượt. Nếu 384 nút đã đủ tìm hết 2 lượt, cả hai cấu hình cho cùng kết quả. Chính sách `selective` dùng 768 nút khi có từ 35 lựa chọn trở lên, ngưỡng cố định đã chọn từ 432 ván cũ. `deep` dùng tối đa 4.096 nút, 3 lượt và phần mở rộng chiến thuật dài hơn. Các mức này đều dùng cùng thông tin công khai.
- `attempts` ghi riêng đề xuất bị từ chối và trường hợp chưa xong độ sâu đầu tiên. `small` tái hiện lượt tự đấu, `medium` thử 768 nút, `hint` thử cấu hình nút gợi ý trong ứng dụng (2.048 nút, tối đa 4 lượt). Khi `hint` không trả nước, `reserve` thử đúng một ứng viên theo điểm sau một nước của bot, gồm cả bước Xe bắt buộc. Chỉ sau khi chọn mới đối chiếu với luật thật. `accepted` biểu thị tính hợp lệ, chưa đánh giá chất lượng. Các lần thử lại không thay đổi ván gốc.
- `repetition` ghi các lần gặp cùng khóa thế cờ và cảnh báo công khai tại từng lần. Theo luật hiện tại, khóa xét ô thời tiết đang hoạt động nhưng không xét lịch sắp tới. `otherMove` cho biết bên vừa đi có lựa chọn khác tiếp tục được ván hoặc thắng ngay. Không suy ra rằng hòa là sai.
- Không dùng kết quả cuối, trang bị chưa lộ, lịch tương lai, `attempts` hoặc `repetition` làm đặc trưng cho thanh điểm công khai. Khi cần dữ liệu trước nước đi, dựng lại trạng thái rồi gọi `weirdPublicSnapshot`.

## Đối chiếu

`summary.json` tách các tập và lưu chỉ số hoàn thành độ sâu, chi phí nút và sai số. Chỉ so nước đầu và điểm với các mẫu mà mức 4.096 hoàn tất 3 lượt. Những thế phức tạp dễ bị loại hơn. Sai số thanh là độ lệch tuyệt đối theo điểm phần trăm chiều dài thanh trước khi làm tròn, tính với hàm của giao diện. Sai số đơn vị quân loại các mẫu có kết quả quyết định ở ít nhất một mức. Tìm sâu hơn trong cùng engine là tham chiếu nội bộ. Phép đo này chưa xác định Elo hay tỷ lệ thắng thực tế.

`bar_delta_768_minus_384_ci95` dùng 2.000 lần lấy mẫu lại theo cả cặp hạt giống, giữ chung hai màu nếu cả hai đủ điều kiện. Giá trị âm nghiêng về 768 nút. Khoảng chứa 0 cho thấy dữ liệu chưa phân biệt rõ hai mức trên chỉ số này. `hard_examples` chỉ chọn từ tập huấn luyện, tối đa 6 thế mỗi nhóm có nước đề xuất khác và sai lệch thanh lớn nhất.

## Tái lập

Chạy từ gốc dự án sau `npm ci`, với Node 24 và Python 3.11 trở lên.

```sh
D=shared/training/selfplay/expanded
# Kiểm tra nhanh, bao gồm lịch, mã băm và số liệu tổng hợp
python3 -B "$D/run.py"
npm test -w shared -- expanded.test.ts

# Phát lại toàn bộ, kiểm tra cả các lần thử lại và thông tin hòa
python3 -B "$D/run.py" --replay --jobs 4

# Tạo mới ở thư mục khác, bao gồm cả các phép tìm sâu
python3 -B "$D/run.py" --build /tmp/weird-2000 --jobs 4
diff "$D/summary.json" /tmp/weird-2000/summary.json

# Kiểm tra một thế chỉ bằng dữ liệu công khai
node_modules/.bin/esbuild "$D/../inspect.ts" --bundle --platform=node --outfile=/tmp/weird-inspect.cjs
node /tmp/weird-inspect.cjs "$D/phase4-2000.jsonl.gz" 0 8
```

## Kết quả trên engine đợt 4

Trong 160.283 hành động có 8.000 hành động khai cuộc theo lịch và 152.283 lượt do engine chọn. Có 1.424 ván chiếu hết, 11 ván Vua rơi hố, 560 ván hòa lặp thế, 1 ván hòa thiếu quân và 4 ván chưa có kết quả. Cả 2.000 trạng thái cuối có mã băm riêng. Ba cặp đổi bộ trang bị có cùng chuỗi nước giữa hai ván trong cặp. Đã ghi nhận đủ 11 kỹ năng và 6 hiệu ứng thời tiết.

### Thanh Engine Point

Có 5 ván quá ngắn và 12 mẫu trùng, còn 1.983 thế công khai. Trong số đó 1.243 thế hoàn tất độ sâu 3. Riêng tập kiểm tra 400 ván có 395 thế hợp lệ, 249 thế hoàn tất độ sâu tham chiếu và 233 thế dùng được để tính sai số điểm quân.

| Ngân sách | Đạt độ sâu 2 | Nút trung bình | Trùng nước đầu | Sai số thanh | Sai số điểm quân |
| --- | ---: | ---: | ---: | ---: | ---: |
| 384 | 187/395 | 305 | 165/249 | 2,47 | 51,20 |
| 768 khi có ít nhất 35 lựa chọn, còn lại 384 | 258/395 | 386 | 173/249 | 2,16 | 45,01 |
| 768 | 333/395 | 423 | 178/249 | 1,65 | 39,44 |

Trên tập kiểm tra, tăng lên 768 nút giảm 32,9% sai số thanh với chi phí nút trung bình tăng 38,5%. Khoảng 95% cho thay đổi sai số thanh là −1,56 đến −0,23 điểm phần trăm. Trên tập xác thực, mức giảm nhỏ hơn và khoảng 95% từ −0,30 đến +0,14 vẫn chứa 0. Cả ba cấu hình bỏ sót 6 kết quả quyết định trên tập kiểm tra. Cần đo độ trễ trên thiết bị trước khi cân nhắc đổi ngân sách.

### Tình huống cần ưu tiên

1. **Né thời tiết trước hai nhịp.** Trong 718 lượt có ô Đá Lửa hoặc Sụp Đổ sắp kích hoạt sau đúng hai nhịp và đang chứa quân đối phương khác Vua, có 345 lượt không hoàn tất độ sâu đầu ở mức 384 nút. Nhóm này chiếm 0,47% lượt engine chọn nước và 75% số lần hết ngân sách. Ở 2.681 lượt cùng loại cảnh báo nhưng chưa có quân đối phương khác Vua trên ô đích, không có lượt nào hết ngân sách. Đây là phép đo liên hệ. Cơ chế cần kiểm tra trong mã là việc xét mọi nước né và phản công ở biên cây tìm kiếm.
2. **Nước dự phòng.** Trên 460 lượt không có đề xuất ở mức 384, thử lại với 768 nút trả 324 nước hợp lệ, cấu hình gợi ý 2.048 nút trả 423. Cả 37 lượt còn lại đều có một nước dự phòng hợp lệ khi thử cách xếp hạng của bot. Trong đó 36 lượt thuộc nhóm cảnh báo trên. Thử nghiệm không thay thế nước đi đã lưu.
3. **Hiệu ứng ẩn.** Cả 55 nước bị từ chối đều nhắm vào quân có Pawn Boom chưa lộ. Một quân còn có Pushing Confident. Ván 1298 ở chỉ số 48 là ăn qua đường, cần đọc kỹ năng của quân ở f5, còn f6 là ô đáp. Cấu hình 2.048 nút vẫn bị từ chối ở 40 lượt. Cần giữ cách ly thông tin khi xét nước khác.
4. **Hòa lặp thế.** Trong 560 ván lặp thế, 533 ván có cảnh báo khác nhau giữa các lần lặp, 538 ván có nước khác giúp tiếp tục hoặc thắng ngay. Hai nhóm có thể giao nhau. Việc có tính cảnh báo vào khóa lặp hay không là quyết định về luật, chưa thay đổi ở đây.

### Kiểm tra bổ sung

`pressure.json` đếm toàn bộ lượt quyết định theo cảnh báo trước nước đi. `pilot-cross.jsonl` và `new-cross.jsonl` lần lượt kiểm tra 12 và 24 thế khó đã chọn từ tập huấn luyện. Bot dùng góc nhìn công khai, tối đa 16.384 nút ở độ sâu 4. Nếu chưa đạt độ sâu 3, thử lại với 65.536 nút và độ sâu 3. Giữ kết quả của cả hai lần. Trên bộ cũ bot chọn trùng nước đầu ở 12/12 thế, trùng điểm ở 11/12. Trên bộ mới cả 24 thế đạt ít nhất độ sâu 3, bot trùng nước đầu ở 20/24 thế và trùng điểm ở 17/24. Hai bộ tìm kiếm dùng chung mã đánh giá, các con số này chỉ dùng để kiểm tra tính nhất quán.

Tái tạo ba tệp bổ sung bằng các lệnh sau. Lệnh `--build` ở trên tạo bộ ván và báo cáo tổng hợp chính.

```sh
D=shared/training/selfplay/expanded
node_modules/.bin/esbuild "$D/pressure.ts" --bundle --platform=node --outfile=/tmp/weird-pressure.cjs
node /tmp/weird-pressure.cjs "$D/phase4-2000.jsonl.gz" > /tmp/pressure.json
node_modules/.bin/esbuild "$D/crosscheck.ts" --bundle --platform=node --outfile=/tmp/weird-cross.cjs
node /tmp/weird-cross.cjs "$D/../phase4.jsonl.gz" "$D/../summary.json" > /tmp/pilot-cross.jsonl
node /tmp/weird-cross.cjs "$D/phase4-2000.jsonl.gz" "$D/summary.json" > /tmp/new-cross.jsonl
```
