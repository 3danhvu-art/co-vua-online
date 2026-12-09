# Xem lại ván đấu, giải thích nước đi, thanh đánh giá: Kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Màn xem lại ván kiểu tóm tắt + từng nước, 10 loại nước, câu giải thích tự suy, sách khai cuộc, công tắc đánh giá cho cả ván chung máy.

**Architecture:** Stockfish trong trình duyệt trả 2 đường đi (MultiPV 2). Một lớp thuần tính "sự kiện" của mỗi nước (`facts.ts`, dùng chess.js), từ đó `classify.ts` xếp loại và `explain.ts` viết câu. `useAnalysis` ghép tất cả; giao diện chỉ hiển thị.

**Tech Stack:** TypeScript, React 19, Vitest + Testing Library (jsdom), chess.js 1.4, react-chessboard 5, Stockfish.js (UCI).

**Spec:** `docs/superpowers/specs/2026-12-09-xem-lai-van-design.md`

## Global Constraints

- Chỉ cờ vua thường; không đụng `shared/src/weird` hay `web/src/weird`.
- Không có thanh đánh giá / phân tích trong ván online đang diễn ra (không sửa gì trong `web/src/online/`).
- Độ sâu phân tích giữ `12`; MultiPV `2`.
- Ngưỡng `drop` (điểm phần trăm, phía người đi): Xuất sắc `< 2`, Tốt `< 5`, Thiếu chính xác `< 10`, Sai lầm `< 20`, còn lại Sai lầm nghiêm trọng.
- Giá trị quân: Tốt 1, Mã 3, Tượng 3, Xe 5, Hậu 9 (Vua không tính). Tên quân: Tốt, Mã, Tượng, Xe, Hậu, Vua.
- Đường đi của máy dùng tối đa 6 nửa nước (mục Câu giải thích); "Xem đường đi" chạy 3–5 nửa nước, cách nhau ~0,6 giây.
- Câu chữ hiển thị đúng nguyên văn bản thiết kế (mục Task 4); chữ giao diện tiếng Việt.
- Không dùng hình hay icon của chess.com; CSS tạm trong `web/src/analysis/analysis.css`.
- Sách khai cuộc: `lichess-org/chess-openings` (CC0), tên giữ tiếng Anh, có ghi công.
- Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Ván kết thúc bằng chiếu hết / hoà:** thế cuối không có đường đi của máy (`finalEval`). Nước cuối vẫn được xếp loại và có câu ("Chiếu hết!"), không lỗi. Test ở Task 3 và Task 4.
2. **Chỉ có một nước hợp lệ:** máy trả 1 đường, `secondGap` là `null`. Nước đó không bao giờ là "Tuyệt". Test ở Task 3.
3. **Phong cấp** (UCI 5 ký tự, ví dụ `e7e8q`) trong nước đi và trong đường đi: đổi sang SAN đúng, không tính là hy sinh. Test ở Task 2 và Task 5.
4. **Không tải được `openings.json`:** không có loại "Theo sách", phần còn lại vẫn chạy và không báo lỗi máy cờ. Test ở Task 5.
5. **Người chơi bấm khi máy chưa phân tích xong:** ô đếm hiện số đã có, nước chưa xong hiện "đang phân tích…", "Xem đường đi" ẩn. Chuyển nước khi đường đi đang chạy thì dừng và trả về đúng thế. Test ở Task 6.

---

### Task 1: Máy cờ trả 2 đường đi

**Files:**
- Modify: `web/src/bot/engine.ts`
- Test: `web/src/bot/engine.test.ts`

**Interfaces:**
- Produces:
  - `type Line = { score: Score; moves: string[] }` (điểm theo phía đến lượt; `moves` dạng UCI).
  - `type Analysis = { score: Score; best: string | null; lines: Line[] }`. `score`/`best` lấy từ đường 1. `lines` có 0–2 phần tử, theo thứ tự `multipv`.
  - `Engine.analyse(uciMoves: readonly string[], depth: number, multipv?: number): Promise<Analysis>`. Mặc định `multipv = 1`.

