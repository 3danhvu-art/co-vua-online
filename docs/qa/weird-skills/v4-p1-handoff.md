# Bàn giao QA: Weird luật mới, giai đoạn 1 (ruleset 4)

Nhánh: `feat/weird-luat-moi` (tách từ `qa/dot-weird-rules-c12-c13`, đã gộp `main`). Mốc nền của kế hoạch: `a63dc3c`. Kế hoạch: `docs/superpowers/plans/2026-12-18-weird-luat-moi-p1.md`. Spec: "Spec luật Weird mới (chốt 18/12)"; khi kế hoạch và spec khác nhau, spec thắng.

## Điều cần nắm trước

- **Ruleset 4 chỉ có ở engine trong giai đoạn 1.** Web và server vẫn tạo ván cũ (không có `ruleset`). Chưa có công tắc nào cho người chơi bật luật mới; việc đó thuộc giai đoạn 3.
- Ván không có `ruleset: 4` phải chạy y như trước. Nếu thấy ván cũ khác đi, đó là lỗi.
- Để thử luật mới, nên tạo ván bằng `newWeirdGame(loadouts, { ruleset: 4, seed })`. Mọi lựa chọn ngẫu nhiên đi theo `seed`.
- Dựng thế từ FEN rồi gán `ruleset: 4` vào state cũng chạy được, nhưng thiếu hai thứ mà `newWeirdGame` làm sẵn: Trinh Thám không được lộ từ đầu (phải tự thêm mã vào `shown`), và không có `gambleRng` (xúc xắc Con Bạc khi đó lấy hạt giống 0). Thế dựng tay vì vậy có thể cho góc nhìn đối thủ khác ván thật.
- Phạm vi giai đoạn 1: luật chung C7–C13, 7 kỹ năng quân (Khiên mới, Phản Chấn, Dịch Chuyển, Ban Phước, Nghỉ Cái Đã, Trinh Thám, Con Bạc), bot hiểu kỹ năng mới, giao diện tối thiểu. **Chưa có**: thời tiết mới (giai đoạn 2), thẻ bài C1–C6 và năng lượng N1–N9 (giai đoạn 3).

## Chạy lại

Từ gốc repo, Node 22 (bản ghi trong `.node-version` và trong CI `.github/workflows/pr-checks.yml`):

~~~sh
npm ci
npm run build -w shared
npm exec -- vitest run shared/src prototypes/weird-skills --maxWorkers=2
npm test -w web
~~~

Dùng `--maxWorkers=2`. Với 4 worker, `levels.test` và `replay.test` bị quá giờ do tải máy, không phải lỗi luật. Phần `shared/training` chạy bằng `npm test -w shared -- --maxWorkers=2`.

## Danh sách commit (từ `a63dc3c`)

| Mục | Commit |
|---|---|
| Nền: gộp main, sửa 5 test đỏ cũ | `57173d0` |
| Cổng phiên bản luật 4, giữ ruleset qua mọi đường dựng state | `8d21c55`, `fa3134b` |
| 6 mã kỹ năng mới và luật nạp kỹ năng | `8bd52f4`, `437a668` |
| Web hỗ trợ kỹ năng Mưa Tuyết có sẵn (web vốn đã đỏ từ nền) | `d607798` |
| Khiên mới | `b999a52`, `ca60cb1` |
| Phản Chấn | `dee6416`, `8379068` |
| Dịch Chuyển | `f8d5653`, `9b69d7e` |
| Ban Phước | `a7c096c`, `f7caf79` |
| Nghỉ Cái Đã | `3d9053b`, `f00ef6f` |
| Trinh Thám | `52aa624`, `3a92d50` |
| Con Bạc | `58ed852`, `5168b29` |
| Bộ đếm 50 nước và quyền đặc biệt khi quân chết (C8–C10) | `416220b` |
| Bot hiểu kỹ năng mới; góc nhìn ẩn; test tự đấu | `f4618cd`, `866618e` |
| Giao diện tối thiểu cho kỹ năng mới | `a864198` |
| Bàn giao QA (tài liệu này) | `3243b98` |
| Sửa sau duyệt toàn nhánh (Con Bạc công khai, tự phá Khiên chơi được, điều kiện chung cho hành động không tốn lượt, dọn mã, tài liệu) | xem `git log --oneline 3243b98..HEAD` |

