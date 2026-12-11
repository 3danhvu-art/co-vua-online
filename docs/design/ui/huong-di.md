# WeirdChess: hướng đi UI/UX (AI 1)

Ngày: 2026-12-09. Nhánh: `design/ai1-ui-nen`. Hai theme **Tối (Đêm, mặc định)** / **Sáng (Ngày)**, 5 trang. Vòng 3 (2026-12-09): đổi phong cách theo mockup trang chủ Light của chủ dự án và dùng bộ art cuối của AI 3 (`web/public/art/`).

Xem thử: `npm run dev` rồi mở http://localhost:5173/src/ui/preview.html (không vào bản build). Các trang: `#/` trang chủ, `#/login`, `#/menu`, `#/match`, `#/settings`. Ảnh chụp trong `shots/`.

## 1. Đã chốt với chủ dự án (2026-12-09)

| Câu hỏi | Quyết định |
|---|---|
| Tính năng trên màn đấu | Theo spec WeirdChess. Brief có HP, mana, nhiệm vụ màn: **không làm HP và nhiệm vụ** (không có trong luật). Mana → thanh **năng lượng** (3 điểm = 1 lá). Ô lửa/băng → **Dung Nham** (ô nứt) và **Đóng Băng** (quân bị đóng băng). Thẻ thông tin quân hiện **ability** thay cho HP. |
| Cỡ sprite | Giữ **40×40**. Ô **80px** trên máy tính (×2), **40px** trên điện thoại (×1). Brief ghi 66–72px nhưng không cỡ nguyên lần nào rơi vào khoảng đó. |
| Font | Tiêu đề, số, nhãn: **Pixelify Sans**; chữ có dấu mà Pixelify thiếu (Ắ, Ỗ, ặ, ờ…) tự lấy từ **VT323**. Nội dung: **Be Vietnam Pro** 400/500/700 cho cả hai theme (theo mockup, đủ dấu tiếng Việt). Tất cả OFL, tự host ở `web/public/ui/fonts/` (bỏ Inter, Nunito). |
| "Trang menu" | Menu chọn chế độ sau khi đăng nhập. Trang chủ là trang giới thiệu cho người chưa đăng nhập. |

## 2. Phong cách và theme

**Phong cách (theo mockup Light của chủ dự án):** khối phẳng, viền mực 3px, **bóng lệch cứng** `6px 6px 0` (nút `4px 4px 0`), góc vuông, nền trơn. Nút rê chuột nhích lên-trái và bóng dài ra; bấm thì lún xuống, mất bóng. Tiêu đề lớn Pixelify, nhãn nhỏ kiểu "01 · Có gì khác", dải chữ chạy, khối tối có bóng màu nhấn, dải kêu gọi màu cà chua.

Token ở `web/src/ui/theme.css`, đổi bằng `<html data-theme="dark|light">`; chưa chọn thì theo `prefers-color-scheme`; lưu ở `localStorage['wc-theme']`; đổi có chuyển màu 200ms (`theme.ts`). Màu bàn lấy đúng `docs/design/style.md` của AI 3.

| | Tối (Đêm, mặc định) | Sáng (Ngày) |
|---|---|---|
| Nền / panel / viền / bóng | `#17120F` / `#221A15` / `#5C4733` / `#000` | `#F3E9D6` / `#FFF8EC` / `#3A2A1C` / `#3A2A1C` |
| Chữ / chữ phụ | `#E8DCC4` / `#B8A98F` | `#3A2A1C` / `#6B5642` |
| Nhấn (nút chính) / chữ trên nhấn | mật ong `#F2C14E` / `#17120F` | cà chua `#C4452B` / `#FFF8EC` |
| Nhấn trang trí (chữ to, bóng khối) | `#FF7A3D` | `#E2553A` (đúng mockup) |
| Ô sáng / tối / đang chọn | `#8A8692` / `#5B5865` / `#C8902A` | `#B9D68F` / `#84B664` / `#FFD970` |
| Chấm đi được / viền bắt quân | `#FFE9A6` viền `#17120F` / 4px liền `#FF6A4D` | `#FFF8EC` viền `#3A2A1C` / 4px đứt `#E2553A` |
| Khung bàn | `art/board/frame.png` | `art/board/day/frame.png` |