- [ ] **Step 1: Write the failing test** `'đọc 2 đường đi khi multipv 2'`. Sau `uciok`, gọi `analyse(['e2e4'], 12, 2)`. Kiểm tra lệnh gửi có `setoption name MultiPV value 2`. Worker nói:
  - `info depth 12 multipv 1 score cp 30 pv e7e5 g1f3 b8c6`
  - `info depth 12 multipv 2 score cp 10 pv c7c5 g1f3`
  - `info depth 12 multipv 1 score cp 25 upperbound pv e7e5` (phải bị bỏ qua)
  - `bestmove e7e5`

  Kết quả bằng `{ score: { cp: 30 }, best: 'e7e5', lines: [{ score: { cp: 30 }, moves: ['e7e5','g1f3','b8c6'] }, { score: { cp: 10 }, moves: ['c7c5','g1f3'] }] }`.

  Thêm test `'mặc định 1 đường và báo MultiPV 1'`: lệnh gửi có `setoption name MultiPV value 1`, và `lines` có 1 phần tử. Một dòng `info` không có `multipv` được coi là đường 1.
- [ ] **Step 2:** `npx vitest run src/bot/engine.test.ts` (trong `web/`). FAIL.
- [ ] **Step 3:** Sửa `analyse`. Gửi `setoption name MultiPV value {n}` mỗi lần gọi. Dòng `info` có `pv` và không có `lowerbound`/`upperbound` sẽ ghi đè đường theo số `multipv`. `bestMove` gửi `setoption name MultiPV value 1` trước lệnh `go`.
- [ ] **Step 4:** Chạy lại; cả file PASS.
- [ ] **Step 5:** Commit `feat(analysis): engine returns two principal variations`.

### Task 2: Công cụ quân cờ (vật chất, SEE, chạy đường đi)

**Files:**
- Create: `web/src/analysis/material.ts`
- Test: `web/src/analysis/material.test.ts`

**Interfaces:**
- Produces:
  - `VALUE: Record<PieceSymbol, number>` (`k: 0`), `PIECE_NAME: Record<PieceSymbol, string>`.
  - `balance(chess: Chess, color: Color): number`: tổng giá trị quân `color` trừ quân đối thủ.
  - `seeLoss(chess: Chess, square: Square): number`: số điểm phe chủ quân trên `square` mất nếu đối thủ bắt đầu đổi quân ở ô đó (đổi quân tĩnh, bỏ qua tia xuyên, mỗi bên được dừng khi bất lợi). Trả `0` nếu ô trống hoặc không bị tấn công. Dùng `chess.attackers(square, color)`.
  - `playLine(fen: string, uci: readonly string[], max = 6): { chess: Chess; san: string[]; captured: { color: Color; type: PieceSymbol }[] }`: chạy tối đa `max` nửa nước. Nếu nửa nước cuối là ăn quân và đường còn nước, chạy tiếp đến tối đa `max + 2` khi các nước vẫn là ăn quân. Dừng êm khi gặp nước không hợp lệ.
  - `uciToSan(fen: string, uci: string): string | null`.

- [ ] **Step 1: Write the failing tests:**
  - `balance` ở thế đầu ván `= 0`; sau `1.e4 d5 2.exd5` `= 1` cho trắng.
  - `seeLoss` với Mã trắng ở e5 bị Tốt đen d6 tấn công và có Tốt d4 bảo vệ là `2` (mất Mã 3, lấy lại Tốt 1). Với Xe không ai tấn công là `0`.
  - `playLine` từ thế `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4` với đường `f3e5 d8g5 e5f7 g5g2` cho `san[0] === 'Nxe5'`, và `captured` chứa Tốt đen e5.
  - `uciToSan(fen của 7k/4P3/8/8/8/8/8/4K3 w, 'e7e8q') === 'e8=Q+'`.
