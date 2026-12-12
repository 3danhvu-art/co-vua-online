# Thiết kế: Thẻ bài (Magic Card) cho chế độ Weird

Ngày: 2026-12-12. Thay mục 4 (Magic Card) của `2026-12-08-weirdchess-design.md`. Bốn lá đề xuất cũ (Dịch Chuyển, Khiên, Đóng Băng, Hồi Sinh) bị bỏ.

Ký hiệu: **(chủ dự án)** = chủ dự án đã quyết trong chat; **(Claude)** = Claude tự quyết, chủ dự án duyệt khi đọc bản này.

## 1. Mục đích

Thêm lớp thẻ bài vào chế độ Weird: lá bài **chỉnh hiệu ứng** đang có trên bàn (giảm, chuyển đổi, xoá, tăng cường, kiểm soát) hoặc rút thêm bài. Bài cho người chơi thêm lựa chọn và thêm suy đoán, không thay cờ vua. **(chủ dự án)**

**Coi là thất bại nếu:**
- Có lá tấn công trực tiếp, ăn quân ngay, hay làm lệch thế trận quá mạnh. **(chủ dự án)**
- Lá bài chiếu hết bằng một lá, hoặc treo ván.
- Lá ẩn thông tin (Lượt Ma, Sương Mù, Trợ Quân) làm lộ điều bị ẩn qua nhãn, nhật ký, tô ô.
- Đi lùi, tải lại, xem lại cho kết quả khác.
- Chế độ Cổ điển bị ảnh hưởng.

**Không làm trong bản này:** online Weird (chặng 4); Grimoire, gacha, sở hữu lá theo tài khoản (chặng 5); board skill.

## 2. Luật chung

### 2.1 Bộ bài
- Mỗi bên có một bộ **đúng 20 lá**, tự chọn và sửa trước khi vào trận. **(chủ dự án)**
- Mỗi loại tối đa **3 bản**. **(Claude)** 12 loại × 3 = 36 nên luôn đủ chỗ chọn.
- Bộ bài lưu trên máy (như bộ ability), có sẵn 1–2 bộ mẫu để chọn nhanh. **(Claude)**
- Lúc chuẩn bị, mỗi bên thấy **danh sách 20 lá** của đối thủ. Trong ván thấy số lá đối thủ đang cầm và số lá còn trong bộ, không thấy lá nào. **(Claude, giữ từ thiết kế gốc)**

### 2.2 Nhận bài
- Đầu trận mỗi bên được phát **3 lá**. **(chủ dự án)**
- Bộ bài mỗi bên được xáo một lần lúc tạo ván, bằng hạt giống của ván. Rút lá trên cùng. **(Claude)**
- **Năng lượng:** ăn quân tích điểm, **3 điểm = 1 lá**, điểm thừa giữ lại: Tốt 1, Mã 1,5, Tượng 1,5, Xe 6, Hậu 9, Vua 0. **(chủ dự án, giữ từ thiết kế gốc)**
  - Chỉ **ăn trực tiếp** mới tính, kể cả ăn bằng ability (Break, Jump, Quick Feet, buff). Quân chết vì Pawn Boom, thời tiết, cháy chuyển sang khi ăn: không ai được điểm. **(Claude)**
  - Quân phong cấp tính theo loại hiện tại. Zombie tính 0. Quân Trợ Quân đang giả dạng tính 1 (như Tốt), đã hiện thì tính theo loại thật. **(Claude)**
  - Ăn 1 Xe (6 điểm) = 2 lá cùng lúc.
- **Từ nước 100**, ở các nước 100, 120, 140… mỗi bên nhận thêm 1 lá. **(chủ dự án; mốc 100 tính luôn là Claude chọn)**
- "Nước" đếm như bên thời tiết: mỗi lần đổi bên đến lượt là một nước. **(Claude)**
- Bộ hết lá thì không nhận thêm nữa. Điểm năng lượng vẫn tích nhưng không đổi được gì.

