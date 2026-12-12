# Thời tiết bàn cờ (Weird) — thiết kế

Ngày: 2026-12-11. Thay mục 5 của `2026-12-08-weirdchess-design.md` (Kỷ Băng Hà / Dung Nham / Cổng Không Gian cũ). Board skill **không** làm lần này.

## 1. Mục đích

Thêm một lớp bất ngờ chung cho cả hai bên: bàn cờ tự "đổi thời tiết" theo đợt, ép người chơi đọc bàn cờ, né ô nguy hiểm, và trả giá khi bấm vội (cờ nhanh). Thời tiết không thuộc về ai, công khai hoàn toàn.

**Mục tiêu**
- Mỗi ván Weird có đúng 1 thời tiết (bốc ngẫu nhiên trong 3), mỗi thời tiết có 2 kỹ năng tự phát động.
- Mọi ngẫu nhiên đi từ một hạt giống lưu trong trạng thái: đi lùi, lưu/tải, test và sau này máy chủ đều ra đúng một kết quả.
- Người chơi luôn thấy được: thời tiết của ván, đợt sắp đến sau bao nhiêu nước, ô nào đang có gì, quân nào đang cháy/choáng/suy yếu/đóng băng, bao nhiêu quân đã chết vì thời tiết.

**Không làm lần này:** board skill; Weird online; bot; giao diện pixel hoàn chỉnh và hiệu ứng động (giao AI 1, AI 2).

**Coi là thất bại nếu:** ván treo (không ai đi được mà không ai thắng/hoà/bỏ lượt); quân cờ ăn được Vua; đi lùi hoặc tải lại ra thời tiết khác; người chơi không hiểu vì sao quân mất; chế độ Cổ điển hoặc Weird không thời tiết bị đổi hành vi.

## 2. Cách đếm

- **Nước**: một bên đi một lần (kể cả bỏ lượt). Tổng số nước của ván = số nước đã đi từ đầu ván.
- **Lượt của quân X**: chỉ đếm các nước của phe sở hữu X.
- "Giữ 6 nước" = hiệu ứng mất sau 6 nước kể từ lúc phát động (mỗi bên 3 nước).

## 3. Lịch

- Đầu ván bốc 1 trong 3 thời tiết: **Kỷ Băng Hà**, **Dung Nham**, **Thảm Hoạ**. Hai bên thấy ngay.
- Đợt đầu bắt đầu sau ngẫu nhiên **14–21 nước** từ đầu ván. Từ **8–10 nước** (ngẫu nhiên mỗi đợt, đổi 2026-12-12) trước đó hiện cảnh báo "đợt thời tiết sau N nước".
- Đúng lúc còn **8–10 nước** (số đã bốc của đợt đó) tới đợt sau: bốc 1 trong 2 kỹ năng làm kỹ năng đầu và **chọn sẵn ô** cho nó (số ô tính lúc chọn). Khi đợt bắt đầu, kỹ năng đầu phát động trên các ô đó; kỹ năng còn lại được chọn ô ngay lúc ấy và phát động sau **1–4 nước** (đếm cả hai bên).
- Đợt kết thúc khi kỹ năng cuối cùng hết hạn. Đợt sau bắt đầu sau ngẫu nhiên **14–21 nước** tính từ lúc kết thúc; **từ nước thứ 60 trở đi là 10–16 nước** (đổi 2026-12-12). Lặp đến hết ván.
- Thời lượng (đổi 2026-12-12): Tường Băng 8, Băng Lạnh 10, Thảm Lửa 8, Sụp Đổ 6, Động Đất 5 nước; Đá Lửa tức thời (coi như hết hạn ngay lúc rơi, hiệu ứng trên quân vẫn chạy tiếp).
- **Cảnh báo theo ô** (chủ dự án duyệt 2026-12-12, đổi luật cũ "cảnh báo không lộ ô"): từ 8–10 nước trước khi phát động, các ô sắp dính hiện khung cảnh báo riêng theo kỹ năng (VFX của AI 2) kèm ký hiệu chữ, và bảng thời tiết ghi tên kỹ năng, số nước, các ô. Kỹ năng sắp tới và ô của nó là thông tin công khai của cả hai bên.
- Lúc phát động, ô chọn sẵn nào đang có Vua (bên nào cũng vậy) thì **bỏ ô đó, bốc ô khác** theo luật chọn ô (không phải ô Vua, không trùng ô khác trong lần này); kỹ năng vẫn phát động đủ số ô.

## 4. Luật chung