Xem đầy đủ bằng `git log --oneline a63dc3c..HEAD`.

## File test mới hoặc đổi

Test mới (chạy riêng bằng `npm exec -- vitest run <đường dẫn>`):

| Mục spec | File |
|---|---|
| Cổng phiên bản luật, luật nạp, C7, C11–C13, phát lại ván cũ | `shared/src/weird/ruleset.test.ts` |
| C8 đồng hồ 50 nước, C9, C10 quyền đặc biệt khi quân chết | `shared/src/weird/counters-v4.test.ts` |
| Khiên mới | `shared/src/weird/abilities/shield-v4.test.ts` |
| Phản Chấn | `shared/src/weird/abilities/rebound.test.ts` |
| Dịch Chuyển | `shared/src/weird/abilities/swap.test.ts` |
| Ban Phước | `shared/src/weird/abilities/bless.test.ts` |
| Nghỉ Cái Đã | `shared/src/weird/abilities/rest.test.ts` |
| Trinh Thám | `shared/src/weird/abilities/scout.test.ts` |
| Con Bạc | `shared/src/weird/abilities/gambler.test.ts` |
| Bot và tự đấu độc lập | `shared/src/weird/bot/v4.test.ts` |
| Giao diện ván luật 4 | `web/src/weird/WeirdBoard.v4.test.tsx` |

Test cũ có sửa: `shared/src/weird/loadout.test.ts` (thêm ca luật nạp), `web/src/weird/LoadoutEditor.test.tsx` (thêm ca luật 4; đổi tên một test gây hiểu nhầm; thêm ca mô tả Khiên luật cũ), và vài test web/training chỉnh số đếm kỹ năng hoặc sửa 5 đỏ có sẵn từ nền QA (`capture.test.ts`, `snow-wave.test.ts`, `catalog.test.ts`, `GuidePage.test.tsx`, `ShopPage.test.tsx`, `game-data.test.ts`, `WeirdLocal.test.tsx`, `auth.test.ts`).

## Báo cáo QA cũ: cái nào hết hiệu lực

Spec yêu cầu chạy lại bốn báo cáo: Khiên `5312b1c`, P0 Dịch Bệnh, Lỗ Sâu, Force Castle. Tình trạng trong repo này:

| Báo cáo | Có trong repo? | Ghi chú |
|---|---|---|
| Khiên `5312b1c` | Không có file báo cáo. Commit `5312b1c` không có trong nhánh này (nhắc tới trong `docs/qa/weird-skills/RUNTIME-HANDOFF.md`, thuộc dòng thử cũ). | Khiên đã viết lại theo spec (ruleset 4): đỡ 1 lần bị ăn và 1 lần chết vì cháy/Đá Đè; không đỡ độc 100, Cấp Tốc 3. Kết quả cũ không còn đúng cho ván luật 4. Test thay thế: `shield-v4.test.ts`. |
| P0 Dịch Bệnh | Không có file báo cáo. Chỉ có test phòng thử `prototypes/weird-skills/disease.test.ts`. (`docs/reports/2026-12-10-p0-*` là báo cáo bảo mật, không liên quan.) | Dịch Bệnh chưa thành thời tiết thật (giai đoạn 2). Giai đoạn 1 không đổi nó; chỉ cần xác nhận `disease.test.ts` vẫn xanh. |
| Lỗ Sâu | Không có file báo cáo. Có `prototypes/weird-skills/portal.test.ts`, `portal-series.ts`, `portal-browser.mjs` và `shared/src/weird/portal-adjudication.test.ts`. | Lỗ Sâu chưa thành thời tiết thật (giai đoạn 2). Còn mở: bàn giao cổng sau mỗi nhịp, xem "Việc còn mở". |
| Force Castle | Không có file báo cáo. Có `shared/src/weird/abilities/forceCastle-mate-recovery.test.ts` và `prototypes/weird-skills/castle-shield-interaction.test.ts`. | Giao điểm Khiên và nhập thành/Force Castle đã được chỉnh theo Khiên mới; chạy lại cả hai test. |