Tương phản đã đo (≥ 4,5:1 cho chữ thường):

| Chỗ | Mockup | Dùng | Lý do |
|---|---|---|---|
| Nút chính Sáng | `#E2553A` + chữ kem | `#C4452B` + chữ kem (4,7) | `#E2553A` chỉ 3,6. `#E2553A` vẫn dùng cho chữ tiêu đề lớn, bóng, dải kêu gọi |
| Link / chữ nhấn nhỏ Sáng | `#E2553A` | `#B83C24` (5,4) | |
| Chữ mờ Sáng | `#8A735C` | `#6B5642` (5,8) | `#8A735C` chỉ 3,7 |
| Toạ độ trên ô sáng Đêm | | `#1D1820` | chữ sáng trên `#8A8692` chỉ 3,1 |

## 3. Màn đấu

```
┌ WeirdChess        [Weird · Xếp hạng · 10 phút]      Cầu hoà · Đầu hàng · ⚙ · ☀ ┐
│ ┌ Đối thủ ───────┐   [▶ Lượt của bạn  Nước 9]   ┌ Thẻ phép (3 lá) ───────┐ │
│ │ avatar tên Elo │   ┌───────────────────────┐   │ [Khiên][Đóng Băng][…]  │ │
│ │ đồng hồ, 2 lá  │   │                       │   │ Board skill (khoá/sáng)│ │
│ ├ Thời tiết ─────┤   │   bàn 8×8, ô 80px     │   ├ Quân đang chọn ────────┤ │
│ │ Dung Nham: còn │   │   khung gỗ dày        │   │ sprite ×2, ability     │ │
│ │ Kỷ Băng Hà: 17 │   │                       │   ├ Nhật ký trận ──────────┤ │
│ ├ Bạn (viền nổi) ┤   └───────────────────────┘   │ mới nhất ở trên        │ │
│ │ đồng hồ, năng lượng                            └────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
   280px                     ~690px                        300px
```

- Thay "Nhiệm vụ màn" bằng **Thời tiết trận**: hai hiệu ứng, đang diễn ra / sắp đến / đã qua.
- 768–1259px: bàn + cột phải, ba thẻ trái nằm thành hàng phía trên.
- Dưới 768px: đối thủ → banner → bàn 320px (không khung) → bạn + năng lượng → thẻ phép → thời tiết → quân đang chọn → nhật ký (thu gọn) → Cầu hoà / Đầu hàng.

### Trạng thái trên bàn (`board.tsx`, `board.css`)

| Trạng thái | Cách vẽ |
|---|---|
| Quân đang chọn | Nền ô chọn, quân nhấc 6px, bóng pixel bên dưới, nhún `steps(2)` |
| Ô đi được | Chấm vuông giữa ô |
| Ô bắt được | Viền 4px (Dark liền, Light đứt) |
| Nước vừa đi | Tô ô đi và ô đến |
| Dung Nham / Đóng Băng / Cổng | Overlay màu + hoạ tiết (vết nứt, vệt sương, vòng), chập chờn `steps(2)` |
| Ability | Huy hiệu góc quân: hình + chữ (thoi T, khiên C, bát giác L, tam giác K) |
| Bị chiếu | Viền đỏ quanh ô Vua + banner "Bạn đang bị chiếu" |

Hiệu ứng: quân trượt tới ô đích (`steps(6)`); bắt quân thì chớp trắng 1 frame, 10 hạt pixel văng ra, rung bàn 2–3px; chiếu thì đứng hình 60ms rồi Vua run. Tắt hết khi `prefers-reduced-motion` hoặc chọn "Giảm tối đa" trong Cài đặt. Rung màn tắt riêng được.

Đi quân: kéo-thả hoặc bấm-bấm; bàn phím: mũi tên + Enter. Mỗi ô là `<button>` có `aria-label` (ô, quân, trạng thái).

Ván mẫu trong bản xem thử: bạn cầm Trắng, máy đi ngẫu nhiên. Thử Mã f3 ăn e5: Tốt e5 có **Chặn** nên Mã bị chặn và Trắng mất lượt (luật thật do dev viết trong `shared/`, đây chỉ là mô phỏng để xem giao diện).

