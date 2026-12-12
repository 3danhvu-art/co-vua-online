# Thiết kế: WeirdChess

Ngày: 2026-12-08. Trạng thái: đã duyệt (2026-12-09).

Không đánh dấu = bạn đã quyết hoặc đã đồng ý. **(đề xuất)** = Claude điền thêm, bạn đổi được. Mọi con số đều sẽ chỉnh sau khi chơi thử.

## 1. Mục đích

Giữ nguyên cơ chế cờ vua, thêm một lớp phép để game vui nhộn và độc đáo: ability cho quân, magic card, thời tiết bàn cờ, board skill, gacha. Web chính thức tên **WeirdChess**, giao diện đẹp và mượt.

**Mục tiêu**
- Hai chế độ: **Cổ điển** (như hiện tại) và **Weird**, Elo riêng **(đề xuất)**.
- Đối thủ luôn nhận ra được quân nào, bên nào đang có gì.
- Thêm ability, lá bài, thời tiết mới mà không phải sửa phần lõi.

**Chưa làm:** tiền thật, bot chơi Weird, app điện thoại (làm sau web), trao đổi đồ giữa người chơi.

**Coi là thất bại nếu:** gian lận được từ trình duyệt; hiệu ứng làm ván rơi vào thế vô lý (Vua bị ăn, treo lượt); người chơi không hiểu vì sao quân mình mất; chế độ Cổ điển bị hỏng.

## 2. Nguyên tắc ưu tiên cờ vua

- Phép **không bao giờ giết được Vua**. Trên bàn cờ chỉ thắng bằng chiếu hết (đầu hàng, hết giờ giữ như cũ).
- Một nước đi hay lá bài chỉ hợp lệ nếu **sau khi mọi hiệu ứng đã xong**, Vua của người đi không bị chiếu **(đề xuất)**.
- Bị coi là chiếu hết hoặc hết nước chỉ khi không còn nước đi, lá bài trên tay hay skill nào gỡ được **(đề xuất)**.
- Một "lượt" = mỗi bên đi một lần.

## 3. Piece Ability

- Nội tại, tự tác dụng, không bấm.
- Lắp theo **từng quân**, tối đa 2 mỗi quân (2 cái khác nhau **(đề xuất)**).
- Tối đa 10 quân có ability, trong đó **ít nhất 4 tốt**, người chơi tự lắp.
- Mở khoá một lần là lắp được cho nhiều quân **(đề xuất)**.
- Quân bị ăn thì hiệu ứng vẫn phát huy. Tốt phong cấp mang theo ability.
- Vua chỉ lắp được nhóm Buff **(đề xuất)**, vì Vua không bao giờ bị ăn.

Bốn nhóm: **Buff, Debuff, Passive interact, Turn control.** Bốn ability đầu tiên:

### Range (Buff)

Thêm kiểu đi/ăn, khác nhau theo loại quân. Bảng này **(đề xuất)**:

| Quân | Được thêm |
|---|---|
| Tốt | Ăn thẳng 1 ô phía trước |
| Mã | Đi hoặc ăn 1 ô thẳng (4 hướng) |
| Tượng | Đi hoặc ăn 1 ô thẳng (đổi được màu ô) |
| Xe | Đi hoặc ăn 1 ô chéo |
| Hậu | Nhảy kiểu Mã, chỉ đi, không ăn |
| Vua | Đi thẳng 2 ô, chỉ đi, ô giữa phải trống và không bị chiếu |

Ô ăn thêm cũng tính là chiếu.

### Block (Turn control)

Chặn một lần bị ăn: cả hai quân đứng yên, đối thủ mất lượt. Mỗi quân một lần mỗi trận **(đề xuất)**. Không tác dụng khi đối thủ đang giải chiếu.

### Làm chậm (Debuff)

Bị ăn thì quân vừa ăn giảm 2 tầm trong 4 lần đi của nó. Cách áp **(đề xuất)**: Xe, Tượng, Hậu đi tối đa 5 ô; Mã không nhảy lùi; Tốt không đi 2 ô; Vua không bị ảnh hưởng.

