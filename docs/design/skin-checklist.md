# Checklist khi làm một skin bàn cờ mới

Ngày 2026-12-11. Bản chung cho mọi vai. Phần art chi tiết (kích thước file, quy tắc vẽ, VFX theo độ hiếm) nằm ở `docs/design/art/skin-checklist.md`, do AI 3 giữ (đã có trên `main`). Thiết kế tổng: `docs/superpowers/specs/2026-12-11-board-skin-shop-design.md`.

Một skin gồm bàn cờ, bộ quân, giao diện web, âm thanh và VFX của bàn. Mỗi skin có một giao diện cố định; nút Ngày/Đêm chỉ còn ở skin mặc định và skin huyền thoại. Skin huyền thoại (legendary) có hai bộ giao diện web: Ngày theo màu phe trắng, Đêm theo màu phe đen (`baseTheme: null` trong `web/src/ui/skin.ts`, hai khối `[data-theme='light']` và `[data-theme='dark']` trong `web/src/ui/skins/<id>.css`).

## Ai làm phần nào

Claude (code) viết code và quản lý cả shop lẫn bàn cờ, nhận đồ từ các AI khác, đưa vào repo và kiểm tra. Từ 2026-12-11 Claude (code) kiêm luôn thiết kế giao diện web, vì AI design (AI 1) đã hết lượt dùng.

| Phần | Ai làm | Giao cho Claude (code) |
|---|---|---|
| 0. Nền móng | Claude (code) | Không có |
| 1. Hồ sơ skin | Claude (code); giá và độ hiếm do chủ dự án chốt | Không có |
| 2. Token giao diện web | Claude (code) | Không có; token bàn cờ lấy từ `skin.json` của AI art |
| 3. Hình ảnh bàn và quân | AI art (AI 3) | PNG theo phần art, `skin.json` (có token bàn cờ) |
| 4. Âm thanh | AI âm thanh | 13 file WAV, PCM 16 bit, mono, 44,1 kHz, đúng tên ở phần 4 |
| 5. VFX của skin | AI VFX (AI 2) viết sprite và CSS trong `web/src/ui/board-effects.css` (từ 2026-12-12); Claude (code) giữ điểm móc | Sprite, `fx/fx.json`, ghi lại mỗi lần sửa CSS trong `docs/design/vfx/report.md` |
| 6. Trang shop và giao diện | Claude (code) thiết kế và dựng | Không có; trạng thái cần có: Mua được, Không đủ Wpoint, Đã có, Đang dùng, Chỉ từ sự kiện |
| 7. Kiểm tra | Claude (code) | Lỗi tìm được gửi lại cho AI làm phần đó |

Toàn bộ VFX, gồm hiệu ứng ability, card, thời tiết, board skill và VFX của từng skin, là việc của AI VFX (AI 2) từ 2026-12-12.

## 0. Nền móng (đã làm ở PR số 4)

- [x] `data-skin` trên `<html>`, cạnh `data-theme`. Mỗi skin là một khối `[data-skin='<id>']` ghi đè token trong `web/src/ui/theme.css`.
- [x] Mã màu viết cứng trong CSS đã đổi sang token; test `no-hardcoded-colors` chặn việc thêm lại.
- [x] Quân cờ đọc theo skin (`useSkin().pieceSrc`) trên cả hai bàn.
- [x] Hai bàn đọc token của skin: bàn pixel `web/src/ui/board.tsx` (Weird, trang chủ) và bàn react-chessboard `web/src/game/GameBoard.tsx` (bot, 2 người, online, câu đố, khóa học, phân tích).
- [x] Điểm móc VFX `data-fx` và `data-skin` trên cả hai bàn (xem phần 5).

## 1. Hồ sơ skin

- [ ] Mã skin (ví dụ `royal-crimson`), không đổi sau khi phát hành.
- [ ] Tên và mô tả ngắn cho mọi ngôn ngữ trong `web/src/i18n/messages`.
- [ ] Giá Wpoint, hoặc cách nhận khác (sự kiện, gói nạp).
- [ ] Độ hiếm và ngày mở bán (nếu có).
- [ ] Mục trong `SKINS` (`web/src/ui/skin.ts`) và dòng trong bảng danh mục skin trên Supabase.

