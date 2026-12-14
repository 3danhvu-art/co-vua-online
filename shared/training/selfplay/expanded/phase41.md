# WeirdChess 4.1 · kiểm chứng Engine Point và gợi ý

## Những gì thay đổi trong ván

- Thanh Engine Point thử tối đa 768 nút thay cho 384, vẫn tìm tối đa hai lượt chính. Gợi ý giữ 2.048 nút và bốn lượt. Xem lại giữ 4.096 nút và năm lượt. Các giới hạn dùng chung trong `WEIRD_ANALYSIS_LIMITS`.
- Ưu tiên nước tốt nhất của vòng tìm kiếm gần nhất. Khi có cảnh báo Đá Lửa hoặc Sụp Đổ, ưu tiên cứu quân và thử lại cách đối phương vừa phòng thủ hiệu quả ở nhánh khác nếu nước ấy hợp lệ. Các phản đòn và nước yên lặng vẫn được xét theo alpha-beta. Chỉ dùng lịch đã công bố.
- Riêng gợi ý, trên bàn đã ẩn thông tin, giả định mục tiêu có thể mang Pawn Boom. Với bắt qua đường, tâm nổ là ô của Tốt bị bắt. Dùng chính bộ xử lý hiệu ứng để xét Break, Shield, tường và đường chiếu. Chỉ loại nước đề xuất nếu vụ nổ có thể làm Vua bên đi bị chiếu. Không thử nước trên bàn thật để chọn gợi ý. Cách này có thể bỏ qua một nước ăn tốt khi đối thủ thực ra không có Boom. Nếu không còn ứng viên an toàn, không gợi ý. Luật chơi, điểm công khai và chấm nước sau ván giữ nguyên cách xử lý kỹ năng.
- Khi ngân sách đủ cho hai lần duyệt tĩnh, giữ lại chi phí tối đa của một lần cho đến khi xong vòng đầu. Nếu vòng đầu bị ngắt, chấm tĩnh **tất cả** lựa chọn còn lại từ gốc, gồm bước Xe thêm hoặc bỏ lượt sau Force Castle. Kết quả ghi `depth=0`, `fallback=true` và giao diện ghi “Gợi ý nhanh”. Không chấm điểm nước đã chơi từ một biến dở dang. Khi vòng đầu thành công, dùng toàn bộ ngân sách còn lại cho các vòng tiếp theo.

## Tái lập

Chạy từ gốc dự án với Node 24, Python 3.11 trở lên và các gói đã cài qua `npm ci`.

```sh
D=shared/training/selfplay/expanded
python3 -B "$D/run.py"
python3 -B "$D/benchmark41.py" --jobs 4 > /tmp/weird-41.json
diff "$D/phase41.json" /tmp/weird-41.json
```

Các công cụ tạo lại dữ liệu cũ dùng `phase4Corpus` để giữ nguyên thứ tự tìm, quy tắc chọn nước và ngân sách của đợt 4. Phép đo mới phát lại 2.000 ván đã lưu, kiểm tra mã băm trạng thái cuối và góc nhìn công khai của từng mẫu. Đối chiếu với kết quả gốc trước nước đi, không đổi lịch sử ván. Không có thẻ bài trong bộ này.

Đánh giá thanh trên các mẫu không trùng với nhau hay với bộ 432 ván. Độ sâu và số nút tính trên toàn bộ mẫu sau lọc. Chỉ tính sai số thanh và số nước đầu trùng trên những thế mà tham chiếu cũ 4.096 nút đã hoàn tất ba lượt. Sai số thanh là độ lệch tuyệt đối trung bình theo điểm phần trăm chiều dài thanh trước khi làm tròn. Khoảng 95% dùng 2.000 lần lấy mẫu lại theo cặp đổi màu. Các mẫu khó có thể bị thiếu do tham chiếu không hoàn tất. Đây là so sánh nội bộ, chưa đo sức chơi với người hoặc Elo.

