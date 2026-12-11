# Skin bàn cờ, giai đoạn 1 (nền móng) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cho web đổi được toàn bộ bàn cờ, bộ quân và màu giao diện theo một "skin", nhưng chưa có skin nào ngoài `default`, nên người chơi không thấy gì khác.

**Architecture:** Một registry skin trong TypeScript (`web/src/ui/skin.ts`) đặt `data-skin` trên `<html>` và lưu lựa chọn trong localStorage. Mọi màu đọc từ token CSS trong `theme.css`, skin sau này chỉ ghi đè token trong khối `[data-skin='<id>']`. Hình quân lấy qua `pieceSrcFor(skin)`, đưa xuống component bằng React context.

**Tech Stack:** React 19, Vite, vitest + jsdom + Testing Library, react-chessboard 5, CSS custom properties.

**Spec:** `docs/superpowers/specs/2026-12-11-board-skin-shop-design.md` (mục "Giao diện (web)" và giai đoạn 1 trong "Kế hoạch theo giai đoạn").

## Global Constraints

- Skin chỉ đổi hình, âm thanh, hiệu ứng; không đổi luật hay thông tin trên bàn (spec: không pay-to-win).
- Skin `default` = giao diện Ngày/Đêm hiện tại, giữ nút Ngày/Đêm. Mọi skin khác có một giao diện cố định và ẩn nút Ngày/Đêm.
- Khối CSS của skin dùng selector `[data-skin='<id>']`, không gắn `:root`, để khung xem trước trong shop dùng được trên phần tử con.
- Hình quân của skin: `/art/skins/<id>/pieces/<code>.png`, 40×40; skin không có bộ quân riêng thì dùng `/art/pieces/<code>.png`.
- Khách luôn dùng `default` (giai đoạn này chưa có tài khoản skin, nên mọi người đều là `default`).
- Không đổi màu nhìn thấy của skin `default` ở cả Ngày và Đêm, trừ ô được chọn và ô đích trên bàn react-chessboard (Task 3), chỗ này lấy theo token cho giống bàn pixel.
- Không thêm gói npm mới.

## Review Focus

- localStorage có `wc-skin` là id không còn tồn tại (skin bị gỡ): phải về `default`, không trắng trang. Test ở Task 1.
- localStorage bị chặn (Safari private, iframe): đọc/ghi skin không được ném lỗi. Test ở Task 1.
- Người chơi bấm Ngày/Đêm khi đang dùng skin cố định qua phím tắt hoặc trang cài đặt: `data-theme` vẫn theo skin. Test ở Task 1.
- Đổi skin lúc đang mở ván: quân trên cả hai loại bàn đổi hình ngay, không cần tải lại. Test ở Task 2.
- Màu mới viết cứng lọt vào CSS sau này: test quét CSS ở Task 4 bắt được.

---

### Task 1: Registry skin, lưu lựa chọn và áp lên `<html>`

**Files:**
- Create: `web/src/ui/skin.ts`
- Create: `web/src/ui/skin.test.ts`
- Modify: `web/src/ui/theme.ts` (hàm `applyTheme`)
- Modify: `web/index.html` (script chạy trước khi vẽ)

**Interfaces:**
- Produces:
  - `type SkinDef = { id: string; baseTheme: 'dark' | 'light' | null; pieces: boolean }` (`baseTheme: null` nghĩa là theo Ngày/Đêm)
  - `const SKINS: Record<string, SkinDef>` chỉ có `default: { id: 'default', baseTheme: null, pieces: false }`
  - `getSkin(id: string | undefined, registry = SKINS): SkinDef` (id lạ trả `default`)
  - `loadSkinId(storage?: Storage, registry = SKINS): string` đọc khóa `wc-skin`
  - `saveSkinId(id: string, storage?: Storage, registry = SKINS): void` ghi `wc-skin` và `wc-skin-theme` (= `baseTheme` hoặc xóa khóa nếu null)
  - `applySkin(id: string, root = document.documentElement, registry = SKINS): void` đặt `root.dataset.skin`, và nếu `baseTheme` khác null thì đặt `root.dataset.theme = baseTheme`
  - `skinTheme(root = document.documentElement, registry = SKINS): 'dark' | 'light' | null`