- **Chọn ô**: ngẫu nhiên trên cả 64 ô, **không bao giờ là ô Vua (của cả hai bên) đang đứng lúc chọn**. Trong cùng một lần phát động các ô không trùng nhau; hai kỹ năng khác nhau được trúng cùng ô.
- **Vua**: mọi hiệu ứng tác dụng lên Vua (choáng, suy yếu, cháy bỏng, Băng Lạnh…). Quân cờ **không bao giờ ăn được Vua**. Nhưng **hiệu ứng bàn cờ giết được Vua**: Vua bị thiêu hoặc rơi hố thì bên đó **thua ngay**.
- **Chiếu sai lượt**: nếu thời tiết làm Vua của bên vừa đi bị chiếu trong khi bên kia đang đến lượt, bên đang đi vẫn đi bình thường nhưng không được ăn Vua; bên bị chiếu phải thoát chiếu ở nước của mình. (Không còn luật lùi nửa lượt.)
- **Vua bị khống chế vẫn bị chiếu được**. Vua choáng mà bị chiếu thì phải cản hoặc ăn quân chiếu; không được thì chiếu hết.
- **Chết vì thời tiết không phải "bị ăn"**: Zombie không sống lại, Boom không nổ. **Shield đỡ được** (đổi 2026-12-12): quân cháy hết hoặc rơi hố mà còn Shield thì sống, Shield tiêu và lộ, bộ đếm cháy về 0 / hố ở ô đó được lấp, quân đứng yên ở lượt kế. Shield **không** đỡ khống chế/giảm tầm (choáng, suy yếu, băng).
- **Bỏ lượt**: bên đến lượt không có nước hợp lệ, **không bị chiếu**, và có ít nhất một quân đang bị choáng/đóng băng/suy yếu → tự bỏ lượt (không hoà). Ngoài trường hợp đó giữ luật cũ (hết nước mà không bị chiếu = hoà; bị chiếu = thua).
- **Giới hạn tầm cộng dồn theo kiểu lấy nhỏ nhất**: Băng Lạnh (2), Suy yếu (1), Fear… áp lên mọi nước đi của quân, kể cả nước đi bằng ability, và áp lên cả đường chiếu.
- **Lặp 3 lần**: khoá thế cờ tính cả ô thời tiết và trạng thái trên quân.

## 5. Trạng thái trên quân

| Trạng thái | Tác dụng | Đếm |
|---|---|---|
| Choáng | Không đi được (kể cả ability, nhập thành). Vẫn chiếu, vẫn bị ăn. | Số lượt của quân |
| Suy yếu | Mọi nước đi và đường chiếu tối đa 1 ô. Mã không đi được. Tốt không đi 2 ô. | Số lượt của quân |
| Đóng băng | Không đi, không chiếu, không bị ăn, miễn mọi hiệu ứng khác (kể cả ability). | Theo ô Tường Băng |
| Cháy bỏng | Bộ đếm. Đạt 5 thì quân bị thiêu ngay. | Xem Thảm Lửa |

**Nhịp đếm**: mọi hiệu ứng theo lượt của quân được xét **ngay trước lượt của phe sở hữu** (sau khi đối thủ đi xong). Ví dụ quân đứng trên ô động đất lúc phe nó sắp đi thì bị choáng ngay lượt đó.

## 6. Kỷ Băng Hà

**Tường Băng** — 3 ô, giữ 8 nước.
- Ô đóng băng là tường: không đi vào, đi qua, ăn qua; đường chiếu bị chặn. Mã và ability nhảy (Jump) nhảy qua được nhưng không đáp xuống ô đó. Nhập thành không đi qua tường được.
- Quân đứng sẵn trên ô bị đóng băng (xem bảng mục 5). Không quân nào bị đẩy vào ô tường.
- Số ô theo tổng số nước lúc phát động: <40 → 3; ≥40 → 4; ≥90 → 5; ≥140 → 6.

**Băng Lạnh** — 3 ô, giữ 10 nước, cùng mốc tăng như Tường Băng.
- Quân đang đứng trên ô Băng Lạnh đi và chiếu tối đa 2 ô. Rời ô thì bình thường.

## 7. Dung Nham

**Thảm Lửa** — 3 ô, giữ 8 nước.
- Trước mỗi lượt của phe sở hữu: quân đứng trên thảm lửa +1 cháy bỏng; quân không đứng trên thảm mà còn cháy bỏng −1 (kể cả khi thảm đã hết).
- Cháy bỏng đạt 5 (đứng quá 4 lượt) → bị thiêu. Vua bị thiêu → thua.
- Ăn một quân đang có N ≥ 1 cháy bỏng → quân ăn nhận thêm max(N − 2, 1). Nếu vì thế đạt 5 thì quân ăn bị thiêu ngay (nước đi vẫn hợp lệ).
- Bộ đếm **quân chết vì cháy** (cả hai bên, mọi nguồn cháy): cứ 2 quân → đợt sau thêm 1 ô thảm, tối đa +3.

