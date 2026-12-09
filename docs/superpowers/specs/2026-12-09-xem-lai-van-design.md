# Thiết kế: Xem lại ván đấu, giải thích nước đi, thanh đánh giá

Ngày: 2026-12-09. Áp dụng cho **cờ vua thường**. Chế độ Weird có bot và cách đánh giá riêng, làm sau.

## Mục đích

Sau mỗi ván, người chơi mở màn **Xem lại ván đấu** để hiểu mình đi tốt hay dở ở đâu, giống kiểu chess.com (bạn đưa ảnh làm mẫu):

- độ chính xác của mỗi bên;
- bảng đếm từng loại nước của hai bên;
- nút **Xem lại** để đi qua từng nước, mỗi nước có nhận xét bằng câu chữ;
- công tắc bật/tắt thanh đánh giá và phần phân tích.

## Đã quyết định cùng bạn

- **Giải thích nước đi:** mẫu câu tự suy từ thế cờ và kết quả của máy (hướng A), không dùng AI viết lời bình.
- **Nơi phân tích:** Stockfish chạy ngay trong trình duyệt (hướng 1).

## Các cách đã cân nhắc

1. **Mở rộng phần đang có, phân tích trong trình duyệt (chọn).** Miễn phí, không tốn máy chủ, dùng lại `useAnalysis` và Stockfish đang chạy. Đổi lại, một ván khoảng 40 nước mất chừng 20–40 giây; máy yếu chậm hơn.
2. **Máy chủ Render phân tích rồi lưu vào Supabase.** Xem lại lần sau có ngay, nhưng gói Render miễn phí quá yếu; vài người cùng xem là nghẽn. Có thể thêm sau, chỉ để lưu kết quả ván online.
3. **Kho phân tích của Lichess.** Chỉ có thế cờ phổ biến; qua khai cuộc là hết dữ liệu, vẫn phải quay về cách 1.

## Đang có (nền để mở rộng)

- `web/src/bot/engine.ts`: `analyse(moves, depth)` trả điểm và một nước tốt nhất.
- `web/src/analysis/useAnalysis.ts`: phân tích lần lượt mọi thế trong ván (độ sâu 12), lưu tạm theo chuỗi nước; `judgeMove` xếp 6 loại theo phần xác suất thắng bị mất.
- `web/src/analysis/Review.tsx`: xem lại từng nước, thanh đánh giá, mũi tên nước của máy, biểu đồ lợi thế, độ chính xác.
- Xem lại đang mở được sau ván với máy và trong Lịch sử ván online. Ván 2 người chung máy chưa có.

## Hành vi

### Màn tóm tắt (mở đầu khi bấm "Phân tích ván")

```
 Xem lại ván đấu              Trắng   Đen
 Khai cuộc: Italian Game (C50)
 Độ chính xác                 66.3    70.5
 !!  Thiên tài                  0       0
 !   Tuyệt                      1       2
 Sách  Theo sách                4       4
 ★   Tốt nhất                  16      25
 ...   (Xuất sắc, Tốt, Thiếu chính xác, Sai lầm, Bỏ lỡ, Sai lầm nghiêm trọng)
 [ Đang phân tích 23/41 ▓▓▓▓░░░ ]   hoặc   [ Xem lại ]
```

- Số đếm và độ chính xác điền dần khi máy phân tích xong từng nước.
- Bấm vào một ô đếm (ví dụ "Sai lầm" của Trắng) thì nhảy tới nước đầu tiên thuộc loại đó.
- Nút **Xem lại** bấm được ngay, không cần chờ phân tích xong.

### Màn xem lại từng nước

Giữ phần đang có: bàn cờ, thanh đánh giá, nút tiến/lùi, biểu đồ. Thêm:

- **Thẻ nhận xét** cho nước đang xem: ký hiệu và tên loại nước, rồi 1–2 câu giải thích (mục Câu giải thích).
- **Dấu loại nước trên ô đích** của nước vừa đi (ví dụ `??` đỏ, `!` xanh).
- **Nước tốt hơn** (chỉ khi nước vừa đi không phải nước tốt nhất): mũi tên xanh vẽ trên bàn **sau nước đi**, chỉ nước lẽ ra nên đi (lấy từ thế trước nước đi), kèm dòng "Tốt hơn: Nf3 (+0.9)". Bỏ mũi tên "nước tiếp theo của máy" đang có. Lý do: một mũi tên thì dễ hiểu, và mũi tên này trả lời đúng câu "lẽ ra nên đi gì".
- Nút **"Xem đường đi"** (cũng chỉ hiện khi nước vừa đi chưa tốt nhất): đưa bàn về thế trước nước đi, rồi chạy đường đi tốt nhất của máy ở thế đó, 3–5 nửa nước, mỗi nửa nước cách nhau khoảng 0,6 giây. Bấm lại, hoặc chuyển sang nước khác, thì trả về đúng thế đang xem.
- **Danh sách nước** có dấu màu theo loại nước; bấm vào nước nào thì nhảy tới nước đó.
- Phím mũi tên trái/phải để lùi/tiến.

### Thanh đánh giá và công tắc