### 2.3 Tay bài và lượt đổi
- Trên tay tối đa **5 lá**. **(chủ dự án)**
- Được nhận lá khi tay đã đủ 5: lá đó vào **hàng chờ đổi**, chỉ chủ nó thấy mặt lá. Mỗi lá trong hàng chờ là một **lượt đổi**. **(chủ dự án; cho thấy mặt lá trước khi đổi là Claude)**
- Trong lượt của mình, người chơi dùng một lượt đổi bằng một trong hai cách:
  - bỏ hẳn **1 lá trên tay**, lá trong hàng chờ vào tay;
  - hoặc bỏ luôn lá trong hàng chờ, giữ tay như cũ. **(Claude)**
- Đổi bài không tính là nước đi, không tính vào giới hạn 1 lá mỗi lượt, không tính vào 10 lá đã dùng. Lá bị bỏ là mất hẳn. **(chủ dự án: lá bị đổi là vứt đi; phần còn lại là Claude)**
- Tay xuống dưới 5 lá (sau khi đánh bài) thì lá chờ lâu nhất tự vào tay. **(chủ dự án)**
- Hàng chờ không giới hạn số lá nhưng rút từ bộ nên tự cạn khi bộ hết. **(chủ dự án: hết pool thì hết bài)**

### 2.4 Đánh bài
- Chỉ đánh trong lượt mình, mỗi lượt **tối đa 1 lá**. **(chủ dự án)**
- Cả trận đánh tối đa **10 lá** (đếm lá đã đánh, kể cả Tiếp Tế). Hết 10 thì vẫn nhận và đổi bài nhưng không đánh được. **(chủ dự án; vẫn nhận bài là Claude)**
- Mỗi lá là **"tính nước"** (đánh xong là hết lượt, thay cho nước đi) hoặc **"không tính nước"** (đánh xong vẫn đi bình thường trong lượt đó). Xem bảng mục 3. **(chủ dự án theo từng lá)**
- Lá "không tính nước" đánh được trước nước đi, không đánh được sau nước đi. **(Claude)**
- **Đang bị chiếu:** lá "tính nước" chỉ đánh được nếu làm Vua hết bị chiếu; lá "không tính nước" vẫn đánh được, sau đó vẫn phải giải chiếu bằng nước đi. **(Claude)**
- **Lá không được tạo ra thế chiếu**: sau khi đánh, Vua đối thủ không được bị chiếu theo luật thật (ví dụ Phá Ô hay Dời Ô mở đường cho Xe). Lá như vậy không đánh được. **(Claude, giữ từ thiết kế gốc)**
- **Phán quyết U:** nếu Vua đối thủ đang ẩn với người đánh (trong sương), mục tiêu tạo chiếu Vua đó vẫn hiện như mục tiêu thường (không lọc, để không dò được vị trí Vua); đánh thì bị cấm như mục 3.4.1: không mất lượt, không mất lá, hiện *"Không thể đi: ô này đang bị khống chế."* **(Claude, khi làm)**
- Lá "tính nước" là một nước bình thường: tính cho luật 50 nước (không phải nước ăn), cho thời hạn buff, lượt chờ, nhịp thời tiết, và cho mốc nước 100/120…
- Nước thêm của Xe sau Force Castle: không đánh bài được giữa hai nửa nước. **(Claude)**
- Lá chỉ nhắm được quân và ô mà người đánh **nhìn thấy** trong góc nhìn của mình (không nhắm quân trong Sương Mù, không nhắm vị trí thật của quân Lượt Ma). **(Claude)**
- Không lá nào nhắm được **quân** đang bị đóng băng (đứng trên ô Tường Băng). Các lá nhắm **ô thời tiết** (Rút Ngắn, Phá Ô, Dời Ô) nhắm được cả ô Tường Băng. **(Claude)**
- Lá nhắm **quân như người đánh nhìn thấy**; nếu đó là bóng giả Lượt Ma hay quân Trợ Quân giả dạng thì xem mục 3.5. **(Claude)**

### 2.5 Lặp thế cờ và kết thúc
- Khoá lặp 3 lần gồm thêm: tay bài, hàng chờ, số lá còn trong bộ, số lá đã đánh, năng lượng, các hiệu ứng thẻ đang chạy (Sương Mù, Lượt Ma, quân giả dạng). **(Claude)**
- Ván kết thúc như hiện tại. Còn bài trong tay không cứu được chiếu hết hay hết nước, **trừ** khi có lá "tính nước" giải được chiếu: khi đó bên đó còn nước hợp lệ, ván chưa hết. **(Claude)**

