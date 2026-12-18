# QA sau bàn giao: nhập thành, Lỗ Sâu và đọc lại ván cũ

**18/12/2026 · Bản đã chạy:** [`qa/dot-weird-rules-c12-c13@7033b55`](https://github.com/3danhvu-art/co-vua-online/tree/7033b55d910241110c26567e7fc1e34aa8a5b473). Đây là bản bàn giao đã công bố, **không** phải build mới của AI dev hoặc bản production. [Spec chốt ngày 18/12](https://claude.ai/artifact/889LmdyGJd7SNMf8FhuUqa) là chuẩn; [hồ sơ bàn giao](https://github.com/3danhvu-art/co-vua-online/blob/7033b55d910241110c26567e7fc1e34aa8a5b473/docs/qa/weird-skills/RUNTIME-HANDOFF.md) ghi phần đã/chưa thay đổi.

## Kết luận để dev hành động

- **C11/C12 và C13:** không gặp sai kỳ vọng trong **5.000 + 5.000** ván từ thế thử định hướng, theo luật native. Không dùng Stockfish làm trọng tài. Chỉ xác nhận các trường hợp nêu dưới.
- **Ưu tiên trước khi phát hành:** Dịch Bệnh sau nước phụ Force Castle hoặc thẻ Fog có thể khiến ván bị xử hòa sai dù quân vừa chết (C8). Hai tương tác Lỗ Sâu cũng **chưa khớp spec** trên bản bàn giao: nhiều quân chạm cổng cùng lúc có thể làm kẹt/xử hòa sai; Force Castle không xử ô cổng của Xe ở bước đầu. Các lỗi này khác với C12 về Khiên và C13 về hòa thiếu quân. Không có lý do yêu cầu chốt lại luật cũ.
- **Rủi ro tương thích riêng:** 3 bản lưu giả lập có Kỷ Băng Hà từ `3ee0e95` đều phát lại được trên build cũ nhưng không mở được trên cả `e66b78f` và `7033b55`. Không phải lỗi mới do bản sửa C12/C13; không phải bằng chứng mất dữ liệu người dùng. Ưu tiên khóa hồi quy/kiểm đường đọc ván cũ trước triển khai.
- Không sửa engine, không mở PR, không merge hoặc deploy; chưa xác nhận toàn bộ kỹ năng/thẻ/thời tiết/bot hay tỉ lệ cân bằng PvP.

## Self-play: 10.000 ván có seed

| Phần | Ván | Hành động được engine nhận | Đổi bên đi | Engine đã kết thúc | Chạm trần 160 hành động |
| --- | ---: | ---: | ---: | ---: | ---: |
| C12: Xe có/không Khiên | 5.000 | 559.224 | 556.224 | 2.768 | 2.232 |
| C13: có/không cổng, cùng thế | 5.000 | 16.522 | 16.522 | 5.000 | 0 |
| Tổng | 10.000 | 575.746 | 572.746 | 7.768 | 2.232 |

- **C12:** 1.000 lần thử bị chặn đúng; 1.000 lần cho phép chiếu hết thật; 3.000 lần đi hợp lệ mà ván còn tiếp diễn. Kết quả cuối: 1.118 chiếu hết, 1.330 hòa thiếu quân, 194 hòa 50 nước, 80 hết nước đi không bị chiếu, 46 lặp ba lần. Force Castle có lượt phụ nên số hành động khác số lần đổi bên.
- **C13:** ngay sau nước chỉ định, cả 2.000 ca ít quân có cổng còn chơi, 2.000 đối chứng không có cổng hòa thiếu quân; 1.000 ca sát ngưỡng 50 nước vẫn hòa đúng vì lý do đó. Trong **11.498 trạng thái sau nước đi còn cổng mở**, không có kết luận hòa thiếu quân. Có 96 lần dịch chuyển. Kết quả cuối 3.996 hòa thiếu quân, 1.002 hòa 50 nước, 2 hết nước đi không bị chiếu.
- Cả hai lô: không crash/không kẹt ngoài dự kiến, không có nước trong danh sách hợp lệ bị API từ chối ở bước tự đấu. **5.000 cặp đảo màu** khớp từng chuỗi nước chuẩn hóa và lý do dừng. Chạy lại 21 ID cách nhau 499 trong tiến trình mới: **21/21** bản ghi giống hệt.
- **Diễn giải:** 1.250 seed gốc/phần × 2 màu × 2 điều kiện. Không phải 10.000 khai cuộc độc lập hay ván của người chơi. Epoch này cố tình đưa luật vào thế dễ phân biệt: 1.000 ca C12 và 3.000 ca C13 kết thúc trong ≤2 hành động. Có tương ứng 3.958 và 1.898 chuỗi nước phân biệt trước chuẩn hóa màu. Ván chạm trần không tính hòa hoặc kẹt; không dùng các phân bố trên đo sức mạnh kỹ năng.

## Bốn phát hiện và đối chứng

### 1. C8: quân chết vì Dịch Bệnh nhưng engine vẫn xử hòa 50 nước

- Seed 7; FEN `7k/6pp/8/8/3N4/8/P7/4K2R w K - 98 50`; Xe h1 có Force Castle; Mã d4 có 96 độc, ô d4 có Ăn Mòn còn 2 nhịp, ply Dịch Bệnh 0. Phe đi có lá Fog. **e1–g1 qua Force Castle → f1–f2**. Đảo màu thì **e8–g8 → f8–f7** cũng tái hiện.
- **Mong đợi:** có sự kiện Mã chết thật, bộ đếm 50 nước (halfmove) lập tức về 0; tiếp tục chơi. **Thực tế:** engine xác nhận mất quân nhưng bộ đếm 98→99→100, rồi trả hòa `fifty`. **Bỏ nước phụ** thay vì dời Xe cũng mất quân nhưng giữ 99, không về 0; **đánh Fog tốn lượt** khi bắt đầu ở 99 cũng làm chết quân mà bị xử hòa. Trường hợp bắt đầu Force Castle ở 99 đã xử hòa ngay bước đầu và không nhận bước phụ; tách riêng, không đếm là trường hợp vừa chết.
- **Đối chứng:** cùng ô và cùng 96 độc, nhập thành thường hoặc đi Vua e1–d1 làm Mã chết và đồng hồ về 0. 95 độc chưa chết thì không đòi về 0. Bảng [40 ca với cả hai màu, mốc 98/99, có/không có chết](disease-clock.json) ghi nước hợp lệ, sự kiện, trạng thái thật và đồng hồ. Chạy nguyên [72 ca định hướng trên hai commit](prior-comparison.json): kết quả từng dòng giống giữa `e66b78f` và `7033b55`, nên không quy lỗi cho thay đổi C12/C13.

### 2. Hai quân vào cổng cùng lúc: kẹt, hoặc hòa sớm nếu sắp đủ 50 nước

- Seed 7, FEN `1n1n3k/p1pp4/8/8/8/8/P7/N3K2N w - - 99 50`. Cổng sắp mở (ply 5), hai cặp `h1↔c8` và `a1↔a8`. Đi **Vua e1–f1**. Chạy cả hai thứ tự khai báo cặp.
- **Mong đợi:** xét ô nguồn theo thứ tự a1→h8; Mã a1 dùng b7; Mã h1 không còn ô đáp nên mất. Có quân chết thật, đồng hồ về 0; đến lượt Đen, không hòa.
- **Thực tế:** hai Mã ở nguyên; engine ghi `hold`, bộ đếm lên 100 và `weirdStatus` trả hòa `fifty`. Nếu bắt đầu từ 98, trả trạng thái “chưa kết thúc” nhưng **c7–c6** không thể đánh tiếp. Hai thứ tự cặp cùng sai.
- **Đối chứng:** khi chỉ có cổng a1, Mã đến b7; khi chỉ có cổng h1 bị chặn hết ô đáp, Mã mất và đồng hồ về 0; không cổng thì đồng hồ tăng thông thường. Với 2 ô đáp trống và không chết, có thể hòa 50 hợp lệ; không cộng riêng ca này vào lỗi hòa sớm. Đây là biểu hiện của nhánh xử nhiều quân chưa triển khai, không phải lỗi C13.

### 3. Force Castle đưa Xe tới cổng: thiếu xử lý ở bước đầu

- Seed 7; FEN `7k/6pp/8/8/8/8/P7/4K2R w K - 0 1`; Xe h1 có Force Castle, không có Khiên. Cổng **f1↔a5**, còn 9 lượt; chơi **e1–g1 qua forceCastle**, rồi thử bỏ nước phụ.
- **Mong đợi:** giải quyết tương tác ngay ở bước đầu theo quy tắc Force Castle/cổng; trong thế này e1 trống và g1 có Vua, Xe phải dời ngang về e1 và giữ quyền đi phụ. **Thực tế:** Xe vẫn ở f1, quyền đi phụ gắn f1; bỏ lượt phụ cũng không dịch chuyển Xe. Nhập thành thường cùng thế thì engine thực sự chuyển Xe từ f1 sang a4 theo seed.
- Không suy rộng sang mọi cánh/vị trí từ fixture này. Trước merge nên giữ thêm đối chứng hai ô trống, cả hai ô bận, có/không nước phụ và cả hai màu.

### 4. Ván Kỷ Băng Hà lưu theo luật cũ không phát lại được

| Seed | Hành động đầu không phát lại được | Nội dung lỗi |
| ---: | ---: | --- |
| 7 | 19 | f4→f5 |
| 8 | 23 | a4→a5 |
| 9 | 29 | a3→a4 |

- [Ba payload v3, nước đi, seed và hash bản cũ](ice-save-cases.json): ván **tự tạo để kiểm thử**, Balanced, không deck, không trường `cardRules`. Dùng `replayWeird` với loadout, danh sách moves và seed trong payload. Build cũ [`3ee0e95`](https://github.com/3danhvu-art/co-vua-online/commit/3ee0e95) đọc được đầy đủ; hai build QA [`e66b78f`](https://github.com/3danhvu-art/co-vua-online/commit/e66b78f0d23d53f467aae757c75359d6de4a8f9e) và `7033b55` đều trả lỗi ở nước trên. Seed 7: lịch dự báo đổi từ `chill` sang `snow` ngay sau ply 4 cho cùng ô/mốc 14, trước khi phát lại hỏng với `Hành động sai: {"from":"f4","to":"f5"}`.
- **Đối chứng:** 3 đoạn v2 không thời tiết có cùng hash bàn/bộ đếm/thời tiết trên cũ và mới. Kiểm riêng luồng mở ván trong React bằng **jsdom**: 3/3 v3 về màn hình thiết lập với thông báo quy lỗi cho luật thẻ dù không có bộ bài; 3/3 v2 vào được bàn. Dữ liệu lưu không bị đổi hay xóa ở các lần thử. Chưa chạy Chromium/production; 3 fixture này chủ ý tìm nước phân kỳ, **không** đo tỷ lệ ván người chơi bị ảnh hưởng. Đây là rủi ro tương thích khi cập nhật, không kết luận đặc tả C1–C13 hỏng.
- Khi có build dev, so cùng golden: ván cũ đi đến đúng trạng thái cuối ở mỗi nước, không chỉ “mở không báo lỗi”; nếu không hỗ trợ lịch cũ, UI phải báo đúng nguyên nhân và không phá bản lưu.

**Đối chứng C8 độc lập:** dùng Dời Ô chuyển Tường Băng/Băng Lạnh lên Xe đang Cấp Tốc 1 hoặc 2, hai màu, đồng hồ bắt đầu 98/99. 16/16 ca khớp: nếu chết lạnh, đồng hồ về 0; nếu chỉ tăng 1→2, đồng hồ tăng bình thường. Không suy rộng thành C8 đạt cho mọi nguyên nhân chết. Toàn bộ 32 ca định hướng gồm 12 nhiều cổng/đối chứng, 16 Dời Ô và 4 nhập thành/cổng: [trạng thái, sự kiện và kết quả native](directed-cases.json).

## Cách tái hiện self-play từ dữ liệu độc lập

1. Checkout đúng `7033b55d910241110c26567e7fc1e34aa8a5b473`. Trọng tài là `shared/src/weird/game.ts` (`playAction`, `legalMoves`, `weirdStatus`); dựng thế với `setup` rồi `withSeen`. Không dùng dữ liệu tài khoản/DB hay server.
2. Mỗi dòng TSV có ID, family, seed, mover, treatment, variant, wing, cổng đề xuất, kỳ vọng/thực tế, lý do dừng và **toàn bộ chuỗi nước**. `explicit_attempts` ghi cả nước bị từ chối; `accepted_trace` chỉ ghi nước thực hiện. Khi chơi lại, chỉ dùng `accepted_trace`; không đánh hai lần nước đã chỉ định. Chuỗi tọa độ 4 ký tự, tiếp theo là quân phong cấp nếu có và `/via` nếu không phải nước thường.
3. **C12**: FEN cánh K `4rkr1/4p1p1/8/8/8/8/8/4K2R w K - 0 1`, cánh Q `2rkr3/2p1p3/8/8/8/8/8/R3K3 w Q - 0 1`. Treatment 1 = đặt `labWard:shield` trên Xe góc. Variant 0: nhập thành vào thế chiếu hết; 1: Xe có ability `castle`, Force Castle rồi bỏ phụ; 2: bỏ Xe chắn ô thoát (`g8` với cánh K, `e8` với cánh Q), nhập thành chiếu nhưng không hết; 3: Force Castle + nước Xe về e1, không chiếu hết; 4: thêm ability `struggle` chưa dùng cho Tốt g7/e7 của phe bị chiếu, cho phép kế vị.
4. **C13**: variant 0 `7k/8/8/8/3B4/8/1r6/K7 w - - 0 1`, d4xb2; 1 `7k/8/8/8/3N4/1r6/8/K7 w - - 0 1`, d4xb3; 2 `7k/8/8/8/8/8/1r6/K7 w - - 0 1`, a1xb2; 3 `8/7k/8/8/3B1B2/8/1r6/K7 w - - 0 1`, d4xb2; 4 `1r5k/8/8/8/8/8/8/K3R3 w - - 99 50`, e1–e2. Treatment 0 không có cổng (cột cổng chỉ là đề xuất cho cặp đối chứng); treatment 1 gắn `labPortal` với `seed=rng=seed TSV+1`, `ply=10`, `pairs=[[ô đầu,ô cuối]]`, `left` theo file. Các ô cổng ghi bằng tọa độ **thật** của chính dòng đó. Cặp cổng chọn lúc dựng thế; không giả lập lịch ngẫu nhiên toàn ván.
5. Với mover b: đảo hạng, đổi màu hai phe/quyền nhập thành, giữ file cờ (xem `mirrorFen` trong `prototypes/weird-skills/lab.ts`); đảo các tọa độ gắn hiệu ứng, bật `mirrored:true` cho labPortal. Môi trường deckless và không weather khác. Sau các nước chỉ định, bộ chọn nước ngẫu nhiên có seed, xét toàn bộ `legalMoves` đã sắp theo tọa độ chuẩn hóa để hai màu đối xứng; không tối ưu chiến lược. Các cặp/thế này chủ ý không lấy tần suất xuất hiện trong ván thường.
6. [Tóm tắt máy đọc và SHA-256](summary.json) · [C12 ID 0–2499](games-0000-2499.tsv.gz) · [C12 ID 2500–4999](games-2500-4999.tsv.gz) · [C13 ID 5000–9999](games-5000-9999.tsv.gz). Các tệp gzip chứa TSV UTF-8 có tiêu đề. `observed_post_action_states` trong JSON chỉ đếm các trạng thái sau nước đi **còn cổng mở**. Để phát lại lần tới, giữ riêng các fixture cổng/Force Castle bị lỗi, các ván lưu golden và các ca đối chứng xanh; không biến trạng thái “chạm trần” thành hòa.

**Phạm vi lần tới:** chạy lại đúng seed trên SHA cụ thể AI dev đưa, trước hết các fixture trên; tách kết quả build mới khỏi bản bàn giao. Các lô 5.000 ván cho bộ bài, kỹ năng và thời tiết mới đầy đủ chưa được xác nhận bằng lô này.
