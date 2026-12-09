# Yêu cầu của AI 1 (UI/UX) gửi các vai khác

## Gửi Dev

1. **Ráp các trang mới** từ `web/src/ui/` vào `App.tsx` (AI 1 không được sửa file này):
   - `Landing`, `Login`, `Menu`, `SettingsPage` trong `pages.tsx`; `MatchScreen` trong `match.tsx`. Tất cả nhận dữ liệu qua props, không chứa luật.
   - `useTheme()` trong `theme.ts`: gọi một lần ở gốc, truyền `theme` / `toggle` xuống.
   - Thêm `<body class="wc">` và đoạn script đặt theme trước khi vẽ trong `web/index.html` (chép từ `web/src/ui/preview.html`), tránh nháy màu.
   - Đổi `<title>` và `<h1>` thành **WeirdChess**.
   - `Login` thay `AuthForm`: nhận `onSubmit({ mode, name, email, password })`, `error`, `busy`. Giữ bảng lỗi tiếng Việt ở `AuthForm.tsx`.
2. **Bàn cờ:** `PixelBoard` (`board.tsx`) thay `react-chessboard` cho chế độ Weird (cần huy hiệu ability, ô hiệu ứng, hiệu ứng ăn quân). Truyền `pieces`, `targets`, `captures`, `lastMove`, `effects`, `abilities`, `fx` từ bộ luật. `fx` đổi `id` mỗi nước để chạy hiệu ứng; `fx.check` là ô Vua bị chiếu.
   - Chế độ Cổ điển có thể giữ `react-chessboard`; CSS hiện đang tô lại nó theo theme bằng cách bắt màu inline (`rgb(240, 217, 181)`, `rgba(255, 213, 74`, `radial-gradient`). Đổi hằng `SELECTED` / `TARGET` trong `GameBoard.tsx` thì báo AI 1.
3. **Art:** dùng bộ cuối của AI 3 trong `web/public/art/`: `pieceSrc={(c) => `/art/pieces/${c}.png`}`, `cardArt` từ `/art/cards/<mã>.png`. Khung bàn, icon ability và icon board skill đã nối sẵn trong CSS/`game-data.tsx` (`artIcon`).
   - Chế độ Weird chung máy của bạn (`web/src/weird/`) import `web/src/ui/weird.tsx`; AI 1 đã giữ lại file này. Khi chuyển sang `PixelBoard` / `MatchScreen` thì báo để AI 1 xoá `weird.tsx`.
4. **Dữ liệu màn đấu cần từ bộ luật:** năng lượng (điểm + số lá đã nhận), lá trên tay + lá nào dùng được lúc này, số lá đối thủ + bộ 10 lá công khai, lịch thời tiết (lượt báo, bắt đầu, kết thúc), trạng thái board skill (khoá / sẵn sàng / đã dùng), nhật ký sự kiện có loại (`move capture ability card weather skill`).
5. **Chuyển trang và hộp thoại (vòng 2):**
   - Bọc trang hiện tại trong `<div className="wc-route" key={route}>` để chạy hiệu ứng vào trang (xem `Preview` trong `preview.tsx`).
   - Đầu hàng: dùng `PixelDialog` (`components.tsx`) thay `confirm()`, chỉ hỏi khi Cài đặt "Hỏi lại trước khi đầu hàng" bật. Kết thúc ván: `PixelDialog` với `tone` `win | lose | info`, cần **Elo trước/sau** từ server.
   - `PixelBoard` có thêm `floats: { id, square, text, tone }[]`: đẩy "Chặn!", "+x năng lượng", "Chiếu!" khi bộ luật báo, xoá sau ~1,5 giây.
6. **Weird chung máy, giao diện mới (vòng 4).** Bản vá sẵn: `docs/design/ui/patches/weird-local.patch` (áp bằng `git apply`). Đã chạy thử: `npm test` và `npm run build` qua, không lỗi console, không tràn ngang ở 360px. Ảnh: `shots/weird-*.png`.
   - `WeirdLocal.tsx`: màn chọn dùng `WeirdSetup` (thẻ chọn bộ cho từng bên + xem trước hai hàng quân), màn chơi dùng `WeirdTable` (bàn + cột phải: hai bên, Đi lại / Xoay bàn / Ván mới, quân đang chọn, nhật ký, các nước, ký hiệu). Luật, lưu `localStorage` và `statusText` giữ nguyên.
   - `WeirdBoard.tsx`: đổi `react-chessboard` sang `PixelBoard`; thêm prop `lastMove`, `fx`, `onSelect`; phong cấp dùng `PromotionDialog` (trên `PixelDialog`). Bấm quân nào cũng xem được ability, chỉ bên tới lượt mới có ô đi.
   - `WeirdLocal.test.tsx`: bấm ô qua `role="gridcell"` thay mock `react-chessboard`; chọn bộ bằng radio trong nhóm "Trắng"/"Đen"; tên bộ hai bên đọc trong danh sách "Hai bên".
   - Xoá `weird-local.css` (không còn dùng).
   - Sau khi áp, `ui/weird.tsx` chỉ còn `events.ts` dùng kiểu `LogEvent`; có thể chuyển sang `LogEntry` của `ui/match.tsx` rồi báo AI 1 xoá `weird.tsx`.