## 4. Các trang khác

| Trang | Nội dung |
|---|---|
| Trang chủ | Tiêu đề + cảnh động 4×4: Mã nhảy vào Tốt có Chặn, bị bật lại. Ba tính năng (ability, thẻ phép, thời tiết), một luật không đổi (phép không giết Vua). |
| Đăng nhập | Tab Đăng nhập / Tạo tài khoản, lỗi hiện dưới form (`role="alert"`), lối chơi thử không cần tài khoản. |
| Menu | Hồ sơ + hai Elo, chọn Weird / Cổ điển, nút Tìm trận lớn (đang tìm: đếm giây + Huỷ), ô Chung máy, Chơi với máy, Grimoire (Sắp có), Lịch sử. |
| Cài đặt | Theme (Tối / Sáng / Theo máy), chuyển động, rung màn, toạ độ, hỏi lại trước khi đầu hàng, tài khoản. Lưu `localStorage['wc-settings']`. |

| Weird chung máy (vòng 4) | **Chuẩn bị ván:** mỗi bên một cột thẻ chọn bộ (radio): tên bộ, số quân có ability, số tốt, đếm từng ability bằng icon; dưới là hai hàng quân xem trước (ô 40px, chip chữ). Lỗi bộ trang bị hiện trên nút Bắt đầu (`role="alert"`). Bảng ký hiệu 4 ability, Tầm xa ghi kiểu đi theo từng quân. **Bàn chơi:** dải trạng thái + bàn pixel 80px bên trái; cột phải: hai bên (quân Vua, bên đang đi có viền cam), Đi lại / Xoay bàn / Ván mới, quân đang chọn, nhật ký, các nước, ký hiệu. ≤1100px: cột xuống dưới bàn; ≤767px: bàn 40px. Ảnh `shots/weird-*.png`. |

Các màn đang chạy thật (chung máy, chơi với máy, online, lịch sử) cũng đã theo theme qua `styles.css`. Các luật nút / ô nhập / nhãn cũ trong `styles.css` bỏ qua mọi thứ nằm trong `.wc` (`:where(:not(.wc *))`), để thành phần mới không bị viền cắt góc và bóng bevel cũ đè lên.

## 5. Khung, art và chuyển động

**Art của AI 3** (đã duyệt): quân `art/pieces/`, khung bàn `art/board/` (Đêm) và `art/board/day/` (Ngày) hiển thị ×2 bằng `border-image` (viền 20px → 40px) cộng bóng cứng 10px; thẻ bài `art/cards/` 48×64; icon 24×24 `art/icons/`: ability (`range block slow drag`) thay huy hiệu CSS trên bàn 80px và trong bảng quân; board skill (`fur boots blizzard`); `blizzard` cũng làm icon thời tiết Kỷ Băng Hà. Bàn 40px trên điện thoại vẫn dùng huy hiệu chữ + hình (icon 24px sẽ che quân). Dung Nham và Cổng Không Gian chưa có icon.

**Bỏ khung gỗ 9-slice của vòng 2** (`gen-chrome.mjs`, `web/public/ui/chrome/`): không hợp phong cách phẳng của mockup. CSS khung còn lại ở `web/src/ui/chrome.css` (tiền tố `.wc`, chỉ chạy khi `<body class="wc">`).

**Trang chủ** dựng lại theo bố cục mockup, nội dung theo spec: hero (chip, tiêu đề 3 dòng, 2 nút) + cảnh bàn 6×6 có Mã nhảy vào Tốt có Chặn và 2 thẻ ghi chú nghiêng; dải chữ chạy; "01 · Có gì khác" (ability, thẻ phép, thời tiết, có art thật); "02 · Chế độ chơi" (Xếp hạng Weird, Xếp hạng Cổ điển, Chơi chung máy, Chơi với máy); "03 · Sáng hay tối?" (bấm bàn mini để đổi theme); dải kêu gọi kèm luật "phép không giết được Vua"; chân trang có ghi công Stockfish. Mockup có HP, mana, câu đố, chiến dịch, bảng xếp hạng: **không đưa vào** vì không có trong game.