Skin bán đầu tiên: `sakura-blossom` (thường, 3.000 Wpoint) và `royal-crimson` (hiếm, 8.000 Wpoint).

Tình trạng (2026-12-12):

| Skin | Ảnh và quân | Giao diện web | Âm thanh | VFX | Mở bán trên Supabase |
| --- | --- | --- | --- | --- | --- |
| `sakura-blossom` | Đủ | Xong: token trang, ô washi trên cả hai bàn, thẻ shop, xem thử | 13 âm | Không cần (thường) | Staging bật; prod chờ duyệt |
| `royal-crimson` | Đủ (bàn vẽ cả tấm) | Xong: token trang, khung vàng đôi, ảnh bàn trên cả hai bàn, thẻ shop, xem thử | 13 âm | Còn thiếu: idle, move, capture (bắt buộc với hiếm) | Staging bật; prod chờ duyệt |

Token mới cho ảnh bàn: `--sq-light-img`, `--sq-dark-img` (ảnh từng ô), `--board-img` (ảnh cả bàn) cùng `--board-light`, `--board-dark` (màu ô đặt trên ảnh, thường là trong suốt).

## 2. Token màu (`theme.css`)

- [ ] Nền trang: `--page`, `--page-2`, `--page-art` (lớp lặp, cũng hiện ở sân khấu thẻ shop), `--page-decor` (họa tiết cố định theo khung nhìn như cây, cờ, góc trang trí; chỉ vẽ trên body; có bản nhỏ hơn cho màn dưới 768px). Ảnh vẽ bằng `web/scripts/skin-decor/`.
- [ ] Khung và thẻ: `--panel`, `--panel-2`, `--edge`, `--shadow`.
- [ ] Chữ: `--text`, `--text-2`.
- [ ] Màu nhấn và nút: `--accent`, `--accent-ink`, `--accent-text`, `--accent-deco`, `--confirm`, `--confirm-ink`, `--danger`, `--on-danger`.
- [ ] Dải băng trang chủ: `--band`, `--band-ink`.
- [ ] Ô bàn cờ (AI art giao trong `skin.json`): `--sq-light`, `--sq-dark`, `--sq-sel`, `--last-light`, `--last-dark`, `--board-frame`.
- [ ] Gợi ý nước đi: `--dot`, `--dot-edge`, `--dot-glow`, `--capture`, `--capture-style`, `--target-dot`, `--hint-arrow`.
- [ ] Tọa độ: `--coord-l`, `--coord-d`.
- [ ] Trạng thái: `--ok`, `--warn`, `--bad`.
- [ ] Cờ Weird: `--energy`, `--energy-text`, `--opp`, nhãn ability `--chip-range`, `--chip-buff`, `--chip-turn`, `--chip-attack`, `--chip-ink`, `--chip-edge`.
- [ ] Thời tiết: `--ice`, `--ice-bg`, `--lava`, `--lava-bg`, `--portal`, `--portal-bg`, `--weather-ice`, `--weather-lava`, `--weather-portal`.
- [ ] Đánh giá nước đi: `--guide-*`.
- [ ] Chữ và nhãn trên bàn: `--ink-white`, `--pip-flash`, `--float-bg`, `--float-ink`, `--float-ring`, `--float-good-ink`.
- [ ] Thanh đánh giá và lịch sử: `--eval-*`, `--side-w-fill`, `--side-w-edge`, `--side-b-fill`, `--side-b-edge`.
- [ ] Hộp thoại và lớp phủ: `--promote-sq-a`, `--promote-sq-b`, `--backdrop`, `--overlay`, `--scrim`, `--scrim-dots`, `--crack`, `--crack-soft`, `--lift-shadow`.
- [ ] Trang chủ: `--hero-ring`, `--callout-*`, `--ticker-a`, `--ticker-b`, `--promo-*`.

## 3. Hình ảnh

Theo `docs/design/art/skin-checklist.md`. Thư mục `web/public/art/skins/<id>/`: 12 quân 40×40, `frame.png`, ảnh xem trước 180×180, `skin.json`, và VFX theo độ hiếm.