- [ ] **Step 2:** Chạy, FAIL.
- [ ] **Step 3:** Cài đặt các hàm trên bằng chess.js (`new Chess(fen)`, `.move({from,to,promotion})` trong try/catch).
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(analysis): material, exchange and line helpers`.

### Task 3: Sự kiện của một nước và 10 loại nước

**Files:**
- Create: `web/src/analysis/facts.ts`, `web/src/analysis/classify.ts`
- Modify: `web/src/analysis/judge.ts` (`MoveKind`, `KINDS` mở rộng; bỏ `judgeMove` sau khi Task 5 thôi dùng)
- Test: `web/src/analysis/facts.test.ts`, `web/src/analysis/classify.test.ts`

**Interfaces:**
- Consumes: Task 1 `Analysis`/`Line`, Task 2 helpers, `Eval` mở rộng ở đây: `Eval = { score: Score; best: string | null; lines: Line[] }` (điểm `score` theo phía TRẮNG; `lines[i].score` giữ theo phía đến lượt).
- Produces:
  - `MoveKind = 'book' | 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'miss' | 'mistake' | 'blunder'`.
  - `KINDS: Record<MoveKind, { label: string; mark: string }>` với nhãn/ký hiệu: Theo sách `Sách`, Thiên tài `!!`, Tuyệt `!`, Tốt nhất `★`, Xuất sắc `''`, Tốt `''`, Thiếu chính xác `?!`, Bỏ lỡ `✗`, Sai lầm `?`, Sai lầm nghiêm trọng `??`.
  - `KIND_ORDER: MoveKind[]` = `brilliant, great, book, best, excellent, good, inaccuracy, mistake, miss, blunder` (thứ tự hàng trong bảng tóm tắt).
  - `type Facts` (trong `facts.ts`):
    - `{ mover: Color; lan: string; san: string; isBest: boolean; drop: number; beforeWin: number; afterWin: number; secondGap: number | null; book: boolean; sacrifice: PieceSymbol | null;`
    - `mate: boolean; mateFound: number | null; mateMissed: number | null; mateAllowed: number | null;`
    - `lost: { piece: PieceSymbol; square: Square; undefended: boolean } | null; gained: PieceSymbol | null; missedGain: PieceSymbol | null; evenTrade: boolean;`
    - `better: { san: string; lan: string; score: Score; line: string[]; reason: { mate: number } | { gain: PieceSymbol } | null } | null }` (`score` theo phía trắng)
    - `beforeWin`/`afterWin` là xác suất thắng **phía người đi**.
  - `moveFacts(fenBefore: string, lan: string, before: Eval, after: Eval, book: boolean): Facts`.
  - `classify(f: Facts): MoveKind` (trong `classify.ts`).

Quy tắc (nguyên văn bản thiết kế; xét từ trên xuống):
- `book` → `'book'`.
- (`isBest` hoặc `drop < 2`) và `sacrifice` và `afterWin ≥ 50` và `beforeWin < 90` → `'brilliant'`.
- `isBest` và `secondGap !== null && secondGap ≥ 10` và `10 < beforeWin < 90` → `'great'`.
- `isBest` → `'best'`; `drop < 2` → `'excellent'`; `< 5` → `'good'`; `< 10` → `'inaccuracy'`.
- `(mateMissed !== null || missedGain có giá trị ≥ 3)` và `lost === null` → `'miss'`.
- `< 20` → `'mistake'`; còn lại → `'blunder'`.

Cách tính `Facts` (những điều chữ ký không tự quyết):
- `drop`: như `judgeMove` cũ (0 nếu `isBest`, không âm).
- `secondGap = win(lines[0]) − win(lines[1])` theo phía người đi ở thế trước; `null` khi thiếu đường 2.
- `sacrifice`: bằng `null` nếu nước là phong cấp hoặc ăn quân có giá trị lớn hơn quân vừa đi. Ngược lại, là loại quân (giá trị ≥ 3) của người đi có `seeLoss ≥ 2` sau nước đi, với điều kiện trước nước đi quân đó (ở ô cũ) có `seeLoss < 2`.
- Chiếu hết:
  - `mate`: thế sau là chiếu hết.
  - `mateFound`: điểm thế sau là `mate` có lợi cho người đi, lấy `|mate|`.
  - `mateMissed`: điểm thế trước là `mate` có lợi cho người đi, còn thế sau thì không.
  - `mateAllowed`: điểm thế sau là `mate` có lợi cho đối thủ.
- Vật chất:
  - `b0 = balance(thế trước, mover)`.
  - `b1 = balance(sau nước đi + playLine(after.lines[0]))`.
  - `bBest = balance(playLine(thế trước, before.lines[0]))`.
  - `lost` khi `b0 − b1 ≥ 2`: lấy quân giá trị lớn nhất của người đi bị ăn trên đường đi; `undefended = seeLoss` tại ô đó ngay sau nước đi `> 0` và quân không có người bảo vệ.
  - `gained` khi nước ăn quân và `b1 − b0 ≥ 2`.
  - `evenTrade` khi nước ăn quân và `b1 === b0`.
  - `missedGain` khi `bBest − b0 ≥ 3` và `b1 < bBest − 2`: là quân lớn nhất của đối thủ bị ăn trên đường tốt nhất.
- `better`: `null` nếu `isBest`. Ngược lại, `san` là nước đầu của `before.lines[0]`; `line` là tối đa 5 SAN của đường đó; `reason` là `{mate}` nếu đường tốt nhất có chiếu hết, `{gain}` nếu `bBest − b0 ≥ 2`.
- Thế sau đã kết thúc (`after.lines` rỗng): `secondGap` vẫn từ thế trước, các trường vật chất dựa trên thế sau không chạy đường.

- [ ] **Step 1: Write the failing tests** trong `classify.test.ts`: dựng `Facts` bằng hàm `facts(patch)` với mặc định trung tính, mỗi quy tắc một test.
  - `book` thắng cả `isBest`.
  - Brilliant cần `afterWin ≥ 50`: 49 thì là `'best'`.
  - Great với `secondGap 10`, `beforeWin 50`; `secondGap null` thì không phải Great.
  - Great bị chặn khi `beforeWin 95`.
  - Ngưỡng `drop` 1.9/4.9/9.9/19.9/20.
  - Miss thay Sai lầm khi `missedGain: 'r'`; nhưng là `'blunder'` khi `lost` khác `null`.
- [ ] **Step 2:** Trong `facts.test.ts`, dùng thế thật và `Eval` giả (điểm và `lines` tự dựng):
  - **Hy sinh:** sau `1.e4 e5 2.Nf3 Nc6`, nước `3.Nd4` (Mã đi vào ô Tốt e5 tấn công; đổi quân thiệt 2) cho `sacrifice === 'n'`. Nước `3.Bc4` cho `sacrifice === null`.
  - **Để mất quân:** sau `1.e4 e5 2.Qh5 Nc6 3.Qxf7+?? Kxf7`, nước `Qxf7+` có `lost.piece === 'q'`.
  - **Bỏ lỡ ăn quân:** khi trước nước đi có Xe đen treo và `before.lines[0]` ăn nó, nước đi khác cho `missedGain === 'r'`.
  - **Chiếu hết:** `1.f3 e5 2.g4 Qh4#`: `mate === true`, `mateFound === null`. Thế sau không có `lines`, không lỗi.
  - **Một nước hợp lệ:** `lines` 1 phần tử thì `secondGap === null`.
