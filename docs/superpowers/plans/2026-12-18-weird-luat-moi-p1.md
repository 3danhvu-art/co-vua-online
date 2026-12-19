# Luật Weird mới, giai đoạn 1: luật chung và kỹ năng quân — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa 7 kỹ năng quân theo spec (Khiên mới, Phản Chấn, Dịch Chuyển, Ban Phước, Nghỉ Cái Đã, Trinh Thám, Con Bạc) và các luật chung C7–C13 vào engine Weird thật, sau cổng phiên bản luật, để ván mới chơi được còn ván cũ phát lại y như trước.

**Architecture:** Làm trên nhánh `feat/weird-luat-moi`, tách từ `qa/dot-weird-rules-c12-c13` (code QA). Mọi hành vi mới chỉ bật khi `state.ruleset === 4`; không có trường này thì engine chạy đúng như cũ. Phần thử của QA (`labWard`, `labQuiet`, `labResume`, `labStun`) được nâng thành kỹ năng thật thay vì viết lại.

**Tech Stack:** TypeScript, npm workspaces (`shared`, `web`, `server`), Vitest, React 19.

**Spec:** [Spec luật Weird mới (chốt 18/12)](https://claude.ai/artifact/889LmdyGJd7SNMf8FhuUqa). Mã mục C1–C13, T1–T3, N1–N9 trong kế hoạch này là mã trong spec. Khi kế hoạch và spec khác nhau, spec thắng.

## Lộ trình 3 giai đoạn

Spec gồm ba phần độc lập, mỗi phần một kế hoạch riêng, làm theo thứ tự đã chốt:

1. **Giai đoạn 1 (kế hoạch này):** cổng phiên bản luật, luật chung C7–C13, 7 kỹ năng quân, bot và giao diện tối thiểu cho kỹ năng mới.
2. **Giai đoạn 2 (kế hoạch sau):** thời tiết. Nhịp mới T1–T3 cho mọi thời tiết; nâng Cột Lửa, Đá Lở từ `thirdTrial` lên lịch thật; nâng Lỗ Sâu (`labPortal`) và Dịch Bệnh (`labDisease`) thành thời tiết thật; viết mới Vết Rách và Quân Bóng Tối.
3. **Giai đoạn 3 (kế hoạch sau):** thẻ bài và năng lượng. C1–C6, 9 lá mới (phiên bản luật bài 4), năng lượng N1–N9, bot dùng bài, giao diện bài, rồi bật `ruleset: 4` cho ván thật.

Giai đoạn 2 và 3 sẽ được viết kế hoạch chi tiết khi giai đoạn trước xong, vì chúng phụ thuộc vào tên hàm và kiểu dữ liệu giai đoạn này tạo ra.

## Global Constraints

- Ván không có `ruleset: 4` phải cho ra đúng nước đi, sự kiện và kết quả như hiện nay. Các test hiện có không được sửa kỳ vọng để cho qua.
- `newWeirdGame` chỉ đặt `ruleset: 4` khi được truyền `options.ruleset === 4`. Web và server chưa truyền giá trị này cho tới giai đoạn 3.
- Mọi lựa chọn ngẫu nhiên đi qua RNG lưu trong state (theo hạt giống ván), không dùng `Math.random`.
- Số lượt của luật đếm theo **lượt phe** (lượt của bên sở hữu quân) trừ khi ghi rõ khác.
- Nạp kỹ năng giữ nguyên: 8 kỹ năng khác nhau mỗi bên, tối đa 2 mỗi quân, ít nhất 4 Tốt có kỹ năng, Vua tối đa 1 kỹ năng và chỉ nhóm `buff` hoặc `range`.
- Khiên (ruleset 4): đỡ 1 lần bị ăn, và 1 lần chết vì cháy hoặc Đá Đè (chỉ số đó về 0). Không đỡ độc 100 hay Cấp Tốc 3. Đỡ xong, lượt kế quân đi đúng 1 ô trống theo hình dấu cộng, không ăn, không chiếu.
- Nghỉ Cái Đã, số lượt phe chờ: Tốt 2, Mã 5, Tượng 5, Xe 10, Hậu 20. Quay về một ô trống trong 2 hàng sân nhà.
- Con Bạc: roll mỗi 5 lượt phe, hàng chờ tối đa 4 kết quả, đủ 4 thì kết quả mới bị bỏ.
- Ban Phước: dùng chủ động không tốn lượt, 1 lần mỗi ván; tự kích hoạt khi quân mang nó chết nếu chưa dùng; bán kính 1 ô; lượt tự thanh tẩy bảo lưu vô thời hạn.
- Thứ tự bảo hộ cùng nhịp (C7): Chống Đỡ → Khiên → Ban Phước.
- Chạy test bằng `npm exec -- vitest run <đường dẫn>` từ gốc repo; build shared bằng `npm run build -w shared`.
- Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Không push lên `main`, không deploy.

## Quyết định của người viết kế hoạch (spec chưa nói, cần Vũ xem)

- **R1.** Trinh Thám và Con Bạc thay hẳn cách đi của quân mang nó, nên không cho lắp lên Vua. Mỗi quân chỉ mang tối đa 1 trong 2 kỹ năng này.
- **R2.** Con Bạc roll 1 xúc xắc 6 mặt. Một kết quả N cho phép quân đi hoặc ăn theo 8 hướng như Hậu nhưng tối đa N ô, không xuyên quân. Không có kết quả chờ thì quân đi hoặc ăn 1 ô như Vua.
- **R3.** Nghỉ Cái Đã: tới hạn, việc đặt quân về là một hành động không tốn lượt của chủ, làm được từ lượt tới hạn trở đi; chưa đặt thì quân tiếp tục chờ. Không có ô trống hợp lệ thì quân chờ tiếp.
- **R4.** Nhóm của kỹ năng mới: `rebound` = turn, `swap` = range, `bless` = buff, `rest` = turn, `scout` = range, `gambler` = range. Vua lắp được `bless`; không lắp `scout`, `gambler` (R1) và `swap` (spec: Dịch Chuyển không đổi với Vua).
- **R5.** "Hiệu ứng xấu" mà Ban Phước gỡ: `burn`, `labPillarAge`, `stun`, `weak`, `fear`, `chill`, `snowDeficit`, `snowRapid`, `labAcid`, `labPoison`, `labStun`. Trạng thái `wait` của Zombie và Trợ Quân không phải hiệu ứng xấu.

## Review Focus

1. **Ván cũ phát lại:** một ván ghi trước thay đổi (không có `ruleset`) phải phát lại ra đúng chuỗi trạng thái. Test ở Task 1.
2. **Kỹ năng mới làm Vua mình bị chiếu:** Dịch Chuyển, Nghỉ Cái Đã đặt quân về, nước Con Bạc, nước Trinh Thám không được để Vua mình bị chiếu. Mỗi task có một test "nước bị bác vì Vua bị chiếu".
3. **Chiếu hết khi chỉ còn lối thoát bằng kỹ năng mới:** xét chiếu hết phải tính cả Dịch Chuyển và nước Con Bạc/Trinh Thám. Test ở Task 5 và Task 9.
4. **Hai màu:** mọi test luật mới chạy ở cả hai màu bằng phép đảo hàng (hạng mới = 9 trừ hạng cũ), như QA đã làm.
5. **Quân Nghỉ Cái Đã khi ván sắp hết:** ván chỉ còn quân đang nghỉ và Vua không được xử hoà thiếu quân trước khi quân đó về. Test ở Task 7.

---

### Task 0: Nền nhánh và test xanh

**Files:**
- Modify: theo kết quả chẩn đoán (5 test đỏ cũ)
- Test: `shared/src/weird/ghost-anti-lock.test.ts`, test Khiên có ca en passant (tìm bằng `npm exec -- vitest run shared/src prototypes/weird-skills` rồi đọc danh sách đỏ)

**Interfaces:**
- Produces: nhánh `feat/weird-luat-moi` đã gộp `origin/main`, toàn bộ `shared/src` và `prototypes/weird-skills` xanh.

- [ ] **Step 1: Gộp main.** `git merge origin/main` (3 commit mới, chủ yếu web). Giải xung đột nếu có, giữ cả hai phía.
- [ ] **Step 2: Cài và build.** `npm ci` rồi `npm run build -w shared`. Kỳ vọng: build đạt.
- [ ] **Step 3: Chạy toàn bộ.** `npm exec -- vitest run shared/src prototypes/weird-skills --maxWorkers=4`. Kỳ vọng hiện tại: 701/706, đúng 5 ca đỏ là 4 ca khôi phục Trợ Quân v3 (dừng ở c8→g4) và 1 ca Khiên cũ xoá quyền en passant.
- [ ] **Step 4: Chẩn đoán từng ca bằng superpowers:systematic-debugging.** Mỗi ca phải ra một trong hai kết luận: lỗi code (sửa code) hoặc kỳ vọng mâu thuẫn với spec (sửa kỳ vọng và ghi rõ mục spec trong commit). Ca en passant phải theo C9: Tốt vừa đi 2 ô mà chết thì bỏ quyền ăn qua đường.
- [ ] **Step 5: Chạy lại toàn bộ.** Kỳ vọng: 706/706 (hoặc nhiều hơn nếu có thêm test), 0 đỏ.
- [ ] **Step 6: Commit** `Nền luật mới: gộp main và sửa 5 test đỏ cũ`.

### Task 1: Cổng phiên bản luật

**Files:**
- Create: `shared/src/weird/ruleset.ts`
- Modify: `shared/src/weird/board.ts` (trường `ruleset?: 4` trong `WeirdState`), `shared/src/weird/game.ts` (`newWeirdGame`, `positionKey`)
- Test: `shared/src/weird/ruleset.test.ts`

**Interfaces:**
- Produces: `export const RULESET = 4;`, `export const isV4 = (state: Pick<WeirdState, 'ruleset'>): boolean => state.ruleset === 4;` trong `ruleset.ts`. `newWeirdGame(loadouts, { ...options, ruleset?: 4 })`.

- [ ] **Step 1: Viết test.**

```ts
it('ván mặc định không có ruleset', () => {
  expect(newWeirdGame(BALANCED).ruleset).toBeUndefined();
});
it('ruleset 4 đi vào state và khoá thế cờ', () => {
  const v4 = newWeirdGame(BALANCED, { ruleset: 4 });
  expect(isV4(v4)).toBe(true);
  expect(v4.seen[0]).not.toBe(newWeirdGame(BALANCED).seen[0]);
});
it('ván không có ruleset phát lại y hệt', () => {
  // dùng một chuỗi nước có sẵn trong engine.test.ts; so state cuối bằng toEqual với ảnh chụp lưu trong test
});
```

- [ ] **Step 2: Chạy, kỳ vọng FAIL** (`isV4` chưa có).
- [ ] **Step 3: Cài.** Thêm trường, hàm; `positionKey` thêm `ruleset` vào khoá chỉ khi có.
- [ ] **Step 4: Chạy test mới và toàn bộ `shared/src`.** Kỳ vọng: xanh hết.
- [ ] **Step 5: Commit** `Thêm cổng phiên bản luật 4`.

### Task 2: Mã kỹ năng mới và luật nạp

**Files:**
- Modify: `shared/src/weird/board.ts` (`AbilityCode`), `shared/src/weird/catalog.ts`, `shared/src/weird/loadout.ts`
- Test: `shared/src/weird/loadout.test.ts`

**Interfaces:**
- Produces: `AbilityCode` thêm `'rebound' | 'swap' | 'bless' | 'rest' | 'scout' | 'gambler'`. `ABILITY_CODES` giữ 11 mã cũ ở đầu theo đúng thứ tự, thêm 6 mã mới theo thứ tự trên. `ABILITY_INFO` có tên tiếng Việt: Phản Chấn, Dịch Chuyển, Ban Phước, Nghỉ Cái Đã, Trinh Thám, Con Bạc, và nhóm theo R4. `export const EXCLUSIVE: readonly (readonly [AbilityCode, AbilityCode])[]` gồm `['rest','zombie']`, `['scout','gambler']`. `export const NOT_ON_KING: readonly AbilityCode[] = ['scout','gambler','swap']`.

- [ ] **Step 1: Viết test** cho: lắp `rest` cùng `zombie` trên một quân → lỗi `Nghỉ Cái Đã không lắp chung với Zombie.`; `scout` cùng `gambler` → lỗi; Vua lắp `scout` → lỗi; Vua lắp `swap` → lỗi; Vua lắp `bless` → hợp lệ; bộ 8 kỹ năng gồm 3 mã mới → hợp lệ.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài** mã, thông tin, hai danh sách luật trong `loadoutErrors`.
- [ ] **Step 4: Chạy `shared/src/weird/loadout.test.ts` và toàn bộ `shared/src`.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Thêm 6 mã kỹ năng mới và luật nạp`.

### Task 3: Khiên mới

**Files:**
- Modify: `shared/src/weird/abilities/shield.ts`, `shared/src/weird/moves.ts` (`blocked`, `applyMove`, `pseudoMoves`, `upkeep`, `safeMove`, `extraMoves`, `forbiddenShieldMate`), `shared/src/weird/game.ts` (`insufficient`, `shieldChoices`)
- Test: `shared/src/weird/abilities/shield-v4.test.ts`

**Interfaces:**
- Consumes: `isV4` (Task 1).
- Produces: `export const wardOf = (state: Pick<WeirdState,'ruleset'>, piece: Piece): 'shield' | 'rebound' | undefined` trong `shield.ts`: ruleset 4 trả `'shield'` khi `live(piece,'shield')`, `'rebound'` khi `live(piece,'rebound')`; ngoài ruleset 4 trả `piece.labWard`. Mọi chỗ trong `moves.ts` và `game.ts` đang đọc `piece.labWard` chuyển sang `wardOf(state, piece)`. Khi Khiên đỡ ở ruleset 4, tiêu kỹ năng bằng `spend` và đặt `labQuiet: true` (giữ tên trường của QA).

- [ ] **Step 1: Viết test** (cả hai màu, dùng FEN của QA trong `docs/qa/weird-skills/khien-5312b1c.md`):
  - X01: Mã d3 có Khiên bị ăn → đòn ăn bị chặn, Khiên tiêu; lượt kế Mã chỉ có đúng 4 đích trống c3/e3/d2/d4, d3×b4 bị bác.
  - Khiên không ăn, không chiếu trong lượt hồi: Xe hồi đi tới ô chiếu Vua → nước bị bác.
  - Quân có Khiên, `labPoison` lên 100 → quân mất, Khiên còn nguyên.
  - Quân có Khiên, `snowRapid` lên 3 → quân mất, Khiên còn nguyên.
  - Quân có Khiên chết cháy → Khiên đỡ, `burn` về 0 (giữ như main).
  - Ván không có ruleset: Khiên vẫn là "đứng yên 1 lượt" như main.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài `wardOf` và thay mọi chỗ đọc `labWard`.** Chặn đỡ độc và Cấp Tốc ở nơi xử lý ngưỡng chết của `diseaseLab.ts` và `snow.ts` khi ruleset 4.
- [ ] **Step 4: Chạy test mới, `castle-shield-interaction.test.ts`, `struggle.test.ts`, `forceCastle-mate-recovery.test.ts` và toàn bộ.** Kỳ vọng xanh. C11, C12 phải giữ đúng với Khiên thật như với `labWard`.
- [ ] **Step 5: Commit** `Khiên mới theo spec (ruleset 4)`.

### Task 4: Phản Chấn

**Files:**
- Modify: `shared/src/weird/moves.ts` (nhánh `rebound` trong `blocked` và đoạn `labPierced`)
- Test: `shared/src/weird/abilities/rebound.test.ts`

**Interfaces:**
- Consumes: `wardOf` (Task 3).
- Produces: ở ruleset 4, `live(piece,'rebound')` hoạt động như `labWard: 'rebound'` hiện nay; đỡ xong thì `spend(piece,'rebound')`.

- [ ] **Step 1: Viết test:** Xe ăn quân có Phản Chấn → đòn bị chặn, Xe bị choáng trong lượt kế của phe nó, quân khác của phe đó vẫn đi được. Quân có Break ăn xuyên → quân bị ăn mất, quân ăn vẫn bị choáng. Phản Chấn chỉ đỡ 1 lần.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.**
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Phản Chấn (ruleset 4)`.

### Task 5: Dịch Chuyển

**Files:**
- Create: `shared/src/weird/abilities/swap.ts`
- Modify: `shared/src/weird/abilities/index.ts` (thêm vào `MODULES` sau `bash`), `shared/src/weird/moves.ts` (`MoveKind` thêm `'swap'`, `ABILITY_KINDS`, `applyMove`), `shared/src/weird/game.ts` (`TAG`)
- Test: `shared/src/weird/abilities/swap.test.ts`

**Interfaces:**
- Produces: `export const swap: AbilityModule` với `moves(state, from)` trả `{ from, to, kind: 'swap' }` cho mỗi quân mình ở khoảng cách Chebyshev 1–2 thoả: không phải Vua; không có `snowFrozen`, không đứng trên ô tường; nếu quân bị đổi là Tốt thì ô đích của nó không ở hàng cuối, và quân mang là Tốt cũng vậy. Quân mang không bao giờ là Vua (luật nạp ở Task 2). `applyMove` với `kind: 'swap'`: hoán đổi hai quân, `spend(piece,'swap')`, không tính là ăn, `halfmove + 1`; Xe góc bị đổi đi thì bỏ quyền nhập thành cánh đó; quân đến ô thời tiết chịu hiệu ứng như đi vào.

- [ ] **Step 1: Viết test:** đổi chỗ Mã với Tượng cách 2 ô; không đổi với Vua; không đổi Tốt vào hàng cuối; Xe h1 bị đổi → mất quyền `wk`; đổi xong tạo chiếu khi Vua mình an toàn → hợp lệ; đổi xong để Vua mình bị chiếu → bị bác; thế chiếu hết chỉ thoát được bằng Dịch Chuyển → `weirdStatus` không báo chiếu hết.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.**
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Dịch Chuyển (ruleset 4)`.

### Task 6: Ban Phước

**Files:**
- Create: `shared/src/weird/abilities/bless.ts`
- Modify: `shared/src/weird/board.ts` (`Piece.blessed?: true`), `shared/src/weird/game.ts` (`WeirdAction` thêm `BlessInput`, `playAction`), `shared/src/weird/moves.ts` (kích hoạt khi quân mang Ban Phước bị ăn), nơi áp hiệu ứng xấu (`snow.ts`, `labFirePillar.ts`, `labRockslide.ts`, `diseaseLab.ts`, `fear.ts`, lá `stun`/`weaken`/`cool`)
- Test: `shared/src/weird/abilities/bless.test.ts`

**Interfaces:**
- Produces: `export type BlessInput = { bless: string };` (ô của quân mang Ban Phước). `export const isBlessAction`. `export function applyBless(board: (Piece|null)[], center: number, events: WeirdEvent[]): void` trong `bless.ts`: với mỗi quân mình trong vòng 1 ô (kể cả quân mang): có hiệu ứng xấu (R5) thì xoá hết; không có thì đặt `blessed: true`. `export function blockedByBlessing(piece: Piece): Piece | null` — nếu `piece.blessed`, trả quân đã bỏ `blessed` (hiệu ứng xấu vừa tới bị chặn), ngược lại `null`. Sự kiện mới `{ type: 'bless'; piece: string; square: string; cleansed: string[]; reserved: string[] }`. Hành động Ban Phước không tốn lượt (đi qua `sameTurn`). Lá `cleanse` đánh lên quân có `blessed` thì xoá `blessed`.

- [ ] **Step 1: Viết test:** chủ động dùng → không đổi lượt, quân kề bị choáng hết choáng, quân kề sạch nhận `blessed`; dùng lần 2 → bị bác; quân mang bị ăn khi chưa dùng → tự kích hoạt tại ô đó; quân có `blessed` nhận Băng Lạnh → không bị và mất `blessed`; `blessed` còn nguyên sau 30 lượt; lá Thanh Tẩy lên quân có `blessed` → mất `blessed`; thứ tự C7: quân có cả Khiên và `blessed` bị Cột Lửa giết → Khiên đỡ trước, `blessed` còn.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.** Mọi nơi áp hiệu ứng xấu gọi `blockedByBlessing` sau Khiên, theo C7.
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Ban Phước (ruleset 4)`.

### Task 7: Nghỉ Cái Đã

**Files:**
- Create: `shared/src/weird/abilities/rest.ts`
- Modify: `shared/src/weird/board.ts` (`WeirdState.resting?: readonly Resting[]`), `shared/src/weird/moves.ts` (khi quân mang `rest` bị ăn), `shared/src/weird/game.ts` (`ReturnInput`, `playAction`, `insufficient`, `positionKey`, giảm đếm ở `turnChanged`)
- Test: `shared/src/weird/abilities/rest.test.ts`

**Interfaces:**
- Produces: `export type Resting = { piece: Piece; left: number };` `export const REST_TURNS: Record<'p'|'n'|'b'|'r'|'q', number> = { p: 2, n: 5, b: 5, r: 10, q: 20 };` `export type ReturnInput = { returnId: string; to: string };` `export function returnSquares(state: WeirdState, id: string): number[]` — ô trống trong 2 hàng sân nhà của chủ, đặt vào không để Vua mình bị chiếu. Khi quân mang `rest` bị ăn (không bị Break bỏ qua): quân rời bàn với `spend(piece,'rest')`, vào `resting` với `left = REST_TURNS[type]`; người ăn vẫn đứng ở ô đó như ăn thường. Đầu mỗi lượt của chủ, `left` giảm 1 (không âm). Hành động `ReturnInput` hợp lệ khi `left === 0` và `to` thuộc `returnSquares`; không tốn lượt (R3). Năng lượng ăn quân vẫn tính như ăn thường.

- [ ] **Step 1: Viết test:** Tốt có Nghỉ Cái Đã bị ăn → biến khỏi bàn, `resting` có `left: 2`; sau 2 lượt chủ đặt được về e2; đặt sớm → bị bác; đặt ngoài 2 hàng sân nhà → bị bác; đặt vào ô khiến Vua mình bị chiếu → bị bác; Break ăn → quân chết hẳn; thế chỉ còn hai Vua và một quân đang nghỉ → không hoà thiếu quân.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.**
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Nghỉ Cái Đã (ruleset 4)`.

### Task 8: Trinh Thám

**Files:**
- Create: `shared/src/weird/abilities/scout.ts`
- Modify: `shared/src/weird/moves.ts` (`attacks` và `pseudoMoves` cho quân mang `scout`), `shared/src/weird/game.ts` (`newWeirdGame`: `shown` có sẵn `scout`)
- Test: `shared/src/weird/abilities/scout.test.ts`

**Interfaces:**
- Produces: quân mang `scout` (ruleset 4): đi như Hậu trên đường trống, không xuyên quân, không ăn khi đi xa; `attacks` chỉ gồm 4 ô kề theo hình dấu cộng. Ăn được ở 4 ô đó. `scout` không bao giờ bị `spend`; luôn có trong `shown` từ đầu ván.

- [ ] **Step 1: Viết test** theo ví dụ của tài liệu thiết kế, quân ở d4: d5 có quân địch → ăn được và đang chiếu nếu là Vua; f4 trống và đường trống → đi được; f4 có quân địch → không ăn được; e5 có quân địch → không ăn được, không chiếu. Đối thủ thấy `scout` trong `shown` ngay nước 1.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.**
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Trinh Thám (ruleset 4)`.

### Task 9: Con Bạc

**Files:**
- Create: `shared/src/weird/abilities/gambler.ts`
- Modify: `shared/src/weird/board.ts` (`Piece.gamble?: readonly number[]`, `Piece.gambleTurns?: number`, `WeirdState.gambleRng?: number`), `shared/src/weird/moves.ts`, `shared/src/weird/game.ts` (`newWeirdGame` khởi tạo `gambleRng` từ seed, `turnChanged`)
- Test: `shared/src/weird/abilities/gambler.test.ts`

**Interfaces:**
- Produces: `export const GAMBLE_EVERY = 5; export const GAMBLE_QUEUE = 4;` Đầu lượt chủ, `gambleTurns + 1`; đủ 5 thì về 0 và roll 1–6 bằng `gambleRng` (dùng bộ sinh số trong `weather/rng.ts`). Hàng `gamble` đủ 4 thì kết quả mới bị bỏ (vẫn tiêu một lần sinh số). Có kết quả N: quân đi/ăn/chiếu theo 8 hướng tối đa N ô (R2), đi xong bỏ phần tử đầu. Không có: đi/ăn/chiếu như Vua 1 ô. Sự kiện `{ type: 'gamble'; piece: string; roll: number; kept: boolean }`.

- [ ] **Step 1: Viết test:** roll đúng ở lượt 5, 10 của chủ; hàng 3 rồi 2 → nước kế dùng tối đa 3, nước sau tối đa 2; hàng đủ 4 → roll thứ 5 bị bỏ, `kept: false`; cùng seed hai lần ra cùng dãy roll; nước Con Bạc để Vua mình bị chiếu → bị bác; quân Con Bạc có hàng 3 chiếu Vua ở cách 3 ô.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.**
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Con Bạc (ruleset 4)`.

### Task 10: Bộ đếm và quyền đặc biệt (C8, C9, C10, C13)

**Files:**
- Modify: `shared/src/weird/game.ts`, `shared/src/weird/weather/advance.ts`, `shared/src/weird/weather/diseaseLab.ts`, `shared/src/weird/moves.ts`
- Test: `shared/src/weird/counters-v4.test.ts`

**Interfaces:**
- Produces: `export function onPieceRemoved(state: Omit<WeirdState,'seen'>, square: number, piece: Piece): Omit<WeirdState,'seen'>` trong `game.ts`, gọi ở mọi nơi quân rời bàn không do nước ăn (thời tiết, lá bài, Pawn Boom, Nghỉ Cái Đã không tính vì quân chưa chết hẳn): đặt `halfmove = 0` (C8); bỏ `ep` nếu quân là Tốt vừa đi 2 ô (C9); bỏ quyền nhập thành cánh tương ứng nếu là Xe ở góc chưa đi (C10).

- [ ] **Step 1: Viết test:** Tốt chết vì khói độc → `halfmove` 0; Tốt vừa đi 2 ô chết vì độc → không còn nước ăn qua đường; Xe a1 chết vì Đá Lở → mất `wq`, giữ `wk`; ván không ruleset: giữ hành vi cũ ở các ca đã có test. C13 đã có trong `portal-adjudication.test.ts`: chạy lại để xác nhận.
- [ ] **Step 2: Chạy, kỳ vọng FAIL** ở các ca chưa có.
- [ ] **Step 3: Cài `onPieceRemoved` và gọi ở mọi nơi.** Tìm nơi gọi bằng `grep -n "removed.push\|= null" shared/src/weird/weather shared/src/weird/cards/effects`.
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Bộ đếm 50 nước và quyền đặc biệt khi quân chết (C8–C10)`.

### Task 11: Bot

**Files:**
- Modify: `shared/src/weird/bot/search.ts`, `shared/src/weird/bot/evaluate.ts`
- Test: `shared/src/weird/bot/v4.test.ts`

**Interfaces:**
- Consumes: `BlessInput`, `ReturnInput` (Task 6, 7), `MoveKind 'swap'` (Task 5).
- Produces: bot ở cả 3 mức (Dễ 1,5 s, Vừa 2,1 s, Khó 2,8 s, giữ nguyên) đi được mọi thế ruleset 4: luôn đặt quân Nghỉ Cái Đã về khi tới hạn (ô an toàn nhất theo `evaluate`), dùng Ban Phước khi có ít nhất 2 quân mình trong vòng 1 ô đang dính hiệu ứng xấu, coi nước `swap` như nước thường trong tìm kiếm.

- [ ] **Step 1: Viết test:** bot đặt quân về khi tới hạn; bot dùng Ban Phước trong thế dựng sẵn có 2 quân bị choáng kề nhau; 50 ván bot tự đấu ruleset 4 (seed 1–50, tối đa 120 nước) không có hành động bị engine bác và không ném lỗi.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.**
- [ ] **Step 4: Chạy test mới và toàn bộ.** Kỳ vọng xanh.
- [ ] **Step 5: Commit** `Bot hiểu kỹ năng mới`.

### Task 12: Giao diện tối thiểu

**Files:**
- Modify: `web/src/i18n/messages/vi.ts` (và các file ngôn ngữ khác nếu có cùng khoá), màn chọn kỹ năng, bàn cờ Weird (tìm bằng `grep -rln "ABILITY_INFO\|weirdTargets" web/src`)
- Test: test giao diện cạnh các file bị sửa (theo mẫu `*.test.tsx` sẵn có)

**Interfaces:**
- Consumes: mọi thứ ở Task 2–9.
- Produces: màn chọn kỹ năng hiện 17 kỹ năng với tên và mô tả theo spec; bàn cờ có nút Ban Phước khi quân chọn có `bless` chưa dùng; quân đang nghỉ hiện số lượt còn lại cạnh bàn và cho chọn ô về khi tới hạn; quân Con Bạc hiện hàng chờ (ví dụ `3 → 2`). VFX đẹp là việc của AI 2, ngoài kế hoạch này.

- [ ] **Step 1: Viết test giao diện** cho: danh sách 17 kỹ năng; bấm nút Ban Phước gửi `{ bless: 'e4' }`; quân tới hạn hiện ô về được.
- [ ] **Step 2: Chạy, kỳ vọng FAIL.**
- [ ] **Step 3: Cài.**
- [ ] **Step 4: Chạy `npm test -w web` và toàn bộ `shared/src`.** Kỳ vọng xanh. Mở `/local/weird` trên máy (dev server) với `ruleset: 4` bật tạm qua tham số thử, chụp màn hình kỹ năng mới.
- [ ] **Step 5: Commit** `Giao diện tối thiểu cho kỹ năng mới`.

### Task 13: Báo cáo cho QA

**Files:**
- Create: `docs/qa/weird-skills/v4-p1-handoff.md`

- [ ] **Step 1: Viết hướng dẫn chạy lại** cho AI test: commit, lệnh build/test, danh sách test mới theo từng mục spec, các quyết định R1–R5, và danh sách báo cáo QA cũ không còn đúng (Khiên 5312b1c, P0 Dịch Bệnh, Lỗ Sâu, Force Castle) theo bảng trong spec.
- [ ] **Step 2: Chạy toàn bộ lần cuối:** `npm run build -w shared && npm exec -- vitest run shared/src prototypes/weird-skills --maxWorkers=4 && npm test -w web`. Kỳ vọng: 0 đỏ.
- [ ] **Step 3: Commit** `Bàn giao giai đoạn 1 cho QA`.