Thông tin cũ còn sót trong `docs/qa/weird-skills/RUNTIME-HANDOFF.md` (mô tả nhánh QA, đối chứng C12/C13) vẫn đúng cho ván cũ nhưng không mô tả luật 4. Báo cáo và seed lịch sử nằm ở nhánh xa `origin/qa/dot-weird-skills`, không có trong nhánh này.

## Quyết định của người viết kế hoạch (R1 đến R5)

Cần Vũ/QA xem. Spec không nói rõ, kế hoạch chọn như sau.

- **R1.** Trinh Thám và Con Bạc thay hẳn cách đi của quân mang nó, nên không lắp lên Vua. Mỗi quân mang tối đa 1 trong 2 kỹ năng này.
- **R2.** Con Bạc tung 1 xúc xắc 6 mặt. Kết quả N cho quân đi hoặc ăn theo 8 hướng như Hậu, tối đa N ô, không xuyên quân. Không có kết quả chờ thì quân đi hoặc ăn 1 ô như Vua.
- **R3.** Nghỉ Cái Đã: tới hạn thì việc đặt quân về là một hành động không tốn lượt của chủ, làm được từ lượt tới hạn trở đi. Chưa đặt thì quân chờ tiếp. Không có ô trống hợp lệ thì quân chờ tiếp.
- **R4.** Nhóm kỹ năng mới: Phản Chấn = turn, Dịch Chuyển = range, Ban Phước = buff, Nghỉ Cái Đã = turn, Trinh Thám = range, Con Bạc = range. Vua lắp được Ban Phước; không lắp Trinh Thám, Con Bạc (R1) và Dịch Chuyển (spec).
- **R5.** "Hiệu ứng xấu" Ban Phước gỡ: `burn`, `labPillarAge`, `stun`, `weak`, `fear`, `chill`, `snowDeficit`, `snowRapid`, `labAcid`, `labPoison`, `labStun`. Trạng thái chờ của Zombie và Trợ Quân không tính.

## Quyết định khi làm, cần Vũ/QA xem

Là những chỗ spec chưa nói, người điều phối đã chốt trong lúc làm. Mỗi mục ghi cái giá nếu chọn sai.

### Luật chung và cổng phiên bản

- **Ván cũ phát lại (T1).** Bảo vệ ván cũ bằng các bộ test cũ vẫn xanh, cộng một ván nước đi cố định lấy từ `engine.test.ts`, so với ảnh chụp lấy ở mốc nền. Yếu hơn một bộ ván ghi thật. Nếu sai: bảo vệ phát lại yếu hơn.
- **Chuẩn hoá en passant (nền QA).** Việc dọn ô en passant trong `withSeen` (`game.ts`) áp dụng cả cho ván cũ. Chỉ khác `main` khi Tốt vừa đi 2 ô đã biến mất; trước đây `main` cho en passant vào ô trống (lỗi). C9 đòi việc này. Nếu sai: hiếm khi một ván cũ phát lại lệch.
- **Quyền nhập thành (T5, T10).** Dịch Chuyển (T5) lo việc mất quyền nhập thành khi Xe bị đổi chỗ; cái chết (T10) lo phần còn lại. Tránh sửa trùng. Không có cái giá.
- **Không có công tắc thấy được (T12).** Không đưa nút bật luật 4 lên giao diện; chỉ bật qua test hoặc bộ thử. Cái giá: không có ảnh chụp màn hình ván thật.
- **Web hỗ trợ Mưa Tuyết có sẵn (Task 2b, người điều phối thêm).** Code QA ở nền đã thêm kỹ năng thời tiết `snow` vào engine mà web chưa hỗ trợ, nên web đỏ ngay từ nền (lỗi tsc, test đỏ). Người điều phối thêm Task 2b trước Task 3: đủ mục `snow` ở mọi bảng kỹ năng của web (tên, bản dịch, âm thanh/hiệu ứng giữ chỗ), để web xanh cho các task giao diện về sau. Hướng dẫn (GuidePage) tạm lọc `snow` cho tới khi giai đoạn 2 bật `snowWave`. Commit `d607798`. Cái giá: thêm một task nhỏ.
- **Mã kỹ năng mới và luật nạp (T2).** Mã mới bị từ chối khi nạp nếu không có `ruleset: 4`; danh sách chọn của ván cũ vẫn là 11 kỹ năng cũ. Cái giá: một tham số `ruleset` phải truyền thêm về sau.