- [ ] **Step 3:** FAIL → cài đặt `facts.ts`, `classify.ts`, mở rộng `judge.ts` → PASS (`npx vitest run src/analysis`).
- [ ] **Step 4:** Commit `feat(analysis): move facts and ten move kinds`.

### Task 4: Câu giải thích

**Files:**
- Create: `web/src/analysis/explain.ts`
- Test: `web/src/analysis/explain.test.ts`

**Interfaces:**
- Consumes: `Facts`, `MoveKind`, `PIECE_NAME`, `scoreLabel`.
- Produces: `explain(f: Facts, kind: MoveKind, opening: string | null, before: Score, after: Score): { main: string; better: string | null }`. `before`/`after` là điểm theo phía trắng, dùng cho câu dự phòng.

Câu chính lấy mẫu đầu tiên khớp. Các mẫu có dấu (*) chỉ dùng khi `kind` là `inaccuracy | miss | mistake | blunder` (gọi là "nước kém"):
1. `mate` → `Chiếu hết!`
2. `mateFound` và kind ∈ {best, great, brilliant, excellent} → `Tìm ra đòn chiếu hết trong {n} nước.`
3. `mateMissed` → `Bỏ lỡ đòn chiếu hết trong {n} nước.`
4. (*) `mateAllowed` → `Cho đối thủ cơ hội chiếu hết trong {n} nước.`
5. `kind === 'book'` → `Nước theo sách khai cuộc: {opening}.` (`opening` null thì `Nước theo sách khai cuộc.`)
6. `kind === 'brilliant'` → `Hy sinh {Quân} để giành thế mạnh.`
7. `kind === 'great'` → `Nước duy nhất giữ được thế {ưu thế khi afterWin ≥ 60, ngược lại cân bằng}.`
8. (*) `lost`: nếu `undefended` → `{Quân} ở {ô} không được bảo vệ.`, ngược lại → `Để mất {Quân}.`
9. `gained` → `Ăn được {Quân}, không mất gì.`
10. `missedGain` → `Bỏ lỡ cơ hội ăn {Quân}.`
11. `evenTrade` → `Đổi quân ngang giá.`
12. Dự phòng: nước kém → `Thế cờ xấu đi: {scoreLabel(before)} → {scoreLabel(after)}.`, còn lại → `Giữ thế cờ tốt.`

