# Thiết kế: Ability v2 và ẩn thông tin (WeirdChess)

Ngày: 2026-12-10. Thay mục 3 (Piece Ability) của `2026-12-08-weirdchess-design.md`. Các mục khác của bản đó giữ nguyên.

Không đánh dấu = chủ dự án đã quyết hoặc đồng ý. **(đề xuất)** = Claude điền, chủ dự án chưa phản đối, đổi được. Mọi con số chỉnh sau khi chơi thử.

## 1. Mục đích

- Bắt người chơi **suy luận**: biết đối thủ mang những ability gì, không biết quân nào mang. Ability chỉ lộ khi kích hoạt.
- **Chống spam ability mạnh**: mỗi ability chỉ một quân mang, chỉ kích hoạt một lần mỗi trận.
- Lắp đồ là một kỹ năng: lắp sai quân thì ability vô dụng (ví dụ Jump cho Mã), đó là chủ ý.

**Không làm lần này:** lá bài và năng lượng (chặng 2, làm ngay sau), thời tiết, Weird online (máy chủ giấu bộ đồ thật sự), giao diện pixel mới của AI 1 cho màn đấu.

**Coi là thất bại nếu:** giao diện làm lộ ability chưa kích hoạt (qua ô tô sáng, nhãn, nhật ký); Vua bị ăn hoặc bên đi tự để Vua bị chiếu; ván treo; chế độ Cổ điển hỏng; người chơi không hiểu vì sao một nước bị cấm hay một quân biến mất.

## 2. Luật lắp đồ

- Mỗi bên **8 ability, không trùng nhau** (chọn từ 11 ở mục 4). Mỗi ability chỉ một quân mang.
- Bắt buộc: **4 Tốt mỗi quân 1 ability**. Vua **không bắt buộc** (đổi 2026-12-12), nếu mang thì tối đa 1 và chỉ nhóm Buff/Range. Còn lại 4 ability lắp tự do.
- Tối đa 2 ability mỗi quân, không trùng trên một quân **(đề xuất, giữ từ v1)**. Vua tối đa 1.
- Vua **không lắp được** loại Turn control và Attack/Sacrifice. Vua lắp được Buff/Debuff và Range control.
- Mọi loại quân khác lắp được mọi ability, kể cả khi vô dụng.
- Bộ ability v1 (Range, Block, Làm chậm, Kéo theo) **bỏ hẳn**.

## 3. Ẩn thông tin

- **Màn chuẩn bị:** mỗi người thấy danh sách tên 8 ability của đối thủ, không thấy quân nào mang.
- **Trong ván:** quân hiển thị như cờ thường. Ability của một quân hiện lên (huy hiệu trên quân, dòng nhật ký) **khi nó kích hoạt**. Ability đã kích hoạt thì cả hai bên thấy.
- **Chơi chung máy (đề xuất):** có màn chuyền máy. Trắng lắp đồ, che lại, chuyền máy; Đen lắp đồ, che lại; rồi vào ván. Trong ván chỉ ẩn ability của **đối thủ** (đổi 2026-12-12): bên đang đến lượt luôn thấy đủ ability của mình — chưa lộ thì mờ, đã lộ thì sáng, đã dùng thì mờ và gạch chéo. Bỏ nút giữ "Bộ đồ của tôi". Đấu với máy: phe người luôn hiện.
- **Hai lớp luật:**
  - *Góc nhìn* của một bên: bộ luật chạy như thể ability chưa lộ của đối thủ không tồn tại. Giao diện chỉ dùng lớp này để tô ô đi được, hiện nhãn, viết nhật ký.
  - *Luật thật*: khi người chơi chọn nước, xét đầy đủ mọi ability.
- **Tầm với ẩn không tạo chiếu (đề xuất):** nước đi chỉ có được nhờ ability một lần (Jump, Quick Feet, Bash Push) hoặc nhờ buff Pushing Confident không tính khi xét Vua có bị chiếu không. Sau khi đi xong, vị trí mới chiếu theo kiểu đi thường thì vẫn là chiếu.
- **Cảnh báo "không thể ăn":** nếu một nước ăn hợp lệ trong góc nhìn, nhưng hiệu ứng hy sinh (Pawn Boom, Zombie, Fear) của quân bị ăn sẽ làm Vua bên ăn bị chiếu, thì nước ăn **bị cấm**. Nước đó không được thực hiện, không mất lượt. Hiện: *"Không thể ăn: hiệu ứng của quân này sẽ làm lộ Vua của bạn."* Không nêu tên ability, ability **không** tính là đã lộ.

## 4. Mười một ability

Mỗi ability **kích hoạt tối đa một lần mỗi trận**, rồi hết. Kích hoạt = lộ.