## 3. Mười hai lá

"Hiệu ứng tốt" = Pushing Confident (boost). "Hiệu ứng xấu" = choáng, suy yếu, Fear, cháy bỏng. Đóng băng (Tường Băng) là trạng thái của ô, không phải của quân.

| # | Lá | Nhóm | Tính nước | Nhắm | Tác dụng |
|---|---|---|---|---|---|
| 1 | Hạ Nhiệt | Giảm bớt | Không | 1 quân mình đang cháy | Bớt 2 cháy bỏng (không dưới 0). |
| 2 | Rút Ngắn | Giảm bớt | Không | 1 ô thời tiết đang hoạt động | Kỹ năng phủ ô đó bớt **4 nước** thời hạn **(chủ dự án)**; về 0 thì hết hạn ngay (hố được lấp). Rút cả kỹ năng, không chỉ ô đó **(Claude)**. |
| 3 | Suy Giảm | Giảm bớt | Có | Không nhắm (cả phe địch) | Mọi quân địch: hiệu ứng tốt đang có −1; hiệu ứng xấu đang có +1 (cả số lượt lẫn mức, nếu có cả hai thì tính cả hai) **(chủ dự án)**. Không thêm hiệu ứng mới cho quân chưa có. Cháy bỏng tối đa lên 4, không thiêu chết **(Claude, theo luật "không ăn quân ngay")**. |
| 4 | Thanh Tẩy | Xoá bỏ | **Không** **(chủ dự án)** | 1 quân mình | Xoá choáng, suy yếu, Fear, cháy bỏng. Không gỡ đứng yên (Shield, Zombie, Trợ Quân) **(Claude)**. |
| 5 | Phá Ô | Xoá bỏ | Có | 1 ô thời tiết đang hoạt động | Xoá ô đó khỏi kỹ năng (các ô khác của kỹ năng vẫn chạy). Hố được lấp; ô tường hết thì quân trên đó hết đóng băng. **(Claude: xoá 1 ô, không xoá cả kỹ năng)** |
| 6 | Dời Ô | Chuyển đổi | Có **(Claude)** | 1 ô thời tiết + 1 ô đích | Dời ô đó tới ô đích trong vòng 2 ô (8 hướng, khoảng cách Vua ≤ 2). Không vào ô có Vua (bên nào cũng vậy); không dời hố Sụp Đổ (loại làm mất quân ngay) **(chủ dự án)**. Ô đích không đang có cùng kỹ năng **(Claude)**. Dời tường vào ô có quân thì quân đó bị đóng băng (đúng luật Tường Băng) **(Claude)**. Thời hạn giữ nguyên. |
| 7 | Choáng | Kiểm soát | Có | 1 quân địch, không phải Vua, không đóng băng | Choáng 1 lượt của quân đó (choáng = max(hiện tại, 1)). Shield không đỡ (khống chế). |
| 8 | Lộ Diện | Kiểm soát | Không **(chủ dự án)** | 2 quân địch khác nhau | Mọi ability chưa lộ của 2 quân đó lộ cho cả hai bên (như khi kích hoạt nhưng không tiêu). Quân không có ability thì nhật ký ghi "không có ability". **(chủ dự án: chọn 2 quân; chỉ nhắm quân địch là Claude)** |
| 9 | Tiếp Tế | Rút bài | Không | — | Rút 1 lá (theo luật tay bài 2.3). Không đánh được khi bộ hết lá. |
| 10 | Trợ Quân | Tăng cường | Có | 1 loại quân + 1 ô trống | Xem 3.1. |
| 11 | Lượt Ma | Kiểm soát | Có (mất 3 lượt) | — | Xem 3.2. |
| 12 | Sương Mù | Kiểm soát | Có **(Claude)** | — | Xem 3.3. |