**Đá Lửa** — 2 tảng, tức thời.
- Rơi vào 2 ô ngẫu nhiên. Ô trống thì không có gì.
- Quân trúng: choáng 2 lượt của nó, nhận ngay 2 cháy bỏng.
- Số tảng tăng theo cùng bộ đếm quân chết vì cháy: +1 mỗi 2 quân, tối đa +3.

## 8. Thảm Hoạ

**Động Đất** — 2 ô, giữ 5 nước.
- Trước mỗi lượt của phe sở hữu, quân đứng trên ô rung bị choáng lượt này, rồi suy yếu ở lượt kế tiếp của nó. Trúng lại thì làm mới, không cộng dồn.
- Số ô theo tổng số nước lúc phát động: <40 → 2; ≥40 → 3; ≥70 → 4; ≥100 → 5.

**Sụp Đổ** — 2 hố, lấp sau 6 nước.
- Quân đứng trên ô lúc sụp bị rơi và mất.
- Hố không phải tường: đi qua được, đường chiếu xuyên qua.
- Quân kết thúc nước đi trên hố thì rơi và mất; nước đi vẫn hợp lệ. Vua đi vào hố → thua. Ability đẩy quân vào hố cũng làm quân rơi.
- Bộ đếm **quân rơi hố** (cả hai bên): cứ 2 quân → lần sụp sau thêm 1 hố, tối đa 4 hố một lần sụp.

## 9. Cách làm (đã chọn)

| Cách | Đánh đổi |
|---|---|
| **Thời tiết nằm trong bộ luật, ngẫu nhiên từ hạt giống trong trạng thái (đã chọn)** | Sửa lõi nhiều hơn; đổi lại đi lùi/tải lại/test/máy chủ đều khớp |
| Giao diện tự bốc rồi đưa vào bộ luật | Nhanh hơn chút; đi lùi ra kết quả khác, không xem lại được, online phải làm lại |

- Mô-đun mới `shared/src/weird/weather/`, mỗi kỹ năng một file, cắm vào lõi qua điểm móc (khi phát động, trước lượt của một phe, giới hạn tầm/chặn ô, sau nước đi).
- `WeirdState` thêm phần thời tiết: loại, hạt giống/trạng thái bộ sinh số, lịch, các ô đang hoạt động, bộ đếm quân chết; `Piece` thêm cháy bỏng, choáng, suy yếu.
- Ván Weird không thời tiết (thế cờ từ FEN, test cũ) chạy y như hiện tại; test đối chiếu `chess.js` vẫn qua.
- Nhật ký sự kiện ghi: cảnh báo đợt, kỹ năng phát động (ô nào), quân bị choáng/đóng băng/thiêu/rơi, chuyển cháy bỏng khi ăn, Vua thua vì thời tiết, bỏ lượt.
- Lưu ván ở máy: định dạng mới thêm hạt giống; bản lưu v2 cũ vẫn mở được và chơi tiếp không thời tiết.
- Hạt giống là bí mật với người chơi khi lên online (lộ ra là đoán trước được ô). Lần này chơi chung máy nên chấp nhận; hàm góc nhìn sau này phải bỏ nó đi.

## 10. Giao diện (tối thiểu, dùng thành phần có sẵn của AI 1)

- Bảng thời tiết: tên thời tiết, cảnh báo "đợt sau N nước", kỹ năng đang chạy và số nước còn lại.
- Tô ô theo loại (tường băng, băng lạnh, thảm lửa, ô rung, hố), có ký hiệu chữ để không chỉ dựa vào màu.
- Trên quân: số cháy bỏng, dấu choáng / suy yếu / đóng băng.
- Bộ đếm quân chết vì thời tiết, tách theo bên và theo nguồn (cháy / rơi hố).
- Màn kết thúc ghi rõ "Vua bị thiêu" / "Vua rơi xuống hố".
- Ô hố vẫn hiện là ô đi được như mọi ô khác, không hỏi lại khi bấm vào: hố đã tô sẵn trên bàn, và mục đích là phạt bấm nhầm.
- Ghi yêu cầu cho AI 1 (làm đẹp), AI 2 (hiệu ứng 6 kỹ năng + trạng thái), AI 3 (icon 3 thời tiết, 6 kỹ năng, 4 trạng thái).

## 11. Quyết định của người viết (sau khi soát)

Những điểm dưới đây người viết tự chốt; chủ dự án sửa được.

