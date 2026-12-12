# Weird với máy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chơi Weird (kỹ năng + thời tiết) với máy ở 3 mức, không tính điểm, mở từ khung "Chơi thường" trên menu.

**Architecture:** Mở rộng engine `analyseWeird` có sẵn thành một bộ tìm kiếm cho bot (`shared/src/weird/bot/`): ngân sách thời gian/nút, tìm tĩnh, bảng chuyển vị, trả ứng viên có điểm; một hàm chọn nước theo mức. Trình duyệt chạy nó trong Web Worker, chỉ gửi `WeirdHintSnapshot`; trang bot thử ứng viên lần lượt bằng `playWeird` trên trạng thái thật.

**Tech Stack:** TypeScript, npm workspaces (shared, web), React 19, Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-weird-voi-may-design.md` (bản 3)

## Global Constraints

- Worker chỉ nhận `WeirdHintSnapshot` (từ `weirdHintSnapshot(state)` khi tới lượt máy); không bao giờ gửi `WeirdState` thật, `seen`, `rng`, `pending`.
- Tìm kiếm dùng `advanceWeird(state, move, true)` (mô phỏng thời tiết không bốc mới); luật thật dùng `playWeird`.
- Giữ nguyên hành vi `analyseWeird` cho gợi ý/phân tích (MAX_DEPTH 4, MAX_NODES 4096) — bot dùng hàm mới, không nới trần của hàm cũ.
- Mức: Dễ 300 ms, độ sâu ≤ 1; Vừa 1000 ms, độ sâu ≤ 2; Khó 2500 ms, không giới hạn độ sâu (hiệu chỉnh sau đo ~3–4k nút/s ở vòng soát cuối; ban đầu 2/4).
- Ngẫu nhiên: Dễ chọn trong ứng viên kém nước tốt nhất ≤ 150 điểm, và 25% lần chọn một ứng viên kém 150–400 điểm (nếu có); Vừa ≤ 40 điểm; Khó luôn nước tốt nhất. Không bao giờ chọn ứng viên có điểm thua ngay (≤ −MATE/2), kể cả tự thiêu/rơi hố theo hiệu ứng công khai, khi còn ứng viên khác.
- Không tính điểm, không Wpoint, không gửi gì lên server.
- Chữ giao diện có ở 5 ngôn ngữ (vi, en-US, de, zh-CN, zh-TW); en-GB dùng en-US như hiện tại.
- Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

(Bản 2: thêm 4 điểm từ rà soát nhanh của AI training — dự phòng tránh tự mất Vua, ranh giới lượt khi đi lùi, cờ chính xác/cận trong bảng chuyển vị, kết quả khi hết giờ trước độ sâu 1.)

1. Máy đến lượt mà mọi ứng viên đều bị luật thật cấm (`'forbidden'`) → không treo: rơi về nước hợp lệ đầu tiên của `legalMoves` trạng thái thật theo góc nhìn máy, hoặc bỏ lượt nếu `weirdCanPass`. Test ở Task 3.
2. Force Castle của máy (nửa nước thêm) → máy đi tiếp ngay trong cùng lượt, không trả lượt cho người. Test ở Task 3.
3. Người đi lùi khi máy đang nghĩ → phản hồi cũ bị bỏ, không áp vào ván. Test ở Task 3.
4. Tải lại trang giữa ván, kể cả khi đang tới lượt máy → ván dựng lại và máy tiếp tục nghĩ. Test ở Task 4.
5. Ván kết thúc (chiếu hết, Vua bị thiêu/rơi hố, hòa) → máy không được gọi nữa. Test ở Task 3.

---

### Task 1: Bộ tìm kiếm cho bot

**Files:**
- Create: `shared/src/weird/bot/search.ts`
- Test: `shared/src/weird/bot/search.test.ts`
- Modify: `shared/src/weird/index.ts` (export)

**Interfaces:**
- Consumes: `legalMoves`, `advanceWeird`, `weirdStatus`, `positionKey`-tương đương, `evaluateWeirdBaseline`, `WeirdEvaluator` (engine.ts/game.ts).
- Produces:
  - `type Candidate = { move: MoveInput; score: number }` (điểm theo góc bên đang đi ở gốc)
  - `type BotSearch = { candidates: Candidate[]; depth: number; nodes: number }` — `candidates` sắp giảm dần theo điểm, đủ mọi nước gốc.
  - `searchWeirdBot(state: WeirdState, opts: { maxDepth?: number; maxNodes?: number; deadline?: number; now?: () => number; evaluate?: WeirdEvaluator }): BotSearch`

Thuật toán: đào sâu dần từ 1; mỗi vòng duyệt mọi nước gốc (alpha–beta bên dưới) để có điểm từng ứng viên; dừng khi hết `deadline` (so với `now()`, mặc định `Date.now`) hoặc `maxNodes`; giữ kết quả vòng hoàn tất cuối. Trước vòng 1, dựng sẵn danh sách dự phòng: mọi nước gốc theo thứ tự xếp ổn định, điểm = `evaluate` sau đúng 1 nước (không tìm thêm); nếu hết ngân sách giữa vòng 1 thì trả danh sách này với `depth: 0`. Dấu điểm theo `position.turn === rootSide` (Force Castle giữ bên). Tìm tĩnh ở depth 0: nếu bị chiếu thì duyệt mọi nước; ngoài ra duyệt nước ăn quân, nước `extra` (nửa nước thêm của Xe) và bỏ lượt thời tiết; stand-pat bằng `evaluate`. Bảng chuyển vị: `Map` khoá = khoá thế (bàn, lượt, castling, ep, extra, ô thời tiết, `weather.next`, `halfmove`). Mỗi mục ghi `depth`, `score` và `flag: 'exact' | 'lower' | 'upper'`; chỉ dùng điểm khi `depth` đủ và cờ cho phép với cửa sổ hiện tại (exact luôn; lower khi ≥ beta; upper khi ≤ alpha), ngoài ra chỉ dùng nước tốt nhất để xếp. Nút có thế đã gặp trong đường đi hiện tại hoặc trong `seen` công khai được chấm hòa (0) và **không** ghi vào bảng. Nước gốc luôn tìm với cửa sổ đầy (−∞, +∞) để điểm mọi ứng viên là chính xác — mức Dễ/Vừa dựa vào chênh lệch điểm. Xếp nước: nước TT tốt nhất trước, rồi MVV-LVA như `orderValue`.

- [ ] **Step 1: Viết test hỏng**
  - `search: bắt quân Hậu treo` — thế FEN có Hậu đen treo cho Mã trắng; `candidates[0].move` là nước ăn Hậu với `maxDepth: 2`.
  - `search: tìm tĩnh không ăn Hậu được bảo vệ bằng Hậu` — với `maxDepth: 1`, nước Qxd5 bị ăn lại không đứng đầu.
  - `search: đủ ứng viên, sắp giảm dần` — `candidates.length === legalMoves(state).length` và điểm không tăng.
  - `search: Force Castle giữ bên` — thế có Force Castle; nước gốc `forceCastle` được tính với bên đi tiếp là cùng bên (so điểm với tìm kiếm tay 1 nước: không bị đảo dấu).
  - `search: tôn trọng deadline` — `now` giả tăng 100 mỗi lần gọi, `deadline = 500` → trả về với `depth ≥ 1`, không ném.
  - `search: hết giờ giữa vòng 1` — `now` giả vượt deadline ngay sau nút gốc đầu tiên → trả đủ ứng viên, `depth === 0`, nước ăn Hậu treo vẫn đứng đầu.
  - `search: lặp thế chấm hòa, không làm bẩn bảng` — cùng thế ở hai nhánh, một nhánh lặp ba lần: nhánh kia không nhận điểm 0.
  - `search: điểm ứng viên gốc chính xác` — so `candidates` với minimax thuần trên thế nhỏ, `maxDepth: 2`: điểm bằng nhau.
  - `search: thế đã kết thúc` → `candidates` rỗng.
- [ ] **Step 2:** `npm test -w shared -- src/weird/bot/search.test.ts` → FAIL (không có module).
- [ ] **Step 3:** Viết `searchWeirdBot` theo mô tả trên.
- [ ] **Step 4:** Chạy lại → PASS; chạy cả `npm test -w shared` → mọi test cũ vẫn PASS.
- [ ] **Step 5:** Commit `feat(shared): Weird bot search with quiescence and transposition table`.

### Task 2: Bộ chấm thời tiết và chọn nước theo mức

**Files:**
- Create: `shared/src/weird/bot/evaluate.ts`, `shared/src/weird/bot/levels.ts`
- Test: `shared/src/weird/bot/evaluate.test.ts`, `shared/src/weird/bot/levels.test.ts`
- Modify: `shared/src/weird/index.ts`

**Interfaces:**
- Consumes: `searchWeirdBot`, `Candidate` (Task 1); `evaluateWeirdBaseline`; `stateFromHintSnapshot`, `WeirdHintSnapshot`.
- Produces:
  - `evaluateWeirdBot: WeirdEvaluator` = baseline + phần thời tiết.
  - `type BotLevel = 'easy' | 'medium' | 'hard'`; `LEVELS: Record<BotLevel, { ms: number; maxDepth?: number; window: number }>` với giá trị ở Global Constraints.
  - `pickCandidate(candidates: Candidate[], level: BotLevel, random: () => number): Candidate[]` — trả danh sách đã sắp lại: ứng viên được chọn đứng đầu, các ứng viên còn lại theo điểm (để bên gọi thử lần lượt).
  - `chooseBotMove(snapshot: WeirdHintSnapshot, level: BotLevel, random?: () => number, now?: () => number): Candidate[]`

Phần thời tiết (theo quân, cộng cho bên mình, trừ cho đối thủ): cháy bỏng `burn` → phạt `[0, 20, 50, 100, 250][burn]` × tỉ lệ giá trị quân (Vua dùng 900); choáng −15 mỗi lượt; suy yếu −10; đóng băng −20 (không thể đi) nhưng Vua đóng băng không phạt thêm; đứng trên ô thảm lửa −30; Vua đứng kề (Chebyshev 1) ô hố −40.

- [ ] **Step 1: Test hỏng**
  - `evaluate: cháy bỏng 4 tệ hơn cháy bỏng 1` (cùng thế, khác `burn`).
  - `evaluate: đối xứng` — `evaluateWeirdBot(s,'w') === -evaluateWeirdBot(s,'b')`.
  - `levels: Khó luôn chọn tốt nhất`; `levels: Vừa chỉ chọn trong cửa sổ 40`; `levels: Dễ với random() = 0.1 chọn nhóm 150–400 khi có`; `levels: không chọn nước thua ngay khi còn nước khác`.
  - `chooseBotMove không đọc seen/rng` — snapshot có thêm trường lạ không làm đổi kết quả; hàm chỉ nhận `WeirdHintSnapshot` (kiểm bằng type).
- [ ] **Step 2:** chạy → FAIL.
- [ ] **Step 3:** Viết `evaluate.ts`, `levels.ts`.
- [ ] **Step 4:** chạy → PASS. Thêm test `levels: tự đấu Khó vs Dễ` — 6 ván, hạt giống 1–6, đổi màu, `maxNodes` cố định thay cho giờ, tối đa 120 nửa nước; Khó thắng ≥ 4, báo số ván chưa xong; timeout 60 s.
- [ ] **Step 5:** Commit `feat(shared): Weird bot evaluator and difficulty levels`.

### Task 3: Worker và bộ điều phối lượt máy

**Files:**
- Create: `web/src/weird/bot.worker.ts`, `web/src/weird/useWeirdBot.ts`
- Test: `web/src/weird/useWeirdBot.test.tsx`

**Interfaces:**
- Consumes: `chooseBotMove`, `BotLevel`, `Candidate` (Task 2); `weirdHintSnapshot`, `playWeird`, `weirdStatus`, `weirdCanPass`, `legalMoves`.
- Produces:
  - Worker message in `{ id: number; snapshot: WeirdHintSnapshot; level: BotLevel }`, out `{ id: number; candidates: Candidate[] }`.
  - `applyBotTurn(state: WeirdState, candidates: Candidate[]): Played` — thuần: thử ứng viên lần lượt bằng `playWeird`, bỏ qua `null`/`'forbidden'`. Nếu hết: duyệt `legalMoves` theo góc nhìn máy (dựng từ `weirdHintSnapshot`), chấm từng nước bằng `advanceWeird(view, move, true)` (mô phỏng, không bốc), loại nước làm Vua máy tự thiêu/rơi hố theo hiệu ứng đã công khai, thử theo thứ tự điểm. Nếu mọi nước đều mất Vua: vẫn đi nước điểm cao nhất (hoặc bỏ lượt nếu `weirdCanPass`) để kết thúc lượt. Trạng thái thật (hạt giống) chỉ dùng trong `playWeird`, không bao giờ để chọn nước. Luôn trả một `Played` khi ván chưa xong.
  - `useWeirdBot({ state, botSide, level, onPlayed }): { thinking: boolean }` — khi `state.turn === botSide` và ván chưa xong: gửi snapshot với id mới; nhận kết quả chỉ khi id khớp id mới nhất và `state` chưa đổi; gọi `onPlayed(played)`. Sau Force Castle (`extra !== null`, vẫn lượt máy) hook tự gửi tiếp. Huỷ Worker khi unmount. Worker được truyền qua tham số `createWorker` để test thay bằng giả.

- [ ] **Step 1: Test hỏng**
  - `applyBotTurn: bỏ qua ứng viên bị cấm` (dựng thế Pawn Boom ẩn làm lộ Vua như test có sẵn trong `shared` → ứng viên đầu `'forbidden'`, kết quả là ứng viên thứ hai; kỹ năng không bị lộ).
  - `applyBotTurn: mọi ứng viên sai → vẫn đi được`.
  - `applyBotTurn: dự phòng tránh tự rơi hố` — Vua máy ở h1, hố ở g1, h2 an toàn, ứng viên rỗng → đi Kh2, không đi Kg1.
  - `applyBotTurn: mọi nước đều mất Vua → vẫn đi một nước`.
  - `useWeirdBot: chỉ gửi snapshot` — worker giả ghi lại thông điệp; khoá của `snapshot` ⊆ khoá `WeirdHintSnapshot` và không có `seen`.
  - `useWeirdBot: phản hồi cũ bị bỏ` — đổi `state` trước khi worker giả trả lời → `onPlayed` không được gọi.
  - `useWeirdBot: Force Castle gửi tiếp cùng lượt`.
  - `useWeirdBot: ván xong không gửi`.
- [ ] **Step 2:** `npm test -w web -- src/weird/useWeirdBot.test.tsx` → FAIL.
- [ ] **Step 3:** Viết worker (như `analysis.worker.ts`, gọi `chooseBotMove`) và hook.
- [ ] **Step 4:** chạy → PASS.
- [ ] **Step 5:** Commit `feat(web): Weird bot worker and turn driver`.

### Task 4: Trang `/weird-bot`

**Files:**
- Create: `web/src/weird/WeirdBot.tsx`, `web/src/weird/WeirdBot.test.tsx`
- Modify: `web/src/App.tsx` (route `accountPage(<WeirdBot />)` ở `/weird-bot`), 5 file `web/src/i18n/messages/*.ts`

**Interfaces:**
- Consumes: `useWeirdBot`, `applyBotTurn` (Task 3); `LoadoutEditor`, `WeirdBoard`, `WeatherBox`, phần nhật ký/bỏ lượt như `WeirdLocal.tsx`; `PRESETS`, `presetFor`, `replayWeird`, `newWeirdGame`.
- Produces: component mặc định `WeirdBot`; key localStorage `co-vua:weird-may`; định dạng lưu `{ v: 1; level: BotLevel; human: Color; white: Loadout; black: Loadout; seed: number; moves: MoveInput[] }`.

Màn cài đặt: chọn mức (Dễ/Vừa/Khó), màu (Trắng/Đen/Ngẫu nhiên), bộ kỹ năng của mình bằng `LoadoutEditor`; máy lấy `presetFor(botColor, PRESETS[random])`. Trong ván: tái dùng khung của `WeirdLocal` (bàn, bảng thời tiết, nhật ký, nút bỏ lượt, "Ván mới"); người không đi được khi `thinking` (hiện "Máy đang nghĩ…"). Đi lùi: dựng lịch sử bằng `replayWeird` để có trạng thái trước mỗi hành động. Chỉ số i là **đầu một lượt của người** khi trạng thái trước hành động i có `turn === human` và `extra === null` (không đứng giữa Force Castle). Ranh giới lượt không suy từ việc `turn` đổi, vì Force Castle và Struggle Round (sự kiện `crown`) có thể giữ nguyên `turn`. Đi lùi cắt `moves` về đầu lượt người gần nhất có ít nhất một hành động của người sau nó; nếu người đang dở Force Castle thì về đầu lượt hiện tại. Không trừ cứng 2. Lưu sau mỗi nước; tải lại dùng `replayWeird` như `WeirdLocal.load`. Không có nút gợi ý/phân tích.

Chữ mới (vi / en-US): `weirdBot.title` "Weird với máy" / "Weird vs computer"; `weirdBot.level` "Mức" / "Level"; `weirdBot.easy` "Dễ"/"Easy"; `weirdBot.medium` "Vừa"/"Medium"; `weirdBot.hard` "Khó"/"Hard"; `weirdBot.color` "Bạn cầm" / "You play"; `weirdBot.random` "Ngẫu nhiên"/"Random"; `weirdBot.start` "Bắt đầu"/"Start"; `weirdBot.thinking` "Máy đang nghĩ…" / "Computer is thinking…"; `weirdBot.undo` "Đi lại" / "Take back". de/zh-CN/zh-TW dịch tương ứng.

- [ ] **Step 1: Test hỏng** (worker giả qua `createWorker`):
  - `WeirdBot: cầm Đen thì máy đi trước`.
  - `WeirdBot: không cho đi khi máy đang nghĩ`.
  - `WeirdBot: đi lại về lượt người gần nhất` (kể cả khi máy vừa Force Castle: lùi qua cả 2 nửa nước).
  - `WeirdBot: người vừa xong Force Castle → đi lại về trước nửa nước đầu`, không dừng ở nước thêm của Xe.
  - `WeirdBot: Struggle Round giữ turn → ranh giới lượt vẫn đúng`.
  - `WeirdBot: tải lại khi tới lượt máy thì máy đi tiếp`.
  - `WeirdBot: bản lưu hỏng → về màn cài đặt`.
- [ ] **Step 2:** chạy → FAIL.
- [ ] **Step 3:** Viết trang, route, chữ.
- [ ] **Step 4:** `npm test -w web` → PASS toàn bộ; `npx tsc -p web --noEmit` sạch.
- [ ] **Step 5:** Commit `feat(web): Weird vs computer page`.

### Task 5: Khung "Chơi thường" trên menu

**Files:**
- Modify: `web/src/ui/pages.tsx` (component menu, trước `<section className="wc-panel wcp-play">`), `web/src/ui/pages.css`, 5 file i18n
- Test: test menu hiện có trong `web/src/ui/` (thêm ca vào file test của pages)

**Interfaces:**
- Consumes: route `/weird-bot` (Task 4).
- Produces: `<section className="wc-panel wcp-casual" aria-labelledby="casual-title">` với tiêu đề `casualPlay`, một `Link` `wc-btn` tới `/weird-bot` (chữ `weirdBot.title`), và một nút khoá `disabled` "Weird online · Sắp có" (`casualWeirdOnline` + `comingSoon`).

Chữ: `casualPlay` "Chơi thường" / "Casual play"; `casualNote` "Không tính điểm, chơi thử thoải mái." / "Unrated — just for fun."; `casualWeirdOnline` "Weird online" / "Weird online".

- [ ] **Step 1: Test hỏng** — `menu: khung Chơi thường đứng trước Trận xếp hạng` (thứ tự trong DOM), `menu: Weird với máy dẫn tới /weird-bot`, `menu: Weird online bị khoá`.
- [ ] **Step 2:** chạy → FAIL.
- [ ] **Step 3:** Thêm khung và CSS dùng token có sẵn (luật `no-hardcoded-colors`).
- [ ] **Step 4:** `npm test -w web` PASS; `npm run build -w web` thành công; mở preview `/menu` (preview.html#/menu) xem khung hiển thị.
- [ ] **Step 5:** Commit `feat(web): casual play box on menu`.
