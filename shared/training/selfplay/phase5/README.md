# Weird Chess đợt 5

Đợt này tích hợp nhánh 4.2.2 với luật thẻ v2 và phần xem lại trên `main` tại `6a7b843`. Cờ Basic giữ nguyên cấu hình Stockfish.

## Ba góc nhìn

| Chế độ | Thông tin | Giới hạn trên web |
| --- | --- | --- |
| Engine Point trong ván | Quân và kỹ năng cả hai bên đều thấy, thời tiết đã công bố, lượt phải bỏ sau Phục Sinh | Tối đa 3 lượt và 4.096 nút. Có thể gửi điểm tạm sau 768 nút. |
| Gợi ý | Góc nhìn của người đi, gồm kỹ năng của mình | Tối đa 15 lượt, 45.000 nút, 1,6 giây |
| Xem lại | Bàn thật sau khi kết thúc ván và mở xem lại | Tối đa 16 lượt, 120.000 nút, 4 giây |

Các mức trên là trần của cây tìm kiếm Weird. Độ sâu hiển thị là vòng đã hoàn tất. Ngoài độ sâu chính, engine xét thêm các nước bắt lại, phản đòn bằng kỹ năng, giải chiếu và né thiên tai. Worker của thanh điểm chạy riêng và nhường lượt tính cho bot. Giao diện ẩn thanh khi có sương, bóng giả, quân giả dạng chưa lộ hoặc đang chọn ô Phục Sinh. Khi thế công khai không còn nước bàn, chỉ luật của ván thật mới được xác nhận kết quả.

## Chấm nước và thẻ

- Duyệt nước thực tế đầu tiên với cửa sổ đầy. So với điểm tốt nhất trong cùng vòng, từ góc nhìn của người đi. Hai nước bằng điểm cùng được công nhận tốt nhất. Khi chưa đạt trần, nhận xét có dấu **≈** cần ít nhất ba lượt và hai vòng liên tiếp cùng nhãn. Nếu thiếu căn cứ, chỉ hiển thị điểm hoặc chuỗi nước. Nhãn Thiên tài trên web cần xác minh riêng đòn thí quân bắt buộc.
- Điểm trên thanh và điểm nước bàn quy về Trắng. Bảng so sánh thẻ ghi rõ bên đánh lá và dùng góc nhìn của bên đó. Khi so sánh, chỉ xét lá và mục tiêu đã đánh với phương án giữ lá rồi đi ngay. Cả hai nhánh dùng cùng ngân sách và phải hoàn tất trước khi công bố. Bấm lá miễn phí không kéo dài khoảng cách tới chiếu hết. Không dùng nhãn nước bàn cho các nhánh đặc biệt.
- Với Trợ Quân, thời gian chờ theo luật đã phát hành là Tốt 1, Mã 3, Tượng 5, Xe 5, Hậu 8. Khi đang buộc đi giả, bỏ cơ hội ăn quân trên bàn và tính chi phí một lượt. Khi giải chiếu, pha đi giả có thể tạm ngừng.
- Băng Lạnh trên quân và vùng lạnh chỉ giới hạn cùng một lần. Dấu Phục Sinh giữ mức dự phòng 15 centipawn của v2. Khi chưa hồi sinh, chưa cộng giá trị quân vào vật chất. Thanh công khai xét lượt bỏ đã xác định và ngoại lệ giải chiếu. Phân tích đầy đủ lựa chọn ô Phục Sinh chỉ có trong Xem lại.

## Kiểm tra lặp lại

Từ gốc kho, dùng Node 24 và các gói đã cài của dự án.

```sh
node_modules/.bin/esbuild shared/training/selfplay/phase5/verify.ts --bundle --platform=node --outfile=/tmp/verify-weird5.cjs
node /tmp/verify-weird5.cjs
npm test -w shared -- --maxWorkers=2
npm test -w web -- src/weird --maxWorkers=2
npm run test:e2e -w web -- weird-analysis.spec.ts weird-motion.spec.ts weird-preflight.spec.ts weird-card-v2-integration.spec.ts weird-card-storage.spec.ts --workers=1
```

Chọn các bản ghi có mã ván chia hết cho 37 trong bộ đối chiếu 4.2.2. Tập gồm 55 thế từ 55 ván không thẻ, với 31 lượt Trắng, 24 lượt Đen, 19 thế băng, 18 thế dung nham và 18 thế thiên tai. Cả 55 kết quả công khai khớp nước đầu, điểm, độ sâu và số nút đã lưu. Cả 55 biến đề xuất và biến sau nước thực tế đều phát lại được. Khi dùng nước đứng đầu làm đầu vào chấm lại ở đúng độ sâu, cả 55 đều mất 0 centipawn. Bài đo bỏ giới hạn đồng hồ để tái lập kết quả, với 4.096 nút cho lần đầu và tối đa 32.768 nút để xác nhận khi đổi thứ tự duyệt.

Kiểm thử riêng trong `shared/src/weird/cardReview.test.ts` dùng cả 11 lá thật ở độ sâu hai, so từng nhánh giữ thẻ với lần phân tích độc lập. Kho 5.000 ván ở đợt 4.2 vẫn là mô phỏng luật cũ. Công cụ mô phỏng cần commit `502cf17` trong lịch sử Git để dựng đúng mã cũ. Kết quả kiểm tra tính nhất quán chưa đo Elo, tỷ lệ thắng hay FPS trên thiết bị của người chơi.
