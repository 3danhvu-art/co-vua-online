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
6. **Weird chung máy, giao diện mới (vòng 4).** Bản vá đã áp vào code (file vá gỡ khỏi repo 2026-12-12). Đã chạy thử: `npm test` và `npm run build` qua, không lỗi console, không tràn ngang ở 360px. Ảnh: `shots/weird-*.png`.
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

## Gửi AI 1: màn Weird ability v2 (2026-12-10)

Dev đã nối luật ability v2 (ability ẩn, chung máy có chuyền máy). Các phần dưới đang dùng HTML/CSS tạm, nhờ AI 1 vẽ lại theo phong cách pixel:

1. **Màn lắp đồ** (`web/src/weird/LoadoutEditor.tsx`): lưới 16 quân xuất phát, danh sách ô chọn ability, bộ mẫu, đếm "Đã lắp N/8", lỗi, khối "Đối thủ mang". Hiện dùng style inline.
2. **Màn chuyền máy** (`Setup` trong `web/src/weird/WeirdLocal.tsx`): "Chuyền máy cho Đen/Trắng", không được lộ bàn cờ hay ability của bên vừa lắp.
3. **Nút "Bộ đồ của tôi"**: giữ để xem (nhấn giữ chuột/ngón tay hoặc giữ Space), thả thì ẩn; `aria-pressed` theo trạng thái. Nằm đầu cột phải cùng nút "Bỏ nước đi thêm" (sau Force Castle).
4. **Dấu ô chỉ đến được bằng ability** (`abilityTargets` của `PixelBoard`, class `abt`): hiện là hình thoi tạm.
5. **Hộp chọn cách đi** "Chọn cách đi" (`WeirdBoard.tsx`): các nút "Đi thường"/"Ăn", "Nhập thành thường", "Force Castle (Xe đi thêm 1 nước)", "Bash Push (đẩy lùi)", "Đi nâng cao".
6. **Cảnh báo** `PixelDialog` tiêu đề "Không thể ăn", nội dung đúng câu: *Không thể ăn: hiệu ứng của quân này sẽ làm lộ Vua của bạn.* Không được thêm gì nêu tên ability.
7. **11 huy hiệu ability**: hiện là chip chữ (`S`, `Br`, `J`, `B`, `P`, `Z`, `FC`, `SR`, `Q`, `F`, `BP`). Nhờ làm icon cho 11 mã `shield, break, jump, boom, confident, zombie, castle, struggle, quick, fear, bash`. Huy hiệu chỉ hiện khi ability đã lộ (cả hai bên thấy), hoặc khi bên đang đi giữ "Bộ đồ của tôi". Ability đã dùng vẫn hiện (có thể làm mờ nếu muốn).

Thêm:

- **Nhãn góc ô** (`tags`): `+1` (buff Pushing Confident), `−N` (bị Fear giảm tầm), `Z` (Zombie, quân vẽ bằng sprite Tốt). Nhiều nhãn trên một ô đang nối bằng dấu cách.
- **Hàng hai bên** (`SideRow` trong `web/src/ui/weird-play.tsx`): thay tên bộ bằng danh sách 8 tên ability của mỗi bên (`ul.wcw-names`, thuộc tính `data-ability-names`); ability đã lộ có hậu tố "(đã lộ)". Đây là chỗ duy nhất được nêu tên ability chưa lộ.
- **Bảng "Ký hiệu ability"** vẫn ở màn chơi (thu gọn, `details[data-ability-legend]`): danh mục 11 ability là thông tin công khai. Bài test chống lộ bỏ qua khối này và khối tên, nên đừng đưa thông tin quân nào mang gì vào đây.
- **Bảng "Quân đang chọn"** (`PiecePanel`, prop mới `emptyText`): với Weird chỉ liệt kê ability đã lộ; quân chưa lộ gì ghi "Chưa lộ ability", giống nhau cho mọi quân.
- **`WeirdSetup` và `LoadoutPicker`** trong `web/src/ui/weird-play.tsx` không còn được dùng (màn lắp mới là `LoadoutEditor`). AI 1 quyết bỏ hay dùng lại.
- **Thay đổi giao diện `WeirdTable`:** `presets` đổi thành `names: Record<Side, string[]>`; thêm `children` hiện ở đầu cột phải.

## Thời tiết trên bàn cờ, chơi chung máy (2026-12-11)

Dev đã nối thời tiết vào Weird chung máy (`/weird`, ván mới lưu v3 có hạt giống; bản lưu v2 vẫn chơi tiếp, không thời tiết). Phần giao diện dưới đây đang là bản tạm.

### Gửi AI 1 (làm đẹp)

