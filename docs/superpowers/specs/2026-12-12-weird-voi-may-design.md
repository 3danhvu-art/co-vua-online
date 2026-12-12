# Weird với máy (chơi thường) — Thiết kế

Ngày: 2026-12-12. Trạng thái: chờ chủ dự án duyệt. Bản 3: xây tiếp trên engine của nhánh nghiên cứu (mục 4.0), đã gộp vào `main` ở 91691f5.

## 1. Mục đích

Chủ dự án cần chơi thử chế độ Weird (kỹ năng + thời tiết) một mình, không cần người thứ hai và không tính điểm. Đây là phần đầu của mục **Chơi thường** trên menu. Phần sau (Weird online chơi thường) có thiết kế riêng.

Engine viết ở đây cũng là "Engine Weird" trong kế hoạch huấn luyện của AI training (`2026-12-11-weird-stockfish-curriculum.md`). Bộ chấm thế cờ phải thay được, để sau này cắm vào bộ đánh giá họ huấn luyện.

## 2. Mục tiêu / không làm / không được xảy ra

**Mục tiêu**
- Menu có khung **Chơi thường** nằm trước **Trận xếp hạng**, gồm: *Weird với máy* (mở) và *Weird online · Sắp có*.
- Đấu Weird với máy, 3 mức Dễ / Vừa / Khó, chọn màu và bộ kỹ năng của mình.
- Máy chơi đúng mọi luật: 11 kỹ năng, Force Castle (đi thêm nửa nước), bỏ lượt khi bị khống chế, thời tiết.

**Không làm (lần này)**
- Weird online, máy theo Elo 500–3500, máy chạy trên server, tính điểm hay Wpoint cho ván với máy.
- Phân tích sau ván cho Weird.

**Không được xảy ra**
- Máy "nhìn trộm": biết hạt giống thời tiết, đợt thời tiết sắp tới ngoài lời báo trước, hoặc kỹ năng chưa lộ của người chơi.
- Máy đi nước không hợp lệ, hoặc làm giao diện đứng hình khi nghĩ.

## 3. Các cách đã cân nhắc

1. **Engine tìm kiếm trong trình duyệt (Web Worker), viết bằng TypeScript.** Không tốn server, chơi được khi không có mạng, bộ chấm thay được. Máy yếu hơn trên thiết bị yếu. **Đã chọn.**
2. Engine trên server Render: giấu hạt giống tuyệt đối, sức mạnh đồng đều; nhưng tốn CPU, có độ trễ mạng, buộc làm phần server ngay. Chỉ đáng khi ván với máy tính điểm.
3. Stockfish kèm lớp sửa: loại vì Stockfish không sinh được nước Weird và không hiểu thời tiết.

Chủ dự án chọn: **cách 1**, **3 mức độ khó**.

## 4. Thiết kế

### 4.0 Nền có sẵn (từ `research/weird-engine-training`)
- `analyseWeird(state, {maxDepth, maxNodes, evaluate})` trong `shared/src/weird/engine.ts`: đào sâu dần, alpha–beta, đúng bên đi sau Force Castle, `WeirdEvaluator` thay được, `evaluateWeirdBaseline`.
- `weirdHintSnapshot` / `stateFromHintSnapshot` / `weirdHintPosition` (view.ts): ảnh chụp công khai — đã đáp ứng 4.6.1.
- `advanceWeird(state, move, projectWeather)` và `advanceWeather(…, project)`: mô phỏng không bốc mới — đã đáp ứng 4.6.2.
- `web/src/weird/analysis.worker.ts`: Worker gợi ý đang dùng `analyseWeird`.

Việc còn lại là **mở rộng** engine này, không viết engine mới: bỏ trần cứng `MAX_DEPTH = 4` / `MAX_NODES = 4096` cho chế độ máy (giữ mặc định cho gợi ý), thêm ngân sách thời gian, tìm tĩnh, bảng chuyển vị, trả danh sách ứng viên có điểm, và bộ chấm thêm phần thời tiết. Engine bot nằm cùng thư mục (`shared/src/weird/engine.ts` hoặc tách `engine/`), không tạo `ai/` riêng.

