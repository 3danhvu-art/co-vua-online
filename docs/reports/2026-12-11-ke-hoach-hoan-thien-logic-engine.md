# WeirdChess · Kế hoạch hoàn thiện logic và engine

Kế hoạch duyệt ngày 11/12/2026. Mốc GitHub lúc bắt đầu là `124fe92`. Bản sửa sau đối chiếu FinalDataLogic đang ở workspace Cloud.

| Phần | Phạm vi | Điều kiện hoàn thành |
|---|---|---|
| 1 | Kiểm chứng luồng xếp hạng trên staging | Hai tài khoản xác thực chơi một ván đủ nước. Ván và Elo được ghi một lần trước khi engine hoàn tất. Lịch sử của hai bên khớp. Một lần thử engine lỗi vẫn giữ ván và Elo. |
| 2 | Khôi phục tác vụ chấm ván | Restart backend khi đang chấm. Tác vụ tiếp tục hoặc thử lại có giới hạn. Cùng game ID chỉ có một kết quả cuối và không đổi Elo lần nữa. |
| 3 | Luật hết giờ | Kiểm tra các thế chết có nhiều nhánh và tính nhất quán giữa Bot có đồng hồ và online theo Điều 6.9. |
| 4 | Hiệu chuẩn Bot và chấm nước | Đấu chéo các mức trên bộ khai cuộc cố định. So độ mạnh, thời gian phản hồi và kiểm ngưỡng chấm trên bộ ván đã gắn nhãn. |
| 5 | Engine WeirdChess | Ghi lại luật chọn hành động và trạng thái biến thể. Kiểm chứng từng kỹ năng trước khi dùng engine chung cho gợi ý và xem lại. |

## Phần 1 · Môi trường và trình tự

Dự án Supabase staging mới là `nssboswstyizwwckzlcz` (`https://nssboswstyizwwckzlcz.supabase.co`). Dự án production là `xvxswivvjfdcovpeuwfk`, đã đối chiếu với `SUPABASE_URL` của backend Render `co-vua-online-server-2hdf.onrender.com`. GitHub `main` tại mốc đối chiếu vẫn ở `124fe92`.

Auth và Data API của staging đã trả phản hồi HTTP 401 khi gọi ẩn danh từ Cloud. Chưa xác minh được schema vì Cloud chưa có thông tin kết nối của dự án mới. Cần `STAGING_DATABASE_URL` nếu áp migration trực tiếp, `STAGING_SUPABASE_PUBLISHABLE_KEY` để xác thực người chơi, và `SUPABASE_SECRET_KEY` của staging để backend lưu ván. Nếu Supabase MCP trong phiên có quyền áp migration trên dự án mới, có thể thay cho `STAGING_DATABASE_URL`.

Kiểm tra bằng khóa publishable của staging đã trả HTTP 200 từ Auth. Data API trả `404 PGRST205` cho `games` và `learning_progress`. Cloud đã nhận `SUPABASE_SECRET_KEY` với phạm vi đúng domain staging. Supabase SDK trả HTTP 200 khi kiểm tra quyền Auth Admin. Data API dùng khóa này vẫn báo thiếu schema. Cloud đã nhận binding `STAGING_DATABASE_URL` dạng giá trị đại diện cho proxy HTTPS, giới hạn ở hostname API staging. Tiến trình chưa nhận được URI PostgreSQL để kết nối trực tiếp. Kiểm tra Data API bằng khóa backend vẫn trả `404 PGRST205` cho `profiles`, `games` và `learning_progress`. Có thể khởi tạo dự án mới từ SQL Editor bằng file bootstrap đã kiểm thử. [File bootstrap staging](/workspace/shared/downloads/weirdchess-staging-bootstrap.sql)

1. Khởi chạy backend của bản sửa trong Cloud và trỏ frontend kiểm thử đến backend đó. Xác nhận cả hai dùng cùng dự án Supabase staging.
2. Kiểm tra lịch sử migration và đối chiếu schema staging. Nếu database mới trống, áp các migration nền từ tạo profiles/games đến game integrity, engine review và learning progress theo thứ tự tệp. Sau đó áp `20261211000000_harden_learning_progress.sql` và `20261211010000_add_engine_player_stats.sql`. Kiểm tra cột mới và quyền role bằng truy vấn chỉ đọc sau khi áp dụng.
3. Xác nhận bản staging trỏ đến Stockfish UCI khả dụng qua `STOCKFISH_PATH`. Cấu hình khóa Supabase riêng trong hệ thống quản lý bí mật của dịch vụ.
4. Ghép hai tài khoản thử đã xác nhận email, chơi khoảng 34 ply và ghi game ID. Kiểm tra kết quả, số nước, lịch sử, Elo trước/sau và việc cập nhật chỉ một lần. Kiểm tra giai đoạn `pending` rồi `reviewed`, kèm số vị trí và điểm riêng cho Trắng/Đen. Ca nghỉ quá sớm không dùng để kết luận analyzer hoạt động.
5. Chạy ca engine lỗi riêng trên staging, xác nhận ván và Elo được giữ, trạng thái phân tích chuyển sang `failed`. Ghi nhận thời điểm và trạng thái của từng bước. Kiểm tra restart giữa lúc đang chấm thuộc phần 2.