### Khiên mới

- **"Không chiếu" khi hồi dấu cộng (T3).** Quân vừa đỡ không được chiếu bằng nước hồi: nước vẫn được đi vào ô đang chiếu, nhưng quân đó không tạo chiếu trong lúc hồi (như QA X01). Không phải "bác nước". Cái giá: câu chữ trong brief lệch cách hiểu này.
- **Khiên và Cột Lửa (T6).** Ở luật 4, Cột Lửa không giữ mục tiêu mang Khiên nữa mà cho nó chết qua đường chung, để Khiên đỡ cái chết do cháy. Luật cũ giữ nguyên.

### Phản Chấn

- **Chặn cả khi đang bị chiếu (T4).** Phản Chấn luật 4 chặn nước ăn kể cả khi bên ăn đang bị chiếu, giống Khiên mới; không giữ ngoại lệ cũ. Hệ quả: ăn quân có Phản Chấn không còn là cách thoát chiếu hợp lệ. Cái giá: Vũ có thể muốn trả lại ngoại lệ cũ.

### Dịch Chuyển

- **Các ca "thoát chiếu bằng đổi chỗ" không xảy ra (T5).** Đổi chỗ không bao giờ có Vua và không đổi tập ô bị chiếm, nên không thể thoát chiếu hay lộ Vua. Test thay: trong thế bị chiếu không có nước đổi chỗ hợp lệ, vẫn báo chiếu hết, thế chỉ còn đổi chỗ thì không phải hết nước. Không có cái giá.
- **Quân bạn đổi cùng tham gia kiểm tra chiếu hết do Khiên (T5).** Như Xe khi nhập thành (C12): quân bị đổi chỗ cũng nằm trong danh sách "tham gia" của luật cấm chiếu hết khi còn Khiên. Cái giá: có thể thêm một nước đổi chỗ bị cấm trong thế hiếm.
- **Đổi với quân bị choáng/đang hồi/đang chờ (T5).** Được phép; chỉ cấm quân bị đóng băng do tuyết và ô tường. Tốt có thể bị đổi vào hàng cuối của chính nó. Cái giá: Vũ có thể siết lại.

### Ban Phước

- **Chiếu hết/hết nước tính Ban Phước miễn phí (T6).** Nếu còn một lần Ban Phước chưa dùng thì kiểm tra chiếu hết và hết nước tính nó (như C4: hành động miễn phí được tính). Sửa ngay trong task.
- **Đá Lở nghiền quân là cái chết (T6).** Quân chết vì đá nghiền thì Ban Phước tự kích hoạt. Quân bị Boom xoá và quân không đáp xuống khi qua cổng vẫn không kích hoạt (quy tắc có sẵn: bị Boom xoá không gây gì). Cái giá: Vũ chỉnh nếu muốn khác.

### Nghỉ Cái Đã

- **Cách đếm lượt nghỉ (T7).** "Nghỉ N lượt" = bỏ qua N lượt phe của chủ, được về từ lượt thứ N+1.
- **Ô quay về (T7).** Không được chiếu Vua đối phương (như thẻ miễn phí); khi Vua mình đang bị chiếu, phải chặn chiếu. Không đặt lên ô tường. Ô Hố Sụt: quân rơi ngay khi đặt về (Khiên đỡ được và hố được lấp, Ban Phước tự kích hoạt khi chết), lượt không tự kết thúc (`landReturned` trong `abilities/rest.ts`). Các ô thời tiết khác chờ nhịp cuối lượt; phơi lạnh cho quân đang dính Tuyết khi đặt về ô lạnh chưa được tính (giai đoạn 2).
- **Giữ nguyên trạng thái (T7).** Quân về giữ trạng thái xấu (cháy, choáng...). Nghỉ không phải tẩy. Cái giá: Vũ chỉnh nếu muốn tẩy.

