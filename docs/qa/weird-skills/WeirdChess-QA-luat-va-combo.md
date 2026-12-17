# WeirdChess · Hồ sơ kiểm thử luật và combo

**Trạng thái: chờ build ứng viên.** Nhánh `design/dot-weird-vfx-next` chỉ có tài liệu theo xác nhận của Vũ. Hồ sơ dựa trên “WeirdChess: Bàn giao kiểm thử luật và combo” và chỉ dẫn QA mới nhất của Vũ. Tệp **WeirdChess-QA-fixtures.json** đi kèm giữ FEN, thứ tự nước, vị trí gắn kỹ năng, mốc kiểm và kết quả cũ ở dạng dữ liệu. Không có thay đổi mã hay thông số; không rerun `main`. Chưa có kết quả cho bộ kỹ năng mới.

## 1. Hai ca đã chạy: đối chứng của luật cũ

Nguồn: [`main@3ee0e95`](https://github.com/3danhvu-art/co-vua-online/commit/3ee0e95259cf0d43efb2e059c65d07918fbbbc94), SHA `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`. Chạy local bằng engine WeirdChess; đã đối chiếu hash của 42 module được nạp, với `chess.js` 1.4.0. **Seed: không dùng RNG trong hai ca dựng FEN; không có seed để ghi.** Chỉ nước ăn thử thực sự được chạy, rồi đọc danh sách nước hợp lệ. Không mô tả ô bị khóa như một nước đã đánh.

| Ca | FEN / thiết lập | Chuỗi nước và truy vấn | Quan sát (luật cũ) |
| --- | --- | --- | --- |
| OLD-KHIEN-B | `7k/8/8/3r4/8/2N5/8/K7 w - - 0 1`; Xe đen d5 có Khiên | Trắng c3×d5; hỏi Đen có d5→d4 không | Mã ở c3, Xe ở d5, Khiên tiêu, `wait=1`; Xe không có nước, Vua h8 có nước. d5→d4 hợp lệ trước khi áp hạn chế trong ca đối chứng. |
| OLD-KHIEN-W | `k7/8/2n5/8/3R4/8/8/7K b - - 0 1`; Xe trắng d4 có Khiên | Đen c6×d4; hỏi Trắng có d4→d5 không | Mã ở c6, Xe ở d4, Khiên tiêu, `wait=1`; Xe không có nước, Vua h1 có nước. d4→d5 hợp lệ trước khi áp hạn chế trong ca đối chứng. |

**Kỳ vọng cũ:** quân mang Khiên đứng yên ở lượt kế, quân khác vẫn đi. **Kỳ vọng mới, chưa thử:** nước yên hợp lệ d5→d4/d4→d5 phải còn. Hai ca quan sát khớp luật cũ, **không phải lỗi của bộ mới**.

## 2. Cổng P0 đầu tiên: Khiên → Phản Chấn → Break

Chỉ chạy khi có SHA ứng viên, phiên bản luật/cờ tính năng, bộ nạp trạng thái WeirdChess và đường chạy local hoặc staging được tách riêng. FEN không chứa kỹ năng, trạng thái, hàng thẻ, RNG hay đồng hồ. Gắn chúng đúng như fixture. Các ID dưới là mẫu; chạy cả hai màu bằng phép lật hạng và đổi màu, không chỉ đổi ký tự bên tới lượt. Mỗi biến thể là một snapshot độc lập, tránh việc một thao tác thử làm đổi trạng thái ca sau.

| Thứ tự | Ca | Cách kiểm và tiêu chí |
| --- | --- | --- |
| 1 · dễ | S01 | Từ OLD-KHIEN-B/W, thử lại lần chặn đầu. Ở lượt kế của chủ Khiên, bước yên hợp lệ đúng 1 ô có; bước 2 ô không có. Quân còn lại vẫn hoạt động; dùng một quân khác rồi kiểm hạn chế hết sau đúng lượt chủ. |
| 1 · vừa | S02, S03 | S02 thêm Tốt địch e5: Xe d5→d4 hợp lệ nhưng d5×e5 không. S03 đưa Vua địch tới a4: Xe d5→d4 sẽ chiếu nên bị loại; d5→d6 vẫn hợp lệ. Kiểm bản đồ chiếu: quân đang chịu giới hạn không tạo chiếu. |
| 1 · khó | S04 | Vua e1 đã bị Mã d3 chiếu, Mã b4 thử ăn d3 có Khiên. Bất biến: không chuyển lượt mà Vua vẫn bị chiếu. Chỉ định kết cục cụ thể nếu thứ tự ngoại lệ Khiên/giải chiếu đã được chốt. |
| 2 · dễ | R01 | Dùng lại thế S01, thay Khiên bằng Phản Chấn, không có Break. c3×d5 bị đỡ; Đen đi h8→h7. Trắng tới lượt: chỉ Mã c3 choáng, Vua vẫn đi. Sau Trắng a1→a2 và Đen h7→h8, Mã hoạt động lại. |
| 3 · vừa | B01 | Như R01, gắn Break cho Mã c3: c3×d5 thành công, Xe d5 bị ăn. Sau h8→h7, kiểm Mã đang ở d5 (không phải ô c3) vẫn choáng ở lượt Trắng kế; Vua bình thường; hết đúng một lượt Trắng. |
| 3 · khó | B02 | Dùng S04 với Phản Chấn ở d3 và Break ở b4. b4×d3 giải chiếu thành công, Vua e1 an toàn; gắn choáng đúng Mã ăn và chỉ áp khi tới lượt kế của phe Mã. |

**Tất cả S/R/B: chờ build.** Chốt P0 cơ bản trước khi đo cân bằng. Với mỗi thành công/thất bại, lưu trạng thái trước/sau, phía tới lượt, hiệu ứng, tiêu hao, danh sách nước hợp lệ và lý do kết ván. Không đánh dấu đạt nếu bị thiếu cơ chế hoặc không tiếp cận được bản build.

## 3. Ma trận mở rộng · tất cả chờ build

Ba cấp độ: **D1** ca tối giản cô lập 1 cơ chế; **D2** ca chồng trạng thái có đối chứng chỉ đổi 1 biến; **D3** ca biên/kết ván/tải lại/hai góc nhìn. Dùng FEN khởi điểm trong JSON; bảng dưới chỉ định các delta cần gắn. Lấy tập bàn khác nhau: khai cuộc cân bằng, trung cuộc vật cản/chiếu mở, tàn cuộc ít quân, thế ghim và thế bị chiếu, hai Vua với/không quân dự bị. Bên trong mỗi ca, giữ quân không liên quan cố định và xoay hai màu. Ca trực tiếp dùng bộ dựng trạng thái, ván hoàn chỉnh chạy qua API chơi của build.

| Nhóm | D1: một luật | D2–D3: combo, biên và đối chứng |
| --- | --- | --- |
| Khiên / Phản Chấn / Break | S01 → R01 → B01 | S02–S04/B02; nguồn choáng khác phải tách bộ đếm; thêm ca quân khác vẫn đi và chống nhầm lượt. |
| Dịch Chuyển | Hai quân đồng minh ở d4/f4; đổi chỗ trong 2 ô, đúng 1 lượt, không tính ăn. Đối chứng d4/g4 ngoài tầm. | Thế ghim: swap không để Vua mình hở chiếu; swap được tạo chiếu nếu an toàn. Tách Vua, nhập thành, phong cấp và ô thời tiết thành ca chờ chốt nếu chưa có luật. |
| Ban Phước | Từ vị trí d4: quân đồng minh c4 có hai hiệu ứng xấu, e4 không có; kiểm c4 gỡ hết và e4 nhận một lần tự thanh tẩy. So kích hoạt chủ động với khi quân mang kỹ năng chết. | Choáng + Tăng Cường + Chống Đỡ; xét thứ tự, mỗi lần tiêu đúng một hiệu ứng; giữ riêng phí/lượt kích hoạt và thời hạn bảo lưu. Không đánh đồng với thẻ Thanh Tẩy. |
| Nghỉ Cái Đã | Kiểm Tốt/Mã/Xe/Hậu riêng ở trước, đúng và sau mốc 3/5/10/20 lượt chủ; chọn ô trống hợp lệ ở hai hàng sân nhà, đối chứng ô bị chiếm và ngoài khu. | Phục Sinh/Zombie, độc/Vết Rách; sau tái nhập không nhân đôi ID. Thế hai Vua + quân dự bị chưa về không được hòa sớm. Mốc Tượng chưa chốt. |
| Trinh Thám | Gắn vào Hậu d4 ở SET-scout: d5 được ăn/chiếu; f4 được đi khi trống, không ăn khi có quân; e5 không ăn/chiếu. Kiểm đường đi bị chắn. | Đổi quân mục tiêu thành Vua trong snapshot riêng để kiểm bản đồ chiếu; ghép Mù, giữ điều kiện an toàn cho Vua mình. |
| Con Bạc | Gắn vào quân thử d4, kiểm trạng thái cơ bản 1 ô; ép roll 3 rồi 2 ở hai mốc 5 lượt chủ. Hai lần đi tiếp theo lần lượt tiêu 3 rồi 2. | Địch đi, dùng thẻ không tốn lượt, hành động bị hủy không làm queue tick sai; xen Mù, kiểm giới hạn ăn/chiếu; tải lại giữa hai quyền, ghi đuôi tích lũy tàn cuộc, không tự đặt trần. |
| Hư Không · Lỗ Sâu | Cặp cổng cố định trong 10 lượt chung, đầu cổng 2→4→6 ở 45/80. Vua không vào; lựa chọn ô đáp trong 8 ô sát đầu ra, không đè quân/cổng khác. | Bàn thưa, bàn có ô nguy hiểm (không được lọc), bàn bịt kín (mất quân); ép cú đáp tạo chiếu/chiếu hết. So trạng thái trước/sau để không đếm thêm nước hay tick sai phe khi chuyển lượt. |
| Hư Không · Vết Rách | 8 lượt chung, số vết 1→2→3 ở 50/100. Ép các cấp vùng 1×1, 1×2, 2×2, 2×3, 3×3; reset kích thước đúng đợt. | Cho nạn nhân thêm vào trong hai lượt cảnh báo, không kéo lại đồng hồ; đo liệu ô thêm sát hạn còn nước né. Vua bị nuốt là thua; hai Vua cùng nhịp hoặc nở trùng hết hạn ghi riêng nếu luật chưa chốt. |
| Hư Không · Quân Bóng Tối | Sinh trên ô trống hai hàng giữa tại mốc 20 nước chung và khi quân bị nuốt; kiểm giới hạn 4, chờ đủ 4 nước kể từ lúc sinh rồi chỉ đi mỗi 4. | Không ô trống, trần 4, nhiều Bóng cùng nhịp, mục tiêu ngang khoảng cách để ghi mở; Bóng không ăn/chiếu Vua, không tự mất. Thế hai Vua + Bóng đối chứng có/không quân dự bị. |
| Dịch Bệnh · Mưa Axit | 2×2 trong 12 lượt chung, 1→2→3 vùng tại 60/120. +1 đến trần 6, đứng ngoài giảm 1 sau đúng 2 lượt chủ; kiểm cả hai màu. | Đo tầm đi/ăn/chiếu Xe/Tượng/Hậu giảm tới tối thiểu 1; Tốt đơn, Mã chữ L, Vua không đổi. Ghép vùng axit, độc và Vắc-xin, số stack độc lập. |
| Dịch Bệnh · Ăn Mòn + Vắc-xin | Khói 10 lượt chung, 2→3→4→5 ô ở 30/70/100; +4 mỗi nhịp, không tự giảm. Vắc-xin 4 ô/6 lượt, 2 ô mỗi nửa, không đè mưa/khói. | Dùng SET-attack, đặt kẻ ăn 64 độc, nạn nhân 40 ở e4. Đối chứng cùng d4×e4: ô thường, cả hai mất; ô Vắc-xin, nạn nhân mất và quân ăn còn 0 độc. Vua ở ngưỡng 100 mất kỹ năng nhưng vẫn đi/ăn/giải chiếu; không tự coi Khiên cũ chặn chết vì độc. |
| Mù | Quân vẫn có nước thường, không chiếu và không ăn thành công. Kiểm cả dấu nhắm, nước lệch và không cộng thưởng ăn. | Mù × Trinh Thám/Con Bạc; ô lệch bị chặn, đường tới Vua, không có điểm đáp, đổi màu. Thời hạn 4 hay 2 và thuật toán chọn ô lệch chờ chốt; không biến giả định thành lỗi. |
| Tăng Cường | Phủ 3×3, kiểm quân có buff đứng sẵn/ra/vào, cả địch và quái; đo +1 đúng loại của buff đã xác nhận. | Hai vùng chồng; Ban Phước/Chống Đỡ, đo phí và 4 lượt phe dùng. Quy tắc cộng một lần/stack vùng và danh sách buff đủ điều kiện phải chốt trước khi thiết lập tiêu chí. |
| Đánh Cắp | Chọn lá úp; tay địch rỗng, tay mình đủ 5, thẻ trùng tên, hàng chờ. | So hai giao diện và nhật ký: không biết loại lá trước khi chọn. Kiểm phát lại và hủy; giới hạn dùng ngay lá cướp chỉ là đề xuất. |
| Cấm Chiếu | 6 lượt chung và ứng viên chiếu thường; nếu thứ tự đã duyệt, kiểm choáng 2 lượt chủ sau xử lý nước. | Khi đang chiếu, chiếu hết, chiếu mở, chiếu đôi; không khẳng định thứ tự phạt hoặc phí đánh cho tới khi chốt. |
| Thẻ Đôi | Cấp quyền dùng thẻ cho lần dùng thẻ tốn lượt kế theo bản luật chốt; log số lần tiêu quyền và chuyển lượt. | Chuỗi nối hai lá tốn lượt, giữ lượt, cộng dồn và hủy giữa chừng; giữ lượt/cộng dồn chưa chốt. |
| May Rủi | Ép tổng 2, 3, 6, 7, 9, 10, 11, 12; với mỗi nhánh ghi lượt, tài nguyên, ô và chủ thể chịu hiệu ứng. | Lượt thêm khi đang bị chiếu hoặc nước đầu gây chiếu; vùng đặt bị kín; tải lại không roll lại. Hướng/đối tượng/thời lượng Fear, phí đánh và các giới hạn nước thêm cần chốt riêng. |
| Thẻ Ma | Mẫu buff/thêm thẻ chỉ giả hiệu ứng; +2 năng lượng thật; không sinh buff/thẻ thật. | Từ chối mẫu sai nhóm; xem hai phía với Sương Mù/Trợ Quân, nhật ký và phát lại. Không lộ tay hoặc giữ trạng thái giả. |
| Cấm | Địch không đánh thẻ trong 3 lượt của họ; không cấm đi quân. | Kết hợp Thẻ Đôi + May Rủi, tách rút/nhận/xếp với đánh thẻ; phí tốn lượt và làm mới thời hạn theo bản luật được duyệt. |
| Chống Đỡ | Một quân chặn đúng một tác động đã được duyệt; không chặn ăn hoặc chết trực tiếp do chiêu. | Ban Phước/Khiên, hai tác động một nhịp, hủy chọn quân và tải lại; thứ tự, phí và nguồn hợp lệ còn mở thì báo rõ. |

**Ma trận giao thoa:** chạy chuỗi Thẻ Đôi → Thẻ Ma → May Rủi → Đánh Cắp → Cấm, mỗi ca thay đúng một biến (thay lá, hủy, bị từ chối, tải lại). Chụp lần lượt `ply`, lượt từng phe, lượt dùng thẻ, năng lượng, tay và hàng chờ. Lá không tốn lượt có thể dùng liền theo luật; lá tốn lượt phải kết thúc lượt hợp lệ, trừ ngoại lệ đã duyệt. Thao tác bị từ chối/hủy không tiêu tài nguyên, tăng số đếm hoặc chạy VFX thành công. Các mốc thời tiết **20, 30, 45, 50, 60, 70, 80, 100, 120**: thử mốc −1, đúng mốc, mốc +1, trong đợt đang hoạt động lẫn khi bắt đầu đợt mới theo điều kiện của build. Kiểm hai góc nhìn và tốc độ thường ở bàn thật (cả 360 px); đánh dấu logic và UI/VFX riêng. Không cần dựng VFX cho vòng QA này.

## 4. Khi có build: chạy luật trước, ván cân bằng sau

1. **Khóa đầu vào.** Ghi SHA, build ID, chế độ, cờ/tables luật, loadout, phiên bản engine, seed và trạng thái RNG ban đầu. Snapshot gồm FEN, quân/ID và hiệu ứng, trạng thái môi trường, tay/queue/tiền, lượt chủ và nước chung. Kiểm đúng client/engine/server tương ứng nếu có thử online; không dùng dữ liệu production.
2. **Đúng luật: chạy fixture trước.** WeirdChess engine là trọng tài (hợp lệ, chiếu, ưu tiên hiệu ứng, thắng/thua/hòa). Dùng RNG cưỡng bức phân nhánh nếu build có hook kiểm thử để làm đủ mốc gãy, sau đó kiểm bằng RNG tích hợp. Lưu seed thô, trạng thái và thứ tự gọi RNG, ngả đã bốc, digest trạng thái và kết quả; cùng snapshot + seed + chuỗi thao tác phải giống nhau sau tải lại. Seed mới chỉ là đầu vào đề xuất, không mang ý nghĩa đã tạo trúng nhánh.
3. **Ván đối chứng ghép cặp.** Cho mỗi combo ưu tiên: cùng snapshot đầu, seed, bot/policy, ngân sách tìm kiếm và đội hình; nhánh A tắt combo, nhánh B bật đúng combo; làm lại cả cặp sau khi đảo phe hưởng combo, cân bên đi trước. Không yêu cầu chuỗi ngẫu nhiên phải giống sau khi hai nhánh tiêu RNG khác nhau: ghi điểm lệch chuỗi, dùng dòng RNG tách nguồn nếu engine đã hỗ trợ. So theo pha ván và mức D1/D2/D3; P1 ưu tiên các combo khóa lượt, chết Vua thiếu cửa phản đòn, vòng hồi sinh và lợi thế kinh tế nối tiếp.
4. **Cỡ mẫu và cách đọc.** Sàng lọc đề xuất: 12 thế (4 khai cuộc, 4 trung cuộc, 4 tàn cuộc hoặc chiến thuật) × 4 seed × 2 màu × 2 nhánh = 192 ván cho mỗi combo ưu tiên; khi có tín hiệu lặp lại hoặc độ bất định cao, mở rộng lên 24 × 8 × 2 × 2 = 768. Báo số ván hoàn tất/timeout/không hợp lệ riêng. Tách tỷ lệ thắng/hòa theo màu và chênh ghép cặp cùng khoảng bất định, không xem tương quan là lỗi luật. Đây là ngân sách thiết kế, **chưa chạy ván nào cho ứng viên**.
5. **Đo cả cửa phản đòn.** Theo dõi số lượt bị khóa đi quân/dùng thẻ, trạng thái và net quân/năng lượng, chết vì thời tiết/độc, cảnh báo có ít nhất một nước né, độ dài hàng chờ Con Bạc, lần replay lệch, và thời điểm kết ván. Nếu đề xuất chỉnh, nêu đúng một biến và kiểm lại cùng cặp trước khi sửa những biến khác.

### Engine và dữ liệu đánh giá

- **Engine WeirdChess quyết định luật.** Bot native hoặc policy đơn giản chỉ lấy nước hợp lệ do engine trả. Chạy với bot cùng cấu hình đã khóa; thêm đối chứng bot ngẫu nhiên hợp lệ và bot native để kiểm tín hiệu có phụ thuộc phong cách bot.
- **Stockfish chỉ làm tham chiếu cờ tiêu chuẩn**, không phán nước Weird, checkmate Weird, VFX, Cấm Chiếu, độc, Bóng hay luật lượt. Chỉ cho máy đánh giá snapshot có thể chiếu về vị trí cờ chuẩn hợp lệ; đánh dấu `orthodox_projection` và `unsupported` khi có quân/trạng thái không biểu diễn được (không tự xóa quân rồi coi đó là chân lý). Giữ bản Stockfish, threads/hash và ngân sách cố định; phiên bản trình duyệt dùng trần depth 16 theo cấu hình dự án, không coi depth 16 là trần của native hay số đo chất lượng tuyệt đối.
- **Dữ liệu cho cải thiện bộ đánh giá:** mỗi mẫu lưu `game_id, seed, pair_id, split, commit, ruleset, phase, FEN, weird_state, action, legal_action_mask, side_to_move, engine/version/budget, outcome, adjudication_reason`. Các đặc trưng ứng viên: tầm hữu dụng và nước giải chiếu hợp lệ; số lượt choáng/Mù còn lại; Số quân dự bị và mốc quay lại; nguy cơ vùng thời tiết và số đường né; axit/độc trên quân; hàng chờ Con Bạc; năng lượng và quyền dùng thẻ. Chỉ xuất đặc trưng theo góc nhìn hợp lệ nếu bot là người chơi; trạng thái toàn phần chỉ dùng khi chấm QA. Ghi nguồn của bất kỳ điểm Stockfish nào.
- **Đánh giá trước khi thay logic:** không đưa cùng ván, thế đối xứng, cặp A/B hoặc seed cùng họ vào cả train và holdout; chia theo nhóm vị trí/cặp ván. So với heuristic Weird hiện có và tham chiếu chuẩn khi phù hợp. Đo độ hợp lệ (mục tiêu 100% nước được phát hợp lệ), hiệu quả trên chiến thuật đã chốt, tỷ lệ thắng ghép cặp, hiệu chỉnh dự báo thắng/hòa/thua, thời gian mỗi nước và lỗi theo nhóm tính năng. Không sửa/fork Stockfish hay triển khai engine mới trong đợt này.

## 5. Mẫu ghi kết quả

`ID · mức độ · SHA/build · chế độ/góc nhìn · pha/D1–D3 · FEN + snapshot Weird · seed/RNG · chuỗi thao tác · expected · actual · n/N tái hiện · bằng chứng`.

Nhãn: **đối chứng luật cũ**; **chờ build**; **luật chưa chốt**; **lỗi logic**; **nghi mất cân bằng**; **lỗi UI/VFX**. Với kết quả sai, kèm phiên bản và biểu diễn trạng thái trước/sau; với luật chưa chốt, mô tả hai cách xử lý và điểm cần Vũ quyết định. Handoff tối thiểu để bắt đầu: **link PR hoặc SHA ứng viên có luật đã triển khai**, kèm môi trường nếu không chạy local được.