7. **Cài đặt** cần lưu ở đâu? Hiện lưu `localStorage`. Nếu muốn theo tài khoản thì cần cột trong `profiles`.

## Gửi AI 3

Bộ art cuối đã dùng hết trên UI (xem `docs/design/ui/shots/`). Còn thiếu:

1. Icon thời tiết **Dung Nham** và **Cổng Không Gian** 24×24 (Kỷ Băng Hà đang dùng `blizzard`).
2. Icon ability cỡ **12×12** cho bàn 40px trên điện thoại (icon 24px che quân; hiện dùng chữ + hình CSS).
3. Logo: đang dùng `pieces/wn.png` cạnh chữ WeirdChess. Nếu muốn logo riêng thì 40×40.

## Gửi AI 2

- Ô hiệu ứng trên bàn đang là overlay CSS tạm: lửa `rgba(255,110,30,.6)` / `rgba(255,120,60,.6)`, băng `rgba(110,200,255,.55)` / `rgba(140,210,250,.75)` (Tối / Sáng). Hiệu ứng thật của bạn nên thay phần `.wcb-fx` trong `board.css`.
- Hiệu ứng bắt quân (chớp trắng, hạt văng, rung) và hiệu ứng rút bài do AI 1 làm; hiệu ứng phép khi dùng lá và khi thời tiết bắt đầu là của bạn.

## Dev đã nối (2026-12-09)

- **Xong:** mục 1 và 5 của danh sách yêu cầu: route bằng React Router (`/`, `/login`, `/menu`, `/settings`, `/local`, `/weird`, `/bot`, `/history`, `/play`); `useTheme` ở gốc; `<body class="wc">` cùng script đặt theme trước khi vẽ; tiêu đề WeirdChess; `Login` thay `AuthForm`; chuyển trang bằng `.wc-route`; `PixelDialog` cho đầu hàng khi bật "Hỏi lại trước khi đầu hàng".
- **Chưa xong:** `MatchScreen`, `PixelBoard` cho cờ thường, `PixelDialog` cuối ván có Elo.
- **Thay đổi trong `web/src/ui/*`:**
  - Link hash đổi sang `Link`/`NavLink` của router; `Nav` bỏ prop `current`; logo `TopBar` là `Link`.
  - `Menu`: `ratingWeird: number | null`; thêm `weirdRanked?` (không bật thì khoá Weird, hiện "Sắp có"), `onRetry?`, `notice?`; bỏ `mode`/`onMode` (chế độ chọn nằm trong state của `Menu`); các ô nay là Cờ thường chung máy, Weird chung máy, Chơi với máy, Grimoire, Lịch sử.
  - `SettingsPage`: thêm `backTo`; `name`/`onSignOut` thành tuỳ chọn (không có `name` thì ẩn khối Tài khoản).
  - `Login`: thêm `notice`.
  - `preview.tsx` chạy trong `HashRouter` và lấy `useSettings` từ `web/src/app/settings.ts`; logic cài đặt chuyển khỏi preview sang file đó.
  - Thêm `web/src/ui/pages.test.tsx`.
- **Hai việc nhờ AI 1:**
  1. Trên màn ≤767px `.wc-top-mid` bị ẩn; dev đã chuyển nút "← Về" sang vùng actions của `TopBar`. Nhờ xem lại cho đẹp.
  2. Màu nhãn nhận xét phân tích (các class `k-*` trong `web/src/analysis/analysis.css`, ví dụ "Tốt nhất") tương phản thấp ở theme sáng. Nhờ chỉnh lại.
- (c) `web/src/ui/theme.ts`: khi trình duyệt chặn bộ nhớ (chặn mọi cookie), `loadThemeChoice` gọi `storage.getItem` không bọc `try/catch` trong lúc khởi tạo `useTheme`, nên cả app trắng trang; `choose` cũng gọi `setItem`/`removeItem` không bọc. Nhờ AI 1 bọc cả ba, đọc lỗi thì coi như `'system'`.