Câu phụ:
- `better` null hoặc `kind` ∈ {book, best, great, brilliant} → `null`.
- Ngược lại: `Tốt hơn: {san} ({scoreLabel(better.score)})`. Thêm `, chiếu hết trong {n} nước.` hoặc `, ăn được {Quân}.` theo `reason`; không có `reason` thì thêm `.`.

- [ ] **Step 1: Write the failing tests**, mỗi mẫu một test với `Facts` dựng tay, kiểm tra đúng nguyên văn. Có thêm:
  - Nước `'best'` có `lost` vẫn ra `Giữ thế cờ tốt.`, không ra "Để mất".
  - `better` có `reason {gain:'n'}` ra `Tốt hơn: Nxe5 (+1.5), ăn được Mã.`
- [ ] **Step 2:** FAIL → cài đặt → PASS.
- [ ] **Step 3:** Commit `feat(analysis): template move explanations`.

### Task 5: Sách khai cuộc và `useAnalysis` mới

**Files:**
- Create: `web/scripts/build-openings.mjs`, `web/public/openings.json` (sinh ra), `web/public/openings-LICENSE.txt`, `web/src/analysis/openings.ts`
- Modify: `web/src/analysis/useAnalysis.ts`
- Test: `web/src/analysis/openings.test.ts`, `web/src/analysis/useAnalysis.test.tsx`

**Interfaces:**
- Produces:
  - `type Opening = { eco: string; name: string }`; `type Book = Map<string, Opening>`. Khoá là 4 trường đầu của FEN theo chess.js.
  - `loadBook(): Promise<Book>`: fetch `${BASE_URL}openings.json` (định dạng `{ [key]: [eco, name] }`), lưu tạm cho cả phiên.
  - `bookInfo(book: Book, moves: readonly string[]): { plies: number; opening: Opening | null }`: `plies` là số nước liên tiếp từ đầu ván cho thế có trong sách; `opening` là mục của nước cuối cùng trong số đó.
  - `type Reviewed = { kind: MoveKind; drop: number; main: string; better: string | null; betterLan: string | null; betterLine: string[] }`.
  - `useAnalysis(moves: readonly string[], enabled: boolean, options?: { createEngine?: () => Engine; order?: 'latest' | 'fromStart'; loadBook?: () => Promise<Book> }): { evals: (Eval | undefined)[]; reviewed: (Reviewed | undefined)[]; opening: Opening | null; progress: { done: number; total: number }; failed: boolean; retry(): void }`. Mặc định `order = 'latest'`.

- [ ] **Step 1: Script sách** `web/scripts/build-openings.mjs`. Chạy bằng `node scripts/build-openings.mjs` trong `web/`:
  - Tải `a.tsv`…`e.tsv` từ `https://raw.githubusercontent.com/lichess-org/chess-openings/master/`.
  - Cột `eco`, `name`, `pgn`. Đi từng `pgn` bằng chess.js, ghi khoá của thế cuối thành `[eco, name]`; khoá trùng thì giữ mục đầu.
  - Ghi ra `public/openings.json`.
  - Ghi `public/openings-LICENSE.txt`: nguồn, CC0, ngày tải.
  - **Bước này tải file từ mạng: hỏi người dùng trước khi chạy.**
  - Kiểm tra: file có hơn 3000 khoá; khoá của thế sau `1.e4 e5 2.Nf3 Nc6 3.Bc4` có tên chứa `Italian`.
- [ ] **Step 2: Failing tests** `openings.test.ts`, với sách nhỏ dựng tay:
  - `bookInfo` của `['e4','e5','Nf3','a6']` cho `plies 3`.
  - Ván rỗng cho `{ plies: 0, opening: null }`.
- [ ] **Step 3: Failing tests** `useAnalysis.test.tsx`, dùng `renderHook` với máy giả và sách giả:
  - (a) `order 'fromStart'` hỏi máy theo thứ tự thế 0, 1, 2…; mỗi lần gọi `analyse(_, 12, 2)`; `progress` tăng tới `{ done: n+1, total: n+1 }`.
  - (b) `reviewed[0].kind === 'book'` khi nước đầu có trong sách.
  - (c) `loadBook` reject thì không có `'book'`, `failed === false`, vẫn có `reviewed`.
  - (d) Ván `f3 e5 g4 Qh4#`: `reviewed[3].main === 'Chiếu hết!'`.
  - (e) Đường đi có phong cấp: `betterLine` là SAN như `e8=Q+`.