Các truy vấn từ Cloud ở lượt này chỉ dùng kiểm tra HTTP và schema. Chưa áp migration hay triển khai backend từ workspace.

### Kết quả kiểm thử tích hợp cục bộ

Hai ván xếp hạng thử, mỗi ván 34 ply qua Socket.IO, chạy với PostgreSQL nhúng đã áp các migration thực và tài khoản thử mô phỏng. Kiểm tra xác nhận Elo được gửi khi bản ghi còn `pending`, mỗi game ID chỉ được ghi một lần, và RLS chỉ cho người tham gia đọc lịch sử ván đó.

- Stockfish 19 Lite thật chuyển ván đầu sang `reviewed`, với 14 vị trí được chấm cho mỗi bên.
- Đường dẫn engine không khả dụng chuyển ván thứ hai sang `failed`. Bản ghi ván và Elo đã lưu vẫn giữ nguyên.

Đây là mốc kiểm thử cục bộ trước khi dựng schema trên staging.


### Kết quả trên Supabase staging

**Phần 1 đạt.** Ngày 11/12/2026, Data API staging xác nhận schema `profiles` và `games` đã có, gồm các cột review mới. Các tài khoản thử đăng nhập qua Supabase Auth thật và đọc được `learning_progress` theo quyền người dùng. Thông báo `schema already exists` chỉ dừng lần chạy bootstrap trên schema đã khởi tạo.

Backend bản sửa chạy trong Cloud. Bốn tài khoản QA staging được dùng cho hai ván 34 ply qua Socket.IO. Hai người chơi mỗi ván đọc được lịch sử từ tài khoản của mình. Cả hai ván đều lưu và phát Elo khi trạng thái review còn `pending`:

| Ván QA | Trạng thái sau chấm | Elo Trắng / Đen | Số vị trí |
|---|---|---|---|
| `b6470a01-5571-4e35-86af-453f5779c3b4` | `reviewed` | 1184 / 1216 | 14 / 14 |
| `5fcd40cb-8440-4cdb-a775-432ab0b6d51e` | `failed` do cố ý chọn đường dẫn Stockfish không khả dụng | 1184 / 1216 | Không có kết quả chấm |

Gọi lại RPC `record_game` với ID của ván đầu giữ nguyên cả kết quả review và Elo trong hồ sơ. Hai ván QA được giữ trên staging để đối chiếu. Không triển khai trên Render production ở đợt thử này. Khôi phục tác vụ chấm qua lần restart vẫn thuộc phần 2.

## Phần 2 · Hướng triển khai hàng đợi chấm ván

Tái hiện trên staging với ván QA 34 ply `12eeebe5-2d22-4fc6-8da5-a221fbb9155a`. Dừng tiến trình sau khi hai bên nhận Elo và trước khi engine chấm. Tiến trình backend mới trả `/health` thành công, nhưng sau 8 giây ván vẫn `pending`, Elo vẫn là 1184 / 1216. Sau khi ghi lại kết quả chấm bằng Stockfish để dọn ca QA, ván chuyển sang `reviewed` và Elo giữ nguyên.

Luồng hiện tại ghi ván với `engine_status = 'pending'` rồi đưa công việc vào bộ nhớ của tiến trình. Nếu backend dừng sau khi lưu ván và trước khi lưu kết quả, mã khởi động hiện tại không đọc lại các ván `pending`. Gọi lại `record_game` đã có tính idempotent, nhưng chức năng đó không khởi động lại việc chấm. Ngoài ra, bộ giới hạn hiện đánh dấu `failed` ngay khi hàng đợi trong tiến trình đã đủ năm tác vụ, dù Stockfish vẫn hoạt động.

Đề xuất dùng **chính bản ghi ván trong PostgreSQL** làm nguồn cho worker chấm. Ván hợp lệ được lưu cùng trạng thái `pending` trong giao dịch tính Elo hiện có, nên không thể có tình huống đã lưu ván nhưng chưa tạo việc cho worker. Ván `not_configured` tiếp tục đứng ngoài hàng đợi.