## 4. Âm thanh

- [ ] 13 âm: move, capture, castle, check, promote, illegal, game-start, game-win, game-lose, game-draw, puzzle-correct, clock-low, ui-click.
- [ ] Nhạc nền (nếu có).

## 5. VFX của skin: điểm móc trên bàn cờ

Cả hai bàn gắn cùng một bộ điểm móc. Mỗi hiệu ứng là một lớp `<span class="wc-fx" data-fx="<tên>" data-skin="<skin phát hiệu ứng>">` phủ kín ô. Ô chứa nó còn ghi danh sách hiệu ứng trong `data-fx` (cách nhau bằng dấu cách, ví dụ `capture promote`). Skin chưa có luật CSS thì lớp không vẽ gì.

Viết CSS theo lớp, không theo `<html>`, vì `<html data-skin>` luôn là skin của bạn:

```css
.wc-fx[data-skin='royal-crimson'][data-fx='capture'] { /* sprite của skin */ }
```

| `data-fx` | Ở đâu | Khi nào | Skin |
|---|---|---|---|
| `move` hoặc `capture`, thêm `promote` nếu phong cấp | ô đích | 1,2 giây sau khi có một nước mới, rồi gỡ | bên vừa đi |
| `check` | ô vua bị chiếu | suốt lúc bị chiếu | bên chiếu |
| `mate` | ô vua bị chiếu hết (vua của mình hoặc của đối thủ) | khi ván kết thúc bằng chiếu hết, cả cờ thường lẫn Weird | bên bị chiếu hết |
| `idle` | mỗi ô có quân (chỉ là lớp, không ghi vào `data-fx` của ô) | luôn có | chủ quân |
| `ambient` | lớp phủ cả bàn | luôn có | của bạn |
| `eval-<loại>` | ô đích của nước được đánh giá | suốt lúc dấu đánh giá hiện (chỉ khi người chơi bật) | của bạn |
| `result-win`, `result-lose`, `result-draw` | ô vua của bên ở dưới bàn | khi ván kết thúc | của bạn |

`<loại>`: `book brilliant great best excellent good inaccuracy miss mistake blunder`.

"Skin bên vừa đi" và "chủ quân" chỉ khác skin của bạn khi người chơi bật "Hiện skin đối thủ" (tính năng làm sau); khi tắt, mọi lớp dùng skin của bạn.

Hiệu ứng chỉ chạy khi có đúng một nước mới, không chạy khi tải ván hay lùi lại trong phần xem lại. Kết quả ván lấy từ ván thật (đầu hàng, hết giờ ở bot và online; chiếu hết, hòa ở mọi bàn).

Giảm chuyển động (`data-motion='reduce'` hoặc cài đặt của máy) và `data-move-effects='off'`: lớp `idle` và `ambient` bị ẩn sẵn; hiệu ứng một lần do CSS của skin chọn khung tĩnh hoặc không hiện. `theme.css` đã tắt mọi animation khi giảm chuyển động.

- [ ] CSS của skin trong `web/src/ui/board-effects.css`, ghi vào `docs/design/art/report.md`.
- [ ] Không làm chậm nước đi, không che quân quá 2 khung, không thêm thông tin mà skin mặc định không có.

## 6. Trang cần xem lại với skin mới

Trang chủ `/`, `/login`, `/guest` và hộp thoại kết quả của khách, `/menu`, `/play`, `/local`, `/bot`, `/coach`, `/weird`, `/puzzles`, `/courses`, `/analysis`, `/editor`, `/history`, `/settings`, các hộp thoại chung (phong cấp, đầu hàng, kết quả ván), trang shop.

## 7. Kiểm tra chất lượng

- [ ] Quân đen trên ô tối và quân trắng trên ô sáng tương phản ít nhất 3:1.
- [ ] Chữ thường tương phản ít nhất 4,5:1 với nền.
- [ ] Ô bàn cờ vẫn là bội số của 40 px.
- [ ] Xem trên điện thoại rộng 360 px.
- [ ] Chụp từng trang ở phần 6 để so trước và sau.
- [ ] `npm test` và `npm run build` đạt.