- Có công tắc **"Hiện đánh giá"** khi đấu với máy (đã có) và thêm vào ván 2 người chung máy. Bật lên thì có thanh đánh giá và nhận xét nước vừa đi. Lựa chọn bật/tắt được nhớ lại sau khi tải trang.
- **Không bao giờ** có thanh đánh giá hay phân tích trong lúc đang đấu online (chống gian lận). Ván online chỉ được phân tích sau khi kết thúc, qua Lịch sử.
- Thanh đánh giá hiện điểm (`+1.2`, `M3`), đổi chiều theo hướng bàn cờ, chuyển động mượt.

### Nơi mở được xem lại

- Ván với máy: nút "Phân tích ván" khi ván kết thúc (đã có).
- Ván 2 người chung máy: nút "Phân tích ván" khi ván kết thúc. Trong lúc chơi thì dùng công tắc "Hiện đánh giá".
- Ván online: trong Lịch sử (đã có).

## 10 loại nước

Xác suất thắng và phần bị mất (`drop`, theo điểm phần trăm, phía người đi) tính như hiện tại (`winChance`, `judgeMove`). Thứ tự xét từ trên xuống; trúng điều kiện nào trước thì nhận loại đó.

| Loại | Ký hiệu | Điều kiện |
|---|---|---|
| Theo sách | Sách | Thế cờ sau nước đi có trong sách khai cuộc **và** mọi nước trước đó cũng theo sách. |
| Thiên tài | `!!` | Là nước tốt nhất hoặc `drop < 2`, **là một nước hy sinh** (mục bên dưới), sau nước đi người đi không đang thua (xác suất thắng ≥ 50%), và trước nước đi chưa thắng chắc (< 90%). |
| Tuyệt | `!` | Là nước tốt nhất, và nước tốt thứ hai kém hơn ≥ 10 điểm phần trăm (nước duy nhất giữ được thế), và trước nước đi người đi không đang thắng chắc (< 90%) hay thua chắc (> 10%). |
| Tốt nhất | ★ | Trùng nước tốt nhất của máy. |
| Xuất sắc | | `drop < 2` |
| Tốt | | `drop < 5` |
| Thiếu chính xác | `?!` | `drop < 10` |
| Bỏ lỡ | ✗ | `drop ≥ 10`, nước tốt nhất **thắng được quân (≥ 3 điểm) hoặc chiếu hết**, và nước đã đi **không tự làm mất quân**. Tức là mất cơ hội chứ không phải tự hại mình. Thay cho Sai lầm / Sai lầm nghiêm trọng. |
| Sai lầm | `?` | `drop < 20` |
| Sai lầm nghiêm trọng | `??` | `drop ≥ 20` |

**Nước hy sinh:** sau nước đi, có một quân của người đi (giá trị ≥ 3) **mới bị treo vì chính nước này**, nghĩa là trước nước đi quân đó không bị treo. Đó là quân vừa đi, hoặc quân bị lộ ra do quân khác rời chỗ. "Bị treo" là đối thủ ăn được mà đổi quân thiệt cho người đi ít nhất 2 điểm, tính bằng đổi quân tĩnh trên ô đó (SEE). Quân đã bị treo từ trước thì không tính. Nước phong cấp và nước ăn quân giá trị lớn hơn cũng không tính. Nước chiếu vẫn được tính (người làm tự quyết). Giá trị quân: Tốt 1, Mã 3, Tượng 3, Xe 5, Hậu 9.

**Độ chính xác:** giữ công thức hiện tại, tính trên mọi nước của mỗi bên, kể cả nước theo sách.

## Câu giải thích

Mỗi nước có tối đa 2 câu: một câu chính và một câu "Tốt hơn" khi nước đó không phải tốt nhất. Câu chỉ được nói điều **đã kiểm chứng** bằng thế cờ và đường đi của máy. Không đoán ý đồ. Không chắc thì dùng câu dự phòng.

Dữ liệu dùng: thế trước và sau nước đi, 2 đường đi tốt nhất của máy ở thế trước (cho nước tốt nhất và nước tốt thứ hai), đường đi tốt nhất ở thế sau (đối thủ sẽ đáp thế nào). Mỗi đường lấy tối đa 6 nửa nước.

Câu không được mâu thuẫn với loại nước. Các mẫu chê (4, 8 và câu dự phòng "xấu đi") chỉ dùng cho nước từ **Thiếu chính xác trở xuống** (gồm cả Bỏ lỡ). Nước Tốt nhất, Xuất sắc hay Tốt mà theo đường đi vẫn mất quân thì bỏ qua các mẫu đó, xuống mẫu khen tiếp theo hoặc câu dự phòng "Giữ thế cờ tốt."

Thứ tự xét, câu chính lấy mẫu đầu tiên khớp (và hợp với loại nước):