1. Thêm dữ liệu điều phối cho ván `pending`: số lần thử, thời điểm thử lại, hạn giữ việc và mã nhận việc. Dùng chỉ mục lọc theo `pending` để worker lấy các ván đến hạn. Giữ trạng thái công khai `pending` trong thời gian worker đã nhận nhưng chưa hoàn tất.
2. Thêm RPC chỉ dành cho backend để nhận một ván bằng khóa hàng `FOR UPDATE SKIP LOCKED`, ghi hạn giữ việc và mã nhận trong cùng giao dịch rồi nhả khóa. Worker chạy khi backend khởi động, kiểm tra hàng đợi định kỳ và chấm từng ván qua Stockfish với ngân sách hiện có.
3. Khi ghi kết quả, RPC phải khớp cả ID ván và mã nhận việc còn hiệu lực. Nếu tiến trình chết, hết hạn giữ việc thì tiến trình khác có thể nhận lại. Kết quả từ tiến trình đã mất quyền xử lý không ghi đè kết quả mới.
4. Lỗi khởi chạy engine hoặc timeout có số lần thử và thời gian chờ tăng dần. Chỉ chuyển `failed` khi hết lượt thử hoặc dữ liệu ván sai. Hàng đợi đầy giữ các ván ở `pending` cho đến khi có worker rảnh. Việc chấm và thử lại không gọi lại bước tính Elo.
5. Kiểm tra bằng hai tiến trình cùng nhận việc, dừng backend sau khi lưu ván, dừng worker sau khi nhận việc, và lỗi ghi kết quả. Tiêu chí là ván chấm xong sau khi khởi động lại, kết quả cuối chỉ được chấp nhận một lần, và Elo không đổi. Các ván `pending` đã tồn tại được worker nhận dần, còn `reviewed` và `not_configured` không bị đưa vào hàng đợi.

Phần này dùng thêm migration và worker backend. V1 có thể chạy worker cùng dịch vụ backend, với một tác vụ đồng thời cho mỗi tiến trình. Cơ chế khóa ở PostgreSQL vẫn giữ đúng quyền nhận việc nếu sau này có nhiều tiến trình.

### Mốc kiểm tra cuối trước khi triển khai phần 2

Kiểm tra chỉ đọc trên staging xác nhận cả ba ván QA có đủ 34 ply, Elo hồ sơ khớp bản ghi (Trắng 1184, Đen 1216), hai ván ở trạng thái `reviewed` và một ván ở `failed`. Hai ván `reviewed` có 14 vị trí mỗi bên. Staging không còn ván `pending` sau khi đã khôi phục thủ công ván tái hiện. Truy cập ẩn danh không đọc được lịch sử các ván này. Bộ backend đạt 55/55 test và TypeScript build thành công. Lượt này chưa đưa migration hoặc worker phần 2 vào sử dụng.

### Bản sửa phần 2 và kiểm thử

Worker backend nhận ván qua `claim_engine_review` và hoàn tất qua `complete_engine_review`. PostgreSQL giữ quyền nhận việc trong 75 giây. Worker thử lại lỗi engine sau 15 giây và 60 giây, tối đa ba lần chạy engine. Nếu tiến trình bị dừng ở lần cuối, worker mới ghi `failed` sau khi quyền nhận việc hết hạn. Các RPC dành cho `service_role`. Bước lưu ván và tính Elo vẫn chạy qua `record_game`.

Kiểm thử backend đạt 62/62. PostgreSQL 17 chạy migration thật, xác nhận hai kết nối nhận hai ván khác nhau, chặn ghi trùng, chặn mã nhận việc cũ, giữ Elo và bỏ qua ván `not_configured`. Kiểm tra bằng hai tiến trình riêng: dừng worker trước khi ghi kết quả, chờ quyền nhận việc hết hạn thật sau 75 giây, rồi worker mới dùng Stockfish để chấm 28 vị trí. Kết quả cũ bị từ chối và Elo giữ nguyên. Build toàn repo thành công.

Trước lượt thử staging, `nssboswstyizwwckzlcz` chưa có các cột hàng đợi mới. Binding hiện tại cấp quyền HTTPS cho Supabase SDK, chưa cho tiến trình chuỗi PostgreSQL để áp migration. File SQL staging được tách riêng từ migration: [Áp migration hàng đợi trên staging](/workspace/shared/downloads/weirdchess-staging-engine-review-queue.sql). Chỉ chạy trên staging trước khi kích hoạt bản backend phần 2. Sau khi schema sẵn sàng, lặp lại kiểm thử dừng tiến trình và đối chiếu Elo qua Supabase thật.


### Kết quả phần 2 trên staging