| Ability | Loại |
|---|---|
| Pushing Confident, Fear Sacrifice | Buff/Debuff |
| Shield, Force Castle, Struggle Round | Turn control |
| Break, Pawn Boom, Zombie, Bash Push | Attack/Sacrifice |
| Jump, Quick Feet | Range control |

"Lượt" = mỗi bên đi một lần (như thiết kế gốc). "Nước của quân X" = một lần chính quân X đi.

### Shield
Chặn một lần bị ăn: quân ăn đứng yên ở ô cũ, lượt **chuyển sang bên bị ăn** như một nước bình thường, cả hai quân không đổi. **Đổi 2026-12-12:** quân mang Shield **đứng yên ở lượt kế** của chủ nó (các quân khác vẫn đi được; nếu chỉ còn quân đó đi được thì bên đó bỏ lượt). Trên bàn có nhãn ⏸. Cũng chặn một lần bị loại hoặc bị giảm tầm bởi hiệu ứng Attack/Sacrifice (Pawn Boom, Fear) **(đề xuất)**.
- **Chiếu hết ưu tiên hơn Shield:** Shield không chặn khi người ăn đang bị chiếu (nước ăn đó để giải chiếu).
- Một nước ăn chỉ bị Shield chặn nếu **nước ăn đó hợp lệ khi không có Shield** (không bị ghim, Vua không ăn quân đang được bảo vệ…). Không còn dùng Shield để bỏ lượt.

### Break
Lần ăn đầu tiên **có hiệu ứng bị bỏ qua** của quân này: bỏ qua mọi hiệu ứng của quân bị ăn (Shield, Pawn Boom, Zombie, Fear). Chỉ tính là đã dùng khi thật sự có hiệu ứng bị bỏ qua **(đề xuất)**. Ăn bằng Break không bao giờ bị cảnh báo "không thể ăn".

### Jump
Một lần, quân đi theo đường trượt của nó (thẳng hoặc chéo) **nhảy qua đúng 1 quân** chắn đường (bất kỳ màu, **không nhảy qua Vua**), rồi đi tiếp các ô trống phía sau, có thể ăn quân địch đầu tiên gặp. Chỉ có tác dụng với Xe, Tượng, Hậu.

### Pawn Boom
Khi bị ăn: loại quân **địch** ở 2 ô chéo phía trước, tính theo hướng tiến của chủ quân. Quân ăn đang đứng ở ô của Pawn Boom nên không nằm trong vùng nổ. Không bao giờ loại Vua. Quân bị loại không kích hoạt ability của nó **(đề xuất)**.

### Pushing Confident
Khi quân này **ăn**: mọi quân mình trong 8 ô quanh ô nó vừa đến nhận buff *+1 ô tầm* cho **một** lần đi. Buff hết hạn sau **3 lượt** nếu không dùng.
- Tốt: đi thẳng 2 ô (2 ô phải trống), hoặc ăn chéo xa 2 ô.
- Mã: nhảy (1,3) thay cho (1,2).
- Vua: đi 2 ô theo 8 hướng, ô giữa phải trống và không bị khống chế, không đang bị chiếu.
- Xe, Tượng, Hậu: không có tác dụng.
- Người chơi chọn đi thường hay đi nâng cao. Đi thường thì giữ buff (cho tới khi hết hạn).
- Quân đang giữ buff có dấu trên bàn (buff là thông tin đã lộ).

### Zombie
Khi bị ăn: tự hiện lại ở một **ô trống kề** ô bị ăn, theo thứ tự cố định: thẳng phía trước, chéo trước trái, chéo trước phải, trái, phải, chéo sau trái, chéo sau phải, sau (theo hướng tiến của chủ quân) **(đề xuất)**. Không được hiện ở ô làm Vua địch bị chiếu. Không còn ô hợp lệ thì không hiện.
- Quân hiện ra là quân **Zombie**: đi hoặc ăn 1 ô thẳng phía trước, sang trái hoặc sang phải. Không lùi, không phong cấp **(đề xuất)**.
- Đứng yên trong lượt kế tiếp của chủ quân.
- Không mang ability nào.

### Force Castle
Chỉ có tác dụng khi lắp cho **Xe**. Một lần, cho nhập thành **dù các ô Vua đi qua đang bị khống chế**. Vẫn cần quyền nhập thành (Vua và Xe này chưa đi), các ô giữa phải trống, Vua **không** đang bị chiếu, và Vua không dừng ở ô bị chiếu. Sau đó **chính Xe được đi thêm 1 nước** ngay trong lượt đó; nước thêm không được ăn và không được chiếu. Người chơi có thể bỏ qua nước thêm **(đề xuất)**.