1. **Chiếu hết:** "Chiếu hết!"
2. **Có đường chiếu hết:** "Tìm ra đòn chiếu hết trong N nước." (Tốt nhất hoặc Tuyệt, điểm `mate` > 0)
3. **Bỏ lỡ chiếu hết:** "Bỏ lỡ đòn chiếu hết trong N nước."
4. **Để đối thủ chiếu hết:** "Cho đối thủ cơ hội chiếu hết trong N nước."
5. **Theo sách:** "Nước theo sách khai cuộc: {tên}." Tên lấy từ sách, giữ tiếng Anh.
6. **Hy sinh (Thiên tài):** "Hy sinh {quân} để giành thế mạnh."
7. **Nước duy nhất (Tuyệt):** "Nước duy nhất giữ được thế {cân bằng / ưu thế}."
8. **Để mất quân:** chạy đường đáp của đối thủ ở thế sau, tối đa 6 nửa nước, rồi so chênh lệch quân. Thiệt ≥ 2 điểm thì nói "Để mất {quân lớn nhất bị mất}." Nếu quân đó đang đứng không ai bảo vệ ngay sau nước đi: "{Quân} ở {ô} không được bảo vệ."
9. **Ăn quân có lời:** nước ăn quân, theo đường của máy giữ lời ≥ 2: "Ăn được {quân}, không mất gì."
10. **Bỏ lỡ ăn quân:** đường nước tốt nhất thắng ≥ 3 điểm mà nước đã đi thì không: "Bỏ lỡ cơ hội ăn {quân}."
11. **Đổi quân:** nước ăn quân và chênh lệch quân sau đường đi bằng 0: "Đổi quân ngang giá."
12. **Dự phòng:** theo loại nước, ví dụ "Thế cờ xấu đi: +1.2 → −0.8." hoặc "Giữ thế cờ tốt."

Câu "Tốt hơn": "Tốt hơn: {SAN} ({điểm})". Có thể thêm lý do lấy từ mẫu 2, 9 hoặc 10 áp vào đường tốt nhất, ví dụ "Tốt hơn: Nxe5, ăn được Mã."

Tên quân tiếng Việt: Tốt, Mã, Tượng, Xe, Hậu, Vua.

## Phần kỹ thuật

- **Máy cờ:** `analyse` thêm tuỳ chọn MultiPV 2. Đọc `multipv`, `score`, `pv` trong dòng `info`, trả về tối đa 2 đường `{ score, moves[] }`; `best` vẫn là nước đầu của đường 1. Lần lượt các lệnh như hiện tại. Độ sâu giữ 12.
- **Phân tích:** `useAnalysis` giữ các đường đi trong kết quả lưu tạm. Thêm tiến độ (đã xong bao nhiêu thế). Khi xem lại, phân tích **từ đầu ván đến cuối**, để bảng đếm điền theo thứ tự. Khi chơi với công tắc bật, vẫn ưu tiên thế mới nhất như hiện tại.
- **Xếp loại và câu giải thích:** hàm thuần trong `web/src/analysis/` (ví dụ `classify.ts`, `explain.ts`), nhận dữ liệu thế cờ và đường đi, không gọi máy. Dùng chess.js để chạy đường đi, đếm quân, tìm quân không được bảo vệ và tính SEE.
- **Sách khai cuộc:** dữ liệu `lichess-org/chess-openings` (giấy phép CC0). Một script dựng sẵn file `web/public/openings.json` (vị trí EPD → mã ECO và tên), kèm ghi công nguồn. File chỉ tải khi mở xem lại hoặc bật đánh giá. Tải hỏng thì bỏ qua loại "Theo sách", không chặn phần còn lại.
- **Giao diện:** CSS tạm trong `analysis.css`. Ký hiệu loại nước dùng chữ và màu, chưa có icon. Bàn giao danh sách màn hình, thành phần và 10 màu loại nước cho AI 1 vẽ lại theo phong cách pixel Antique Gold. Không chép hình hay icon của chess.com.
- **Kiểm thử:** test cho đọc dòng MultiPV, cho từng điều kiện xếp loại, cho từng mẫu câu (thế cờ dựng sẵn và kết quả máy giả), cho tra sách khai cuộc, và test giao diện cho màn tóm tắt, bấm ô đếm và "Xem đường đi".

## Mục tiêu / Ngoài phạm vi / Tuyệt đối tránh

**Mục tiêu:** người chơi xem xong hiểu được 2–3 chỗ quyết định ván đấu và biết nước nào tốt hơn.

**Ngoài phạm vi lần này:**
- phân tích chế độ Weird;
- phân tích trên máy chủ và lưu kết quả;
- lời bình bằng AI;
- ước lượng Elo theo ván;
- "khoảnh khắc then chốt" hay giọng huấn luyện viên;
- âm thanh;
- dịch tên khai cuộc sang tiếng Việt;
- lưu kết quả phân tích qua lần tải trang.

**Tuyệt đối tránh:**
- câu giải thích nói sai về thế cờ (thà dùng câu dự phòng);
- bất kỳ phân tích nào trong ván online đang diễn ra;
- dùng hình hay icon của chess.com.

## Để người làm tự quyết

Cách chia thành phần giao diện, cách dựng script sách khai cuộc, các ngưỡng nhỏ trong mẫu câu khi chơi thử thấy chưa hợp (ghi lại nếu đổi), cách tối ưu tốc độ chạy đường đi.
