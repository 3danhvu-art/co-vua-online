# WeirdChess · Dữ liệu và lộ trình huấn luyện

## Phân vai của hai engine

1. **Stockfish 19** là chuẩn đối chiếu ở các thế cờ tiêu chuẩn. Giữ nguyên bộ phân tích UCI, chấm trước/sau, MultiPV và kết quả mate/CP. Mức Elo nằm trong dữ liệu người chơi. Stockfish dùng ngân sách đếm nút cố định để gắn nhãn các thế ở mọi dải, vì ta cần nhãn ổn định chứ không cần làm yếu engine theo Elo người chơi.
2. **Engine Weird** sinh nước hợp lệ, chạy hiệu ứng, xác định bên còn quyền đi và xử kết quả theo luật Ability V2 và thời tiết. Dùng nguyên tắc tìm kiếm tương tự Stockfish như tăng độ sâu dần, ưu tiên nước chiến thuật, alpha–beta và giữ kết quả độ sâu đã hoàn tất. Bước gần nhất để cải thiện đầu ra là kiểm tra nước bắt quân và nước giải chiếu ở mép tìm kiếm, tránh kết luận ngay trước khi đối thủ ăn lại. Phân tích theo số hành động, căn bên tối đa hóa theo quyền đi thực tế sau Force Castle.
3. **Bộ đánh giá** học các đặc trưng nền như vật chất, tầm hoạt động quân, an toàn Vua và Tốt thông trước. Sau đó học phần chênh do trạng thái Weird, từ cặp thế có cùng bàn cờ và chỉ khác hiệu ứng. Với thế có kỹ năng hoặc thời tiết đang tác dụng, nhãn được tạo bởi tìm kiếm sâu bằng luật Weird. Trạng thái chết Vua và nước bất hợp lệ do bộ luật xử lý. CP từ cờ chuẩn không đại diện cho thiệt hại do cháy, băng hoặc hố.

Gợi ý khi đang chơi chỉ dùng kỹ năng đối thủ đã lộ, ô thời tiết đã công bố và trạng thái hiện tại. Seed để dựng lại ván nằm ở dữ liệu replay, ngoài đầu vào gợi ý. Ở lần phân tích sau ván có thể dùng trạng thái đầy đủ.

## Dữ liệu theo mức

| Dải | Mục tiêu lấy mẫu | Kiểm tra trước khi chuyển |
|---|---|---|
| **500 ≤ R < 1500** | Sai sót một nước, treo quân, ăn lại, giải chiếu, chiếu hết ngắn. Sau lớp cờ chuẩn, thêm thế chỉ có một kỹ năng hoặc một hiệu ứng thời tiết. | 100% ca luật hợp lệ, replay khớp, mô hình không giảm chất lượng trong từng nhóm nhỏ của dải. So cả nước được chọn và Win% theo cùng phiên bản Stockfish ở thế cờ chuẩn. |
| **1500 ≤ R < 2500** | Chiến thuật nhiều nước, đổi quân, trung cuộc, tàn cuộc phổ biến, ghim và tương tác hai hiệu ứng. | Đấu đổi màu với bản trước trên seed và bộ trang bị giữ riêng. Theo dõi ván thắng/thua/hòa riêng với ván chưa kết thúc. So độ trễ ở cùng ngân sách. |
| **2500 ≤ R ≤ 3500** | Nước phòng thủ duy nhất, tàn cuộc tinh tế, thí quân và tổ hợp hiệu ứng khó. Dùng các ván 2800+ đã kiểm tra như một tập đối chứng độc lập khi trang bị rỗng. | Đối chiếu Stockfish mạnh cho cờ chuẩn và engine Weird tìm sâu cho các thế biến thể. Báo cáo dải nào có ván thật và dải nào chỉ có mô phỏng. Chỉ ước lượng Elo riêng của Weird nếu có thang xếp hạng và đủ ván đối chiếu cho biến thể. |

Mức 1500 thuộc dải giữa, 2500 thuộc dải cuối. Elo/Glicko theo nguồn dữ liệu và chế độ thời gian. Rating Lichess của ván chuẩn không quy đổi trực tiếp sang FIDE hoặc Elo Weird. Stockfish 19 Lite đã báo UCI_Elo từ 1320 đến 3190 trong lượt đo trước. Mẫu 500–1319 dùng ván người chơi thay vì đặt UCI_Elo xuống dưới mức engine hỗ trợ. Phần 3200–3500 chỉ là phạm vi mục tiêu cho đến khi có dữ liệu đã xác minh ở mức tương ứng. [Cách tính rating Lichess](https://lichess.org/page/rating-systems)

## Lớp dữ liệu và cách chạy

- `shared/training/fixtures/ability-v2.ts` có tình huống, nước đi và sự kiện kỳ vọng cho 11 kỹ năng, dùng chung với test engine.
- `shared/training/fixtures/weather-v2.json` có ba loại thời tiết, sáu hiệu ứng, lịch phát động, bộ đếm và 18 tình huống đối chứng. Phân loại `specified-not-replayed` cho đến khi có bộ luật thời tiết dùng chung để dựng lại từ seed. Dữ liệu đặc tả không đưa vào tập huấn luyện như kết quả ván thật.
- `shared/training/fixtures/lichess-500-1500.jsonl` có 144 thế từ 48 ván thật, rating quan sát từ 527 đến 1491. Mỗi nhóm 250 điểm có 12 ván. Mỗi dòng ghi ván nguồn, rating hai bên, tập train/validation/test, FEN, nước đã chơi, top ứng viên của Stockfish và điểm nước thực tế. Bộ chia theo nguyên ván, tránh trùng tài khoản giữa các ván, tạo 96/24/24 thế cho ba tập. Đã phát lại toàn bộ các đường Stockfish trả về và kiểm tra nước thực tế hợp lệ. Nước người chơi dùng để chọn thế và phân tích lỗi, không dùng làm nhãn tốt mặc định. [Kho PGN Lichess](https://database.lichess.org/)

Tái tạo lớp dữ liệu nền từ 6 MiB đầu tệp nén chuẩn tháng 1/2025 của Lichess (byte 0 đến 6.291.455). Dùng phần PGN giải nén được từ đoạn đầu này. Script bỏ bản ghi cuối có thể bị cắt, lọc các ván có thời gian cơ sở từ 180 giây, hai kỳ thủ cùng nhóm 250 rating và đủ nước.

```bash
node --import tsx web/scripts/label-weird-foundations.ts sample.pgn > foundations.jsonl
npm test -w shared -- src/weird/engine.test.ts training/fixtures/catalog.test.ts
```

Lượt này ưu tiên hoàn thiện lớp dữ liệu và chuẩn đo cho dải đầu. Công việc huấn luyện tiếp theo cần tạo các cặp thế Weird có replay xác minh từ bộ luật thời tiết. Dải 1500–2500 và 2500–3500 chưa mở huấn luyện.