### 3.1 Trợ Quân **(chủ dự án, chi tiết là Claude)**
- Chọn một loại quân (Tốt, Mã, Tượng, Xe, Hậu) và một ô trống trong **3 hàng phía mình** (Trắng hàng 1–3, Đen hàng 6–8). Tốt không đặt ở hàng 1 (Đen: hàng 8).
- Quân mới **đứng yên** trong thời gian chờ: Tốt 1, Mã 2, Tượng 3, Xe 3, Hậu 5 lượt của chủ. Không đi, không ăn, không chiếu, nhưng **bị ăn được** và chịu hiệu ứng như quân thường. **(chủ dự án chọn "đứng yên, dạng Tốt")**
- Đối thủ thấy quân đó là **Tốt** đang chờ (không biết số lượt chờ); chủ nó thấy loại thật kèm số lượt còn lại. Hết chờ thì hiện đúng loại cho cả hai bên.
- Bị ăn khi đang giả dạng: lộ loại thật trong nhật ký. **(Claude)**
- Quân mới không mang ability; định danh riêng (không trùng ô xuất phát). Tốt đặt ở hàng 2 vẫn có quyền đi 2 ô. **(Claude)**
- Không đặt vào ô thời tiết đang hoạt động hoặc ô đang báo trước. **(Claude)**
- Đặt quân không bao giờ tạo chiếu (quân đang chờ không chiếu).
- Đặt vào ô trông trống nhưng thật ra là vị trí thật của quân Lượt Ma: không đặt được, lá vẫn tính là đã đánh (như va chạm). **(Claude, khi làm)**
- Đối thủ thấy quân giả dạng là Tốt **đang chờ** (không phải Tốt đi được), số lượt chờ luôn hiện là 1. **(Claude, khi làm)**

### 3.2 Lượt Ma **(chủ dự án, chi tiết là Claude)**
- Đánh lá = phe mình **mất 3 lượt thật** (lượt đánh lá là lượt thứ nhất). Trong 3 lượt đó quân thật không đi; thay vào đó người chơi đi **nước giả**, mỗi lượt một nước. **(chủ dự án)**
- Nước giả theo cách đi thường của quân (không ability, không buff, không nhập thành, không phong cấp), chỉ vào ô mà đối thủ đang thấy là trống. Không ăn, không chiếu. **(chủ dự án)**
- Đối thủ thấy quân ở **vị trí giả**; vị trí thật của quân đã đi giả trông như ô trống. Chủ nó thấy cả hai: quân thật và bóng mờ ở vị trí giả.
- Hết lượt thứ 3 (trước lượt kế của chủ), mọi quân giả **trượt về vị trí thật** cho đối thủ thấy. **(chủ dự án)**
- Đối thủ đi vào ô có quân giả: **ăn hụt** — quân đối thủ đứng vào ô đó như nước thường, bóng giả tan, quân thật an toàn. **(chủ dự án)**
- Đối thủ đi vào **vị trí thật** của quân: theo luật va chạm 3.4 (ăn trúng thì mất quân thật). **(chủ dự án)**
- Lượt mất vẫn chạy mọi bộ đếm như lượt bỏ: buff, choáng, thời tiết, cháy… (quân thật vẫn đứng trên ô thật, chịu thời tiết ô thật). **(Claude)**
- Vua không đi nước giả được (Vua giả làm hỏng phép xét chiếu trong góc nhìn). **(Claude, khi làm)**
- Hết hạn khi nào: sau nước giả thứ 3, đối thủ thấy cả 3 nước giả; bóng trượt về **lúc bắt đầu lượt kế của chủ**. **(Claude, khi làm)**
- Đối thủ đi vào ô quân giả (mọi nước hợp lệ trong góc nhìn của họ kết thúc ở đó) luôn là ăn hụt, không bao giờ bị cấm. Nếu ô giả sau đó thật sự có quân đứng thì bóng giả bị bỏ, để không quân thật nào bị bóng che. **(Claude, khi làm)**
- Đang bị chiếu thì không đánh được Lượt Ma (nó không giải chiếu). Nếu trong 3 lượt đó Vua mình bị chiếu, Lượt Ma **kết thúc ngay**, bóng giả trượt về và người chơi đi thật để giải chiếu. **(Claude: không thể ép người chơi bỏ lượt khi đang bị chiếu)**

