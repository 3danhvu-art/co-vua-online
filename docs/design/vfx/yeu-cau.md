# Yêu cầu của AI 2 (VFX) gửi các vai khác

## 1. Chọn sẵn kỹ năng và ô ngay lúc bắt đầu cảnh báo (gửi Claude code và AI 1 UI; thay đổi luật đã được chủ dự án DUYỆT 2026-12-12)

Chủ dự án đã chốt (2026-12-12): từ 8 nước trước khi kỹ năng thời tiết phát động, **mỗi ô sắp dính hiệu ứng hiện khung cảnh báo riêng theo kỹ năng**.

Điều này khác spec hiện tại (`docs/superpowers/specs/2026-12-11-thoi-tiet-design.md`, mục 3: "Cảnh báo không lộ ô", "Ô bị chọn chỉ hiện lúc kỹ năng phát động"). Hiện `shared/src/weird/weather/advance.ts` chỉ bốc kỹ năng lúc đợt bắt đầu và chọn ô lúc phát động, nên client chưa biết ô để cảnh báo.

Đề nghị:
- Khi đặt lịch đợt (`next`), bốc luôn kỹ năng đầu và chọn sẵn ô cho nó, lưu vào trạng thái thời tiết. Kỹ năng thứ hai: chọn ô lúc đợt bắt đầu (cảnh báo 1–4 nước).
- **Đã chốt:** nếu lúc phát động một ô đã chọn sẵn đang có Vua (của bên nào cũng vậy), **bỏ ô đó và chọn ngẫu nhiên một ô khác** theo luật chọn ô thường (không phải ô Vua, không trùng ô khác trong cùng lần phát động); kỹ năng **vẫn phát động** đủ số ô.
- Cần sửa spec `docs/superpowers/specs/2026-12-11-thoi-tiet-design.md` mục 3: bỏ "Cảnh báo không lộ ô" và "Ô bị chọn chỉ hiện lúc kỹ năng phát động"; thay bằng "Từ 8 nước trước khi phát động, các ô sẽ dính hiện khung cảnh báo riêng theo kỹ năng".
- AI 1 (UI): bảng thời tiết nên ghi tên kỹ năng sắp tới cùng số nước, kèm `warningIcon(skill)`; ô cảnh báo vẫn có ký hiệu chữ theo spec mục 107 (không chỉ dựa vào màu).
- Đưa kỹ năng, ô và số nước còn lại vào sự kiện/giao diện để client gọi VFX.

Phía client gọi (đã có trong `web/src/vfx/index.ts`):

```ts
// sau mỗi nước, khi còn 8..1 nước tới lúc phát động: dừng khung cũ rồi gọi lại với số nước mới
stop = startWarning({ under, over }, skill, squares, movesLeft, board);
// biểu tượng kỹ năng cho bảng thời tiết
panel.append(warningIcon(skill, 2)!);
```

## 2. Bàn giao cho Claude (code): ráp VFX vào game (2026-12-12)

Đã được chủ dự án duyệt: thời tiết, cảnh báo theo ô, 10 hiệu ứng ability, 6 trạng thái quân (gồm thanh bỏng và `status.burnout`). Chi tiết từng hiệu ứng và thứ tự ô ở `docs/design/vfx/report.md`; xem thử `docs/design/vfx/index.html`, GIF ở `docs/design/vfx/gif/`.

Gợi ý nối sự kiện (`shared/src/weird/moves.ts`) với tên VFX, gọi `playEffect(target, name, squares, board)`:

| Sự kiện | VFX | Ô truyền vào |
|---|---|---|
| `shield` | `ability.shield` | `[ô quân được che, ô quân tấn công]` |
| `ignore` (Break) | `ability.break` | `[ô mục tiêu, ô quân ăn]` |
| `ability` khi `ability === 'jump'` | `ability.jump` | `[ô đi, ô đến, ô bị nhảy qua]` |
| `ability` khi `ability === 'quick'` | `ability.quick` | `[ô đi, ô đến]` |
| `boom` | `ability.boom` | `[ô Tốt, ...ô của các quân trong removed]` |
| `boost` | `ability.confident` | `[ô quân ăn, ...ô của affected]` |
| `zombie` | `ability.zombie` | `[square]`; hiện quân sống lại từ khoảng 0,3 s |
| Force Castle | `ability.castle` | `[ô Xe đi, ô Xe đến, ô Vua đến]` |
| `crown` | `ability.struggle` | `[square]` |
| `fear` | `ability.fear` | `[ô quân bị ăn, ...ô của affected]` |
| `push` | `ability.bash` | `[from, to]` |
| `burned` | `death.burned` + `status.burnout` | `[square]`, cùng lúc |
| `fell` | `death.fell` | `[square]` |
| `skill` | `weather.rock` (rock) hoặc bật loop `weather.*` | `squares` |