- [ ] **Step 1: Viết test hỏng** trong `web/src/ui/skin.test.ts` (`// @vitest-environment jsdom`), dùng registry thử `{ ...SKINS, night: { id: 'night', baseTheme: 'dark', pieces: true } }`:
  - `loadSkinId` với storage rỗng trả `'default'`; với `wc-skin = 'gone'` trả `'default'`; với `wc-skin = 'night'` trả `'night'`.
  - `loadSkinId` và `saveSkinId` với storage có `getItem`/`setItem` ném lỗi không ném ra ngoài; `loadSkinId` trả `'default'`.
  - `saveSkinId('night', s, reg)` thì `s.getItem('wc-skin') === 'night'` và `s.getItem('wc-skin-theme') === 'dark'`; `saveSkinId('default', s, reg)` thì `wc-skin-theme` là `null`.
  - `applySkin('night', root, reg)` thì `root.dataset.skin === 'night'` và `root.dataset.theme === 'dark'`.
  - Sau `applySkin('night', …)`, gọi `applyTheme('light')` (sửa `applyTheme` để đọc registry thật, nên test này đặt `SKINS.night` tạm bằng `vi.spyOn` hoặc truyền registry; chọn một cách và giữ nhất quán) thì `root.dataset.theme` vẫn là `'dark'`.
  - `applySkin('default', root)` thì `applyTheme('light')` đặt `'light'` như cũ.

- [ ] **Step 2: Chạy test, thấy hỏng**
  Run: `npm test --workspace web -- src/ui/skin.test.ts`
  Expected: FAIL, "Cannot find module './skin'".

- [ ] **Step 3: Viết `skin.ts`**, bọc mọi truy cập storage trong try/catch. Sửa `applyTheme` trong `theme.ts`: dòng cuối thành `root.dataset.theme = skinTheme(root) ?? (choice === 'system' ? systemTheme() : choice)`.

- [ ] **Step 4: Thêm vào script đầu `web/index.html`**, sau khối đọc `wc-theme`: đọc `wc-skin` (chuỗi khác rỗng thì `dataset.skin = giá trị`, không thì `'default'`) và `wc-skin-theme` (`'dark'`/`'light'` thì ghi đè `dataset.theme`). Bọc try/catch như khối cũ. Script này không biết registry; id lạ sẽ được `applySkin` sửa khi React chạy.

- [ ] **Step 5: Chạy test, thấy qua**
  Run: `npm test --workspace web -- src/ui/skin.test.ts src/ui/theme.test.ts`
  Expected: PASS, kể cả các test cũ của `applyTheme`.

- [ ] **Step 6: Commit**
  ```bash
  git add web/src/ui/skin.ts web/src/ui/skin.test.ts web/src/ui/theme.ts web/index.html
  git commit -m "feat(web): skin registry, data-skin và lưu skin đang dùng"
  ```

### Task 2: Context skin, hình quân theo skin, ẩn nút Ngày/Đêm

**Files:**
- Create: `web/src/ui/SkinProvider.tsx`
- Create: `web/src/ui/SkinProvider.test.tsx`
- Modify: `web/src/ui/game-data.tsx:9` (`pieceSrc`)
- Modify: `web/src/App.tsx` (bọc `SkinProvider`, truyền `pieceSrc` từ context thay vì import)
- Modify: `web/src/GameBoard.tsx:19-24` (bỏ hằng `PIECES` cấp module)
- Modify: `web/src/PromotionPicker.tsx`, `web/src/weird/WeirdBoard.tsx`
- Modify: `web/src/ui/components.tsx` (`ThemeToggle`), `web/src/ui/pages.tsx` (`SettingsPage`, khối `wcp-themes`)