### Struggle Round (Vua dự phòng)
Khi Vua bên mình bị chiếu hết lần đầu, nếu quân mang ability này còn trên bàn và **không bị tấn công**: Vua cũ bị bỏ khỏi bàn, quân này thành **Vua mới** (mất quyền nhập thành), lượt chuyển sang đối thủ, ván tiếp tục. Nếu Vua mới đang bị chiếu ngay khi lên ngôi thì không dùng được (vẫn thua). Vua không lắp được ability này.

### Quick Feet
Một lần, quân đi hoặc ăn sang 1 trong 8 ô xung quanh (Tượng đổi màu ô được).

### Fear Sacrifice
Khi bị ăn: mọi quân **địch** trong 8 ô quanh ô đó (gồm cả quân vừa ăn) bị giảm tầm trong **2 nước kế tiếp của chính quân đó**:
- Xe, Tượng, Hậu: tầm trượt tối đa 5 ô.
- Mã: chỉ đi 1 ô chéo về phía trước.
- Tốt: không đi được.
- Vua và Zombie: không bị ảnh hưởng **(đề xuất)**.

### Bash Push
Một lần, quân bước lên 1 trong 3 ô phía trước (thẳng, chéo trái, chéo phải theo hướng tiến). Ô trống thì đi vào. Ô có quân **địch** thì đẩy quân đó lùi 1 ô theo đúng hướng bước rồi đứng vào ô đó. Không đẩy được nếu ô phía sau có quân hoặc là ngoài bàn. Không đẩy Vua. Tốt bị đẩy về hàng xuất phát không có lại quyền đi 2 ô. Đẩy không phải là ăn (không kích hoạt hiệu ứng khi bị ăn).

## 5. Thứ tự xử lý một nước ăn

1. Nước có hợp lệ trong góc nhìn của người đi không (luật cờ thường + ability đã lộ + ability một lần của chính mình).
2. Quân ăn có Break chưa dùng → bỏ qua bước 3–4, ăn thường, đánh dấu Break đã dùng nếu có gì bị bỏ qua.
3. Mục tiêu có Shield chưa dùng và người ăn không đang bị chiếu → chặn, mất lượt, Shield lộ.
4. Tính hiệu ứng khi bị ăn của mục tiêu (Pawn Boom, Zombie, Fear). Nếu kết quả làm Vua người ăn bị chiếu → **cấm nước, cảnh báo** (mục 3).
5. Thực hiện: ăn, hiệu ứng của mục tiêu, rồi hiệu ứng khi ăn của quân ăn (Pushing Confident).
6. Kiểm tra cuối: Vua người đi không bị chiếu (nguyên tắc chung). Chiếu hết / hết nước như thường; trước khi xử thua vì chiếu hết, xét Struggle Round.

Khi một ô đến được bằng cả nước thường lẫn nước ability, dùng **nước thường** (không tốn ability) **(đề xuất)**. Nước chỉ đến được bằng ability có ký hiệu riêng trên ô.

## 5b. Các trường hợp biên (Claude quyết sau khi người làm đọc thử, chủ dự án kiểm tra)

1. **Không gì ăn được Vua.** Nước đi nhờ ability (Jump, Quick Feet, buff, Zombie, Bash Push) cũng không ăn được Vua. Vì vậy tầm với ẩn không tạo chiếu là an toàn: Vua bước vào ô chỉ bị với tới bằng tầm ẩn cũng không bao giờ bị ăn.
2. **Luật thật quyết định ván kết thúc.** Nếu bên đi không còn nước nào hợp lệ theo luật thật (kể cả khi góc nhìn của họ còn thấy một nước ăn bị cấm), ván kết thúc ngay là chiếu hết hoặc hết nước (sau khi xét Struggle Round). Không bao giờ treo ván. Thông báo kết thúc ghi rõ lý do, chấp nhận lộ ability lúc ván đã xong.
3. **Bắt tốt qua đường** cũng kích hoạt hiệu ứng khi bị ăn. Vùng nổ của Pawn Boom và ô hồi sinh của Zombie tính từ ô của **quân bị ăn**, không phải ô quân ăn đến. Quân ăn bắt qua đường không bao giờ nằm trong vùng nổ (nó đứng sau quân bị ăn).
4. **Phong cấp:** Tốt phong cấp giữ ability chưa dùng (như thiết kế gốc), nên Tốt mang Jump thành Hậu là một lối chơi. Zombie không phong cấp.
5. **Break:** ability bị bỏ qua được ghi vào nhật ký và tính là đã lộ ("Break bỏ qua Shield của Mã c6"). Quân bị Pawn Boom loại thì ability chưa lộ của nó vẫn giữ kín.
6. **Vua mới từ Struggle Round** đổi hẳn thành quân Vua (đi như Vua, tính chiếu như Vua). Struggle Round coi như đã dùng. Ability còn lại của quân đó bị bỏ nếu Vua không được mang, còn nếu được mang thì giữ. "Không bị tấn công" xét theo luật thật nhưng bỏ qua tầm với ẩn (mục 3).
7. **Lượt mất vì Shield** là một nước bình thường của bên ăn: tính cho luật 50 nước, tính cho thời hạn buff 3 lượt, tính cho lượt chờ của Zombie. Không tính là "nước của quân" cho Fear (quân đó không đi). Lặp thế cờ xét trên trạng thái thật đầy đủ.
8. **Force Castle:** nước thêm của Xe không được chiếu, kể cả chiếu mở. Quyền nhập thành đã mất sau khi nhập thành nên không bao giờ quay lại.
9. **Cảnh báo "không thể ăn"** trên thực tế chỉ xảy ra với Pawn Boom: Zombie hiện thêm quân nên không làm lộ Vua, Fear chỉ giảm tầm. Chủ dự án đã chấp nhận rằng cảnh báo cho đối thủ biết quân đó có ability loại hy sinh.

