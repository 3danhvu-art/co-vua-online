# Luật cũ × luật mới WeirdChess: lượt bị chặn, quân chết và quyền đặc biệt

**Chưa duyệt phát hành.** Đợt này kiểm bản QA [`7033b55`](https://github.com/3danhvu-art/co-vua-online/tree/7033b55d910241110c26567e7fc1e34aa8a5b473), đối chiếu luật cũ trên bản sao [`main@71365da`](https://github.com/3danhvu-art/co-vua-online/tree/71365da0051abb8813c9983d6a8e5791b2f1182e). Không đổi mã game, main, dữ liệu tài khoản hoặc web. Khi rà hai trang danh sách nhánh (158 tên), 18 PR cập nhật gần nhất và SHA hai ref runtime (`e66b78f`, `7033b55`), chưa nhận diện SHA tích hợp mới của dev. Không suy diễn về code chưa push. [Spec 18/12](https://claude.ai/artifact/889LmdyGJd7SNMf8FhuUqa) là chuẩn.

## 1. C8: lượt bị Khiên hoặc Phản Chấn chặn × Dịch Bệnh × hòa 50 nước

**5.000 ván có seed từ thế dựng**, 2.500 cặp đổi màu trên cùng seed (194003–196502), 131.402 hành động bàn được nhận qua `playAction`. Sau nước thử bắt buộc, mỗi ván tiếp tục bằng các lựa chọn hợp lệ giả ngẫu nhiên, đến kết thúc thực tế của engine hoặc trần 32 hành động. 952 ván engine đã kết thúc, **gồm cả kết thúc sai**; 4.048 ván chạm trần (không tính là hòa); 0 tình huống đang chơi mà runner không thực hiện được bất kỳ nước bàn nào. Trong phần chơi tiếp có 916 lượt nhập thành thành công. Không trộn kết quả với trận tự nhiên/đấu xếp hạng hay dùng để kết luận cân bằng.

Mỗi ván có một tình huống trọng tâm, đối chiếu độc lập: trạng thái trước còn chơi, đích ăn/đỡ đúng, choáng đúng, Xe góc sống/chết + sự kiện, bốn quyền nhập thành, đồng hồ và trạng thái hòa ngay sau lượt. **4.286/5.000 đúng; 714 sai reset đồng hồ, trong đó 174 báo hòa 50 nước sai ngay ở nước thử.** Không có loại lỗi khác trong các tiêu chí của nước thử. Tất cả 1.666 Xe chết *do độc* đều làm mất chính xác quyền nhập thành tương ứng; đừng gộp với Xe chết *do lạnh* ở mục 2.

| Tình trạng Tốt bị tấn công | Số ván | Xe góc chết độc | Sai đồng hồ C8 | Báo hòa sai ngay |
|---|---:|---:|---:|---:|
| Không phòng thủ | 716 | 238 | 0 | 0 |
| Khiên cũ (`abilities`) | 714 | 238 | 238 | 58 |
| Khiên mới (`labWard`) | 714 | 238 | 238 | 58 |
| Phản Chấn (`labWard`) | 714 | 238 | 238 | 58 |
| Break × Khiên cũ | 714 | 238 | 0 | 0 |
| Break × Khiên mới | 714 | 238 | 0 | 0 |
| Break × Phản Chấn | 714 | 238 | 0 | 0 |

**Tái hiện:** seed **194082**, ID 158, FEN `r3k2r/1pp3p1/8/3p4/8/2N5/1P3PP1/R3K2R w KQkq - 99 64`: Tốt d5 có Khiên mới; Xe a1 96 độc trên ô ăn mòn còn một lượt. Trắng `c3→d5` bị đỡ, hai quân đứng nguyên; Xe a1 mất do độc đạt 100. Mong đợi: bỏ quyền nhập thành dài Trắng, đồng hồ = 0, Đen có lượt chơi. Thực tế: quyền nhập thành đúng, nhưng đồng hồ = 100, `weirdStatus` trả `fifty`. ID 159 đảo màu: `c6→d4`, Xe a8 chết. Cùng hình thế với Phản Chấn: seed 194083, ID 160/161. Độc 95→99 (không chết) hoặc tắt độc là đối chứng. Đây là **nhánh kích hoạt khác của lỗi C8** đã biết ở Fog/nước phụ, không gộp số đếm các đợt. Gợi ý QA cho dev: xác nhận reset dựa theo quân mất thật sau toàn bộ hành động, không dựa riêng việc ăn trực tiếp ở nhánh xử lý đỡ.

**Đối chứng với luật đang dùng:** 144 ván, cùng seed/hành động giữa `main@71365da` và runtime, không Dịch Bệnh/không trường kỹ năng mới: Mã ăn thường, Khiên cũ và Break xuyên Khiên cũ. Hai bản đều 144/144, 4.056 hành động; từng dòng CSV và hash của chuỗi hành động giống nhau. Đây không phải chạy lại ca Khiên cũ bị cấm ở `main@3ee0e95`.

## 2. Tường Băng × Mưa Tuyết × nhập thành / bắt qua đường

**[Chi tiết, FEN và nước tái hiện](weather-README.md)**: 120 ca xác định trên runtime (100 đúng, 20 sai), cộng 12 đối chứng riêng trên bản sao main, không cộng số ca này vào 5.000 ván.

- **C10:** 12/12 Xe góc chết lạnh vẫn để lại cờ quyền nhập thành của đúng cánh. Thử nước thật: không có Xe thì engine vẫn từ chối; cánh kia đi được. Chưa tái hiện nhập thành trái phép. 20/20 đối chứng không chết đúng.
- **Luật cũ cần giữ:** 8/8 ca Tốt còn sống trong ô Tường Băng vẫn bị bắt qua đường, trái với quy tắc không được ăn quân đóng băng. 4/4 đối chứng Tường Băng không stack trên main cũng sai, nên đây là **lỗi cũ**, không quy cho Mưa Tuyết mới. Trái lại 16/16 Tốt thực sự chết sau đi hai ô không để lại lượt bắt qua đường ảo.
- **28/28 đạt:** khóa theo ô của Tường Băng và khóa cá nhân do Mưa Tuyết vẫn độc lập khi hết hạn, kể cả khi dùng lá Rút Ngắn.

## Tệp chạy lại và giới hạn

[Runner 5.000 ván](runner.ts) · [Một dòng cho từng ván: seed, biến thể, kết quả, hash chuỗi nước](qa-games.csv) · [Tổng hợp số liệu](qa-summary.json) · [Ví dụ FEN + các trường trạng thái + event theo nhánh](qa-examples.json) · [Đối chứng cũ theo từng ván](legacy-control-games.csv) và [tổng hợp](legacy-control-summary.json). [Runner thời tiết](weather-combos.ts) · [Chi tiết từng ca QA](weather-results.json) · [Đối chứng main thực chạy](weather-legacy.json).

Từ máy có Node/tsx và hai checkout đúng SHA, tạo thư mục đầu ra rồi chạy `tsx runner.ts /path/to/qa-checkout ./out/qa 5000 qa`. Chạy `tsx runner.ts /path/to/checkout ./out/control 144 legacy-control` riêng trên mỗi SHA để đối chiếu. Hai màu dùng cùng seed cho việc lựa nước; có thể dựng lại toàn bộ chuỗi bằng runner. Dùng `legalMoves`, `playAction`, `weirdStatus` của game. Kỹ năng/thời tiết được gắn vào thế dựng để chạm chính xác điều kiện, **không phải xác nhận trang bị, UI, lưu/tải hay web chính đã hoạt động**. Số ván không đo tỷ lệ lỗi ngoài thực tế. File QA CSV SHA-256: `ad5bed248da5027958adfedc07225a94fda0ba13bcc968976983f81923d403e5`.

**Trên SHA dev:** trước tiên chạy Khiên → Phản Chấn → Break qua trang bị thật; sau đó chạy lại ba đường ở trên, C4 × Khiên/nhập thành đã ghi từ đợt trước và đối chứng không kích hoạt. Chỉ đề xuất duyệt khi cùng SHA vượt các ca đó và đường người chơi thật.