### Trinh Thám

- **Tốt Trinh Thám (T8).** Không bước đôi, không en passant, không tăng tốc, vẫn phong cấp ở hàng cuối. Weak/fear/chill rút ngắn tầm trượt.
- **Loại trừ với Nhảy, Cấp Tốc, Bash (T8).** Nhóm kỹ năng thay đổi cách đi này loại trừ với Trinh Thám khi nạp (luật 4), và nước của chúng bị bỏ cho quân mang Trinh Thám. Cái giá: Vũ có thể muốn cho phép kết hợp.

### Con Bạc

- **Đếm lượt (T9).** Bộ đếm chạy từ đầu ván nên lượt đầu của Trắng đã tính. Công khai hay ẩn: xem "Vũ đã chốt".
- **Loại trừ (T9, mang từ T8).** Con Bạc cũng loại trừ với Nhảy, Cấp Tốc, Bash.
- **Nước phụ Force Castle (T9).** Bước phụ của Xe không tính là một lần tung của Con Bạc (đó là hệ quả phụ của nhập thành). Kết quả tung đầu lượt có thể tạo đe doạ, chấp nhận được vì Vua không bị ăn.

### Quyền đặc biệt khi quân chết (C10)

Không có quyết định riêng ngoài các mục ở Dịch Chuyển và Ban Phước.

### Bot

- **Chỗ sửa (T11).** Phần bot cho hành động không phải nước đi được sửa ở `levels.ts` và `engine.ts` thay vì `search.ts`/`evaluate.ts` như brief dự kiến, vì các hành động đó được lập ở `levels.ts`. Chấp nhận.

## Phán quyết cuối (duyệt toàn nhánh)

Người điều phối chốt sau lần duyệt cả nhánh. Cần Vũ/QA xem.

- **Tự phá Khiên (C12, `breakOwnShield`) giữ ở luật 4 và chơi được, xét theo từng nước** (đề xuất của Dot). Thời tiết và bài không khoá cả ván: mỗi nước được thử trên thế đã tiêu Khiên, cộng phần thời tiết đã công khai, và chỉ mở khi quân còn sống ở ô đích và đang chiếu. Ván có bài chỉ xét trên góc nhìn của bên đi; Vua địch khuất trong sương hoặc không chắc vị trí (Lượt Ma) thì không mở. Khi đi, nước xử như nước thường: thời tiết bốc thật, bị quân ẩn chặn thì bác, không mất gì. Vẫn không mở ở phần thử Dịch Bệnh/Lỗ Sâu, khi dở nước phụ, đang Lượt Ma hoặc chờ phục sinh. Bot dùng khi không còn nước và không đánh lá; giao diện có nút "Tự phá Khiên: ô→ô". Luật cũ giữ nguyên điều kiện của QA.
- **Bước hồi phục Khiên của quân Con Bạc không tiêu kết quả chờ.** Bước dấu cộng sau khi Khiên đỡ không đi bằng xúc xắc, nên hàng chờ giữ nguyên (`applyMove`, `applyBump`).
- **Một điều kiện chung cho hành động không tốn lượt.** `freeActionAllowed` (`moves.ts`) dùng cho cả `playBless`/`playReturn` và `blessCanAct`/`returnCanAct`: bác khi ván đã thua vì thời tiết, đang chờ ô phục sinh, đang Lượt Ma, dở nước phụ Force Castle, cổng đang giữ. Kết cục khác (chiếu hết, hoà) vẫn do `weirdStatus` xét.

## Vũ đã chốt (19/12, sau lần kiểm tra của Dot ở `1188eba`)

