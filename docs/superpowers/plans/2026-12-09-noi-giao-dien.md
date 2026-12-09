# Nối giao diện AI 1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the plain-button app shell with AI 1's WeirdChess pages (landing, login, menu, settings, theme) routed by React Router, keeping every existing game screen working.

**Architecture:** `BrowserRouter` in `main.tsx`; `App` picks a signed-out or signed-in route tree from the Supabase session. The signed-in tree owns `useOnline` so a search survives page changes. Old game screens render inside a small `Shell` (AI 1's `TopBar` + `<main>`). AI 1's page components stay prop-driven; only their links change to router links.

**Tech Stack:** React 19, react-router 7 (`react-router` package), Vite, Vitest + Testing Library, Supabase JS.

**Spec:** `docs/superpowers/specs/2026-12-09-noi-giao-dien-design.md`

## Global Constraints

- All user-facing text is Vietnamese.
- Routes, exactly: `/` Landing, `/login`, `/menu`*, `/settings`, `/local`, `/weird`, `/bot`, `/history`*, `/play`* (* = needs sign-in). Unknown path → `<Navigate to="/" replace />`.
- Protected route while signed out → `/login` with `state: { from: <path> }`; after sign-in go to `from`, default `/menu`. Signed in at `/` or `/login` → that destination.
- Menu: Weird ranked radio disabled with text "Sắp có"; Elo Weird shows "—".
- Settings live in `localStorage['wc-settings']`, shape `Settings` from `web/src/ui/pages.tsx`, defaults `{ motion: 'system', shake: true, coords: true, confirmResign: true }`.
- `index.html`: `<title>WeirdChess</title>`, `<body class="wc">`, the pre-paint theme script from `web/src/ui/preview.html`.
- No Cloudflare/wrangler change (SPA fallback already on).
- Do not change game rules, `shared/`, server, or analysis code.
- `web/src/ui/*` belongs to AI 1: change only what a task names; list every change in the Task 6 note.
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Commit on `main` locally; never push.

## Review Focus

1. Reloading the browser on `/menu` or `/play` while signed in: session is still loading → must show a loading line, not bounce to `/login`. (Task 4 test.)
2. Online match found while the user is on `/settings` or `/history` → app moves to `/play`. (Task 5 test.)
3. `/play` opened with no game (bookmark, Back button after leaving) → `/menu`. (Task 5 test.)
4. App built without Supabase env (`supabase === null`): `/login` shows "Chưa cấu hình máy chủ, chỉ chơi được chung máy và với máy." and offline routes still work. (Task 4 test.)
5. Sign-up that needs email confirmation returns no session → Login shows the confirm-email notice, does not navigate. (Task 2 test.)

---

### Task 1: Router, settings module, index.html, router links in AI 1's pages

**Files:**
- Modify: `web/package.json` (add `react-router` ^7), `web/index.html`, `web/src/main.tsx`
- Create: `web/src/app/settings.ts`, `web/src/app/settings.test.ts`
- Modify: `web/src/ui/pages.tsx`, `web/src/ui/components.tsx`, `web/src/ui/preview.tsx`

**Interfaces:**
- Produces: `DEFAULT_SETTINGS: Settings`, `loadSettings(storage?: Storage): Settings`, `useSettings(): readonly [Settings, (s: Settings) => void]` (persists to `wc-settings` and sets `data-motion` / `data-shake` / `data-coords` on `<html>` exactly as `preview.tsx` does today).
- AI 1 components now render router `Link`/`NavLink`, so they must be inside a router (tests use `MemoryRouter`).

- [ ] **Step 1: Write failing tests** in `settings.test.ts`: `loadSettings` returns `DEFAULT_SETTINGS` for empty storage; merges a partial saved object (`{"shake":false}` → shake false, others default); returns defaults for invalid JSON.
- [ ] **Step 2:** `npm test -w web -- settings` → FAIL (module missing).
- [ ] **Step 3:** Implement `settings.ts` by moving `DEFAULT_SETTINGS`/`useSettings` out of `preview.tsx`; `preview.tsx` imports them.
- [ ] **Step 4:** `npm i react-router@^7 -w web`. `main.tsx` wraps `<App />` in `<BrowserRouter>`. Update `index.html` per Global Constraints.
- [ ] **Step 5:** In AI 1's files, replace hash links: `TopBar` logo → `<Link to="/">`; `Nav` → `NavLink` with paths `/menu`, `/settings` (signed in) or `/`, `/login` (signed out), dropping the `current` prop; every `href="#/x"` → `<Link to="/x">` (keep the `wc-btn` classes). In-page anchors (`#khac`, `#che-do`, `#giao-dien`) stay `<a>`. Landing targets: "Chơi thử, không cần tài khoản" → `/weird`; mode cards: Xếp hạng Weird/Cổ điển → `/login`, Chơi chung máy → `/local`, Chơi với máy → `/bot`. Login alt link → `/local`. `preview.tsx`: wrap in `HashRouter`, derive the route from `useLocation().pathname` instead of its own `useRoute` (preview URLs stay `preview.html#/menu`).
- [ ] **Step 6:** `npm test` all pass; `npx tsc -b` in `web` clean; `npm run build -w web` OK; open `http://localhost:5173/src/ui/preview.html#/menu` and click Cài đặt → preview moves to settings.
- [ ] **Step 7:** Commit `feat(ui): react-router, shared settings and router links in AI 1 pages`.

### Task 2: Auth submit logic for the Login page

**Files:**
- Create: `web/src/app/auth.ts`, `web/src/app/auth.test.ts`
- Modify: `web/src/ui/pages.tsx` (`Login` gets `notice?: string | null`, shown as `<p className="wc-hint" role="status">` above the button)
- Delete: `web/src/AuthForm.tsx`, `web/src/AuthForm.test.tsx` (its 4 cases move to `auth.test.ts`)

**Interfaces:**
- Consumes: `Auth` type (move it from `AuthForm.tsx` into `auth.ts`), `AuthSubmit` from `ui/pages`.
- Produces: `submitAuth(auth: Auth, data: AuthSubmit): Promise<{ error: string | null; notice: string | null }>`. Keeps the `ERRORS` table and messages verbatim; network throw → `'Không kết nối được. Hãy thử lại.'`; sign-up with no session → notice `'Mở email và bấm liên kết xác nhận, sau đó đăng nhập.'`; `emailRedirectTo: window.location.origin`.

- [ ] **Step 1: Failing tests:** sign-in calls `signInWithPassword({email,password})` and returns `{error:null, notice:null}`; sign-up sends `display_name` as given (Login already trims) and returns the confirm notice when `data.session` is null; error code `invalid_credentials` → `'Email hoặc mật khẩu không đúng.'`; rejected promise → connection message.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS, full `npm test` passes (AuthForm tests removed, App no longer imports AuthForm only after Task 4 — until then keep `AuthForm.tsx` importing `Auth`/`ERRORS` from `auth.ts`; delete it in Task 4).
- [ ] **Step 5:** Commit `feat(auth): submitAuth for the new Login page`.

### Task 3: Menu for the real app

**Files:**
- Modify: `web/src/ui/pages.tsx` (`Menu`, `Tile`)
- Create: `web/src/ui/pages.test.tsx`

**Interfaces (new `MenuProps`):** `profile: { name: string; ratingWeird: number | null; ratingClassic: number }`, `weirdRanked?: boolean` (default `false`), plus existing `searching`, `onSearch`, `onCancel`, `connected`, theme props; new `onRetry?: () => void`, `notice?: string | null`. Remove `mode`/`onMode` from props (keep the selected mode as internal state, forced to `'classic'` while `!weirdRanked`).

- [ ] **Step 1: Failing tests** (render inside `MemoryRouter`): Weird radio is disabled and the text "Sắp có" is visible when `weirdRanked` is unset; Cổ điển radio checked; Elo Weird shows "—" for `ratingWeird: null`; search button text "Tìm trận Cổ điển" calls `onSearch`; tiles link to `/local` ("Cờ thường chung máy"), `/weird` ("Weird chung máy"), `/bot`, `/history`, and Grimoire has no link; `connected=false` with `onRetry` shows a "Thử lại" button that calls it; `notice` text renders.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement; preview passes `ratingWeird: 1450` and `weirdRanked` so the preview still shows the unlocked design. **Step 4:** run → PASS.
- [ ] **Step 5:** Commit `feat(ui): menu wired for the real app, Weird ranked locked`.

### Task 4: App routes, Shell, signed-out tree

**Files:**
- Create: `web/src/app/Shell.tsx`, `web/src/app/RequireAuth.tsx`, `web/src/App.test.tsx`
- Rewrite: `web/src/App.tsx`
- Modify: `web/src/ui/pages.tsx` (`SettingsPage`: `name?`/`onSignOut?` optional, account panel only when `name`; back button `<Link to={backTo}>` with new prop `backTo: string`)
- Delete: `web/src/AuthForm.tsx`

**Interfaces:**
- `App({ client = supabase, online = useOnline }: { client?: SupabaseClient | null; online?: typeof useOnline })` — `online` is injectable so tests never open a socket.
- `Shell({ theme, onToggleTheme, back, children }: { theme: Theme; onToggleTheme: () => void; back: string; children: ReactNode })` renders `wc-shell` + `TopBar` (middle: `Link` "← Về" to `back`; actions: settings link + `ThemeToggle`) + `<main>{children}</main>`.
- `RequireAuth({ session, children })`: `session === undefined` → `<p>Đang tải…</p>`; `null` → `Navigate to="/login" state={{from: location.pathname}} replace`.
- Route elements are wrapped in `<div className="wc-route" key={location.pathname}>`. `useTheme()` and `useSettings()` are called once in `App`.
- Offline screens: `/local` `<LocalGame/>`, `/weird` `<WeirdLocal/>`, `/bot` `<BotGame/>`, each in `Shell` with `back` = `/menu` if signed in else `/`.

- [ ] **Step 1: Failing tests** (`MemoryRouter initialEntries`, fake client whose `auth.onAuthStateChange` immediately calls back with `null` session, `getSession` resolves null): `/menu` → login page heading/tabs shown; `/history` → login; `/local` and `/weird` render their screens (no login); `/khong-co` → landing; `/settings` hides the account panel; with `client={null}`, `/login` shows "Chưa cấu hình máy chủ, chỉ chơi được chung máy và với máy."; with a client that never fires `onAuthStateChange`, `/menu` shows "Đang tải…".
- [ ] **Step 2:** run → FAIL. **Step 3:** implement signed-out tree; Login `onSubmit` calls `submitAuth(client.auth, data)` and shows `error`/`notice`, `busy` while pending. Signed-in tree can be a placeholder rendering `Menu` with `online` until Task 5. **Step 4:** run → PASS; full suite, `tsc -b`, build pass.
- [ ] **Step 5:** Commit `feat(app): React Router routes with AI 1 landing, login and settings`.

### Task 5: Signed-in tree, online play, history

**Files:**
- Create: `web/src/app/useAccount.ts`, `web/src/app/SignedIn.tsx`
- Modify: `web/src/App.tsx`, `web/src/online/OnlineGame.tsx`, `web/src/online/OnlineGame.test.tsx` (create if missing), `web/src/App.test.tsx`
- Delete: `web/src/online/OnlineArea.tsx`

**Interfaces:**
- `useAccount(client)`: `{ session: Session | null | undefined; profile: { name: string; rating: number } | null; setRating(r: number): void; getToken(): Promise<string>; signOut(): void; loadHistory(): Promise<PastGame[]> }` — logic moved from the old `Account` component.
- `SignedIn` (rendered with `key={userId}`) calls `online(serverUrl, getToken)` once and owns: `searching` seconds counter (reset to 0 on each search, `null` when not searching), `useEffect` navigating to `/play` when `state.game` becomes non-null, rating → `setRating`. Menu gets `profile={{ name, ratingWeird: null, ratingClassic: rating }}`, `connected = connection === 'online'`, `onRetry = connection === 'failed' ? reconnect : undefined`, `notice`. `connection === 'replaced'` → every signed-in page shows the existing "Bạn đã mở game ở tab hoặc thiết bị khác…" text.
- `/play`: no game → `Navigate to="/menu" replace`; else `OnlineGame` in `Shell back="/menu"`. After `leaveGame` the game is null → redirect to `/menu`.
- `/history`: `History load={loadHistory} onBack={() => navigate('/menu')}` in `Shell`.
- `OnlineGame` new prop `confirmResign: boolean`: true → "Đầu hàng" opens `PixelDialog` (title "Đầu hàng?", tone `danger`, buttons "Chơi tiếp" (autoFocus, closes) and "Đầu hàng" (calls `actions.resign`)); false → resign immediately. No `window.confirm`. Its "Về trang chủ" button text becomes "Về menu".

- [ ] **Step 1: Failing tests:** OnlineGame — with `confirmResign` true, clicking Đầu hàng shows dialog, "Chơi tiếp" does not resign, "Đầu hàng" in dialog resigns once; with false it resigns immediately. App (fake signed-in session, fake `online` hook returning controllable state): `/login` → menu; Weird shows "Sắp có"; changing fake state to have a game while on `/settings` lands on `/play`; `/play` with no game → menu.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS; full suite, `tsc -b`, build.
- [ ] **Step 5:** Commit `feat(app): signed-in routes, online play and pixel resign dialog`.

### Task 6: Browser check and note to AI 1

**Files:**
- Modify: `docs/design/ui/yeu-cau.md` (append section "Dev đã nối (2026-12-09)")

- [ ] **Step 1:** `npm run dev -w web`; in the browser walk: `/` → Chơi thử → `/weird`; Back; `/login` sign in → `/menu`; theme toggle; `/settings` change motion, reload, still saved; reload on `/menu` stays on menu; `/local` finish a game → Phân tích ván still works; no console errors. Check at 360px width for horizontal overflow on `/`, `/menu`, `/local`.
- [ ] **Step 2:** Append to `yeu-cau.md`: items 1 and 5 done (except `MatchScreen`, PixelBoard for classic); list every change made in `web/src/ui/*` (router links, `Nav` without `current`, `Menu` props, `SettingsPage.backTo`/optional account, `Login.notice`, preview on `HashRouter`).
- [ ] **Step 3:** Commit `docs(ui): tell AI 1 which pages are wired`.
