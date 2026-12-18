# Mưa Tuyết · kỹ năng thứ ba của Kỷ Băng Hà

**Kết quả bản nháp `407f809665784e3645eaa88eb4c439307ab76fbd` (18/12/2026, UTC+7):** qua 263 kiểm thử native/22 suite mục tiêu, 68 ca riêng qua API chơi, và 5.000 ván tự đấu có giới hạn. Không merge, không sửa web, không đưa mã thử lên nhánh này.

## Luật đã cài trong bản thử

- Một đợt Kỷ Băng Hà vẫn phát **đúng hai kỹ năng khác nhau** từ Băng Lạnh, Tường Băng, Mưa Tuyết. Mưa Tuyết bốc ba ô **khác nhau trong chính lần phát**, mỗi ô là một vùng 1×1 độc lập; khi phát đều còn 10 lượt chung. Rút Ngắn, Phá Ô, Dời Ô nhắm một vùng không thay đổi hai vùng còn lại (ngoại trừ thời gian chung nếu lá đó kết thúc lượt). Không tự cấm tuyết trùng ô của một kỹ năng thời tiết khác. Giữ cơ chế cảnh báo, bốc lại ô có Vua lúc phát và nhịp đợt của hệ cũ.
- **Hai đồng hồ:** một lượt chung là một lần chuyển quyền đi giữa hai phe; lượt phụ không tự tăng đồng hồ. Đầu lượt của phe sở hữu, quân đứng trên tuyết +1 Thiếu Nhiệt; ngoài tuyết −1, không âm. Ô tuyết áp cả Băng Lạnh cũ (giới hạn tầm 2 ô), không chỉ tích số. Các hiệu ứng của quân vẫn có thể đặt giới hạn thấp hơn.
- Từ 4 lên 5: xóa Thiếu Nhiệt, đặt Cấp Tốc = 1; quân không phải Vua ở trạng thái Tường Băng đến hết đúng lượt sắp đi của phe mình. Không tính chuyển đổi rồi cộng thêm lần nữa trên cùng nhịp.
- Khi có Cấp Tốc, một lần **áp lạnh mới** có thể cộng 1, tối đa một lần cho mỗi quân trong một lượt chung. Nhịp tuyết mới vào đầu lượt phe quân đó cũng là lần áp mới, ngay cả khi quân vẫn đứng yên trên tuyết. Đợt lạnh/tường mới trúng quân hoặc di chuyển vào nguồn lạnh có thật cũng có thể cộng; chỉ đứng trong Băng Lạnh/Tường Băng cũ không tự cộng mỗi nhịp. Không cộng do hiển thị lại hiệu ứng. Cấp Tốc không tự giảm. Mốc 3 loại quân không phải Vua; **chính chuỗi mới này** không đóng băng hoặc giết Vua, không thay quy tắc Vua trước các nguồn khác.
- Lá Hạ Nhiệt không mất lượt. Giữ cách áp lạnh cũ: giảm cháy nếu đang cháy; nếu không, áp thời gian lạnh theo luật lá. Chỉ nếu thật sự tăng thời gian lạnh và đang ở 1 thì lên 2; không khởi động từ 0, không tự kết liễu từ 2. Tương tác lá miễn phí rồi di chuyển vào ô lạnh trong cùng lượt chỉ ghi tối đa một điểm.

## Tái hiện P0

Quy ước: mỗi bước dưới đây là một nước qua API công khai, không phải gán trực tiếp kết quả vào bàn. Mỗi case có đối chứng đảo màu và hàng.

1. **Ngưỡng 5 → đợi 1 lượt → 2 → chết**. FEN `7k/p7/8/8/3R4/8/P7/K7 b - - 0 1`, ply thời tiết 10, tuyết d4 (còn 8), Xe trắng d4 có Thiếu Nhiệt 4. Đen a7–a6: Xe ở 0/1 và đóng băng, d4–d5 bị từ chối. Trắng a2–a3: Xe tan băng. Đen a6–a5: Cấp Tốc = 2. Trắng a3–a4, Đen h8–g8: Xe mất, chỉ một sự kiện chết lạnh, halfmove = 0. Mong đợi và thực tế khớp.
2. **Lá + ô lạnh không giết tức thì**. Cùng bố trí, Trắng đi, Xe d4 Cấp Tốc 1, ô e4 có Băng Lạnh cũ, ply 10; tay có Hạ Nhiệt. Đánh Hạ Nhiệt lên d4 rồi đi d4–e4: thực tế còn Xe trên e4, Cấp Tốc = 2, không có sự kiện chết. Bản đầu từng gán nước đi vào ply kế tiếp và làm chết Xe sai; bản ghi ở đây đã sửa cho cả hai màu.
3. **Lịch tự nhiên**. FEN `7k/8/8/8/8/8/8/K7 w - - 0 1`, seed 1, đầu ván, chế độ cảnh báo: Băng Lạnh phát ở ply 9, Mưa Tuyết ở ply 10 (f8/e8/b3), lịch còn 10→1 rồi hết. Một kỹ năng khác có thể chọn lại ô của kỹ năng trước, nhưng ba ô tuyết cùng lần không lặp. Bàn hai Vua ở đây kiểm **bộ lập lịch**, không được đếm là một ván.
4. **Vua / tương tác ô**. Vua đứng sẵn ở mức 4 Thiếu Nhiệt hoặc 2 Cấp Tốc trong ô tuyết dựng trước không bị đóng băng, không bị xóa. Dùng Rút Ngắn vào một trong ba ô mới làm ô đó 10→6, hai ô kia vẫn 10; Phá Ô và Dời Ô cũng chỉ tác động đúng vùng.

