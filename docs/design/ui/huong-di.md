# WeirdChess: hướng đi UI/UX (AI 1)

Ngày: 2026-12-09. Nhánh: `design/ai1-ui-nen`. Thay bản "Antique Gold một theme" trước đó theo brief của chủ dự án: **hai theme Dark / Light**, 5 trang.

Xem thử: `npm run dev` rồi mở http://localhost:5173/src/ui/preview.html (không vào bản build). Các trang: `#/` trang chủ, `#/login`, `#/menu`, `#/match`, `#/settings`. Ảnh chụp trong `shots/`.

## 1. Đã chốt với chủ dự án (2026-12-09)

| Câu hỏi | Quyết định |
|---|---|
| Tính năng trên màn đấu | Theo spec WeirdChess. Brief có HP, mana, nhiệm vụ màn: **không làm HP và nhiệm vụ** (không có trong luật). Mana → thanh **năng lượng** (3 điểm = 1 lá). Ô lửa/băng → **Dung Nham** (ô nứt) và **Đóng Băng** (quân bị đóng băng). Thẻ thông tin quân hiện **ability** thay cho HP. |
| Cỡ sprite | Giữ **40×40**. Ô **80px** trên máy tính (×2), **40px** trên điện thoại (×1). Brief ghi 66–72px nhưng không cỡ nguyên lần nào rơi vào khoảng đó. |
| Font | Tiêu đề, số, nhãn: **Pixelify Sans**; chữ có dấu mà Pixelify thiếu (Ắ, Ỗ, ặ, ờ…) tự lấy từ **VT323**. Nội dung: **Inter** (Dark), **Nunito** (Light). Tất cả OFL, tự host ở `web/public/ui/fonts/`. |
| "Trang menu" | Menu chọn chế độ sau khi đăng nhập. Trang chủ là trang giới thiệu cho người chưa đăng nhập. |

## 2. Theme

Token nằm trong `web/src/ui/theme.css`, đổi bằng `<html data-theme="dark|light">`. Chưa chọn thì theo `prefers-color-scheme`. Lựa chọn lưu ở `localStorage['wc-theme']`; đổi theme có chuyển màu 200ms (`theme.ts`).

| | Dark "Dark Fantasy Arena" | Light "Cozy Board" |
|---|---|---|
| Nền | `#0E0A0E` + hai quầng đuốc chập chờn | `#F4EAD5` + chấm vuông `#E6D7B8` lưới 28px |
| Panel | `#1B1419`, viền `#3A2A22` + viền trong `#5A4130`, góc vuông | `#FFF8EA`, viền 3px `#4A3426`, bo 10px, bóng cứng `0 5px 0` |
| Ô sáng / tối / đang chọn | `#6E6573` / `#3D3542` / `#C98A2B` | `#B5DB8E` / `#86BF67` / `#FFE27A` |
| Chấm đi được / viền bắt quân | `#FFD27A` phát sáng / 4px liền `#E0402E` | `#FFF8EA` viền `#4A3426` / 4px đứt `#E0563A` |
| Khung bàn | gỗ `#2A1F1A`, viền `#4A372A`, `#6B4E35` | gỗ `#9A6A42`, viền `#4A3426`, bo 16px |

Chỉnh để đạt **tương phản chữ ≥ 4,5:1** (đã đo):

| Chỗ | Brief | Dùng | Lý do |
|---|---|---|---|
| Chữ phụ Light | `#7A6452` | `#6E5948` | 4,3 → 6,2 trên card |
| Nhấn Light (chữ trên nền nhấn) | `#C2553A` | `#B44B31` | chữ kem trên `#C2553A` chỉ 4,3 |
| Chữ trên nút xanh Light | trắng | `#1F2C14` | trắng trên `#6BA34A` chỉ 2,9 |
| Chữ lỗi Dark | `#E0402E` | `#F2604C` | 4,3 → 5,7 (viền bắt quân vẫn `#E0402E`) |
| Chữ năng lượng Light | `#3E7FB8` | `#2F6595` | 4,0 → 5,8 (thanh vẫn `#3E7FB8`) |
| Toạ độ ô | | Light `#2C4F1C`, Dark `#F1EAF3` / `#D6CDD9` | đọc được trên cả hai màu ô |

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

Các màn đang chạy thật (chung máy, chơi với máy, online, lịch sử) cũng đã theo theme qua `styles.css`.

