# Weird với máy (chơi thường) — Thiết kế

Ngày: 2026-12-12. Trạng thái: chờ chủ dự án duyệt.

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

### 4.1 Engine (`shared/src/weird/ai/`)
- `chooseMove(view, options) → move`: nhận **thế cờ đã che** từ `weirdView` (rng = 0, kỹ năng chưa lộ của đối phương bị ẩn), trả một nước trong danh sách nước hợp lệ của engine luật.
- **Kỹ năng ẩn của người chơi:** máy coi quân chưa lộ là quân thường. Thời tiết tương lai: máy chỉ biết ô và hiệu ứng đang công bố cùng bộ đếm đợt; không mô phỏng phần ngẫu nhiên tương lai (trong cây, các bước bốc ngẫu nhiên coi như không xảy ra).
- **Tìm kiếm:** đào sâu dần trong ngân sách thời gian; negamax alpha–beta; xếp nước (ăn quân giá trị cao bằng quân thấp, chiếu, nước kỹ năng); bảng chuyển vị theo `positionKey`; tìm tĩnh ở mép cây với nước ăn quân và giải chiếu. Giữ kết quả của độ sâu hoàn tất cuối cùng.
- **Bên đi:** dấu của điểm lấy theo bên thực sự đang có quyền đi (sau Force Castle cùng bên đi tiếp), không đảo bên mặc định mỗi nút.
- **Bộ chấm (`Evaluator`, thay được):** vật chất; tầm hoạt động (số nước hợp lệ ước lượng); an toàn Vua; Tốt thông; giá trị kỹ năng đang mang; phạt cháy bỏng theo mức (gần 5 phạt nặng), choáng, suy yếu, đóng băng, quân đứng cạnh hố hoặc trên ô thảm lửa. Thắng/thua do bộ luật quyết (chiếu hết, Vua bị thiêu, rơi hố).

### 4.2 Ba mức

| Mức | Thời gian / nước | Độ sâu tối đa | Ngẫu nhiên |
|---|---|---|---|
| Dễ | 0,3 s | 2 | chọn ngẫu nhiên trong các nước kém nước tốt nhất ≤ 150 điểm, 25% lúc chọn hẳn nước kém |
| Vừa | 1 s | 4 | trong khoảng ≤ 40 điểm |
| Khó | 2,5 s | không giới hạn (theo giờ) | không |

Các con số là điểm khởi đầu; chỉnh sau khi chơi thử.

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

## 5. Kiểm tra
- Máy luôn trả nước hợp lệ: tự đấu nhiều ván với nhiều hạt giống, mọi mức, không treo.
- Chống nhìn trộm: hai trạng thái chỉ khác hạt giống hoặc kỹ năng ẩn của người chơi → máy chọn cùng nước.
- Bài thế cố định: bắt được quân treo, tránh nước để mất Vua vào hố / thảm lửa, dùng đúng Force Castle.
- Mức Khó thắng mức Dễ trong đa số ván tự đấu.
- Nước máy trên máy tính bàn tầm trung không vượt ngân sách thời gian của mức.

## 6. Để lại cho người làm
- Cấu trúc nội bộ của engine (sinh nước, bảng chuyển vị), trọng số chấm ban đầu, giao diện chờ.
- Gửi AI training một ghi chú: các file kế hoạch của họ chưa có trong repo; thời tiết đã phát lại được bằng `replayWeird`; engine nằm ở `shared/src/weird/ai/` với `Evaluator` thay được.
