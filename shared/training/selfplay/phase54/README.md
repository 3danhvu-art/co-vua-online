# Đợt 5.4 – Kiểm tra nhãn nước đi Weird

## Cách đọc Xem lại

- Điểm gốc dùng góc nhìn của người đi. Chênh lệch bằng điểm tốt nhất trừ điểm nước đã chơi trong cùng vòng hoàn tất, chia 100 để tính theo Tốt. Giao diện bỏ phép trừ nếu có điểm thắng hoặc thua bắt buộc. Hai nước bằng điểm đều có thể đứng đầu.
- Nhãn ước lượng ≈ cần hai vòng liên tiếp cho cùng hành động từ độ sâu ba trở lên, tính cả kiểu kỹ năng và quân phong cấp. Nhãn được kiểm tra bằng điểm của từng vòng. Nếu chính nước đứng đầu lại có điểm thấp hơn trong cùng vòng, giao diện bỏ nhãn mâu thuẫn. Vẫn giữ trần Review trên trình duyệt ở độ sâu 16, 120.000 nút và 4 giây.
- Trước đây một biến đổi quân có lời có thể được engine gọi là Thiên tài trong khi giao diện đòi hỏi chứng minh riêng. Nay cả hai dùng `forcedSacrifice`. Cần có lựa chọn khác, thí Mã, Tượng, Xe hoặc Hậu lên ô trống để chiếu, mọi cách giải chiếu đều phải ăn quân thí và mỗi cách đều cho phép chiếu hết ngay. Bộ kiểm tra bảo thủ bỏ qua trường hợp đối thủ còn quyền dùng bài, có sương, pha đi giả hoặc đang chọn ô hồi sinh. Xem lại còn yêu cầu biến tìm được có điểm thắng bắt buộc.
- Ghi nhận mất quân do cháy hoặc rơi hố trước khi đối thủ đáp lại. Chỉ gọi là phản đòn nếu nước đáp gây thiệt hại thêm về quân hoặc kết thúc ván có lợi cho đối thủ. Kiểm tra sự kiện bỏ lượt thật sau Phục Sinh, kể cả ngoại lệ phải giải chiếu. Ghi nhận quân né cảnh báo khi thiên tai thực sự xảy ra trên ô cũ và quân còn ở đích an toàn ngoài vùng cảnh báo đó.
- Thẻ chỉ so với giữ lá rồi đi ngay ở cùng độ sâu. Khi hai điểm trái dấu, Xem lại cho biết lợi thế nghiêng về hướng nào theo bên dùng thẻ. Đây là kết quả của biến tìm được, không gán nhãn nước bàn cho lá.

## Phép kiểm tra

Dùng lại [lịch sử thẻ v2 của 5.1](../phase51/README.md). Duyệt 1.000 ván đầu qua luật thật, kiểm tra mã băm cuối ván. Ghi lần đầu mỗi ván có từng tình huống và chọn theo thứ tự mã ván tăng dần, bỏ các cặp hạt giống đã chọn. Lấy 36 thế mỗi nhóm theo thứ tự rời ô cảnh báo, có lượt bị bỏ, mất quân do thời tiết, đưa quân ra ô trống rồi bị ăn ở hành động kế tiếp. Nhóm cuối chỉ là ứng viên thí quân, không giả định ý đồ của người chơi.

Bổ sung 144 thế từ bộ kiểm tra 5.1 có mã ván từ 1.000, bỏ nhóm nợ lượt cũ đã thay bằng sự kiện thực. Tổng cộng 288 thế từ 288 cặp hạt giống khác nhau, 134 lượt Trắng, 154 lượt Đen. Có 81 thế băng, 89 thế dung nham và 118 thế thiên tai.

Dùng cấu hình Review trên trình duyệt, tắt đồng hồ để tái lập, giới hạn ba lượt và 4.096 nút. Mỗi vòng phải có điểm nước thực không vượt điểm tốt nhất. Các biến gợi ý và biến nước đã chơi phải phát lại được. Chấm lại nước đứng đầu và chạy riêng phương án giữ thẻ ở đúng độ sâu đã hoàn tất, cho phép tối đa 32.768 nút vì thứ tự duyệt có thể đổi. Phép đo này kiểm tra tính nhất quán, không chứng minh nước đi tối ưu ở mọi độ sâu.

## Kết quả

- 244 thế hoàn tất độ sâu 3, 40 thế đạt 2 và 4 thế đạt 1. Cả 190 nước đứng đầu của các thế có chấm nước bàn đều mất 0 centipawn. Giao diện có đủ căn cứ cho 130 nhãn Tốt nhất, giữ trống 60 nhãn. Không tái hiện trường hợp nước đứng đầu bị chê trong mẫu này.
- 66 phép so sánh thẻ bao phủ 11 lá và khớp tìm kiếm giữ thẻ riêng. Đánh lá có điểm cao hơn ở 15 thế, bằng ở 16 và thấp hơn ở 35. Bốn trường hợp đổi dấu đều bất lợi cho bên đánh. Ví dụ ván 1190, trước hành động chỉ số 24, Trắng dùng thẻ dịch ô được −6,69 thay vì +3,36 khi giữ. 32 thế đặc biệt còn lại không được chấm nhãn nước bàn.
- Ghi nhận 35 thế có lượt bị bỏ, 37 thế mất quân do thời tiết và 26 thế rời ô trước khi thiên tai đánh trúng ô cũ. Các nhóm sự kiện có thể giao nhau.
- Kiểm thử riêng với thế dựng sẵn để bao phủ các tình huống hiếm. Trợ Quân đặt Mã ở b3 trong thế `7k/7p/8/8/8/8/8/K7 w - - 0 1` cho điểm +1,82 so với −0,94 nếu giữ ở độ sâu 3. Trong thế `5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1`, Qg8+ Rxg8 Nf7# đạt tiêu chí Thiên tài. Nếu có thêm Mã Đen ở g8, Qxg8+ vẫn đứng đầu nhưng là nước ăn quân và nhận nhãn Tốt nhất.

## Tái lập

Chạy từ gốc dự án với Node 24, các gói npm của dự án và Python 3.11 trở lên. `samples.jsonl.gz` lưu một dòng mỗi thế, `id` là mã ván và `i` là số hành động đã thực hiện trước thế cần kiểm tra.

```sh
P=shared/training/selfplay/phase54
python3 -B "$P/run.py" --jobs 3
# Lưu dữ liệu mới riêng để đối chiếu
python3 -B "$P/run.py" --jobs 3 --save /tmp/weird54
node_modules/.bin/tsc --ignoreConfig --target es2022 --module esnext --moduleResolution bundler --types node,vite/client --strict --skipLibCheck --noEmit "$P"/*.ts
npm run test:e2e -w web -- weird-analysis.spec.ts weird-motion.spec.ts --workers=1
```