## 5. Khung pixel và chuyển động (vòng 2)

**Khung pixel (chrome).** Vẽ bằng code, không dùng ảnh tải về: `docs/design/ui/tools/gen-chrome.mjs` (dùng lại `pixel.mjs` của AI 3) xuất PNG vào `web/public/ui/chrome/<dark|light>/`. Hình tham chiếu: concept SpriteCook `1ad5a888` (khung gỗ đồng, góc nẹp, đinh tán, ruy băng, đuốc). Không dùng pixel nào của concept. Chạy lại: `node docs/design/ui/tools/gen-chrome.mjs`.

| PNG (cỡ gốc) | Dùng cho | 9-slice → hiển thị x2 |
|---|---|---|
| `panel`, `panel-active` 32×32 (Light 32×34) | `.wc-panel`, ô menu; `-active` cho người đang tới lượt, ô menu khi hover | 10 → 20px (Light đáy 12 → 24px, gồm bóng) |
| `button`, `button-primary`, `button-danger` 16×18 | `.wc-btn` | 5/5/7 → 10/10/14px |
| `slot` 12×12 | ô nhập, đồng hồ, công tắc | 4 → 8px |
| `banner`, `banner-mine`, `banner-check` 48×20 | ruy băng lượt | hai đầu 18 → 36px |
| `board-frame` 40×40 | khung bàn (desktop, tablet), cảnh trang chủ, ảnh đăng nhập | 14 → 28px |
| `divider` 40×6 | gạch dưới tiêu đề panel | giữa |
| `torch` 4 khung 16×32 (Dark), `sprout` 2 khung 16×24 (Light) | trang trí hai bên bàn, ≥1260px | `steps()` |

CSS nằm ở `web/src/ui/chrome.css` (được `theme.css` import), mọi luật có tiền tố `.wc`, nên chỉ chạy khi `<body class="wc">`. Cột trái màn đấu tăng 280 → 300px để bù viền khung.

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

**Hộp thoại mới:** xác nhận đầu hàng ("Đầu hàng?", nút an toàn "Chơi tiếp" được focus sẵn), kết thúc ván (thắng / thua / hoà, Elo mới và chênh lệch, "Về menu" / "Đấu lại"). Xem thử thắng: `preview.html?demo=win#/match`.

## 6. File

| File | Vai trò |
|---|---|
| `web/src/ui/theme.css` | Font, token 2 theme, panel, nút, form, top bar |
| `web/src/ui/chrome.css` | Khung pixel 9-slice, hộp thoại, chuyển trang |
| `web/public/ui/chrome/` | PNG khung pixel (sinh bằng `docs/design/ui/tools/gen-chrome.mjs`) |
| `web/src/ui/theme.ts` | `useTheme()`: đọc/lưu lựa chọn, theo hệ thống, chuyển 200ms |
| `web/src/ui/board.tsx` / `.css` | Bàn cờ pixel, trạng thái, kéo-thả, hiệu ứng |
| `web/src/ui/match.tsx` / `.css` | Màn đấu |
| `web/src/ui/pages.tsx` / `.css` | Trang chủ, Đăng nhập, Menu, Cài đặt |
| `web/src/ui/components.tsx` | Icon pixel, avatar pixel, top bar, nút theme, `PixelDialog` |
| `web/src/ui/game-data.tsx` | Tên hiển thị của ability, lá, thời tiết, skill |
| `web/src/ui/preview.*` | Bản xem thử (chỉ dev) |

## 7. Rủi ro và việc còn lại

- **Chữ C của Pixelify Sans** gần như khép kín, ở cỡ nhỏ dễ đọc thành O ("Chặn" → "Ohặn", logo "WeirdChess"). Nếu thấy khó đọc, đổi tiêu đề sang VT323 hoặc tăng cỡ chữ.
- Chữ ă do VT323 bù hơi giống à ở cỡ 14–16px.
- Màu bàn (cỏ xanh, tím xám) khác `style.md` (xám / vàng) mà AI 3 vẽ quân theo. Quân AI 3 vẫn đọc tốt trên cả hai bàn (xem ảnh), nhưng AI 3 nên kiểm tra lại.
- Còn thiếu: Grimoire, gacha, màn chọn board skill 20 giây, logo pixel.
- Khung pixel dày 20px làm panel hẹp hơn; ở 360px vẫn vừa (đã chụp), nhưng nội dung dài nên giữ ngắn.
