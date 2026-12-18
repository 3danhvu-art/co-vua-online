# Đá Lở và Cột Lửa: kiểm nghiệm native trên nền riêng

Ngày 18/12/2026. Build riêng **5b55afa11cc2eaa1e481fad5c3df98bd2cd40364**, nền **00316e97cbd7030fb1ed8ddac6928b74ab4d236d**. [Đặc tả tại d407a92](https://github.com/3danhvu-art/co-vua-online/blob/d407a928050e0451e913fcef03ca2c9e6cab0fd3/docs/weirdchess-vfx-next-plan.md). Hai kỹ năng là **Đá Lở của Thiên Tai / Thảm Hoạ** và **Cột Lửa của Dung Nham**. V2/V3 của hình ảnh không mặc nhiên là luật gameplay. Không thay đổi main, web, dữ liệu tài khoản hoặc lịch thật; không dùng Stockfish phân xử luật WeirdChess.

## Những gì đã thực thi

| Tình huống | Kết quả ở lượt thật |
|---|---|
| Cột Lửa trúng quân thường trên ô không có hiệu ứng | +4 cháy, không đặt tile, không choáng, không giảm tầm. Nếu đang 1 cháy thì 1+4 = 5, quân chết đúng một lần. |
| Trúng Cột Lửa trên Thảm Lửa còn hiệu lực khi tới lượt quân | Cột +4, thảm +1: đạt 5 và mất quân. Thảm cũ giữ nguyên ô; bộ đếm thảm vẫn giảm đúng nhịp. |
| Bỏng Suy Giảm | Đếm lượt phe quân; tự giảm ở lượt 3, 6, 9. Hạ Nhiệt giảm trực tiếp 2, không tiêu nước và không tự đẩy đồng hồ Bỏng Suy Giảm. |
| Đá Lở quét một hàng hoặc một cột | Quân chưa choáng nhận choáng 3 lượt phe. Quân đã choáng bị Đá Đè; giao điểm nhận từng hit theo đúng thứ tự hai dải, một quân chỉ chết một lần. |
| Hố Sụt + Đá Đè | Chỉ cộng quân thực mất. Một quân chết bởi Hố + một bởi Đá Đè đủ mốc 2; nếu Khiên cứu được ca Hố Sụt cũ, tổng chỉ còn 1. Không giải quyết thay ưu tiên Khiên riêng của Đá Lở. |
| Quân biến mất trong cửa sổ quyền đặc biệt | Bỏ quyền nhập thành tương ứng khi xe góc chết, không xoá quyền cánh còn lại; bỏ en passant nếu tốt vừa bước hai ô đã chết. Chỉ choáng không tự xoá quyền. |

[12 ca hai màu: FEN, seed 17, trạng thái bổ sung, hành động, dự kiến/thực tế và sự kiện](directed.json). ID W/B là màu quân được xét. Ô trong payload đánh số a1=0 đến h8=63; hàng/cột đánh số từ 0. Thế thử được đặt trước dải/ô, không phải luật chọn mục tiêu giữa ván.

## Kiểm hồi quy

- **52/52** ca mới đạt (5 tập kiểm thử): 17 Cột Lửa; 20 Đá Lở gồm bộ đếm và quyền đặc biệt; 15 ca ở cửa sổ bàn giao lượt thật. Bộ sinh còn kiểm tra 1.024 seed tạo bốn ô khác nhau và 512 seed qua đủ 16 kiểu dải; đây không phải số ván.
- Toàn bộ shared: build gốc **510/515**, bản mới **562/567**. Cùng một ca Khiên/en passant và bốn ca Trợ Quân/ghost-anti-lock không đạt trên cả hai; không quy đó là lỗi của hai kỹ năng mới. TypeScript shared và kiểm tra diff đều đạt.
- Đối chứng lịch tự động: ba thời tiết × 128 seed, 45 nhịp/seed = **384 quỹ đạo, 17.280 nhịp, 1.530 lần phát**. So sánh chuỗi bàn/quân, lượt, thời tiết gồm RNG/tile/lịch/bộ đếm, halfmove và sự kiện: SHA-256 hai phía đều f0937939662239dd39b13b14ff7117d4641dffa56e63be9580ed7d66d173305b. Đây là probe lịch, không tính vào số ván bên dưới.

## Đá Lở · 5.000 ván được khởi tạo

[5.000 dòng: seed, FEN, điều kiện đầu, nước thử, dự kiến, thực tế, toàn bộ nước được nhận](da-lo-5000.tsv). Mỗi dòng là thế thử tổng hợp. 2.500 cặp đổi màu, bốn nhóm (khai cuộc, trung cuộc, tàn cuộc, lưới chiếu) × 1.250. Dùng nước hợp lệ với ưu tiên ăn quân, tối đa 48 lượt bàn giao/ca. Một dải đặt trước phát trong 1–4 lượt đầu; không ép chọn dải tránh Vua.
- **158.558** lượt bàn giao hợp lệ; **910** kết thúc (210 chiếu hết, 310 hết nước, 382 thiếu quân, 8 lặp), **3.008** chạm trần, **1.082** giữ nguyên vì chưa chốt luật (939 gặp Vua; 143 gặp bảo vệ).
- **3.674** ca thực phát; 244 ca kết thúc trước khi phát. Trong các lần phát, 1.092 trượt toàn bộ quân, 8.298 lượt nhận choáng, 106 lượt Đá Đè. 0 khác biệt so với bộ đối chiếu hit/hold; 2.500/2.500 cặp đối xứng có cùng loại kết cục.
- Ví dụ seed 101: trắng f3e5, quét hàng 4: tượng b4 đang choáng → Đá Đè; tốt e4 → choáng 3. Thế đối xứng f6e4: b5 → Đá Đè, e5 → choáng. Dòng ID 202, 203 chứa nguyên FEN và chuỗi nước.
- SHA-256 TSV: 31fbe34263fb9b7ff83af1ecad95d4b01b0de00b604be25a91c403a20d35c280.

| Đá Lở · 1.250 ca/nhóm | Phát thành công | Choáng | Đá Đè | Kết thúc / chạm trần / chờ luật |
|---|---:|---:|---:|---:|
| Khai cuộc | 984 | 3.180 | 26 | 14 / 970 / 266 |
| Trung cuộc | 960 | 3.590 | 26 | 52 / 908 / 290 |
| Tàn cuộc | 992 | 1.500 | 36 | 10 / 982 / 258 |
| Lưới chiếu | 738 | 28 | 18 | 834 / 148 / 268 |


## Cột Lửa · 5.000 ván được khởi tạo

[Dữ liệu từng ván, ô xác định trước, kết quả dự kiến/thực tế, vết nước và hash](cot-lua-5000.tsv) · [thống kê theo nhóm](cot-lua-summary.json). Cùng bốn nhóm khai/trung/tàn cuộc và lưới chiếu, mỗi nhóm 1.250. Có 1.880 ca chọn đều theo seed; mỗi thiết lập Thảm Lửa, có 1 Cháy sẵn, có Khiên, có Hạ Nhiệt, trúng lại có 624 ca. Các nhóm có chủ đích được ép chạm điểm cần thử; không dùng chúng để suy ra tần suất hiệu ứng, tử trận hoặc thắng trong ván live.
- **98.770 lần bàn giao lượt** (98.769 nước bàn cờ, một Trợ Quân trả lượt). **974** ván kết thúc: 226 chiếu hết, 304 hết nước, 442 thiếu quân, 2 lặp. **1.230** chạm trần 48, **2.796** giữ chờ luật; **0** ván còn dừng không giải thích sau kiểm thẻ. Trong nhóm có bài, 35 cặp không trùng loại kết cục; đây không phải bằng chứng phe nào mạnh hơn.
- **5.410** lần thử phát vì một số ca kiểm trúng lại. **4.036** lần phát thành công trong **3.954** ván, trong đó 1.208 lần trượt toàn bộ quân; 102 ván kết thúc trước lần phát thử đầu tiên.
- **5.646** lượt trúng, **634** quân chết do thời tiết trong nhịp phát (không đồng nhất với +4 làm chết trực tiếp). Ghi nhận 196 lần +4 gặp thảm +1 ngay đầu lượt chủ quân; 785 lần Hạ Nhiệt, 8.424 lần giảm Cháy tự nhiên, 288 lần bộ đếm kết thúc trong điều kiện đã xác định.
- **2.796** ván dừng chờ luật: 1.422 ở mốc hết 10 lượt vẫn còn Cháy, 488 đụng Vua, 466 đụng bảo vệ, 420 trúng lại khi đồng hồ cũ còn hiệu lực. Đây là số quan sát trên các thế được đặt riêng, không phải 2.796 lần crash. Mốc thứ 10 đáng chốt đầu tiên để có thể chạy xuyên tới tàn cuộc.
- Seed 145, ID 291: đến lượt Trắng không còn nước bàn cờ khi đang bị chiếu. Kiểm đủ quân/thẻ đã thấy 10 lựa chọn dùng Trợ Quân: tốt, mã, tượng, xe hoặc hậu trên f2 hoặc e3. **Đã đánh thật tốt lên f2**: hết chiếu, chuyển lượt cho Đen, ván không kết thúc. Đây là thiếu sót của bộ chọn nước thử lần đầu, không phải engine kẹt. Dữ liệu lần cuối dùng phương pháp thử cả nước đi lẫn lá hợp lệ.

| Cột Lửa · 1.250 ca/nhóm | Lượt phát thành công | Lượt trúng | Quân chết do thời tiết trong nhịp phát |
|---|---:|---:|---:|
| Khai cuộc | 978 | 2.158 | 202 |
| Trung cuộc | 1.002 | 2.210 | 198 |
| Tàn cuộc | 988 | 1.158 | 196 |
| Lưới chiếu | 1.068 | 120 | 38 |

SHA-256 của TSV: d488657fff7f6c6917c7537a1a2fc1e05907ea780de8da657c3bfbed2d84a99f.

## Phần chưa gọi là luật

- **Lịch và cảnh báo:** Kỷ Băng Hà đã dùng 2/3; chưa có căn cứ đưa quy tắc này sang Dung Nham và Thiên Tai hoặc chọn thời điểm công bố bốn ô/các dải. Bản thử chỉ phát khi fixture yêu cầu. Nếu đụng đợt tự nhiên đã lên lịch, giữ nguyên ván thay vì chen thứ tự.
- **Đá Lở:** Vua không thể bị Đá Đè, nhưng dải đi qua có choáng Vua không? Khiên/Chống Đỡ chặn tác động nào, thứ tự trước/sau Đá Đè? Chốt lúc lấy số tử vong, trần số dải và có lặp nguyên một dải không. Điểm xuất phát có ghi ngay trong đặc tả: thử trần 3 dải và khoá dải từ lúc cảnh báo (để các quân chết trong đợt không tự kéo dài đợt, đồng thời người chơi có thể tránh giao điểm với Động Đất); **chưa cài như luật**. Một dải được bốc từ seed nếu chưa tới mốc +1; nhiều dải chỉ đặt trước khi kiểm giao điểm.
- **Cột Lửa:** Ô có Vua bốc lại hay xử lý riêng; ưu tiên bảo vệ/Tẩy; trúng lần nữa làm mới hay giữ đồng hồ; tới lượt phe thứ 10 khi còn cháy thì giảm thường ngay hay từ lượt 11? Khi thiếu căn cứ, giữ nguyên bàn, không tự ghi hòa/thua.
- **Giới hạn:** Cohort phát theo thế thử, chưa đo tần suất trong trận thường, cân bằng xếp hạng, UI/VFX, bot tối ưu hoặc vận hành online. Cần chạy lại cùng seed và thêm cohort lịch tự nhiên sau khi chốt luật trước quyết định chỉnh sức mạnh.
