# Chặng 1: Cờ hai người chung máy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web chơi cờ vua đúng luật cho hai người trên cùng một máy.

**Architecture:** Trạng thái ván là danh sách nước đi (SAN). Các hàm thuần trong `web/src/game/` dựng lại ván bằng `chess.js` (giữ được lịch sử cho luật lặp 3 lần). Giao diện React chỉ hiển thị và gọi các hàm đó.

**Tech Stack:** TypeScript, React 19, Vite, Vitest, chess.js 1.4, react-chessboard 5.

**Spec:** `docs/superpowers/specs/2026-12-08-co-vua-online-design.md`

**Các chặng sau (kế hoạch riêng khi tới):** 2. đăng nhập + online ghép trận (cần Supabase; thêm `server/`, `shared/`). 3. Elo + lịch sử. 4. đưa web lên mạng. 5. app Android.

## Global Constraints

- Giao diện tiếng Việt.
- Dùng được trên màn hình rộng 360px.
- Hoà khi: hết nước đi, lặp 3 lần, 50 nước, không đủ quân chiếu hết.
- Phong cấp được chọn quân (hậu, xe, tượng, mã).

## Review Focus

- Tải lại trang giữa ván: ván được giữ nguyên.
- Dữ liệu đã lưu bị hỏng: mở ván mới, không trắng trang.
- Đi tiếp sau khi ván kết thúc: bị từ chối.
- Huỷ hộp chọn phong cấp: bàn cờ không đổi.
- Thả quân ra ngoài bàn: không có gì xảy ra.

---

### Task 1: Luật và trạng thái ván

**Files:** Create `package.json`, `web/package.json`, `web/tsconfig.json`, `web/vite.config.ts`, `web/src/game/game.ts`, `web/src/game/storage.ts`; Test `web/src/game/game.test.ts`, `web/src/game/storage.test.ts`.

**Produces:**
- `type Promotion = 'q' | 'r' | 'b' | 'n'`
- `type Status = { over: false; turn: 'w' | 'b'; check: boolean } | { over: true; winner: 'w' | 'b' | null; reason: 'checkmate' | 'stalemate' | 'threefold' | 'fifty' | 'insufficient' }`
- `replay(moves: readonly string[]): Chess` (ném lỗi nếu có nước sai)
- `getStatus(moves): Status`, `statusText(status): string`
- `needsPromotion(moves, from: string, to: string): boolean`
- `playMove(moves, from, to, promotion?: Promotion): string[] | null` (null nếu sai luật, ván đã kết thúc, hoặc thiếu quân phong cấp)
- `targetsFrom(moves, square: string): string[]`
- `saveMoves(store: Storage-like, moves)`, `loadMoves(store): string[]` (hỏng thì `[]`)

- [ ] Viết test: nước hợp lệ/sai; chiếu hết nhanh nhất (f3 e5 g4 Qh4#) → winner `b`; lặp 3 lần; hết nước đi; không đủ quân; luật 50 nước; nhập thành; bắt tốt qua đường; phong cấp; đi sau khi hết ván → null; lưu/đọc; dữ liệu hỏng → `[]`.
- [ ] Chạy `npm test`, thấy FAIL.
- [ ] Viết `game.ts`, `storage.ts`.
- [ ] Chạy `npm test`, PASS. Commit `feat: game rules and storage`.

### Task 2: Giao diện

**Files:** Create `web/index.html`, `web/src/main.tsx`, `web/src/App.tsx`, `web/src/PromotionPicker.tsx`, `web/src/MoveList.tsx`, `web/src/styles.css`, `README.md`; Test `web/src/App.test.tsx`.

**Consumes:** toàn bộ hàm ở Task 1.

- Bấm để đi và kéo thả; chấm chỉ ô đi được; dòng trạng thái; danh sách nước đi; nút "Ván mới" (hỏi lại nếu ván đang dở) và "Xoay bàn".
- [ ] Viết test (giả lập `react-chessboard`): đi bằng bấm ô; thả ra ngoài bàn (`targetSquare: null`) không đổi; huỷ phong cấp không đổi; tải lại giữ ván.
- [ ] Chạy test FAIL, viết giao diện, chạy test PASS.
- [ ] `npm run build` thành công.
- [ ] Chạy thử trên trình duyệt ở khổ máy tính và 360px. Commit `feat: local two-player board`.