### 4.1 Engine
- `chooseMove(snapshot, level) → ứng viên đã xếp hạng`: nhận `WeirdHintSnapshot`, dựng thế bằng `stateFromHintSnapshot`, gọi `analyseWeird` mở rộng.
- **Kỹ năng ẩn của người chơi:** máy coi quân chưa lộ là quân thường. Thời tiết tương lai: máy chỉ biết ô và hiệu ứng đang công bố cùng bộ đếm đợt; không mô phỏng phần ngẫu nhiên tương lai (trong cây, các bước bốc ngẫu nhiên coi như không xảy ra).
- **Tìm kiếm:** đào sâu dần trong ngân sách thời gian; negamax alpha–beta; xếp nước (ăn quân giá trị cao bằng quân thấp, chiếu, nước kỹ năng); bảng chuyển vị theo `positionKey`; tìm tĩnh ở mép cây với nước ăn quân và giải chiếu. Giữ kết quả của độ sâu hoàn tất cuối cùng (mức Khó còn giữ các nước gốc đã tính xong ở vòng dở dang nếu tốt hơn — xem 4.2).
- **Bên đi:** dấu của điểm lấy theo bên thực sự đang có quyền đi (sau Force Castle cùng bên đi tiếp), không đảo bên mặc định mỗi nút.
- **Bộ chấm (`Evaluator`, thay được):** vật chất; tầm hoạt động (số nước hợp lệ ước lượng); an toàn Vua; Tốt thông; giá trị kỹ năng đang mang; phạt cháy bỏng theo mức (gần 5 phạt nặng), choáng, suy yếu, đóng băng, quân đứng cạnh hố hoặc trên ô thảm lửa. Thắng/thua do bộ luật quyết (chiếu hết, Vua bị thiêu, rơi hố).

### 4.2 Ba mức

| Mức | Thời gian / nước | Độ sâu tối đa | Ngẫu nhiên |
|---|---|---|---|
| Dễ | 0,3 s | 1 | chọn ngẫu nhiên trong các nước kém nước tốt nhất ≤ 150 điểm, 25% lúc chọn hẳn nước kém |
| Vừa | 1 s | 2 | trong khoảng ≤ 40 điểm |
| Khó | 2,5 s | không giới hạn (theo giờ); hết giờ giữa vòng thì giữ nước gốc đã tìm xong nếu vượt nước tốt nhất vòng trước | không |

Đo thực tế (rà soát cuối nhánh): khoảng 3–4 nghìn nút/giây, `legalMoves` Weird ≈ 310 µs; độ sâu cũ (2 / 4 / theo giờ) chỉ đạt 1–3 nên đã hạ xuống như bảng trên. Đây là giá trị khởi đầu sau khi đo; chỉnh tiếp sau khi chơi thử.

### 4.3 Chạy trong trình duyệt
- Một Web Worker (`web/src/weird/ai.worker.ts`) gọi `chooseMove`; trang gửi thế đã che, nhận nước. Máy "nghĩ" có hiệu ứng chờ; người chơi không đi được trong lúc đó.
- Máy đi xong, trạng thái thật (có hạt giống) chạy qua engine luật như nước của người.

### 4.4 Màn chơi
- Đường dẫn `/weird-bot`, cần đăng nhập như `/weird`.
- Trước ván: chọn mức, chọn màu (Trắng / Đen / Ngẫu nhiên), chọn bộ kỹ năng bằng `LoadoutEditor` hiện có. Máy lấy ngẫu nhiên một bộ trong `PRESETS`.
- Trong ván: dùng lại bàn cờ Weird, bảng thời tiết, nhật ký, nút bỏ lượt, đi lùi (lùi 1 cặp nước) và ván lưu trên máy (định dạng như ván local, thêm mức và màu).
- Không tính điểm, không Wpoint.

### 4.5 Menu
- Khung **Chơi thường** đặt trên **Trận xếp hạng**: nút *Weird với máy* → `/weird-bot`; ô *Weird online · Sắp có* (bị khoá).
- Chữ cho 5 ngôn ngữ như các phần trước.