Trạng thái quân: sau mỗi nước, với mỗi quân gọi `statusEffects(piece)` rồi `startAmbient(target, name, [ô], board)` cho từng tên; dừng loop cũ khi quân đi hoặc số đếm đổi.

Chưa làm (chờ cơ chế): VFX card, board skill, hiệu ứng xuất hiện/biến mất của thời tiết.

## 3. Chia lại vai: AI 2 phụ trách toàn bộ VFX (chủ dự án quyết 2026-12-12; gửi Dev, AI 3)

Chủ dự án quyết: VFX của skin mặc định và của từng skin (`idle move capture check promote ambient eval-* result-*`) chuyển từ AI 3 sang AI 2. AI 3 giữ ô, khung, quân, ảnh xem trước của skin.

Nhờ Dev cập nhật tài liệu vai (ngoài thư mục của AI 2):
- `docs/roles/README.md`: dòng AI 2 thành "Toàn bộ VFX: ability, card, skill, thời tiết, và VFX của skin mặc định và từng skin"; dòng AI 3 bỏ "kèm VFX của skin".
- `docs/roles/ai2-vfx.md`: thay đoạn "Từ 2026-12-11 ..." bằng quyết định mới; thêm vào thư mục của AI 2: `web/src/ui/board-effects.css` và `web/public/art/skins/<id>/fx/`.
- `docs/roles/ai3-art.md`: bỏ VFX của skin và `web/src/ui/board-effects.css` khỏi phần của AI 3.
- `docs/design/skin-checklist.md` mục "5. VFX của skin": người làm là AI 2.

AI 3: phần 4 của `docs/design/art/skin-checklist.md` (nhánh `design/ai3-skin-checklist`) ghi "(AI 2)" thay cho "(AI 3)"; định dạng sprite và `fx.json` giữ nguyên. Với mỗi skin mới, ghi bảng màu và ý tưởng trong `docs/design/art/report.md` để AI 2 làm VFX khớp.

Cho tới khi tài liệu vai được sửa, AI 2 chỉ làm trong thư mục hiện có (`web/src/vfx/`, `web/public/vfx/`, `docs/design/vfx/`): bản nháp VFX skin mặc định và trang xem thử để duyệt trước, chưa sửa `board-effects.css`.

## 4. Skin Anh đào lên rare (chủ dự án duyệt 2026-12-12; gửi Dev) — ĐÃ XONG (PR #21: điểm móc `mate`; Supabase: Anh đào rare, Royal Crimson epic)

Chủ dự án duyệt VFX đi quân và ăn quân cho `sakura-blossom` và nâng skin lên **rare**. Đã sửa `web/public/art/skins/sakura-blossom/skin.json` (`rarity: "rare"`, `fx: ["move", "capture"]`) và thêm sprite `fx/` cùng CSS trong `web/src/ui/board-effects.css`.

Shop đọc độ hiếm từ bảng `skins` trên Supabase, nên cần Dev thêm migration: `update skins set rarity = 'rare' where id = 'sakura-blossom';` (và giá, nếu giá đi theo độ hiếm).

## 5. Royal Crimson: điểm móc chiếu hết và bậc độ hiếm (gửi Dev, 2026-12-12) — ĐÃ XONG (PR #21: điểm móc `mate`; Supabase: Anh đào rare, Royal Crimson epic)