## 6. Cách xây (đã chọn: mô-đun)

| Cách | Đánh đổi |
|---|---|
| **Mỗi ability là một mô-đun cắm vào lõi, thêm lớp góc nhìn (đã chọn)** | Tốn công đầu; lá bài và thời tiết sau này cắm vào cùng kiểu |
| Thêm nhánh `if` vào `moves.ts` | Nhanh nhưng rối, khó thêm lá bài và thời tiết |
| Mô-đun + đưa Weird online luôn | Giấu bí mật triệt để, nhưng gấp đôi phạm vi và gộp chặng 4 |

- Lõi cờ vua ở `shared/src/weird/` giữ nguyên tinh thần (bất biến, thuần TypeScript). Ability v1 bị thay.
- Mỗi ability một file, cắm vào lõi qua các điểm móc (nước đi thêm, khi tính tầm, khi bị ăn, khi ăn, khi bị chiếu hết…). Tên điểm móc do người làm quyết.
- Hàm *góc nhìn* nhận trạng thái và một bên, trả trạng thái đã che ability chưa lộ của bên kia. Máy chủ sau này dùng đúng hàm này để không gửi bí mật.
- Nhật ký sự kiện ghi mọi kích hoạt, cảnh báo, quân được buff, Zombie hiện ra, Vua mới… để giao diện diễn hoạt và giải thích.
- Test đối chiếu với `chess.js` khi không có ability vẫn phải qua.

## 7. Giao diện (chung máy, dùng thành phần hiện có)

- Màn chuẩn bị: mỗi bên lắp đồ trên hình bàn cờ, kiểm lỗi theo mục 2, vài bộ có sẵn hợp lệ, màn chuyền máy giữa hai bên, hiện danh sách tên ability của đối thủ.
- Màn chơi: không huy hiệu cho ability chưa lộ; huy hiệu sau khi lộ; dấu buff; ký hiệu ô chỉ đến được bằng ability; lựa chọn đi thường / đi nâng cao; nút "Bộ đồ của tôi"; cảnh báo "không thể ăn"; nhật ký giải thích.
- Dặn AI 1 thiết kế lại các phần này theo phong cách pixel (gửi qua `docs/design/ui/yeu-cau.md`).

## 8. Để người làm tự quyết

Tên hàm và tên điểm móc, cấu trúc file, cách lưu trạng thái buff và số nước còn lại, thứ tự kiểm tra nội bộ miễn đúng mục 5, nội dung các bộ có sẵn (miễn hợp lệ).

## Thay đổi 2026-12-12 (chủ dự án duyệt)

- **Lắp đồ:** chỉ bắt buộc 4 Tốt mang ability; Vua không bắt buộc (tối đa 1, nhóm Buff/Range).
- **Ẩn thông tin:** chỉ ẩn ability của đối thủ. Phe mình: chưa lộ = mờ, đã lộ = sáng, đã dùng = mờ + gạch. Hai người một máy: hiện cho bên đang đến lượt, bỏ nút giữ.
- **Ability tuỳ chọn:** chuột trái vào ô đích = nước thường; chuột phải (giữ lâu trên điện thoại) = nước nhờ ability (Force Castle, Bash Push, đi nâng cao, Quick Feet, Jump). Nếu ô chỉ đến được nhờ ability thì chuột trái cũng đi bằng ability. Chỉ hỏi khi nhóm đã chọn còn hơn một kiểu. Thay cho hộp thoại "Chọn cách đi" cũ.
- **Shield:** chặn xong lượt sang bên bị ăn; quân mang Shield đứng yên ở lượt kế của chủ. Shield cũng đỡ được cái chết vì thời tiết (cháy, rơi hố) — xem spec thời tiết.