**Chuyển động mới** (tất cả `steps()`, tắt theo `prefers-reduced-motion` hoặc Cài đặt):

| Ở đâu | Hiệu ứng |
|---|---|
| Đổi trang | dải pixel quét từ trên xuống 240ms, panel nổi lên lần lượt 70ms một cái (`.wc-route`) |
| Ruy băng lượt | mở từ giữa ra khi đổi lượt; bị chiếu: ruy băng đỏ + rung 3 lần |
| Bàn cờ | chữ nổi trên ô (`floats`): "Chặn!", "+1 năng lượng", "Chiếu!", "Chiếu hết!"; chấm đích bật ra; khung sáng khi rê chuột |
| Năng lượng | ô sáng lần lượt khi tăng, nhãn "+1,5", đủ lá thì viền vàng nháy và "Nhận 1 lá!" |
| Lá bài | rút lá: bay từ góc lên, lật (scaleX), loé sáng; lá đang chọn nhấp nhô |
| Đồng hồ | dưới 60 giây nháy đỏ; dấu ▶ người tới lượt nhích qua lại |
| Hộp thoại | `PixelDialog` (dùng `<dialog>`): phóng to nảy, nền lưới chấm; thắng có confetti pixel |
| Đăng nhập | 4 quân nhún lần lượt |
| Trang chủ | Mã nhảy vào Tốt có Chặn (vòng 4 giây), thẻ ghi chú lơ lửng, dải chữ chạy, thẻ chế độ nhấc lên khi rê chuột, Vua trắng nhún ở dải cuối |

**Hộp thoại mới:** xác nhận đầu hàng ("Đầu hàng?", nút an toàn "Chơi tiếp" được focus sẵn), kết thúc ván (thắng / thua / hoà, Elo mới và chênh lệch, "Về menu" / "Đấu lại"). Xem thử thắng: `preview.html?demo=win#/match`.

## 6. File

| File | Vai trò |
|---|---|
| `web/src/ui/theme.css` | Font, token 2 theme, panel, nút, form, top bar |
| `web/src/ui/chrome.css` | Khung bàn (art AI 3), hộp thoại, chuyển trang, chi tiết theo mockup |
| `web/src/ui/weird.tsx` / `.css` | Thành phần cũ mà chế độ Weird chung máy của Dev (`web/src/weird/`) đang dùng, giữ lại |
| `web/src/ui/theme.ts` | `useTheme()`: đọc/lưu lựa chọn, theo hệ thống, chuyển 200ms |
| `web/src/ui/board.tsx` / `.css` | Bàn cờ pixel, trạng thái, kéo-thả, hiệu ứng |
| `web/src/ui/match.tsx` / `.css` | Màn đấu |
| `web/src/ui/weird-play.tsx` / `.css` | Weird chung máy: `WeirdSetup`, `LoadoutPicker`, `WeirdTable`, `PromotionDialog`, `weirdBoardView` |
| `docs/design/ui/patches/weird-local.patch` | Bản vá cho `web/src/weird/` (Dev áp) |
| `web/src/ui/pages.tsx` / `.css` | Trang chủ, Đăng nhập, Menu, Cài đặt |
| `web/src/ui/components.tsx` | Icon pixel, avatar pixel, top bar, nút theme, `PixelDialog` |
| `web/src/ui/game-data.tsx` | Tên hiển thị của ability, lá, thời tiết, skill |
| `web/src/ui/preview.*` | Bản xem thử (chỉ dev) |

## 7. Rủi ro và việc còn lại

- **Chữ C của Pixelify Sans** gần như khép kín, ở cỡ nhỏ dễ đọc thành O ("Chặn" → "Ohặn", logo "WeirdChess"). Nếu thấy khó đọc, đổi tiêu đề sang VT323 hoặc tăng cỡ chữ.
- Chữ ă do VT323 bù hơi giống à ở cỡ 14–16px.
- Màu bàn (cỏ xanh, tím xám) khác `style.md` (xám / vàng) mà AI 3 vẽ quân theo. Quân AI 3 vẫn đọc tốt trên cả hai bàn (xem ảnh), nhưng AI 3 nên kiểm tra lại.
- Còn thiếu: Grimoire, gacha, màn chọn board skill 20 giây, logo pixel.
- Cột trái màn đấu 300px (brief 280px).
- `web/public/art/` đến từ nhánh `design/ai3-template-set` đã gộp vào nhánh này; nên merge PR của AI 3 trước hoặc cùng lúc.

