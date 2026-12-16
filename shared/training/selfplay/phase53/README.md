# Đợt 5.3 – Thanh Engine Point công khai khi có thẻ v2

## Thay đổi cho người chơi

Trong Weird với máy và Weird hai người, bàn công khai không thấy bài trên tay và kỹ năng chưa lộ. Với cùng điểm +5,0, phần Trắng trên thanh trong ván có thẻ giảm từ 92% xuống 69%. Con số +5,0, thứ tự nước, cách chấm điểm và ngân sách tìm kiếm giữ nguyên. Cờ Basic, ván không thẻ và Xem lại giữ thang cũ. Độ dài thanh chỉ thể hiện lợi thế ước lượng.

- Dấu ≈ đánh dấu điểm đang tính. Có thể xem độ sâu đã hoàn tất trong phần giải thích. Worker bỏ qua điểm tạm khi chưa hoàn tất vòng đầu.
- Dấu ≈ trước +∞ hoặc −∞ trong ván thẻ cho biết engine tìm được đường thắng trên bàn công khai. Thẻ hoặc kỹ năng ẩn có thể đổi kết quả. Chỉ kết quả do luật xác nhận mới hiển thị 1–0, 0–1 hoặc ½–½.
- Thanh vẫn ẩn trong sương, pha đi giả, lúc đang chọn ô hồi sinh hoặc còn quân giả dạng chưa lộ. Dùng cùng điều kiện trong giao diện và bộ đo.

## Đo sau tìm kiếm

Phát lại 5.000 lịch sử của [5.1](../phase51/README.md) với engine đã hiệu chỉnh ở [5.2](../phase52/README.md). Mỗi ván chọn một thế sau ít nhất một hành động và trước hành động cuối hoặc sớm hơn. Lấy bốn byte đầu SHA-256 của chuỗi `meter53/<id>` theo thứ tự little-endian, chia lấy dư cho số thế đủ điều kiện hiển thị. Chọn trước khi xem điểm hoặc kết quả. Dùng đúng thông tin công khai và giới hạn thích ứng của web, tối đa 3 lượt và 4.096 nút. Kiểm tra tổng các thành phần theo góc nhìn Trắng ở cả điểm tạm và điểm cuối hữu hạn.

Tỷ lệ phần Trắng theo phần trăm là `round(50 + 47 × tanh(cp / k))`, với cp theo góc nhìn Trắng. Chọn k cho sai số bình phương trung bình (MSE) nhỏ nhất trong bảy mức 350, 500, 650, 800, 1.000, 1.200, 1.500 ở nhóm đầu. Đo sau khi làm tròn như giao diện, chia tỷ lệ cho 100 rồi so với 1 khi Trắng thắng, 0 khi Đen thắng và 0,5 khi hòa. Các ván cùng hạt giống nằm chung nhóm.

| Mã ván | Mục đích | Đủ cả điểm và kết quả | MSE cũ (k = 350) | MSE mới (k = 1.200) |
| --- | --- | ---: | ---: | ---: |
| 0–2999 | Chọn hệ số | 1.394 | 0,131852 | 0,112043 |
| 3000–3999 | Xác nhận | 458 | 0,160288 | 0,128697 |
| 4000–4999 | Kiểm tra | 445 | 0,132224 | 0,115579 |

Ở nhóm kiểm tra, MSE giảm 12,6%. Khoảng phân vị 95% của MSE mới trừ cũ là −0,02603 đến −0,00757 sau 4.000 lần lấy mẫu lại theo 350 cặp hạt giống có kết quả. MSE giảm ở cả ba kiểu thời tiết và cả hai màu đến lượt. Đây là nhóm giữ riêng để kiểm tra thang hiển thị 5.3, từng dùng trong quá trình đánh giá engine ở 5.2. Tập tự đấu dùng chính sách nhanh, không đại diện cho người thật. 2.702 ván chạm trần 192 hành động bị loại khỏi MSE. Kết quả không đo Elo, FPS hay xác suất thắng ngoài thực tế.

## Kiểm tra các trường hợp dễ hiểu nhầm

- Có 4.998 thế có điểm cuối. Ván 479 và 4275 có thế công khai không có nước nhưng chưa kết thúc trên bàn thật. Worker trả điểm trống. Một trong hai ván chạm trần.
- Có 2.883 cặp điểm tạm và điểm cuối hợp lệ, trong đó 140 cặp đổi dấu. Thay thang hiển thị làm số lần thanh nhảy từ 10 điểm phần trăm trở lên giảm từ 34 xuống 19. Thang hiển thị không đổi dấu của điểm gốc.
- Ván 2870, sau 17 hành động, tại nút 768 chưa xong độ sâu 1. Kiểm tra worker sau sửa chỉ nhận một kết quả ở độ sâu 1, +590 centipawn theo bên Đen đi, tức −590 theo Trắng.
- Trong 250 thế có điểm vô cực và kết quả theo luật, 219 ván có bên được dự báo thắng thực sự thắng. Không suy ra 31 dự báo còn lại sai về chiến thuật vì các bên có thể đi khác biến engine và dùng thông tin riêng.

## Tái lập

Chạy từ gốc dự án với Node 24, phụ thuộc npm của dự án, Python 3.11+ và NumPy 2.3.5. Dữ liệu chỉ dùng ngoại tuyến.

```sh
P=shared/training/selfplay/phase53
# Kiểm tra nhanh từ 5.000 dòng đã lưu
python3 -B "$P/report.py" | diff - "$P/summary.json"
# Phát lại tất cả, kiểm tra từng dòng và so với báo cáo
python3 -B "$P/run.py" --jobs 4
# Hoặc lưu kết quả thô vào thư mục mới
python3 -B "$P/run.py" --jobs 4 --save /tmp/weird53
```