**Đạt ngày 11/12/2026.** Migration đã áp bằng SQL Editor trên `nssboswstyizwwckzlcz`. Supabase cho phép backend gọi hai RPC của hàng đợi và từ chối quyền gọi của khách. Mỗi ván QA có 34 ply. Hai backend dùng để chơi đã thoát sau khi lưu ván và Elo. Các worker mới đọc ván đang chờ trực tiếp từ PostgreSQL và nhận hai ván khác nhau khi hoạt động đồng thời.

| Ván QA | Kết quả | Elo Trắng / Đen |
|---|---|---|
| `d006894b-2f0a-4ac5-9439-568514d97877` | Worker thứ hai chấm xong lần đầu, 14 vị trí mỗi bên | 1184 / 1216 |
| `4024ebc0-b310-4d54-9154-c5583968aaae` | Worker bị dừng sau lệnh UCI `go`. Sau khi quyền giữ việc hết hạn thật, worker đang chạy nhận lại và chấm xong ở lần thứ hai, 14 vị trí mỗi bên | 1184 / 1216 |

RPC từ chối kết quả gửi bằng mã nhận việc cũ. Elo trong hồ sơ khớp bản ghi ván và hàng đợi staging còn 0 ván `pending`. Backend build thành công và chạy đạt 62/62 test. Hai bản ghi QA được giữ trên staging để đối chiếu. Chưa đẩy GitHub hay triển khai lên Render production.

## Phần 3 · Cùng quy tắc hết giờ cho Bot và cờ online

Kiểm tra nhanh phần 2 trước khi sửa: hai ván QA trên staging vẫn ở `reviewed`, có 28 vị trí mỗi ván và số lần nhận việc lần lượt là 1 và 2. Elo của hai bên vẫn là 1184 / 1216 và hàng đợi còn 0 ván `pending`. Backend ở mốc phần 2 đạt 62/62 test.