- [ ] **Step 4:** FAIL → cài đặt:
  - Lưu `Eval` có `lines`; `order` quyết định chiều vòng lặp.
  - `progress.done` đếm số thế đã có trong bộ nhớ tạm.
  - `reviewed[i]` tính khi có `evals[i]` và `evals[i+1]`, qua `moveFacts` → `classify` → `explain`. `book` lấy từ `i < plies`.
  - Bỏ `judgeMove` và `Judged`.
- [ ] **Step 5:** PASS cả thư mục `src/analysis`.
- [ ] **Step 6:** Commit `feat(analysis): opening book and reviewed moves`.

### Task 6: Màn xem lại (tóm tắt + từng nước)

**Files:**
- Create: `web/src/analysis/ReviewSummary.tsx`, `web/src/analysis/MoveCard.tsx` (thay `Verdict` trong `parts.tsx`)
- Modify: `web/src/analysis/Review.tsx`, `web/src/analysis/parts.tsx`, `web/src/GameBoard.tsx` (thêm `marks`), `web/src/analysis/analysis.css`
- Test: `web/src/analysis/Review.test.tsx`, `web/src/GameBoard.test.tsx` (tạo nếu chưa có)

**Interfaces:**
- Consumes: `useAnalysis(..., { order: 'fromStart' })`, `Reviewed`, `KINDS`, `KIND_ORDER`, `accuracy`.
- Produces:
  - `GameBoard` thêm prop `marks?: Record<string, { text: string; kind: MoveKind }>`. Vẽ qua `squareRenderer`, tự áp `squareStyles` và giữ `position: relative`, như `WeirdBoard`. Dấu là `<span class="move-mark k-{kind}">`.
  - `MoveCard({ san, reviewed }: { san: string | undefined; reviewed: Reviewed | undefined })`: hiện `Đầu ván`, `{san}: đang phân tích…`, hoặc `{san}{mark} {label}` + `main` + `better`.
  - `ReviewSummary({ reviewed, opening, progress, onOpen })`, với `onOpen(step: number)`.
  - `Review` giữ props cũ; có thêm nút `← Tóm tắt`.

Hành vi:
- **Màn tóm tắt:**
  - Dòng `Khai cuộc: {name} ({eco})` khi có.
  - Dòng `Độ chính xác`.
  - 10 hàng theo `KIND_ORDER`. Mỗi ô đếm là nút, `aria-label="{label} của {Trắng|Đen}: {n}"`. Bấm thì `onOpen(chỉ số nước đầu tiên loại đó + 1)`. Ô bằng 0 thì bị vô hiệu.
  - `role="progressbar"` `Đang phân tích {done}/{total}` khi chưa xong.
  - Nút `Xem lại` luôn bấm được; nó mở nước 1.
- **Màn từng nước:**
  - Mũi tên xanh `#4c9f50` từ `betterLan` (chỉ khi nước vừa đi có `better`). Bỏ mũi tên `evals[step].best`.
  - `marks` trên ô đích của nước vừa đi.
  - Nút `Xem đường đi` / `Dừng` khi có `betterLine`. Bàn hiện `moves.slice(0, step-1)` cộng dần từng SAN của `betterLine`, mỗi ~600 ms. Chuyển nước hoặc bấm `Dừng` thì trả về.
  - Danh sách nước: mỗi nước là nút có lớp `k-{kind}`, bấm để nhảy tới.
  - Phím `ArrowLeft`/`ArrowRight` trên `window` để lùi/tiến.
  - Dòng ghi công: `Sách khai cuộc: lichess-org/chess-openings (CC0)`.