### 3.3 Sương Mù **(chủ dự án, chi tiết là Claude)**
- Phủ sương **4 hàng phía mình** (Trắng hàng 1–4, Đen hàng 5–8) trong **3 lượt** = 6 nước. **(chủ dự án: 4 hàng, 3 lượt; 3 lượt = 6 nước là Claude)**
- Đối thủ **không thấy gì** trong sương: quân của chủ sương trong vùng đó trông như ô trống, không thấy nhãn, không thấy ability, không thấy nước đi trong sương. **(chủ dự án)** Quân của chính đối thủ trong vùng sương vẫn hiện với đối thủ.
- Quân chủ sương rời vùng sương thì hiện lại. Quân đối thủ đi vào sương: theo luật va chạm 3.4.
- **Chiếu luôn hiện:** quân trong sương đang chiếu Vua đối thủ thì hiện ra (chỉ quân đó) chừng nào còn chiếu. **(Claude: luật cờ bắt giải chiếu, nên người bị chiếu phải biết bị chiếu bởi gì)**
- Ô thời tiết trong vùng sương vẫn hiện (thông tin thời tiết là công khai). **(Claude)**
- Đánh lần nữa khi sương còn: thời hạn đặt lại thành 6 nước. **(Claude)**
- Nước đánh lá tính là nước thứ nhất trong 6: đối thủ đi được 3 lượt dưới sương (còn lại 5 sau lá). **(Claude, khi làm)**

### 3.4 Luật va chạm với quân ẩn **(Claude)**
Áp dụng khi nước đi hợp lệ trong góc nhìn của người đi đụng phải quân thật mà họ không thấy (Sương Mù, vị trí thật của quân Lượt Ma):
1. **Vua đi vào ô bị quân ẩn khống chế:** nước **bị cấm**, không mất lượt, hiện *"Không thể đi: ô này đang bị khống chế."* (như cảnh báo "không thể ăn" hiện có). Không lộ quân nào.
2. **Quân trượt** (Xe, Tượng, Hậu) đi qua ô có quân ẩn: dừng ở ô ngay trước nó, mất lượt đó (vẫn là một nước). Quân ẩn bị lộ cho người đi thấy (nhật ký: "bị chặn bởi quân ẩn").
3. **Đích là ô có quân ẩn** của đối phương: nếu nước đó là một nước ăn hợp lệ theo luật thật (Tốt phải đi chéo…) thì **ăn trúng** quân thật (đủ mọi hiệu ứng khi bị ăn: Shield, Boom…). Nếu không (Tốt đi thẳng vào): quân đứng yên, mất lượt, quân ẩn bị lộ cho người đi.
4. Nước bị chặn/ăn hụt vẫn là một nước bình thường cho mọi bộ đếm.
5. Ô bị khống chế bởi quân ẩn **không** được dùng để cấm các nước khác của đối thủ ngoài mục 1 (ví dụ ghim): luật thật quyết định. Nếu luật thật cấm một nước vì quân ẩn (bị ghim bởi quân ẩn), xử như mục 1: bị cấm, không mất lượt.

### 3.5 Lá nhắm trúng thứ không như vẻ ngoài **(Claude)**
- **Choáng** trúng bóng giả Lượt Ma: không có tác dụng, lá vẫn tính là đã đánh, bóng giả tan (như ăn hụt). Trúng quân Trợ Quân đang giả dạng: choáng quân đó thật (nó là quân thật).
- **Lộ Diện** trúng bóng giả: bóng giả tan, không lộ vị trí thật. Trúng quân Trợ Quân đang giả dạng: lộ loại thật và số lượt chờ còn lại cho cả hai bên.
- **Phán quyết V:** **Dời Ô** vào ô đích trông trống nhưng thật ra có Vua (Vua ẩn trong sương): không có tác dụng (ô không dời), lá vẫn tính là đã đánh. **(Claude, khi làm)**
- Đối thủ chỉ biết một quân là giả khi đụng vào nó (ăn, Choáng, Lộ Diện, va chạm). Đó là cái giá của việc bị lừa, không coi là lộ thông tin sai luật.

