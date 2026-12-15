# Hiệu chỉnh điểm Weird 5.2

## Thay đổi trong game

Bản này áp dụng cho ván có thẻ v2. Mốc đối chiếu là `c69f994`. Không thay đổi giá trị quân, luật chơi, độ sâu, số nút hoặc thời gian tìm kiếm. Cờ Basic và ván Weird không thẻ giữ cấu hình cũ.

- **Cơ động.** Nhân 0,75 vào điểm tầm đi và các ô mở thêm nhờ kỹ năng. Khi bị hạn chế, tính chênh lệch giữa hai tầm đi đã chỉnh. Ví dụ Mã có tám ô an toàn nhận 24 centipawn thay vì 32. Khi bị choáng, phần mất ô trừ đúng 24. Thời gian phải đứng yên vẫn có chi phí riêng.
- **Dự phòng.** Nhân 0,75 vào tổng điểm dự phòng của từng phe. Một dấu Phục Sinh đứng riêng nay có giá trị 11 centipawn sau làm tròn. Chỉ cộng quân vào vật chất khi đã đặt quân trở lại.
- **Mất lượt.** Một lượt đi giả đang diễn ra vẫn tốn 34 centipawn. Mỗi lượt giả tiếp theo đã biết tốn thêm 4, tối đa ba lượt tiếp theo. Tạm ngừng khi giải chiếu. Bỏ lượt sau Phục Sinh tốn 34 trừ khi cần giải chiếu hoặc đã tính thời gian đi giả trùng lượt. Không suy đoán thời lượng bí mật của đối phương.
- **Nguy cơ mất quân.** Giữ nguyên giá trị của quân sắp rơi hố hoặc cháy hết. Chỉ giảm rủi ro khi có lượt đi thật và đường thoát hợp lệ trước thời điểm nguy hiểm. Nếu quân Trợ Quân chết trong dự báo, các lượt sau được xét đi thật trở lại. Dự báo vẫn giả định các quân đứng nguyên khi chạy bộ đếm, không biết trước nước của đối thủ.
- **Thanh Engine Point.** Giữ cờ chế độ chơi công khai `publicCardGame` khi loại bỏ bài riêng. Các nút tìm kiếm và bảng giải thích dùng cùng trọng số. Không chuyển tay bài, thứ tự rút hay hạt giống cho thanh công khai.

## Dữ liệu và chọn hệ số

Chạy lại cùng lịch sử bằng cả hai phiên bản, xác nhận mã băm trạng thái cuối mỗi ván. Mỗi cặp đổi màu cùng hạt giống luôn nằm trong một nhóm. Tất cả hạt giống mới dùng chính sách tạo ván nhanh của 5.1 để tránh việc engine mới tự tạo nhãn cho mình.

| Mã ván | Số ván | Vai trò |
| --- | ---: | --- |
| 0–2999 | 3.000 | Đo độ nhạy của từng thành phần |
| 3000–3999 | 1.000 | Xác nhận hướng thay đổi và so sánh mức phạt |
| 4000–4999 | 1.000 | Kiểm tra ban đầu, phát hiện phạt quá nặng trong pha đi giả |
| 5000–5399 | 400 | Đối chứng mới sau khi chốt hệ số, 200 cặp mới |

Tập ban đầu cho thấy mức trừ 17 centipawn mỗi lượt giả tiếp theo làm sai số dự báo vật chất sau bốn lượt tăng 7,55 centipawn trong nhóm đi giả. Vì đã xem kết quả này, dùng 400 ván mới làm đối chứng cuối. Trong nhóm đi giả ở tập xác nhận, mức 4 giúp giảm sai số ở cả hai mốc và cả sai số bình phương so với kết quả ván. Mức 0 cho sai số kết quả ván cao hơn bản cũ. Mức 8 và 17 phạt quá nhiều ở mốc bốn lượt.

Trong `summary.json`, `sensitivity` là thay đổi sai số khi điều chỉnh từng cột điểm gốc độc lập, trước khi tính tròn từng quân. Hệ số giảm 25% được thử cho cơ động, dự phòng và nước Xe thêm. Không áp dụng thay đổi đồng loạt cho điểm Xe thêm, chủ động, khống chế, ăn quân hoặc thời tiết vì các thước đo không cùng cải thiện. `ghostPenalty` so sánh riêng các mức chờ sau khi đã chỉnh các thành phần khác. Các số đo cuối được tính từ chính mã sản phẩm.

## Kết quả

Cả hai phiên bản tái hiện đúng 5.400 ván, cho 451.185 lượt chấm ở hai góc nhìn. Riêng 400 ván mới có 64.093 hành động và không có ván bị kẹt. Có 199 ván kết thúc theo luật. 201 ván chạm giới hạn 192 hành động vẫn đóng góp các mẫu đủ số lượt để đo sai số vật chất, nhưng không gán kết quả hòa.

Bảng dưới dùng điểm tĩnh của 400 ván mới, gồm 14.235 mẫu công khai và 18.525 mẫu Xem lại trước khi lọc theo từng chỉ số. Khoảng 95% tính trên chênh lệch 5.2 trừ 5.1.