### Kéo theo (Passive interact)

Bị ăn thì loại luôn quân địch ở 4 ô chéo kề ô đó. Không bao giờ ăn Vua. Quân bị loại theo cách này không kích hoạt ability của nó và không cho năng lượng **(đề xuất)**.

## 4. Magic Card

> Luật thẻ bài đã được thiết kế lại đầy đủ (12 lá, bộ 20 lá, tay bài, ba hiệu ứng ẩn): xem `2026-12-12-the-bai-design.md`. Mục dưới đây chỉ là ý ban đầu, nếu khác thì spec mới thắng.

- Chỉ dùng trong lượt mình; dùng bài **thay cho nước đi**.
- Bộ bài 10 lá chọn trước trận; tối đa 3 bản mỗi loại **(đề xuất)**.
- Vào trận được phát 2 lá. Ăn quân tích năng lượng chung, **3 điểm = 1 lá**, điểm thừa giữ lại: Tốt 1, Mã 1,5, Tượng 1,5, Xe 6, Hậu 9.
- Cả trận nhận tối đa 10 lá.
- Rút ngẫu nhiên từ các lá chưa ra **(đề xuất)**.
- Đang bị chiếu chỉ dùng được lá giải được chiếu **(đề xuất)**.
- Lá bài không được tạo ra thế chiếu ngay **(đề xuất)**, để không chiếu hết bằng một lá.

Bốn lá đầu tiên, tất cả **(đề xuất)**:

| Lá | Tác dụng |
|---|---|
| Dịch Chuyển | Đưa 1 quân mình (trừ Vua) đến ô trống bên nửa bàn mình |
| Khiên | 1 quân mình không bị ăn trong lượt kế của đối thủ |
| Đóng Băng | 1 quân địch (trừ Vua) không đi được lượt kế |
| Hồi Sinh | Đưa 1 tốt đã mất về ô trống ở hàng 2 của mình (không kèm ability) |

**Hiển thị (đề xuất):** đối thủ xem được danh sách 10 lá của bạn và số lá đang cầm, không biết cầm lá nào.

## 5. Board Effect (thời tiết)

- Mỗi trận chọn ngẫu nhiên 2 hiệu ứng, ảnh hưởng cả hai bên.
- Tự kích hoạt theo chu kỳ: báo trước ở lượt 8, chạy lượt 9–11; hiệu ứng thứ hai báo ở lượt 16, chạy 17–19; cứ thế xen kẽ.
- Nếu việc bắt đầu hoặc kết thúc hiệu ứng làm Vua của bên **không đến lượt** bị chiếu, thay đổi đó lùi lại nửa lượt **(đề xuất)**.

| Hiệu ứng | Gameplay | Hình ảnh |
|---|---|---|
| Kỷ Băng Hà | Xe, Tượng, Hậu đi tối đa 3 ô | Bàn đóng băng, tuyết rơi, vệt sương |
| Dung Nham | 2 ô đối xứng ở hàng 3–6 nứt ra; quân còn đứng đó khi đợt kết thúc bị thiêu (trừ Vua) | Ô đỏ rực, nứt dần rồi phun lửa |
| Cổng Không Gian | 2 ô đối xứng thành cổng; quân dừng ở cổng này hiện ra ở cổng kia nếu cổng kia trống **(đề xuất)** | Hai xoáy tím, quân bị hút vào và hiện ra |

Thiêu quân mà làm lộ Vua của bên không đến lượt thì quân đó được tha **(đề xuất)**.

## 6. Board Skill

- Để **giảm, kháng hoặc tăng cường** thời tiết lên đối phương; có điều kiện mới dùng được.
- Ghép trận xong, công bố 2 hiệu ứng, mỗi người có **20 giây chọn 1 skill** đang sở hữu. Hết giờ mà chưa chọn thì không có skill **(đề xuất)**.
- Đủ điều kiện thì nút sáng, bấm để dùng, không mất lượt, 1 lần mỗi trận, kéo dài hết đợt hiện tại **(đề xuất)**.