### 3.6 Chồng hiệu ứng ẩn **(Claude)**
- Trên cả bàn chỉ có **một** hiệu ứng ẩn lớn chạy tại một thời điểm: Lượt Ma hoặc Sương Mù, của bên nào cũng vậy. Đang có một cái thì lá kia (và chính lá đó của bên kia) không đánh được: lá mờ, ghi lý do "đang có Sương Mù/Lượt Ma". Riêng đánh lại Sương Mù của chính mình để gia hạn thì được (mục 3.3).
- Trợ Quân giả dạng không tính là hiệu ứng ẩn lớn: chạy song song được với mọi thứ.
- Trong 3 lượt Lượt Ma, chủ nó vẫn đổi bài và đánh lá "không tính nước" được (vẫn tối đa 1 lá mỗi lượt), không đánh được lá "tính nước".
- Lý do: hai lớp ẩn chồng nhau (bóng giả trong sương, hai bên cùng giấu) làm luật va chạm phải chạy hai chiều cùng lúc, gấp đôi phần khó nhất mà thêm rất ít cho lối chơi.

## 4. Góc nhìn và ẩn thông tin

- Mở rộng góc nhìn hiện có (ability chưa lộ của đối thủ coi như không có) thành **bàn cờ theo góc nhìn**: thêm quân giả Lượt Ma ở vị trí giả, bỏ quân trong sương và vị trí thật của quân Lượt Ma, đổi quân Trợ Quân giả dạng thành Tốt. **(Claude)**
- Giao diện, tô ô, nhật ký, gợi ý, và **máy** đều chỉ dùng góc nhìn của bên mình. Luật thật chỉ dùng khi thực hiện nước.
- **Bóng giả trong góc nhìn đối thủ** trông và cư xử như quân thật: chắn đường và khống chế ô như quân thật, nên Vua đối thủ không được mời đi vào ô bóng giả "khống chế". Đó chính là cú lừa. **(Claude)**
- Bóng giả không bao giờ tạo chiếu trong góc nhìn đối thủ: nước giả không được dừng ở ô mà từ đó bóng giả sẽ chiếu Vua đối thủ. **(Claude)**
- **Kết thúc ván (chiếu hết, hết nước), bỏ lượt bắt buộc, lặp thế cờ đều xét theo luật thật**, như hiện tại. Nếu góc nhìn của một bên hết nước mà luật thật vẫn còn nước, hiệu ứng ẩn đang làm lệch (Lượt Ma, Sương Mù) **kết thúc ngay**, bàn hiện thật, người đó đi tiếp. **(Claude)**
- **Hai người một máy:** bàn hiện góc nhìn của bên đang đến lượt (như cách hiện ability). Ván có bài: màn che ngắn "Chuyền máy cho Đen" hiện **mỗi lần đổi lượt**, vì tay bài là bí mật (không chỉ khi có lá ẩn chạy). Ván không bài giữ như cũ. **(Claude: không có màn che thì người kia nhìn thấy hết; mỗi lần đổi lượt là Claude, khi làm)**
- **Đấu máy:** người luôn thấy góc nhìn của mình; máy chỉ được dữ liệu góc nhìn của máy (như gợi ý hiện tại).
- Nhật ký: ghi lá đã đánh cho cả hai bên (đánh bài là công khai), nhưng không ghi chi tiết bị ẩn (Trợ Quân ghi "đặt 1 quân ở c3" với đối thủ, ghi đủ loại với chủ; nước giả và nước trong sương không hiện với đối thủ).
- Xem lại sau ván: hiện mọi thứ thật.
- **Hiệu ứng ẩn kết thúc sớm** (Sương Mù và Lượt Ma như nhau): xét ở đầu lượt, nếu góc nhìn không còn nước mà luật thật còn thì hiệu ứng tan ngay. **(Claude, khi làm)**

## 5. Máy (bot)