### 4.6 Sửa đổi sau rà soát (bắt buộc)
1. **Ảnh chụp công khai riêng cho Worker** (`publicSnapshot(state, side)`, không dùng thẳng `weirdView`): bỏ `seen` và `rng`; kỹ năng ẩn của đối thủ bị xoá; bộ đếm đợt chỉ gửi khi đã vào cửa sổ cảnh báo 8 nước; kỹ năng chờ chỉ gửi khi giao diện đã hiện tên; lịch sử lặp thế dựng từ các thế công khai. Test so trực tiếp thông điệp gửi Worker với danh sách trường cho phép.
2. **Mô phỏng thời tiết không bốc ngẫu nhiên:** engine luật có tùy chọn `simulate` tiếp tục đếm thời hạn ô, hố, cháy, choáng nhưng bỏ mọi bước bốc mới (không phát động đợt, không chọn ô). Luật thật vẫn chạy theo hạt giống sau khi máy đi.
3. **Ứng viên bị luật thật cấm:** Worker trả danh sách ứng viên đã xếp hạng. Bộ điều phối ván thử lần lượt trên trạng thái thật; nước bị cấm (ví dụ Pawn Boom ẩn làm lộ Vua) bị bỏ qua mà không đổi lượt, không lộ kỹ năng. Hành động truyền nguyên vẹn (`via`, phong cấp, bỏ lượt). Nước tự thiêu / tự rơi hố của Vua bị chấm là thua ngay và có test riêng.
4. **Khoá bảng chuyển vị và tìm tĩnh:** khoá gồm `positionKey` cộng bộ đếm đợt công khai, kỹ năng chờ công khai và đồng hồ 50 nước; điểm có dính lặp thế không lưu lại. Khi bị chiếu, tìm tĩnh duyệt mọi nước giải chiếu (chắn, dời Vua). Nửa nước thêm của Force Castle và nước bỏ lượt thời tiết không bị coi là "thế yên".
5. **Đi lùi và đo mức:** đi lùi về đầu lượt người chơi gần nhất theo danh sách hành động đã lưu (không trừ cứng 2 bản ghi, vì Force Castle và Struggle Round đổi nhịp). Mỗi yêu cầu Worker có mã; phản hồi cũ bị bỏ khi đi lùi, ván mới hoặc rời trang. Test chất lượng dùng ngân sách nút và hạt giống chọn nước cố định; thời gian đợi đo riêng. Đấu đổi màu trên bộ hạt giống giữ riêng, báo cả số ván chưa kết thúc. Mức Dễ: "nước kém" = ứng viên kém nước tốt nhất 150–400 điểm, không bao giờ chọn nước làm Vua thua ngay.

Nhánh nghiên cứu engine của AI training (`5890e96`, có alpha–beta, đào sâu dần, Force Castle, `Evaluator`) chưa có trên GitHub. Khi họ đẩy lên, dùng lõi đó làm gốc và ghép bộ luật thời tiết hiện hành thay vì viết lại.

## 5. Kiểm tra
- Máy luôn trả nước hợp lệ: tự đấu nhiều ván với nhiều hạt giống, mọi mức, không treo.
- Chống nhìn trộm: thông điệp gửi Worker chỉ chứa các trường cho phép (mục 4.6.1).
- Bài thế cố định: bắt được quân treo, tránh nước để mất Vua vào hố / thảm lửa, dùng đúng Force Castle.
- Mức Khó thắng mức Dễ trong đa số ván tự đấu.
- Nước máy trên máy tính bàn tầm trung không vượt ngân sách thời gian của mức.

## 6. Để lại cho người làm
- Cấu trúc nội bộ của engine (sinh nước, bảng chuyển vị), trọng số chấm ban đầu, giao diện chờ.
- Gửi AI training một ghi chú: các file kế hoạch của họ chưa có trong repo; thời tiết đã phát lại được bằng `replayWeird`; engine nằm ở `shared/src/weird/ai/` với `Evaluator` thay được.