- Cần thêm hiệu ứng `mate` trên **ô vua bị chiếu hết** (cả vua của mình lẫn vua đối thủ), skin của bên bị chiếu hết, trong `boardFx` (`web/src/ui/board-fx.tsx`). Hiện `result-*` chỉ gắn vào vua bên dưới bàn và không phân biệt chiếu hết với đầu hàng/hết giờ. AI 2 đã có sprite `mate` (vương miện văng) cho Royal Crimson.
- Royal Crimson có thêm `promote` (bậc epic) và `result-win/lose/draw` (bậc legendary) theo yêu cầu chủ dự án. Nếu nâng bậc skin thì cần sửa `rarity` trong bảng `skins` trên Supabase.

## 6. Yêu cầu VFX thẻ bài (Dev gửi AI 2, 2026-12-13)

Spec: `docs/superpowers/specs/2026-12-12-the-bai-design.md` mục 6. Luật và sự kiện đã xong; web chưa phát VFX nào cho bài (`web/src/weird/vfxPlan.ts` bỏ qua các sự kiện dưới). Tên hiệu ứng đề nghị và sự kiện kích hoạt:

| Tên | Sự kiện (`WeirdEvent`) | Ô |
|---|---|---|
| `card.play` | `card` (mọi lá) | `targets` (lá không mục tiêu: giữa bàn) |
| `card.draw` | `draw` | không ô, chạy ở tay bài |
| `card.fog` | `card` với `card === 'fog'` (bật loop sương), tan khi `cards.fog` về null | 4 hàng phía chủ sương |
| `card.ghostEnd` | `ghostEnd`: bóng giả trượt từ `from` về `to` | `pieces[].from → pieces[].to` |
| `card.ghostHit` | `ghostHit`: bóng giả tan | `square` |
| `card.reveal` | `reveal`: quân Trợ Quân hiện loại thật | `square` |

Lưu ý ẩn thông tin: hiệu ứng trong vùng sương hay ở vị trí thật của quân Lượt Ma không được chạy trên màn của đối thủ (web lọc theo góc nhìn trước khi phát).

## 7. Sun / Moon Goddess (`sun-moon-goddess`, epic): nối lớp nền bàn cờ & khung chiếm màu (gửi Dev & Role 1, 2026-12-13)

Chủ dự án đã duyệt bộ art (v6 + Thánh Điện Song Giới + 12 di tích + khung 360px) và VFX di chuyển/ăn quân, đồng thời yêu cầu hiệu ứng **khung bàn cờ** và **nền bàn cờ chiếm màu khi thắng/thua** (bên thắng tràn màu chiếm toàn bộ nửa sân & khung bên thua). Toàn bộ tài sản đã xuất theo đúng định dạng kiến trúc Horrorfic tại `web/public/art/skins/sun-moon-goddess/fx/` kèm metadata `ground-vfx.json` và `piece-vfx.json`:

- **Lớp nền bàn (`board.png` → `ground-vfx` → `props-layer.png` → quân cờ):** giống `HorrorficArt.tsx` / `horrorfic-art.css`, xoay 180° khi người chơi cầm phe Đen (`data-facing='b'`).
  - Trong ván (`idle`): `fx/idle-ground.png` (lưới 8×4 = 32 khung, 140ms/khung, loop; `still: 8` cho `reduced-motion`).
  - Khi kết thúc có người thắng (`winner === 'w'` hoặc `'b'`): đổi sang `fx/win-white.png` (Sun thắng, chiếm Nguyệt Giới) hoặc `fx/win-black.png` (Moon thắng, chiếm Nhật Giới) — lưới 6×4 = 24 khung, 90ms/khung, `holdFinal: true`, `still: 23` cho `reduced-motion`.
- **Lớp khung (`frame.png` → `frame-vfx`):**
  - Trong ván (`idle`): `fx/frame-vfx.png` (lưới 6×4 = 24 khung, 360×360, lỗ 20..339 trong suốt, 130ms/khung, loop).
  - Khi có người thắng: đổi sang `fx/frame-win-sun.png` (`winner === 'w'`) hoặc `fx/frame-win-moon.png` (`winner === 'b'`) — lưới 6×4 = 24 khung, 90ms/khung, `holdFinal: true`, đồng bộ nhịp với nền bàn.
- **Move & Capture:** đã gắn trực tiếp bằng CSS `.wc-fx[data-skin='sun-moon-goddess']` trong `web/src/ui/board-effects.css`, tự chạy ngay khi skin được đăng ký vào `SKINS` (`web/src/ui/skin.ts`) và Supabase (`rarity = 'epic'`).