1. **Ô thời tiết** trên `PixelBoard`: `Effect` thêm `wall` (Tường Băng), `chill` (Băng Lạnh), `carpet` (Thảm Lửa), `quake` (ô rung Động Đất), `hole` (hố Sụp Đổ). Hiện là lớp màu phẳng + một ký tự `W C F Q H` ở góc (CSS tạm ở cuối `web/src/ui/weird-play.css`). Giữ một dấu không phải màu (ký tự hoặc hoạ tiết) cho người mù màu. Ô có cả tường và băng lạnh chỉ hiện tường. Đá Lửa không để lại ô.
2. **Nhãn góc quân** (`tags`): cháy bỏng `🔥N`, choáng `⚡`, suy yếu `↓`, đóng băng `❄`, nối với nhãn cũ bằng dấu cách. Nhờ làm gọn khi một quân có nhiều nhãn.
3. **Bảng thời tiết** (`web/src/weird/WeatherBox.tsx`, đặt trong `children` của `WeirdTable`, class `wcw-weather`): tên thời tiết, mô tả 2 kỹ năng, "Đợt thời tiết sau N nước" (khi còn ≤ 8), kỹ năng đang chạy và số nước còn lại, kỹ năng chờ ("sắp tới"), bộ đếm "Chết vì cháy: X · Rơi hố: Y".
4. **Nút "Bỏ lượt (bị khống chế)"**: cùng chỗ nút "Bỏ nước đi thêm", hiện khi bên đi không còn nước nào vì thời tiết.
5. **Dòng kết thúc**: "Vua {bên} bị thiêu — {bên kia} thắng" và "Vua {bên} rơi xuống hố — {bên kia} thắng".

### Gửi AI 2 (hiệu ứng)

- Hiệu ứng cho 6 kỹ năng lúc phát động (sự kiện `skill` có danh sách ô): Tường Băng, Băng Lạnh, Thảm Lửa, Đá Lửa (đá rơi trúng ô), Động Đất (ô rung), Sụp Đổ (ô sụp thành hố).
- Hiệu ứng bắt đầu/hết đợt (sự kiện `wave`, `phase: 'start' | 'end'`).
- Quân chết vì cháy (sự kiện `burned`) và quân rơi hố (sự kiện `fell`), kể cả Vua (hết ván).
- Trạng thái trên quân: cháy bỏng tăng (`burn`), bị choáng (`stunned`).

### Gửi AI 3 (icon)

- 3 icon thời tiết: `ice` Kỷ Băng Hà, `lava` Dung Nham, `disaster` Thảm Hoạ.
- 6 icon kỹ năng: `wall` Tường Băng, `chill` Băng Lạnh, `carpet` Thảm Lửa, `rock` Đá Lửa, `quake` Động Đất, `collapse` Sụp Đổ.
- 4 icon trạng thái: cháy bỏng, choáng, suy yếu, đóng băng (thay cho `🔥 ⚡ ↓ ❄` đang dùng tạm).

## Giao diện chờ đã duyệt · 19/12/2026

Bản giao diện được thử trên mã nguồn `main` tại `24af0b7d18ab79362ca4868a75f8fec43a3ad657`. Màn khởi động có thời gian hiển thị từ 1 đến 3 giây cho mỗi lần mở trang hoặc tải lại.

| Vị trí | Trạng thái hiển thị |
| --- | --- |
| `web/index.html` | Màn Ngày hoặc Đêm nằm cạnh `#root`. React vẫn khởi động song song. Khi đủ 1 giây, chuyển ngay nếu đã có giao diện. Sau 3 giây, nếu mã ứng dụng chưa sẵn sàng, hiện thông báo và nút thử lại. Trang tự mở khi tải xong. |
| `App`, `RequireAuth`, `SignedIn` | Quân mã chạy khi chờ phiên hoặc hồ sơ. Khi kết nối vào bàn và chưa nhận được ván, hiện bàn chờ. |
| `BotGame`, `ClassicMatch` | Dùng cờ `loadingBoard` cho lúc chuẩn bị Stockfish đầu ván. Bỏ ô lật ngay khi sẵn sàng hoặc lỗi. Ván đã có nước đi và thế FEN giữ nguyên bàn. |
| `ReviewSummary` | Hiện phần trăm từ `progress.done / progress.total`. Giá trị cho trình đọc màn hình vẫn theo số bước thực tế. |
| Shop, lịch sử, bạn bè | Giữ bố cục khi tải. Shop dùng lưới hiện tại với một bộ và sáu món. Hộp lịch sử Wpoint và mời bạn dùng ba quân tốt. |
| Đăng nhập, lưu hồ sơ, tìm đối thủ | Ba chấm nảy dùng trạng thái chờ sẵn có. Nhãn và thao tác hủy vẫn như trước. |

Các hiệu ứng nằm trong `web/src/ui/Loading.tsx`, `loading.css` và `skins/boot.css`. Kiểm tra cả cài đặt giảm chuyển động trong web và trong hệ điều hành. Ảnh nền `web/public/ui/loading/dusk.png` là tranh pixel 400 × 240 vẽ bằng mã cho bản xem trước WeirdChess. Quân cờ và phông chữ lấy từ tài nguyên sẵn có của dự án.

Đã kiểm tra bản build, bộ kiểm thử các workspace và nhóm Playwright `@pr-smoke`. Khi kiểm tra tải chậm, dùng dữ liệu tài khoản giả ở máy cục bộ, giữ phản hồi cho đến khi đã thấy giao diện chờ rồi cho tải tiếp. Ở cả 360 và 1440 px, kiểm tra khi có dữ liệu, khi lỗi, khi đóng hộp thoại và khi đi nước đầu tiên. Chuyển trang nội bộ, hộp thoại, thao tác trong ván và các khu vực chờ dữ liệu không có độ trễ bắt buộc.