- Máy dùng được **cả 12 lá** ở cả 3 mức. **(chủ dự án: làm cả 12 lá; máy dùng bài là Claude)**
- Máy chơi theo góc nhìn của nó: không biết bài trên tay người, không thấy quân trong sương hay vị trí thật của quân Lượt Ma.
- Thời gian nghĩ giữ như hiện tại. Để không nổ số nước cần xét, người làm được phép giới hạn nước bài máy xét (ví dụ Dời Ô chỉ xét vài ô đích tốt nhất, Trợ Quân chỉ vài ô, Lượt Ma chọn nước giả bằng luật đơn giản). **(Claude)**
- Mức Dễ dùng bài ít và ngẫu nhiên hơn; mức Khó cân nhắc bài trong tìm kiếm. Chi tiết để người làm.

## 6. Giao diện

- **Màn chọn bộ bài:** thêm một bước vào phần chuẩn bị (sau bộ ability), mỗi bên một lần ở chế độ hai người một máy. Lưới 12 lá, nút +/− mỗi lá, đếm "Đã chọn x/20", tối đa 3 mỗi loại; nút "Bộ mẫu". Chưa đủ 20 thì không xong được.
- **Trong ván** (dùng các khối AI 1 đã làm: tay bài, thanh năng lượng, bài đối thủ):
  - Tay bài tối đa 5 lá + ô hàng chờ đổi (số lá chờ, bấm vào để đổi).
  - Thanh năng lượng x/3, số lá còn trong bộ, số lá đã đánh x/10.
  - Đánh bài: bấm lá → các ô/quân nhắm được sáng lên → bấm mục tiêu (Lộ Diện: 2 quân; Dời Ô: ô thời tiết rồi ô đích; Trợ Quân: chọn loại rồi ô) → đánh. Bấm lại lá hoặc Esc để huỷ.
  - Lá không đánh được lúc này thì mờ, rê vào có lý do ("đang bị chiếu", "đã đánh 1 lá lượt này", "đã đánh đủ 10 lá"…).
  - Hiển thị: bóng giả Lượt Ma (chủ thấy mờ), vùng sương (chủ thấy lớp sương mỏng, đối thủ thấy sương dày), quân Trợ Quân đang chờ có nhãn số lượt (chỉ chủ thấy).
- **Hình lá:** cần AI 3 vẽ 12 lá (4 hình cũ chỉ dùng lại được nếu hợp: Đóng Băng cũ → Choáng). Trong lúc chờ dùng khung chữ.
- **VFX:** gửi yêu cầu cho AI 2 (đánh bài, rút bài, sương, bóng giả trượt về, quân Trợ Quân hiện hình).
- **Chữ:** đủ 5 ngôn ngữ như hiện tại.

## 7. Cách xây (đã chọn)

| Cách | Đánh đổi |
|---|---|
| **Làm cả 12 lá một lần (chủ dự án chọn)** | Đủ bộ ngay; lâu mới chơi thử được, phần góc nhìn riêng là phần khó nhất |
| Chia 2 đợt (9 lá thường trước, 3 lá ẩn sau) | Chơi thử sớm; bộ bài lúc đầu chỉ 9 loại |
| Như trên, đợt đầu máy chưa dùng bài | Nhanh hơn; đấu máy lệch, phải sửa bot sau |

- Mỗi lá là một mô-đun riêng trong `shared/src/weird/cards/`, như ability. Luật bài nằm trong `shared/` để web và sau này server cùng dùng.
- Ván lưu thành danh sách **hành động**: nước đi, đánh bài (lá + mục tiêu), đổi bài. Đi lại / tải lại / xem lại dựng lại từ danh sách này và hạt giống. Bản lưu cũ (không có bài) vẫn mở được như ván không bài. **(Claude)**
- Người làm tự lo: tên hàm, cấu trúc dữ liệu, thứ tự xử lý nội bộ miễn đúng các luật trên.

## 8. Việc để người làm tự quyết

- Bộ mẫu gồm những lá nào.
- Cách bot chấm điểm từng lá và giới hạn nhánh.
- Bố cục chi tiết của màn chọn bộ và hàng chờ đổi (theo phong cách AI 1 hiện có).
- Thứ tự hiển thị sự kiện và hoạt ảnh.