| Skill | Loại | Điều kiện | Tác dụng |
|---|---|---|---|
| Áo Lông | Giảm | Đang Băng | Quân trượt của bạn đi được 5 ô |
| Giày Chịu Lửa | Kháng | Đang Dung Nham và bạn đã mất ≥ 2 quân | Quân bạn không bị thiêu |
| Bão Tuyết | Tăng cường | Đang Băng và bạn đã ăn ≥ 3 quân | Quân trượt địch đi tối đa 2 ô |

Cần thêm ít nhất 1 skill cho Cổng Không Gian trước khi phát hành, để trận nào cũng có skill dùng được **(đề xuất)**.

## 7. Gacha và kho đồ

Menu kho đồ tên **Grimoire (đề xuất, chưa chốt)**.

- Xu kiếm từ trận đấu, không dùng tiền thật.
- Ba độ hiếm: Thường, Hiếm, Huyền thoại, hiện rõ tỉ lệ. Quay lần thứ 30 chưa có Huyền thoại thì chắc chắn ra.
- Đồ trùng đổi thành mảnh, dùng mảnh để chọn món còn thiếu.
- Người mới được tặng bộ khởi đầu: đủ ability cho 4 tốt, đủ 10 lá bài, 3 board skill.

Con số **(đề xuất)**: 1 lần quay 100 xu; thắng 30, hoà 20, thua 10; ván huỷ hoặc kết thúc trước lượt 10 không có xu (chống cày); tỉ lệ 80 / 17 / 3; trùng được 1 / 3 / 10 mảnh, đổi món mất 10 / 30 / 100 mảnh.

## 8. Cách xây

| Cách | Đánh đổi |
|---|---|
| **Tự viết bộ luật Weird (đã chọn)** | Tốn công đầu, làm được mọi hiệu ứng, không đụng chế độ Cổ điển |
| Chắp vá lên `chess.js` | Vướng ngay với range buff, dễ lỗi |
| Thư viện biến thể cờ | Cho biến thể cố định, không hợp ability theo từng quân |

- Bộ luật nằm trong `shared/`, thuần TypeScript, chạy được cả web (chơi thử) và server (phân xử). **(đề xuất)**
- Mỗi ability, lá bài, hiệu ứng, skill là một mô-đun riêng cắm vào lõi. **(đề xuất)**
- Mọi ngẫu nhiên (rút bài, thời tiết, gacha) do server quyết định; test truyền được nguồn ngẫu nhiên cố định. **(đề xuất)**
- Mỗi sự kiện (bị chặn, bị thiêu, bị kéo theo…) được ghi thành nhật ký để giao diện diễn hoạt và giải thích cho người chơi, và để xem lại ván. **(đề xuất)**
- Chiếu hết chuẩn phải khớp `chess.js` khi không có phép: dùng đó làm test đối chiếu. **(đề xuất)**

## 9. Thứ tự làm

Mỗi chặng chơi thử được và có kế hoạch riêng.

1. Bộ luật Weird và 4 ability, chơi chung máy (bộ trang bị chọn nhanh ngay trước ván).
2. Magic card và thanh năng lượng.
3. Thời tiết và board skill.
4. Online chế độ Weird, Elo riêng.
5. Grimoire và gacha.

Song song: ba AI thiết kế, pixel art toàn bộ (xem `docs/roles/README.md`).

## 10. Để người làm tự quyết

Tên hàm, cấu trúc mô-đun, định dạng lưu trong database, thứ tự xử lý nội bộ miễn đúng mục 2.

## 11. Việc còn treo từ trước

- Chưa thử thật một ván online hai người; điểm và lịch sử chưa kiểm chứng.
- Trước khi mở cho người lạ: bật lại Confirm email (cần tên miền), cân nhắc GPLv3 của Stockfish.