## 8. Tình trạng web ngày 2026-12-11 (ghi nhớ cho các vòng sau)

Nhánh `design/ai1-ui-nen` (tới `c8e7be6`) đã gộp vào `main` (`4d711ed`). Sau đó `main` thêm 110 commit; nhánh này được dựng lại từ `main` (`1ed4755`).

**Thay đổi lớn cần nhớ khi sửa UI**
- **Router** (React Router 7), route thật: `/`, `/login`, `/guest`, `/menu`, `/settings`, `/local`, `/bot`, `/weird`, `/coach`, `/puzzles`, `/courses`, `/analysis`, `/editor`, `/history`, `/play`. Trừ `/`, `/login`, `/guest`, `/settings`, `/local`, `/bot`, các route khác cần đăng nhập (máy không có khoá Supabase thì bị chuyển về `/login`).
- **6 ngôn ngữ** (`web/src/i18n/`): `vi`, `en-US` (mặc định), `en-GB`, `zh-CN`, `zh-TW`, `de`; chọn trên top bar, lưu `localStorage['wc-locale']`. Mọi chữ mới trên UI phải qua `t('khoá')` của `useLocale()` và thêm khoá vào **mọi** file trong `i18n/messages/` (en-GB chỉ ghi đè chỗ khác en-US). Font phải hiện được tiếng Trung và tiếng Đức, không chỉ tiếng Việt.
- **Chế độ Weird chung máy** đã dùng `WeirdSetup` / `WeirdTable` / `PixelBoard` (bản vá của AI 1 đã được áp, `weird-local.css` đã xoá).
- **Test khoá giao diện:** ngoài vitest còn Playwright E2E (`web/e2e/*.spec.ts`). Không đổi `role`, `aria-*`, nhãn nút mà test bám vào.
- Âm thanh (`web/src/audio/`), đồng hồ ván với máy, 12 mức Elo bot, Puzzles, Courses, Coach, Analysis, Editor, xem lại ván, sảnh khách, hộp thoại kết quả cho khách (`GuestResultDialog`), chọn kiểu icon (`IconStylePicker`).
- Kiểm tra 2026-12-11: vitest web 304/304, build qua; `server` có 2 test hỏng (`engineReview`, `recorder`, phần Dev). Không lỗi console, không tràn ngang ở 360px trên các route mở được.

**Việc tồn đọng của AI 1** (nguồn: `yeu-cau.md` mục "Dev đã nối", `xem-lai-van.md`, `docs/reports/2026-12-10-ui-handoff-basic-chess.md`)
1. `theme.ts`: bọc `getItem` / `setItem` / `removeItem` trong `try/catch`; đọc lỗi thì coi như `'system'` (hiện trình duyệt chặn bộ nhớ là trắng trang). **Ưu tiên cao.**
2. Nút "← Về" trên top bar ở ≤767px (`.wc-top-mid` bị ẩn).
3. Màn xem lại ván (`analysis/*`, CSS tạm `analysis.css`): vẽ lại theo pixel; chữ ký hiệu nước giữ hoa/thường (`Qh4#` không thành `QH4#`); thêm cột Trắng / Đen; nhãn `k-*` tương phản thấp ở theme Sáng; 10 icon loại nước 16 hoặc 20px (nhờ AI 3).
4. Trang mới còn CSS tạm: `/puzzles`, `/courses`, `/coach`, `/analysis`, `/editor`.
5. Trang chủ mục Chế độ chơi tăng lên 6 thẻ; menu 9–10 link nên gom nhóm (Thi đấu / Học & Luyện tập / Công cụ); màn thiết lập Chơi với máy 12 mức Elo + 5 nhịp độ cần lưới gọn ở 360px.
6. Bàn cờ thường (`react-chessboard`, `/local`, `/bot`): số toạ độ to và đè lên quân, cần chỉnh.