**Interfaces:**
- Consumes: `SKINS`, `getSkin`, `loadSkinId`, `saveSkinId`, `applySkin` từ Task 1.
- Produces:
  - `pieceSrcFor(skin: SkinDef): (code: PieceCode) => string` trong `game-data.tsx`; `pieceSrc` cũ giữ lại = `pieceSrcFor(SKINS.default)` cho chỗ không nằm trong provider (logo, test cũ).
  - `SkinProvider({ children, registry? })`: giữ state id skin (khởi tạo bằng `loadSkinId`), gọi `applySkin` trong `useLayoutEffect` khi id đổi.
  - `useSkin(): { skin: SkinDef; setSkin(id: string): void; pieceSrc: (code: PieceCode) => string }`. `setSkin` gọi `saveSkinId` rồi đổi state. Ngoài provider trả skin `default` (để test component cũ không phải bọc).

- [ ] **Step 1: Viết test hỏng** trong `SkinProvider.test.tsx` (jsdom), registry thử có `night` (`pieces: true`):
  - Component con hiện `<img src={useSkin().pieceSrc('wq')}>`: trong provider với id `default` thì src là `/art/pieces/wq.png`; sau `act(() => setSkin('night'))` thì src là `/art/skins/night/pieces/wq.png` và `document.documentElement.dataset.skin === 'night'`.
  - Skin có `pieces: false` dùng `/art/pieces/…`.
  - `ThemeToggle` render trong provider ở skin `night` trả về rỗng (`container.innerHTML === ''`); ở `default` có nút.
  - `SettingsPage` ở skin `night` không có radio `name="theme"`; ở `default` có 3 radio.
  - Trong `GameBoard.test.tsx`, thêm test: render `GameBoard` trong provider, đổi sang `night`, gọi `board.pieces!.wQ!()` và render kết quả, `img` có src `/art/skins/night/pieces/wq.png`.

- [ ] **Step 2: Chạy test, thấy hỏng**
  Run: `npm test --workspace web -- src/ui/SkinProvider.test.tsx src/GameBoard.test.tsx`
  Expected: FAIL, "Cannot find module './SkinProvider'".

- [ ] **Step 3: Viết `SkinProvider.tsx`, `pieceSrcFor`**; trong `GameBoard` dựng `pieces` bằng `useMemo` theo `useSkin().pieceSrc`; `PromotionPicker` và `WeirdBoard` lấy `pieceSrc` từ `useSkin()`; `App.tsx` lấy `pieceSrc` từ `useSkin()` (App phải nằm trong provider, nên bọc ở `main.tsx` hoặc tách phần thân App). `ThemeToggle` trả `null` khi `skin.baseTheme !== null`; `SettingsPage` bỏ fieldset `wcp-themes` khi `skin.baseTheme !== null`.

- [ ] **Step 4: Chạy toàn bộ test web, thấy qua**
  Run: `npm test --workspace web`
  Expected: PASS, không test cũ nào hỏng (test cũ ngoài provider dùng skin `default`).

- [ ] **Step 5: Commit**
  ```bash
  git add web/src/ui/SkinProvider.tsx web/src/ui/SkinProvider.test.tsx web/src/ui/game-data.tsx web/src/App.tsx web/src/main.tsx web/src/GameBoard.tsx web/src/GameBoard.test.tsx web/src/PromotionPicker.tsx web/src/weird/WeirdBoard.tsx web/src/ui/components.tsx web/src/ui/pages.tsx
  git commit -m "feat(web): hình quân theo skin, ẩn Ngày/Đêm ở skin cố định"
  ```

### Task 3: Bàn react-chessboard đọc màu từ token

**Files:**
- Create: `web/src/ui/token.ts`
- Modify: `web/src/GameBoard.tsx:14-17` (`SELECTED`, `TARGET`) và `options` của `Chessboard`
- Modify: `web/src/bot/BotGame.tsx:453`, `web/src/courses/CoursePage.tsx:388`, `web/src/analysis/Review.tsx:130` (mũi tên `#4c9f50`)
- Modify: `web/src/ui/theme.css` (token mới `--hint-arrow`, `--target-dot`)
- Test: `web/src/GameBoard.test.tsx`