- **Mọi kỹ năng tiêu được trên quân dùng 1 lần mỗi ván**, gồm Dịch Chuyển. Trinh Thám và Con Bạc là kỹ năng thụ động, không tiêu. Mã không đổi.
- **Con Bạc ẩn với đối thủ từ đầu ván.** Lộ ngay khi quân đi (hoặc ăn) tới ô mà loại quân thường của nó không tới được (`exposesGambler` trong `moves.ts`); so theo cách đi/ăn của loại quân gốc trước phong cấp, không tính buff như Tự Tin. Nếu Khiên hoặc Phản Chấn đỡ và quân đứng yên, kết quả đầu hàng vẫn tiêu nhưng Con Bạc không lộ. Đi trong tầm thường cũng vẫn ẩn dù tiêu kết quả chờ. Khi còn ẩn: không phát sự kiện tung xúc xắc, đối thủ không thấy bộ đếm / hàng chờ.
- **Quân ẩn chặn nước Tự phá Khiên:** nước bị bác ('forbidden'), không mất Khiên, không mất lượt. Cái giá: người chơi biết có quân ẩn trên đường.

Hệ quả của việc ẩn Con Bạc, cần QA xem:

- Đối thủ vẫn được báo chiếu theo luật thật, kể cả khi quân Con Bạc ẩn chiếu bằng tầm mà loại quân gốc không có. Chiếu không phải nước đi nên chưa làm lộ.
- Góc nhìn đối thủ coi quân ẩn là quân thường: giao diện tô thêm nước hợp lệ thật để không mất đường thoát; nước chỉ hợp lệ trong góc nhìn thì bị bác ('controlled'). Bot thử thêm nước hợp lệ thật khi mọi nước trong góc nhìn đều bị bác.

## Trước khi bật ruleset 4 (giai đoạn 3)

- [x] Ván có bài + luật 4: đường thoát khi còn Con Bạc ẩn (`gamblerAwareMoves`: chỉ gỡ ẩn Con Bạc, sương / bóng giả vẫn che).
- [x] `replayWeird` nhận và giữ `ruleset` (tham số thứ 6); bản lưu web (`GameRecord`, trang bot, chung máy) mang `ruleset`. Test: phát lại ván tự đấu luật 4 (`bot/v4.test.ts`), `isPlayable` (`web/src/weird/gameView.test.ts`).
- [x] `cards/hidden.ts`: nước swap không thật luôn bị cấm. Trước đó quân ẩn giữa hai ô làm nước swap thành bump (lỗi thật, có test đỏ).
- [x] Danh sách quân đang nghỉ dùng `shown.resting`. Hiện danh sách chỉ hiện tên theo mã ô gốc nên trước đó chưa lộ gì; đổi để giai đoạn 3 không lộ khi hiện thêm thông tin. Không có test riêng.
- [x] C4: `blessCanAct`/`returnCanAct` xét `canActAfterFree` (nước thường, lá tốn lượt, hành động không tốn lượt khác). Lỗi thật: chuỗi "đặt quân bị Sợ Hãi về cạnh quân Ban Phước rồi ban phước" bị báo hết nước (`free-actions-v4.test.ts`). Bot tránh ô đặt về / lần ban phước làm ván tự kết thúc (phòng ngừa: test bot qua cả trước khi sửa vì ô đúng tình cờ có điểm cao nhất). Nước Tự phá Khiên làm được sau hành động miễn phí cũng được tính (`hasLegalShieldSacrifice`, commit `cb922e3`).
- [x] Dịch 17 chuỗi kỹ năng luật 4, `abilityHint.shieldV4` (màn chọn kỹ năng), tên 6 kỹ năng mới trong bảng extended; test `web/src/i18n/extended/abilityCopy.test.ts`. Còn lại: gợi ý Khiên trong trận (`match.tsx`, `weird-play.tsx`, `SetupPage.tsx`) chưa biết `ruleset` nên vẫn hiện gợi ý Khiên cũ; sửa khi bật luật 4 trên web. Bản dịch do AI viết, chưa có người bản ngữ duyệt.
- [ ] Khiên đỡ Đá Đè trước khi Đá Lở rời `thirdTrial` lên lịch thật (giai đoạn 2).

## Việc còn mở

Chưa sửa, chuyển sang QA, giai đoạn 2 hoặc 3, hoặc làm cho gọn.