- [ ] **Step 1: Failing tests**, viết lại `Review.test.tsx`. Mock `Chessboard` để giữ `options`, như `LocalGame.test`. Máy giả trả `lines`; sách giả rỗng.
  - Mở ra là màn tóm tắt. Sau khi xong, `progressbar` biến mất, ô `Sai lầm nghiêm trọng của Trắng: 1` có với ván `f3 e5 g4 Qh4#`.
  - Bấm ô đó thì `status` là `2. g4` (bước 3), và có chữ `g4??`.
  - `Xem đường đi`: dùng `vi.useFakeTimers()`, sau 600 ms `options.position` khác thế trước nước đi. Bấm `Nước sau` thì đường dừng, vị trí bằng FEN thế sau nước 3.
  - Khi `analyse` chưa trả lời (promise treo), bấm `Xem lại`: có `đang phân tích…`, không có nút `Xem đường đi`.
  - `ArrowLeft` lùi một nước.
- [ ] **Step 2:** `GameBoard.test.tsx`: `marks={{ e4: { text: '??', kind: 'blunder' } }}` → `squareRenderer` của ô `e4` vẽ chữ `??` với lớp `k-blunder`.
- [ ] **Step 3:** FAIL → cài đặt → PASS (`npx vitest run src/analysis src/GameBoard.test.tsx`).
- [ ] **Step 4:** Commit `feat(analysis): review summary, move cards and best line playback`.

### Task 7: Công tắc đánh giá cho máy và chơi chung máy

**Files:**
- Create: `web/src/analysis/settings.ts`
- Modify: `web/src/bot/BotGame.tsx`, `web/src/LocalGame.tsx`
- Test: `web/src/bot/BotGame.test.tsx`, `web/src/LocalGame.test.tsx`

**Interfaces:**
- Produces: `loadShowEval(storage: Storage): boolean`, `saveShowEval(storage: Storage, on: boolean): void`. Khoá là `co-vua:hien-danh-gia`; lỗi đọc/ghi thì trả `false` hoặc bỏ qua.
- Consumes: `useAnalysis(moves, on, { createEngine })` (`order` mặc định `'latest'`), `MoveCard`, `EvalBar`, `Review`.

- [ ] **Step 1: Failing tests**
  - `LocalGame`: có checkbox `Hiện đánh giá`. Bật rồi render lại thì vẫn bật (localStorage). Khi bật thì có `role="meter"`.
  - Ván kết thúc (`f3 e5 g4 Qh4#` nạp từ storage) có nút `Phân tích ván`, mở ra màn tóm tắt, và nút `← Về ván cờ` để quay lại.
  - `LocalGame` nhận prop `createEngine?: () => Engine` để test thay máy.
  - `BotGame`: trạng thái công tắc cũng nhớ qua `loadShowEval`.
- [ ] **Step 2:** FAIL → cài đặt. `BotGame` đổi `Verdict` thành `MoveCard`. `LocalGame` hiện `MoveCard` cho nước vừa đi khi bật.
- [ ] **Step 3:** `npm test` trong `web/` → toàn bộ PASS; `npx tsc -b` sạch.
- [ ] **Step 4:** Commit `feat(analysis): evaluation toggle for local games`.

### Task 8: Kiểm tra thật và bàn giao giao diện

**Files:**
- Create: `docs/ban-giao/2026-12-09-xem-lai-van-cho-ai1.md`

- [ ] **Step 1:** `npm test` (gốc repo) và `npm run build --workspace web`. Cả hai sạch.
- [ ] **Step 2:** Mở bản dev (`preview_start` tên `web`) và kiểm tra:
  - Chơi chung máy ván `1.f3 e5 2.g4 Qh4#`, bấm `Phân tích ván`. Bảng đếm điền dần; `g4` ra `??` kèm câu "Cho đối thủ cơ hội chiếu hết trong 1 nước."; `Xem đường đi` chạy.
  - Ván mở đầu `1.e4 e5 2.Nf3 Nc6 3.Bc4` hiện `Khai cuộc: Italian Game`.
  - Màn 360px không tràn ngang.
  - Ghi thời gian phân tích một ván ~40 nước.
- [ ] **Step 3:** Viết tài liệu bàn giao cho AI 1:
  - danh sách màn và thành phần (`ReviewSummary`, `MoveCard`, `move-mark`, `EvalBar`, `Chart`, danh sách nước);
  - lớp CSS `k-{kind}` và 10 màu tạm đang dùng;
  - chỗ cần icon pixel cho 10 loại nước;
  - lưu ý không dùng icon của chess.com.
- [ ] **Step 4:** Commit `docs: hand off review screens to UI`. Đẩy nhánh `feat/xem-lai-van`; hỏi người dùng có gộp không.