| Góc nhìn | Chỉ số | Số mẫu | 5.1 | 5.2 | Khoảng 95% |
| --- | --- | ---: | ---: | ---: | ---: |
| Công khai | MAE sau 4 nửa nước | 13.981 | 189,68 | 184,80 | −5,22 đến −4,55 |
| Công khai | MAE sau 8 nửa nước | 13.630 | 271,91 | 268,00 | −4,21 đến −3,63 |
| Công khai | MSE theo kết quả | 5.691 | 0,134752 | 0,134284 | −0,000642 đến −0,000302 |
| Xem lại | MAE sau 4 nửa nước | 18.237 | 208,24 | 203,28 | −5,35 đến −4,60 |
| Xem lại | MAE sau 8 nửa nước | 17.845 | 297,12 | 292,94 | −4,53 đến −3,86 |
| Xem lại | MSE theo kết quả | 7.679 | 0,145675 | 0,144998 | −0,001065 đến −0,000304 |

Ở góc nhìn Xem lại, sai số sau bốn nửa nước giảm 4,03 centipawn ngay sau khi đánh lá, 4,42 ở nhóm có điểm thời tiết khác 0 và 1,10 trong pha đi giả. Nhóm phải bỏ lượt giảm 22,23 nhưng chỉ có 60 mẫu. Các nhóm có thể trùng nhau, nên không thể cộng dồn hoặc quy mức giảm cho riêng từng hệ số.

Kiểm tra lại 198 thế của 5.1. Cả 57 nước đứng đầu có nhãn đều được chấm tốt nhất. Cả 66 phép so sánh giữ bài với đánh bài khớp với tìm kiếm riêng cùng độ sâu và không đảo lựa chọn so với 5.1.

Trong 66 thế thanh công khai sau tìm kiếm, 58 thế đổi điểm, tất cả giữ nguyên độ sâu. Loại ba thế có điểm chiếu hết khỏi MAE và bỏ các mẫu thiếu dữ liệu tương lai, còn 62 mẫu ở mỗi mốc. MAE giảm từ 218,55 xuống 213,98 sau bốn nửa nước và từ 328,32 xuống 325,56 sau tám nửa nước. Chỉ 16 thế có kết quả ván. Khoảng 95% của thay đổi MSE từ −0,002964 đến +0,000444 vẫn chứa 0. Chưa đủ dữ liệu để kết luận thanh sau tìm kiếm dự báo kết quả ván tốt hơn. Các phép đo này không đánh giá Elo hay FPS.

## Cách đọc kết quả

Lấy khoảng một trong năm trạng thái theo chỉ số hành động và mã ván, bổ sung các trạng thái sau khi đánh lá và khi còn nợ lượt. Bỏ qua bước đang chọn ô Phục Sinh hoặc đi thêm Xe. `review` dùng bàn thật. `public` chỉ dùng dữ liệu cả hai bên đều thấy và loại các thế phải ẩn thanh. Cùng một thế có thể được chấm ở cả hai góc nhìn.

- `mae4` và `mae8` đo sai số tuyệt đối trung bình giữa điểm tĩnh theo hướng Trắng và chênh lệch vật chất thực tế tại trạng thái đầu tiên đạt ít nhất bốn hoặc tám lần tăng bộ đếm nửa nước. Bỏ mẫu dừng sớm trước mốc cần đo. Đơn vị là centipawn, 100 bằng một Tốt. Một nước có thể làm bộ đếm tăng nhiều lần do bỏ lượt.
- `meterMSE` so sánh tỷ lệ hiển thị chưa làm tròn với kết quả ván, bằng bình phương sai lệch trung bình. Quy ước Trắng thắng 1, hòa 0,5 và Đen thắng 0. Loại toàn bộ ván chạm giới hạn 192 hành động khỏi chỉ số này. Đây là phép đo phụ thuộc chính sách tự đấu, không phải xác suất thắng đã hiệu chuẩn.
- Mỗi trạng thái cùng góc nhìn có trọng số ngang nhau, nên ván dài có nhiều mẫu hơn. `delta95` là khoảng phân vị 95% của sai số mới trừ cũ qua 2.000 lần lấy mẫu lại theo cặp hạt giống. Giá trị âm là tốt hơn.
- `worker` đo riêng 66 thế thanh công khai của 5.1 **sau tìm kiếm**. Dùng ngân sách thật của thanh. Đối với mẫu này, chênh lệch vật chất về sau còn phụ thuộc vào việc người chơi có chọn nước engine gợi ý hay không. Tập nhỏ này dùng để kiểm tra hồi quy.

## Tái lập

Chạy từ gốc kho với Node 24, các gói theo khóa npm, Python 3.11 trở lên và NumPy (đã kiểm tra với 2.3.5). Cần commit 5.1 trong lịch sử Git để dựng bản đối chiếu trong thư mục tạm. Công cụ không thay đổi nhánh hiện tại và không tải dữ liệu vào trò chơi.

```sh
P=shared/training/selfplay/phase52
# Dựng hai phiên bản, tạo lại 400 ván, kiểm tra 5.400 lịch sử và so với báo cáo
python3 -B "$P/run.py" --jobs 4
# Hoặc lưu cả lịch sử, bảng điểm và biến kiểm tra vào một thư mục mới
python3 -B "$P/run.py" --jobs 4 --save /tmp/weird52 > /tmp/weird52-result.json
python3 -B "$P/report.py" /tmp/weird52
node_modules/.bin/tsc --ignoreConfig --target es2022 --module esnext --moduleResolution bundler --types node --strict --skipLibCheck --noEmit "$P"/*.ts
```