**Interfaces:**
- Consumes: `useSkin()` từ Task 2 (để tính lại màu khi skin đổi).
- Produces: `tokenColor(name: `--${string}`, fallback: string, root = document.documentElement): string` đọc `getComputedStyle(root).getPropertyValue(name).trim()`, rỗng thì trả `fallback`. Dùng cho mũi tên vì react-chessboard vẽ mũi tên bằng thuộc tính SVG, không nhận `var()`.

- [ ] **Step 1: Viết test hỏng** trong `GameBoard.test.tsx`:
  - `board.lightSquareStyle` có `backgroundColor: 'var(--sq-light)'`, `board.darkSquareStyle` có `backgroundColor: 'var(--sq-dark)'`. Trước khi viết, mở `node_modules/react-chessboard` xem tên đúng của hai option này trong `ChessboardOptions` (bản 5.x) và dùng đúng tên đó trong test.
  - Sau khi chọn ô có quân (gọi `board.onSquareClick`), `board.squareStyles[ô]` có `backgroundColor: 'var(--sq-sel)'`.
  - `tokenColor('--hint-arrow', '#4c9f50')` trả `'#4c9f50'` khi không có CSS, và trả `'#123456'` khi `document.documentElement.style.setProperty('--hint-arrow', '#123456')`.

- [ ] **Step 2: Chạy test, thấy hỏng**
  Run: `npm test --workspace web -- src/GameBoard.test.tsx`
  Expected: FAIL ở các assertion mới.

- [ ] **Step 3: Sửa code.** `SELECTED` thành `{ backgroundColor: 'var(--sq-sel)' }`; `TARGET` dùng `var(--target-dot)` trong gradient. Thêm vào cả khối Đêm, Ngày và khối `prefers-color-scheme: light` của `theme.css`: `--hint-arrow: #4c9f50;` và `--target-dot: rgba(0, 0, 0, 0.3);` (giữ đúng màu cũ). Ba chỗ mũi tên gọi `tokenColor('--hint-arrow', '#4c9f50')`.

- [ ] **Step 4: Chạy test, thấy qua**
  Run: `npm test --workspace web`
  Expected: PASS.

- [ ] **Step 5: Commit**
  ```bash
  git add web/src/ui/token.ts web/src/GameBoard.tsx web/src/GameBoard.test.tsx web/src/bot/BotGame.tsx web/src/courses/CoursePage.tsx web/src/analysis/Review.tsx web/src/ui/theme.css
  git commit -m "feat(web): bàn react-chessboard và mũi tên đọc màu từ token"
  ```

### Task 4: Đưa mã màu viết cứng trong CSS về token, có test chặn

**Files:**
- Create: `web/src/ui/no-hardcoded-colors.test.ts`
- Modify: `web/src/ui/theme.css` (token mới, ở cả 3 khối Đêm / Ngày / theo hệ thống)
- Modify: `web/src/ui/pages.css`, `web/src/analysis/analysis.css`, `web/src/ui/match.css`, `web/src/ui/weird.css`, `web/src/ui/board.css`, `web/src/ui/board-effects.css`, `web/src/ui/weird-play.css`, `web/src/ui/ability-badges.css`, `web/src/history/history.css`, `web/src/ui/chrome.css`, `web/src/ui/promotion.css`, `web/src/courses/courses.css`

**Interfaces:**
- Consumes: không.
- Produces: các token dưới đây; skin ở giai đoạn 2 phải ghi đè đủ token trong `theme.css`.

Bảng token mới. Giá trị = mã màu đang dùng; chỗ CSS cũ có màu khác nhau theo Ngày/Đêm thì token có hai giá trị tương ứng.

