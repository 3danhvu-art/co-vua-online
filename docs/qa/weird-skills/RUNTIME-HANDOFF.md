# Nhận mã luật WeirdChess để chạy lại

Đây là mã nguồn phòng thử. Không phải nhánh phát hành, không phải bản tích hợp toàn bộ đặc tả mới. Không mở PR, không triển khai web và không cần tài khoản hoặc DB để chạy.

| Nhánh | Dùng để làm gì |
|---|---|
| `qa/dot-weird-rules-runtime` | Bản gốc đã dùng cho QA. Toàn cây nguồn trùng với bản lưu `c73e793a6e47193c19de88d62be3b94d5d4edf76` (Git tree `1f5d6a3f58a6bd324aa800597ffa58c06a370fb7`). Commit được nhập lên GitHub có thể có mã khác vì metadata; đừng gán kết quả của bản mới cho bản này. |
| `qa/dot-weird-rules-c12-c13` | Bản kế tiếp trên cùng cây nguồn: vá C12/C11 ở lối nhập thành/Khiên và C13 ở lối hòa thiếu quân. |
| `qa/dot-weird-skills` | Báo cáo, seed và tài liệu thử nghiệm lịch sử; không phải nguồn chạy chính. |

Nền chung là `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`. Đối chiếu tree bằng `git rev-parse 'origin/qa/dot-weird-rules-runtime^{tree}'`. Các build `407f809`, `4725209`, `00316e9`, `5b55afa`, `c73e793` là những mốc thử nghiệm kế tiếp; `5312b1c` và `6890a14` thuộc dòng thử trước đó, không phải hai parent trực tiếp của những commit nhập lại. Bản thử dùng trạng thái QA như `labWard`/ `labPortal`; nó không tự bật tính năng cho trận online.

## Chạy lại trên bản kế tiếp

Từ checkout sạch của `qa/dot-weird-rules-c12-c13`, với Node 22+ và npm:

~~~sh
npm ci
npm run build -w shared
npm exec -- vitest run prototypes/weird-skills/castle-shield-interaction.test.ts shared/src/weird/abilities/forceCastle-mate-recovery.test.ts shared/src/weird/abilities/struggle.test.ts shared/src/weird/portal-adjudication.test.ts
npm exec -- vitest run shared/src prototypes/weird-skills --maxWorkers=4
~~~

- **C12/C11:** Khiên trên Xe không cấm chiếu thường; cấm Xe kết thúc ván bằng mat khi còn Khiên. Đi Xe thường, nhập thành và Force Castle → bỏ nước phụ được đối chiếu ở cả hai màu, hai cánh. Giữ lối thoát bằng Trợ Quân; dùng cùng logic kế vị Struggle Round như lượt thật, không cho kế vị đã tiêu. Nước phụ tự tạo mat thật của Xe không Khiên vẫn được. Phép thử không thay luật chung của nước phụ.
- **C13:** bất kỳ cặp cổng nào đang mở trên bàn đều ngăn riêng hòa thiếu quân, kể cả K–K, K+B, K+N, hoặc Tượng không thể chạm cổng. Hết lượt hiệu lực cuối thì xét lại. Không thay chiếu hết, hết nước, hòa 50 nước hay ba lần lặp. Cổng mới lên lịch không được mặc định là đã mở.
- **Đối chứng cố định C12:** `4rkr1/4p1p1/8/8/8/8/8/4K2R w K - 0 1`, gán Khiên cho h1, Struggle chưa dùng cho g7. h1→f1, O-O hoặc Force Castle→pass: Đen lên ngôi tại g7, ván tiếp tục. Nếu g7 đã tiêu Struggle và không có lối cứu thì cả ba lối kết thúc bằng mat đó đều bị bác. Các cờ trạng thái trên không lưu trong FEN cờ thường.
- **Đối chứng C13:** `3k4/7K/8/8/8/8/8/8 w - - 0 1`, seed 7, cặp a2–h1, còn 1 nước chung. Đầu lượt không hòa; sau bước Vua hợp lệ ngoài cổng, cổng hết hạn và hòa thiếu quân. API chơi thật, hai góc nhìn và nút lá phân tích cùng dùng bộ phân xử.

**Kết quả trên cùng máy/phụ thuộc:** Trước bản vá, thêm tiêu chí mới vào 2 suite liên quan: 13 đỏ/36 ca. Sau vá, cổng kiểm C11–C13 (4 suite) đạt 58/58; TypeScript shared đạt. Toàn bộ shared + phòng thử: đối chứng gốc 684/689; nhánh vá 701/706. Năm ca đỏ giống nhau: bốn fixture khôi phục Trợ Quân v3 (replay dừng ở c8→g4) và một ca Shield cũ xóa quyền en passant. Không coi toàn bộ suite là xanh, không sửa kỳ vọng để che lỗi. Đây là test hồi quy và thế dựng, không phải 5.000 ván cân bằng mới.

## Việc chuyển từ mẫu QA sang spec

Spec đã chốt là nguồn quyết định; ghi chú “chờ chốt” trong mã/báo cáo gốc chỉ mô tả thời điểm thử nghiệm cũ. Hai nhánh này chưa chứng nhận đủ C1–C13, tất cả cơ chế năng lượng, lá bài, kỹ năng và thời tiết. Kiểm riêng C8: mọi quân chết thật reset đồng hồ 50; thứ tự nhiều quân vào cổng a1→h8; xử lý Xe ở cổng trong hai pha Force Castle; lịch kỹ năng/cảnh báo và dữ liệu bộ bài theo spec. Không dùng kết quả swarm trước khi chốt spec để suy ra cân bằng hiện hành. Không dùng Stockfish thường để thay bộ phân xử luật biến thể.