## Kết quả

| Phép đo | Đợt 4 | Đợt 4.1 |
| --- | ---: | ---: |
| Hoàn tất hai lượt trên 1.983 mẫu | 983 (49,6%) | 1.720 (86,7%) |
| Chưa hoàn tất lượt đầu trên 1.983 mẫu | 4 | 1 |
| Nút trung bình trên mỗi mẫu | 302,5 | 377,7 |
| Nước đầu trùng trên 1.243 mẫu có tham chiếu đủ sâu | 818 | 863 |
| Sai số thanh trên 1.243 mẫu (điểm phần trăm) | 1,8714 | 1,5409 |
| Hoàn tất hai lượt trên 395 mẫu kiểm tra | 187 | 354 |
| Nước đầu trùng trên 249 mẫu kiểm tra có tham chiếu | 165 | 178 |
| Sai số thanh trên 249 mẫu kiểm tra (điểm phần trăm) | 2,4664 | 1,6548 |

Khoảng 95% của chênh lệch sai số thanh trên toàn bộ mẫu là [−0,5436, −0,1471] điểm phần trăm. Riêng tập xác thực, khoảng [−0,2980, +0,1353] còn chứa 0. Cả hai cấu hình đều bỏ lỡ 30 kết quả quyết định theo tham chiếu. Xem số liệu từng tập ở [phase41.json](phase41.json).

Đo thời gian một lần trên Node 24 ở máy phát triển, dùng 110 mẫu đầu có nhãn của tập huấn luyện, bỏ 10 mẫu khởi động. Trên từng mẫu, chạy luân phiên thứ tự hai cấu hình, tính từ khi dựng lại góc nhìn công khai tới khi có phân tích kèm giải thích. Trung bình tăng từ 44,8 lên 51,9 ms, phân vị 95 từ 83,0 lên 119,1 ms. Chưa tính khởi động worker, vẽ giao diện hoặc hiệu năng điện thoại. Các số đo thời gian phụ thuộc môi trường nên không đưa vào tệp đối chiếu tự động.

### Kiểm tra gợi ý

Chọn 515 thế từng có vấn đề ở mức tự đấu 384 nút. Chỉ sau khi có đề xuất mới chạy luật trên trạng thái thật. Cột “tìm xong” đếm đề xuất hợp lệ có ít nhất một vòng tìm kiếm chiến thuật hoàn tất. Cột “nhanh” chỉ đếm đề xuất hợp lệ từ bước chấm tĩnh dự phòng.

| Cấu hình trên 515 thế | Tìm xong | Nhanh | Không có nước | Luật từ chối |
| --- | ---: | ---: | ---: | ---: |
| Tự đấu 384, đợt 4 | 0 | 0 | 460 | 55 |
| Tự đấu 384, đợt 4.1 | 120 | 395 | 0 | 0 |
| Gợi ý 2.048, đợt 4 | 438 | 0 | 37 | 40 |
| Gợi ý 2.048, đợt 4.1 | 509 | 6 | 0 | 0 |

- Cả 55 thế bị từ chối vì Pawn Boom ở mức 384 đều có nước hợp lệ qua tìm kiếm ở cả hai mức mới, kể cả bắt qua đường trong ván 1298, hành động 48 tính từ 0.
- Trong 345 thế từng hết 384 nút khi còn hai nhịp trước Đá Lửa hoặc Sụp Đổ nhắm vào quân đối phương, gợi ý 2.048 nút tăng từ 309 lên 339 lần tìm xong. Sáu thế còn lại dùng gợi ý nhanh.
- Kiểm tra thêm 1.991 vị trí lấy mẫu ngoài 515 thế, ở mức 384 nút có 1.989 lần tìm xong và hai gợi ý nhanh. Tất cả đều hợp lệ. Chưa thử lại từng quyết định trong 152.283 lượt tự đấu. Tính hợp lệ chưa cho biết chất lượng của một gợi ý nhanh.