## Dữ liệu kiểm nghiệm

| Phạm vi | Kết quả |
|---|---|
| Shared engine | TypeScript đạt; 263/263 bài trong 22 suite mục tiêu. Không thay cho kiểm toàn bộ web/server. |
| API `playAction` | 50/50 đối chứng trắng/đen: ngưỡng, đóng băng, tầm, lá, Vua, cộng trùng và ô độc lập; thêm 18/18 ca bắt quân thật và chiếu có đối chứng. Xe tuyết d4 ăn/chiếu tới d6 nhưng không tới d7 (Xe không tuyết vẫn tới d7), Mã vẫn giữ nước chữ L hợp lệ trong tầm. |
| Lịch Kỷ Băng Hà | 768/768 lịch (128 seed × 3 giai đoạn × 2 kiểu lập lịch) khớp khi chạy lại. Đủ sáu cặp có thứ tự; 536 lịch có tuyết, tất cả đủ 3 ô đơn và tuổi thọ 10. |
| Thời tiết cũ | 1.536 lịch Lava/Disaster có cùng sự kiện, trạng thái thời tiết và RNG như đối chứng cũ. |
| HTML riêng | 6 tình huống × 2 màu qua DOM, 32 thao tác hợp lệ + 2 thử di chuyển Xe bị đóng băng. Không tính là xác minh hình ảnh trên Chromium hoặc web chính. |
| Native self-play | 5.000 ID, 222.018 nước qua API, 1.104 kết thúc (8 mate, 13 stalemate, 30 lặp, 1.053 thiếu quân), 3.896 chạm trần 48 hành động. Không lỗi gửi nước, crash hay bế tắc bất ngờ trong mẫu. Chạy lại 20 ID, toàn bộ chuỗi khớp. |

Chọn 5 nhóm thế tàn cuộc × 500 seed × 2 màu; bot đi nước hợp lệ, ưu tiên ăn quân/phong cấp, không dùng bộ bài hay Stockfish để xử luật biến thể. 4.586 ván có tuyết, 3.327 ván ghi nhận thay đổi nhiệt, 1.371 ván có chuyển đóng băng, 1.965 ván có quân chết lạnh. **Không dùng 1.965/5.000 làm tỷ lệ chết lạnh ngoài thực tế**: chỉ 5/3.000 ván không nạp stack có chết lạnh, còn 1.960/2.000 thế cố tình sát ngưỡng có chết lạnh. Mỗi ván có thể có nhiều quân chết. Các số này chưa đủ để thay đổi cân bằng; chạm trần không tính là hòa.

**Nguồn và giới hạn:** dựng lại trên nền `3ee0e95` từ các patch tích lũy tới `d9ad50f`; phục hồi riêng hành vi Force Castle nước phụ được chiếu hết theo bốn ca đã duyệt của `37c53c0`. Không tuyên bố có đúng cây mã gốc `37c53c0`. Hai phát hiện đồng hồ/cổng của [báo cáo trước](../draws-phases-37c53c0/README.md) không thuộc bản sửa này. Chưa xác minh chuyển đổi save web cũ, toàn bộ UI, thẻ/kỹ năng hồi sinh/Khiên khi chết lạnh, hay cân bằng trong đánh người. Không có dữ liệu tài khoản hoặc ván thật của người chơi trong hồ sơ này.

**Tra cứu:** [50 ca API](api-probes.json) · [18 ca ăn quân/chiếu](range-probes.json) · [Tổng hợp lịch đợt](wave-summary.json) · [Chi tiết lịch](wave-schedules.jsonl) · [Phương pháp, FEN, seed, cap](selfplay-method.json) · [Tổng hợp theo thế](selfplay-summary.json) · [Từng ván (TSV)](selfplay-5000.tsv) · [20 ván mẫu với từng nước](replay-20.jsonl).