Bot và server online dùng chung `resolveTimeout` trong `shared/src/timeout.ts`. Theo Điều 6.9, xét khả năng chiếu hết qua bất kỳ chuỗi nước hợp lệ nào, kể cả chuỗi có sự hợp tác của bên hết giờ. Kết quả hòa dùng giá trị `insufficient` hiện có. Nhãn hiển thị đổi thành “không thể chiếu hết” để bao quát cả thế khóa kín còn nhiều quân. Không cần migration cho phần 3. [Luật FIDE](https://handbook.fide.com/chapter/E012023)

- Hòa khi hai cách trả chiếu trong `8/8/8/8/8/5k2/5B1P/6rK w - - 0 1` đều loại bỏ Xe duy nhất có thể chiếu hết.
- Hòa khi các Tốt khóa kín và hai Vua chỉ đi lại được trong vùng của mình. Phép chứng minh xét cả việc bỏ qua vị trí Vua đối phương để không đánh giá thiếu các đường Vua có thể tiếp cận.
- Bên Đen vẫn thắng hết giờ nếu Mã và Vua có thể chiếu hết nhờ Tốt trắng chặn đường thoát. Đã kiểm tra một chuỗi cụ thể có nước kết thúc `…Nf2#`.
- Ưu tiên chiếu hết trước hòa tự động nếu cùng xảy ra ở mốc 75 nước.

Ngoài các mẫu vật chất và hàng Tốt bất động có thể chứng minh trực tiếp, phân tích duyệt các thế hợp lệ trong một ngân sách tối đa 192 lần mở rộng. Khi hết ngân sách mà chưa chứng minh được thế chết, xử thắng hết giờ theo hướng bảo thủ. Phạm vi này chưa chứng minh được mọi thế chết phức tạp theo Điều 6.9.

**Kết quả phần 3:** Build toàn repo đạt. Unit test Shared 41/41, Server 64/64 và Web 338/338. Chromium Playwright 18/18, gồm ca `/bot` với đồng hồ còn 500 ms trong thế Tốt khóa kín. Ca server kích hoạt đồng hồ của `Match` và kiểm tra cả hòa do hai nhánh trả chiếu lẫn thắng hợp lệ bằng Mã. Bản sửa chưa được đẩy GitHub hoặc triển khai production.

### Kiểm tra bổ sung các thế hết giờ quan trọng

Thế `1b5k/8/8/p1p1p1p1/P1P1P1P1/8/8/KB6 w - - 0 1` tái hiện một kết quả thắng hết giờ sai. Hai Tượng đi lại được, nhưng hàng Tốt khóa kín khiến không bên nào có thể chiếu Vua đối phương. Bộ luật dùng chung nay chứng minh hòa bằng cách tính phạm vi đi có thể đạt của Vua và Tượng, đồng thời kiểm tra khả năng Tượng ăn Tốt, bị Tốt ăn hoặc chiếu Vua đối phương. Kiểm tra bổ sung trên 32 chuỗi đi mẫu, tổng cộng 2.560 ply, vẫn cho kết quả hòa ở cả hai phía.

- Đối chứng bằng hai chuỗi chiếu hết hợp lệ từ hàng Tốt bị phá, một chuỗi mở bằng Tượng ăn Tốt và một chuỗi mở bằng bắt Tốt qua đường.
- Kiểm tra một Mã trước Hậu, Tượng cùng màu ô và Tượng khác màu có thể chiếu hết khi quân đối phương tự chặn Vua.
- Kiểm tra sát mốc hòa tự động 75 nước, gồm thế không còn đường chiếu hết trước hạn và thế vẫn chiếu hết bằng phong cấp Xe.
- Server từ chối nước đi đúng thời điểm Đen hết giờ và ghi hòa. Chromium xác nhận `/bot` ghi hòa khi Trắng hết giờ và vẫn hiển thị kết quả đúng sau tải lại.

Build toàn repo đạt. Unit test đạt 451/451 (Shared 48, Server 65, Web 338) và Chromium Playwright đạt 19/19. Bản sửa bổ sung chưa được đẩy lên GitHub.

Giới hạn còn lại là các thế chết nằm ngoài mẫu vật chất và hàng Tốt có thể chứng minh trực tiếp. Tìm kiếm vẫn giới hạn ở 192 lần mở rộng, nên hết ngân sách vẫn có thể cho kết quả thắng khi thực tế phải hòa. Kiểm tra mốc 75 nước trong bộ xét hết giờ không thay đổi cách ứng dụng xử hòa 50 nước và lặp ba lần khi đang chơi.

### Sửa lặp thế khi Tốt bị ghim

Tái hiện từ `4r1k1/3p4/8/4P3/8/8/8/4K3 b - - 0 1` với `...d5` rồi hai vòng `Kf1 Kh7 Ke1 Kg8`. Tốt e5 bị Xe e8 ghim nên `exd6` không hợp lệ. Thế sau `...d5` và hai lần quay về vì vậy phải được đếm chung. Chess.js có thể giữ ô bắt qua đường trong khóa nội bộ của lần đầu dù FEN chuẩn hóa đã bỏ ô đó. Bộ luật cờ chuẩn nay đối chiếu FEN chuẩn hóa khi bộ đếm thư viện chưa bắt được thế lặp. Weird dùng chính danh sách nước đi hợp lệ để xác định quyền bắt qua đường trong khóa thế.

Các ca đối chứng gồm một Tốt thực sự được bắt qua đường, hai Tốt trong đó chỉ một Tốt bị ghim, và thế có cùng vị trí quân nhưng khác quyền nhập thành. Luật sản phẩm vẫn tự xử hòa ở lần lặp thứ ba. Server kiểm tra việc chặn nước tiếp theo sau hòa. Kiểm thử Chromium nạp lại ván Bot ở thế lặp rồi thử đi thêm để xác nhận ván đã khóa.

Build toàn repo đạt. Lượt chạy đầy đủ đạt 455/455 unit test, ca quyền nhập thành bổ sung cũng đạt khi chạy riêng, và Chromium Playwright đạt 20/20.

## Phần 4 · Hiệu chuẩn Bot và chấm nước

Benchmark chạy Stockfish 19 Lite single-thread, cùng gói WASM của web. Mỗi cặp chơi bốn ván trên hai khai cuộc dựng sẵn và đổi bên ở từng khai cuộc. Mỗi ván chạy tối đa thêm 24 ply, dùng ngân sách node cho các mức chạy theo thời gian. Một worker toàn lực với ngân sách 80.000 node đánh giá các ván chưa kết thúc. Chỉ số phần trăm dưới đây là trung bình của thang đánh giá thế sau giới hạn, nhìn từ mức Bot cao hơn. 50 là cân bằng. Stockfish tự chọn một phần các nước ở mức giới hạn sức mạnh, nên dùng cùng seed phía ứng dụng vẫn có thể tái tạo khác biệt nhỏ. Cấu hình cũ cho 1500 chỉ đạt trung bình 9,8 trên bốn ván đối chứng 1400–1500 chạy theo thời gian thật.

Các mức 400–1000 lấy mẫu từ nhiều phương án hợp lệ hơn, với độ sâu, số phương án và giới hạn mất điểm theo mức. Mức 1200 dùng giá trị UCI thấp nhất Stockfish hỗ trợ là 1320, còn 1400, 1500, 1800, 2200, 2500 và 2800 dùng giới hạn UCI tương ứng. Hai mức 3200 và 3600 dùng engine toàn lực với hai ngân sách thời gian khác nhau.

Kết quả sau sửa gồm 120 ván ngắn, chia đều giữa bộ khai cuộc Ý/Gambit Hậu Từ chối và bộ đối chứng Najdorf/Pháp Tiến Tốt. Các ván chạm giới hạn 24 ply so sánh bằng đánh giá thế, không tính là thắng hoặc hòa thực tế.

| Cặp mức | Thang Win% cho mức cao hơn, bộ chính | Bộ đối chứng |
|---|---:|---:|
| 400–600 | 73,4 | 38,8 |
| 600–800 | 67,4 | 58,1 |
| 800–1000 | 75,4 | 69,5 |
| 1000–1200 | 78,8 | 50,6 |
| 1200–1400 | 51,9 | 73,1 |
| 1400–1500 | 60,5 | 60,9 |
| 1500–1800 | 55,0 | 58,1 |
| 1800–2200 | 54,5 | 44,2 |
| 2200–2500 | 57,3 | 65,9 |
| 2500–2800 | 53,4 | 60,8 |
| 2800–3200 | 55,2 | 57,3 |
| 3200–3600 | 50,2 | 54,7 |
| 400–1400 | 99,5 | 99,2 |
| 1500–2200 | 68,8 | 85,2 |
| 2200–2800 | 58,3 | 76,2 |

Lượt dùng thời gian thật sau sửa đạt 51,8 cho 1500 khi gặp 1400, so với 9,8 của cấu hình cũ, và 83,2 cho 1200 khi gặp 1000. Các cặp 400–600 và 1800–2200 đổi chiều theo bộ khai cuộc. Cặp 3200–3600 cho chênh lệch nhỏ. Những kết quả này đo tương quan trên bộ mẫu, chưa xác lập Elo thi đấu hay thứ tự tuyệt đối giữa mọi mức.

Đo sáu lần cho mỗi mức, sau khi khởi tạo WASM và tách khỏi độ trễ UI. Trung vị ở 400–1000 là 5,5–7,5 ms trên Cloud. Trung vị ở 1200, 1400 và 1500 lần lượt là 251, 301 và 351 ms. Nhóm 1800–3600 lần lượt là 652, 801, 903, 1.201, 1.501 và 2.201 ms. Chưa đo độ trễ trên thiết bị người dùng.

Web xếp nước chiếu hết thật là “Tốt nhất” kể cả khi Stockfish liệt kê một nước chiếu hết khác. Bộ mẫu engine kiểm tra nước bắt buộc, ăn lại, chiếu hết, bỏ lỡ chiếu hết, cho đối thủ chiếu hết, bỏ lỡ vật chất mà thế giảm ít và treo Hậu. Trong ca chỉ bỏ lỡ vật chất nhưng chất lượng thế giảm ít, nhãn “Tốt” giữ đúng mức độ mất lợi thế.

Server chỉ cộng mẫu có đủ cả hai điểm. Cờ rà soát dùng cùng tập ít nhất 12 vị trí còn tranh chấp cho mỗi bên (Win% trước nước đi nằm giữa 10 và 90), tỷ lệ trùng nước từ 72% và Accuracy từ 96%. Các thế áp đảo vẫn hiện trong thống kê tổng quát. Avg CP loss vẫn được báo cáo. Hai ván lịch sử Paris Opera 1858 và Immortal Game 1851 được chấm lần lượt 26 và 38 vị trí, đều không gắn cờ. Ván đối chứng Stockfish đấu Stockfish ở depth 8 có 36 vị trí, trùng nước 100% và được gắn cờ như dự kiến. Mẫu này kiểm tra hồi quy kỹ thuật. Muốn ước lượng tỷ lệ cảnh báo nhầm trên người chơi thật cần tập ván lớn hơn đã gắn nhãn độc lập.

Build đạt. Unit test đạt Shared 52/52, Server 69/69 và Web 339/339. Chromium Playwright đạt 20/20. Bộ benchmark qua kiểm tra kiểu, 7/7 ca chấm nước và 3/3 ván đối chứng server. Chưa đẩy hoặc triển khai phần 4.

Chạy lại từ thư mục gốc repo sau khi cài dependencies.

```bash
BENCH_JOBS=3 node --import tsx web/scripts/bench-bot.ts
BENCH_JOBS=3 node --import tsx web/scripts/bench-bot.ts --holdout
node --import tsx web/scripts/bench-bot.ts --pair elo1400 elo1500 --wall-clock
node --import tsx web/scripts/bench-bot.ts --latency
node --import tsx web/scripts/bench-bot.ts --grading
node --import tsx web/scripts/bench-bot.ts --review
```

## Phần 5 · Engine dành cho WeirdChess

Nhánh làm phần 5 tích hợp phần 1–4 và bản sửa test máy chủ với luật Ability V2 từ `main`. Trên cây mã tích hợp, đã chạy lại 7 ca chấm nước, 3 ván đối chứng server và cặp Bot 1400–1500. Luật lặp thế ở Weird V2 tiếp tục xét quyền bắt Tốt qua đường hợp lệ, kể cả khi cho phép hoặc cấm nước bắt phụ thuộc hiệu ứng kỹ năng.

Engine Weird dùng bộ sinh nước hợp lệ, thao tác chuyển trạng thái và kết quả ván của chính biến thể. Mỗi hành động giữ ô đi, ô đến, kiểu nước, quân phong cấp và quyền bỏ nước thêm. Bộ tìm kiếm chọn bên tối đa hóa theo người còn quyền đi, để cả Force Castle và nước thêm của Xe vẫn thuộc cùng một bên. Struggle Round xét lên ngôi trước khi đánh giá chiếu hết.

- Gợi ý giữa ván dựa vào trang bị của bên đang đi và kỹ năng đối thủ đã lộ. Web chỉ gửi trạng thái đã lọc cho worker. Nhánh gợi ý bắt đầu lịch sử lặp thế từ vị trí hiện tại để tránh đưa khóa chứa trang bị ẩn vào phép tìm kiếm.
- Xem lại trên `/weird` đi qua từng hành động, gồm nước thêm hoặc bỏ nước thêm, và dùng cả hai bộ trang bị cùng lịch sử ván thật. Khi chọn mở xem lại, ván đã kết thúc khóa Đi lại để giữ công bằng nếu người chơi đã xem kết quả phân tích bằng dữ liệu đầy đủ.
- Tìm kiếm alpha–beta tăng độ sâu, mặc định tối đa 512 nút và ba hành động. Nếu hết ngân sách giữa một độ sâu, dùng kết quả của độ sâu đã hoàn tất. Điểm nội bộ dựa vào vật chất, khả năng tiến quân, kỹ năng còn dùng và các bộ đếm. Đây là phép tìm kiếm ngắn cho Weird chơi chung máy. Chưa hiệu chuẩn Elo, dự đoán trang bị ẩn hay gắn nhãn chất lượng từng nước cho Weird.

Bộ test chuyển trạng thái kiểm tra đủ 11 kỹ năng, đồng thời kiểm tra chiếu hết, phong cấp, nước thêm, tính hợp lệ của đường gợi ý và việc giữ kín kỹ năng. Trên Cloud, chín cặp preset ở vị trí ban đầu hoàn thành độ sâu 2 trong ngân sách 512 nút, mất khoảng 40–237 ms trong lượt đo Node. Web dùng worker riêng để bàn cờ vẫn phản hồi trong lúc chờ.

Lượt kiểm tra phần 4 trên bản tích hợp đạt 7/7 ca chấm nước và 3/3 ván đối chứng server. Sau bốn ván ngắn chạy theo ngân sách nút, mức 1500 đạt 59,6 trên thang đánh giá trung bình khi gặp 1400. Build đạt, unit test Shared 149/149, Server 70/70 và Web 361/361. Chromium Playwright đạt 21/21, gồm gợi ý đang chơi, đặt lại gợi ý sau khi đi, duyệt ván đã kết thúc và giữ khóa Đi lại sau khi tải lại trang.

### Kiểm nghiệm mở rộng với ván cờ 2800+ và thế kinh điển

Bộ đối chứng cờ tiêu chuẩn gồm 24 ván. Trong đó, 20 ván có **cả hai kỳ thủ từ 2800 Elo tại giải** theo tiêu đề PGN. Bộ mẫu gồm 12 ván tiêu chuẩn tại giải vô địch thế giới 2018 (Carlsen 2835, Caruana 2832); 6 ván Sinquefield 2014 (Carlsen 2877, Caruana 2801, Aronian 2805); 2 ván tiêu chuẩn Norway 2024 (Carlsen 2830, Caruana 2805). Tiebreak nhanh và Armageddon đứng ngoài bộ 2800+. Bốn ván đối chứng lịch sử là ván 6 Carlsen–Nepomniachtchi năm 2021, Kasparov–Topalov năm 1999, Opera Game và Immortal Game. [World Championship 2018](https://www.pgnmentor.com/events/WorldChamp2018.pgn) · [Sinquefield 2014](https://www.pgnmentor.com/events/SaintLouis2014.pgn) · [Norway 2024](https://www.pgnmentor.com/events/Stavanger2024.pgn) · [World Championship 2021](https://www.pgnmentor.com/events/WorldChamp2021.pgn) · [Wijk aan Zee 1999](https://www.pgnmentor.com/events/WijkaanZee1999.pgn) · [Opera Game](https://en.wikipedia.org/wiki/Opera_Game_(chess)) · [Immortal Game](https://en.wikipedia.org/wiki/Immortal_Game)

Engine Weird chạy với trang bị rỗng. Cả 2.497 nửa nước trong 24 ván đều được dựng lại. Ở mỗi vị trí, danh sách nước hợp lệ khớp chess.js. Bộ đo hiệu năng lấy sáu thế theo khoảng cách đều trên mỗi ván, bắt đầu ở ply 14, và thêm sáu thế kinh điển. Sau đó so nước gợi ý mặc định 512 nút với Stockfish 19 Lite, 200.000 nút mỗi lượt phân tích. Điểm Accuracy lấy từ mức giảm Win% do Stockfish ước lượng ở cùng góc nhìn, rồi áp dụng công thức đang dùng trong dự án. Khi nước cần đo nằm ngoài MultiPV, Stockfish chấm lại sau nước đó. Đây là điểm trên **các thế được lấy mẫu**, có sai số do độ sâu khác nhau, và không thể dùng để suy ra Elo của Weird hay độ chính xác chính thức của kỳ thủ.

| Bộ mẫu | Số thế | Trùng Top 1 | Nằm trong Top 3 | Accuracy Weird | Accuracy nước kỳ thủ |
|---|---:|---:|---:|---:|---:|
| Ván cả hai bên 2800+ | 120 | 23 | 55 | 80,6% | 98,5% |
| Ván lịch sử ngoài nhóm 2800+ | 24 | 7 | 14 | 67,8% | 94,9% |

Đối chứng sâu ở các thế kinh điển dùng Weird 4.096 nút và Stockfish 19 Full 1,2 triệu nút. Giá trị centipawn và số nước chiếu hết ở bảng dưới thuộc Stockfish, theo bên đến lượt.

| Thế | Weird 512 nút | Weird 4.096 nút | Đối chứng sâu |
|---|---|---|---|
| Opera, 16.Qb8+ | Qxe6+ | Qb8+ | Qb8+ chiếu hết trong 2 nước |
| Immortal, 22.Qf6+ | Qxf7 | Qf6+ | Qf6+ chiếu hết trong 2 nước. Qxf7 cũng giữ đòn chiếu hết, nhưng chậm hơn theo Stockfish Lite. |
| Kasparov–Topalov, 24.Rxd4 | Qxd6 | Nc6+ | Stockfish ưu tiên Rxd4, chấm khoảng −0,38 khi tìm kiếm ở ngân sách này |
| Réti | c7 | c7 | Kg7 giữ hòa theo Stockfish. c7 giảm xuống khoảng −49,67 |
| Lucena | Rd1+ | Rd1+ | Rd1+ giữ ưu thế khoảng +3,94 |
| Philidor | Rd2+ | Ra5+ | Stockfish đánh giá Ra5+ gần hòa (−0,01), dù chọn Kf7 ở lượt tìm kiếm này |

Trên 20 thế 2800+ được đối chiếu thêm với cùng cấu hình Stockfish Lite, nâng Weird từ 512 lên 4.096 nút tăng số nước vào Top 3 từ 6 lên 9, nhưng Accuracy trung bình từ 73,4% xuống 72,1%. Hai lượt chạy trên Cloud ghi thời gian tìm kiếm trung vị lần lượt khoảng 86 và 427 ms. Kết quả hỗn hợp, nên chưa đổi cấu hình dùng trên web.

Với Ability V2 bật, 18 ván mô phỏng theo seed dùng đủ chín cặp preset, tổng cộng 1.394 hành động. Có 6 ván kết thúc bằng chiếu hết và 12 ván chạm giới hạn 84 hành động. Đã kiểm tra 236 lượt phân tích, đường đi trả về, việc tái dựng lại trạng thái cuối và tính nhất quán giữa gợi ý từ dữ liệu thật với gợi ý từ bản đã che kỹ năng đối thủ. Thêm hai chuỗi dựng từ thế xuất phát để kích hoạt Jump, Quick Feet và Struggle Round. Mô phỏng và các chuỗi đối chứng bao phủ đủ 11 kỹ năng. Stockfish chỉ làm chuẩn cho ván cờ tiêu chuẩn khi trang bị rỗng.

```bash
BENCH_JOBS=4 node --import tsx web/scripts/bench-weird.ts
BENCH_JOBS=4 node --import tsx web/scripts/bench-weird.ts --elite-deep
BENCH_JOBS=2 node --import tsx web/scripts/bench-weird.ts --landmarks-deep
node --import tsx web/scripts/bench-weird.ts --variant
```

Kiểm tra kiểu cho ba script benchmark đạt. Chạy lại được 7 ca chấm nước và 3 ván đối chứng server của phần 4. Bộ Shared và Server đạt 219/219 test.