1. **Một nước = một lần đổi bên đến lượt.** Nước thêm của Xe (Force Castle) nằm trong cùng nước với nước nhập thành. Bỏ lượt (Zombie hoặc bỏ lượt vì thời tiết) tính là một nước. Struggle Round trao lượt cho đối thủ nên cũng tính là một nước. Nhịp "trước lượt của phe sở hữu" chạy mỗi khi lượt chuyển sang phe đó.
2. **Struggle Round giữ nguyên.** Nó là ability, không liên quan luật lùi nửa lượt đã bỏ. Nước ăn Vua không bao giờ nằm trong danh sách nước đi, cả theo luật thật lẫn theo góc nhìn. Thế "Vua bên vừa đi bị chiếu" là hợp lệ khi do thời tiết.
3. **Bật thời tiết bằng hạt giống.** `newWeirdGame` nhận thêm tuỳ chọn hạt giống; không có thì không có thời tiết, nên test cũ và FEN giữ nguyên. Giao diện tạo hạt giống một lần cho mỗi ván mới. `replayWeird` nhận hạt giống. Bản lưu mới là v3 gồm hai bộ đồ, hạt giống và các nước. Loại thời tiết suy ra từ hạt giống.
4. **Chết vì thời tiết không làm lộ ability.** Quân đóng băng miễn cả Boom, Fear, Break và bị đẩy. Giới hạn tầm của Fear cộng với Băng Lạnh và Suy yếu theo kiểu lấy nhỏ nhất. Chuyển cháy bỏng chỉ xảy ra khi quân trực tiếp ăn, kể cả khi ăn bằng ability. Quân bị Boom nổ chết thì không chuyển.
5. **Tầm "tối đa 2 ô" và "1 ô" tính theo khoảng cách vua.** Đó là số ô lớn hơn trong hai chiều ngang và dọc. Vì thế Băng Lạnh không chặn Mã (khoảng cách 2), Jump vẫn hợp lệ nếu không quá 2 ô, Tốt vẫn đi được 2 ô. Suy yếu thì chặn Mã, đúng như mục 5.
6. **Phần thưởng số ô** bằng nửa bộ đếm (làm tròn xuống), đọc lại mỗi lần phát động, kể cả Đá Lửa trong cùng đợt, rồi áp mức trần. Suy yếu kéo dài 1 lượt của quân. Trúng lại thì lấy giá trị lớn hơn, không cộng dồn.
7. **Choáng N** nghĩa là quân không đi được trong N lượt tiếp theo của phe nó, tính từ lượt bắt đầu sau lúc bị trúng. Bộ đếm giảm 1 sau mỗi lượt của phe nó, kể cả lượt bỏ.
8. **Vua tự thua khi ăn.** Vua ăn quân đang cháy mà cháy bỏng đạt 5 thì thua ngay. Nhịp đếm chỉ chạy cho một bên mỗi lần, nên hai Vua không bao giờ cùng chết.
9. **Lặp 3 lần và luật 50 nước.** Khoá thế cờ gồm bàn cờ, trạng thái trên quân, và các ô đang hoạt động kèm số nước còn lại. Khoá không gồm lịch đợt. Quân chết vì thời tiết đặt lại bộ đếm 50 nước như một nước ăn. Bỏ lượt làm bộ đếm tăng như nước thường.
10. **Kết quả ván có thêm lý do** "Vua bị thiêu" và "Vua rơi hố" (bên đó thua). Hàm góc nhìn bỏ hạt giống ngay từ lần này.

## 12. Để người làm tự quyết

Tên hàm, cấu trúc dữ liệu, thuật toán sinh số (miễn tất định từ hạt giống), thứ tự xử lý nội bộ miễn đúng mục 4–8.

## Thay đổi 2026-12-12 (chủ dự án duyệt)

- Cảnh báo/chọn ô trước 8–10 nước (bốc ngẫu nhiên mỗi đợt, lưu ở `weather.warn`).
- Sau 60 nước, khoảng giữa hai đợt là 10–16 nước.
- Thời lượng: Tường Băng 8, Băng Lạnh 10, Thảm Lửa 8, Sụp Đổ 6, Động Đất 5.
- Shield đỡ chết vì thời tiết (cháy, rơi hố), không đỡ khống chế/giảm tầm.
- Một quân mang được nhiều hiệu ứng khác nhau cùng lúc (ví dụ cháy + choáng + băng); cùng một hiệu ứng thì không cộng dồn (lấy giá trị lớn hơn / làm mới; riêng bộ đếm cháy vẫn tăng theo lượt như luật gốc).
- Bỏ nước khi mọi quân còn lại đều đang đứng yên (Shield, Zombie chờ) được phép ở mọi ván.