**Cần làm trước giai đoạn 2 hoặc 3**
- Giai đoạn 2 phải đặt cờ `snowWave` cho thời tiết Mưa Tuyết ở ruleset 4, và nâng bộ lọc `snow` thành dữ liệu; sau đó bỏ bộ lọc `snow` trong `GuidePage` và thêm mục hướng dẫn.
- Mọi tick thời tiết mới của luật 4 phải mang `ruleset`.
- Đá Đè bị Khiên đỡ chưa làm: kỹ năng phòng thử bỏ qua mục tiêu có Khiên.
- `labFirePillar.ts` và `labRockslide.ts` đọc thẳng `labWard`, nên Phản Chấn luật 4 chưa có thứ tự ưu tiên bảo hộ ở đó. Dấu cháy trụ vẫn còn sau khi Khiên đỡ cái chết do trụ.
- Lỗ Sâu: bàn giao cổng sau mỗi nhịp, xem lại ở giai đoạn 2.
- `replayWeird` không nhận `ruleset`; kiểm đường phát lại luật 4 trước giai đoạn 3.
- `hidden.ts`: `resolveMove` chưa có nhánh dịch chuyển (swap); kiểm trước khi có thẻ bài.
- Đường thẻ bài luật 4 trong `planBotTurn` chưa có test (giai đoạn 3). Kết quả Con Bạc trong tìm kiếm của bot là giả.
- Thế "chưa hết ván nhưng không có nước thường, chỉ còn Ban Phước miễn phí": bot và giao diện đã được dặn xử, nên QA nên thử thế này.

**Giao diện và bản địa hoá**
- Sáu kỹ năng mới chưa có biểu tượng (chờ AI 3, làm art); AbilityDemo mượn hoạt ảnh cũ (chờ AI 2).
- Các ngôn ngữ ngoài tiếng Việt đang dùng chuỗi gợi ý tiếng Việt cho kỹ năng mới và Khiên luật 4; cần dịch.
- `catalog.ts`: chữ mô tả kỹ năng mới vẫn là chữ giữ chỗ ở vài chỗ.
- `AbilityDemo.tsx` còn một kiểu `NewCode` cục bộ.
- Danh sách quân đang nghỉ nên dùng `shown.resting` (khi có tuyển quân ẩn ở giai đoạn 3, xem danh sách kiểm trên). Thiếu test nhật ký cho `weak`.
- Chưa export lại `SCOUT_EXCLUSIVE` ở `weird/index.ts`, cần khi giao diện nạp kỹ năng cần làm xám kỹ năng loại trừ.

**Còn thiếu test**
- Break với Khiên luật 4 khi bên ăn đang bị chiếu (thiếu test cho sự kiện bỏ qua/lộ Khiên).
- Dịch Chuyển: en passant được xoá sau khi đổi chỗ, tầm yếu 1, đổi chỗ bị tường chặn.
- Trinh Thám: nhập thành, dự báo Khiên, Xe Trinh Thám bước phụ Force Castle chỉ 1 ô, `effectful()` tính cả Trinh Thám.
- Con Bạc: test seed khác nhau.
- C8: các ca âm (phong cấp và đổi chỗ không reset đồng hồ); khoá `seen` ở bước giữa khi bỏ lượt; kiểm màu ở `onPieceRemoved` với `HOME_RIGHT`; Xe mang Nghỉ Cái Đã ở góc.
- `break.ts`: danh sách `IGNORED` cho `rest`/`bless` chưa chặn theo luật 4 (không ảnh hưởng ván cũ vì kỹ năng đó không có trong ván cũ).
- Thứ tự hiệu ứng trong một loạt thời tiết: giết giữa chừng có thể ban phước cho quân kế bên. Chưa có sự kiện khi quân được phước chặn một hiệu ứng (giao diện).

**Dọn dẹp mã (nhỏ)**
- Ảnh chụp 663 dòng ở `ruleset.test.ts` có thể thu gọn thành bảng chiếu bàn cờ; dòng dài ở `game.ts:68`.
- `mirrorFen` và `mirrorSquare` bị lặp giữa các test v4, nên đưa vào test-utils.
- `events.ts` bỏ kiểm tra đủ nhánh của `WeirdEvent` do `default: return null`.
- Ghi chú nguồn FEN ở `shield-v4.test.ts`; chú thích giải thích quân e5 ở `capture.test.ts`; thứ tự import ở `loadout.ts`; biểu thức a7 ở `scout.test.ts`; chú thích d5 ở test Con Bạc.