| Token | Thay cho |
| --- | --- |
| `--on-danger` | chữ trên nền `--danger` (`#fff`, `#fff8ec`, Đêm `#17120f`) trong `match.css:36`, `chrome.css:51-52` |
| `--pip-flash` | `#fff` trong keyframe `wcm-pip`, `match.css:101` |
| `--weather-ice`, `--weather-ice-bg`, `--weather-lava`, `--weather-lava-bg`, `--weather-portal`, `--weather-portal-bg` | `weird.css:3-8`, `match.css:115-117,215` |
| `--guide-good`, `--guide-excellent`, `--guide-best`, `--guide-great`, `--guide-brilliant` | chuyển nguyên từ `board-effects.css` sang `theme.css` |
| `--badge-w-bg`, `--badge-w-ink`, `--badge-b-bg` | `weird-play.css:79-83`, `ability-badges.css:32-36` |
| `--float-bg`, `--float-ink`, `--float-ring`, `--float-good-ink` | `board.css:120,165-174` |
| `--eval-black`, `--eval-white`, `--eval-ink`, `--eval-divider`, `--eval-score-bg`, `--eval-pending` | `analysis.css` |
| `--side-w-fill`, `--side-w-edge`, `--side-b-fill`, `--side-b-edge` | `history.css:122-125` |
| `--promote-sq-a`, `--promote-sq-b` | `promotion.css:70` |
| `--promo-bg`, `--promo-ink`, `--promo-ink-2`, `--promo-accent`, `--promo-accent-2`, `--promo-final-bg` | dải quảng cáo trang chủ `pages.css:174-194` |
| `--callout-b-bg`, `--callout-b-ink`, `--callout-b-strong`, `--callout-icon`, `--ticker-a`, `--ticker-b`, `--hero-ring` | `pages.css:64,93-103` |
| `--ok` (đã có) | fallback `#4c9f50` trong `courses.css:48` bỏ fallback |

Giữ nguyên mã màu ở: ảnh xem trước Ngày/Đêm trong cài đặt và trang chủ (`.t-dark`, `.t-light`, `.t-system` trong `pages.css:185-186,323-327`), vì chúng vẽ đúng một giao diện có tên, không theo skin. Thêm chú thích `/* fixed: theme preview */` cuối mỗi dòng đó. `rgba(0, 0, 0, …)` và `rgba(255, 255, 255, …)` dùng làm bóng hoặc lớp phủ được giữ.

- [ ] **Step 1: Viết test hỏng** `no-hardcoded-colors.test.ts` (môi trường node): đọc mọi file `web/src/**/*.css` trừ `web/src/ui/theme.css` và `web/src/ui/skins/**`, với mỗi dòng có `#[0-9a-fA-F]{3,8}\b` hoặc `rgb(` không theo sau bởi `0 0 0`/`255 255 255`, hoặc `rgba(` mà ba số đầu không phải `0, 0, 0` hay `255, 255, 255`, và dòng không có `/* fixed: theme preview */`, thì gom lại. `expect(offenders).toEqual([])`, in tên file và số dòng khi hỏng.

- [ ] **Step 2: Chạy test, thấy hỏng**
  Run: `npm test --workspace web -- src/ui/no-hardcoded-colors.test.ts`
  Expected: FAIL, liệt kê các dòng ở các file trong danh sách Files.

- [ ] **Step 3: Thêm token vào `theme.css` và thay từng chỗ** theo bảng. Dòng `chrome.css:52` (`:root[data-theme='dark'] … color: #17120f`) bỏ đi vì `--on-danger` đã có giá trị Đêm. `rgb(15 11 10 / 72%)` trong `promotion.css:9` thành token `--backdrop`; `rgba(42, 13, 8, 0.6)` trong `board.css:77` thành `--crack`; `rgba(10, 6, 10, 0.55)` trong `chrome.css:63` thành `--overlay`.

- [ ] **Step 4: Chạy test, thấy qua**
  Run: `npm test --workspace web`
  Expected: PASS.

- [ ] **Step 5: So ảnh trước và sau** cho skin `default`, cả Ngày và Đêm: `npm run build --workspace web && npm run preview --workspace web`, mở `/`, `/settings`, `/local`, `/weird`, `/analysis`, `/history` và hộp thoại phong cấp, chụp màn hình và so với `main`. Expected: không khác màu nào ngoài ô chọn và ô đích ở Task 3.

- [ ] **Step 6: Commit**
  ```bash
  git add web/src
  git commit -m "refactor(web): đưa màu viết cứng về token để skin ghi đè được"
  ```
