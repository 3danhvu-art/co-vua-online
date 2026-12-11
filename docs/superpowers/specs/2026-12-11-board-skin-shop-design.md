# Thiết kế: shop skin bàn cờ và Wpoint cho WeirdChess

Ngày 2026-12-11. Viết trên code nhánh main, commit 1ed4755.

## Mục đích

Người chơi mua skin bàn cờ bằng Wpoint. Một skin đổi cả bàn cờ, bộ quân và giao diện web, sau này đổi cả hiệu ứng khi chơi. Shop là phần thưởng cho việc chơi rank và là chỗ chừa sẵn cho nạp tiền sau này.

## Chia việc (chủ dự án chốt)

- Claude (code): viết code và quản lý cả tính năng shop lẫn bàn cờ, nhận đồ từ các AI khác, đưa vào repo và kiểm tra. Từ 2026-12-11 kiêm luôn thiết kế giao diện web: bộ token màu của mỗi skin, các trang mới của shop và mọi chỉnh sửa giao diện web (AI design hết lượt dùng).
- AI art: vẽ bàn cờ, bộ quân và hiệu ứng riêng của bàn cờ.
- AI âm thanh: làm bộ âm thanh riêng của mỗi skin (13 file WAV, PCM 16 bit, mono, 44,1 kHz, tên như bộ hiện có).
- Bảng ai giao gì cho ai nằm trong checklist làm skin mới.

## Những gì chủ dự án đã chốt

- Shop bán skin gồm bàn cờ, bộ quân và giao diện web.
- Tiền trong game tên là Wpoint. Nguồn: ván rank cờ thường, ván rank cờ Weird, sự kiện, nạp tiền thật.
- Mỗi skin có một giao diện riêng. Nút Ngày/Đêm chỉ còn ở skin mặc định.
- Cách xây: sổ Wpoint trong Supabase, mọi thay đổi số dư qua hàm SQL.

## Mục tiêu

- Trình duyệt không thể tự tạo hay sửa Wpoint.
- Mỗi lần cộng, trừ Wpoint có một dòng ghi lại, tra được về sau.
- Thêm skin mới theo checklist sẵn có, không phải sửa logic.

## Không làm trong đợt này

- Tích hợp cổng thanh toán. Chỉ chừa chỗ trong dữ liệu. Chọn cổng thanh toán là việc của chủ dự án.
- Skin cho Ngày và Đêm riêng.
- Đổi luật chơi theo skin.

## Điều không được để xảy ra

- Skin cho lợi thế khi chơi (pay-to-win). Skin chỉ đổi hình, âm thanh và hiệu ứng.
- Cày Wpoint bằng ván không đáng tin: ván với bot, ván 2 người một máy, câu đố, ván không rank, ván bị cờ nghi dùng engine.

## Các cách đã cân nhắc

| Cách | Được | Mất |
| --- | --- | --- |
| 1. Sổ Wpoint trong Supabase, hàm SQL (đã chọn) | Mọi thay đổi có dòng ghi; cộng điểm trong cùng giao dịch với `record_game`; không phụ thuộc máy chủ Render | Thêm skin mới cần deploy web |
| 2. Mua bán qua máy chủ Node, skin là dữ liệu | Thêm skin không cần deploy | Render bản miễn phí hay ngủ; thêm API phải bảo vệ; khó kiểm tra màu trước khi phát hành |
| 3. Một cột số dư | Nhanh nhất | Không tra lại được lịch sử, phải làm lại khi có nạp tiền |

## Code hiện có liên quan

- Theme: `web/src/ui/theme.ts` đặt `<html data-theme="dark|light">`. Token màu ở `web/src/ui/theme.css`.
- Hai loại bàn cờ: `web/src/ui/board.tsx` (pixel, dùng ở Weird và trang chủ) và `web/src/GameBoard.tsx` (react-chessboard, dùng ở local, bot, online, câu đố, khóa học, phân tích). Cả hai lấy hình quân qua `pieceSrc` trong `web/src/ui/game-data.tsx`.
- Khoảng 176 mã màu viết cứng trong CSS ngoài token.
- `web/src/audio/themes.ts` đã có 4 chủ đề hình ảnh kèm bộ âm thanh và nhạc: classic-dark, meadow-light, sakura-blossom, royal-crimson, có tên trong 6 ngôn ngữ.
- Ván online do máy chủ Node (Render) ghi qua `record_game()` với quyền service_role. Ván có cờ `rated` (tắt khi hủy ván, gặp lại cùng đối thủ nhiều lần, chuỗi bỏ cuộc) và `engine_suspicious`.
- `profiles` chỉ đọc từ trình duyệt; chỉ service_role ghi.
- Cờ Weird hiện chỉ chơi trên một máy (`web/src/weird/WeirdLocal.tsx`), máy chủ chưa có Weird online.
- Supabase: prod `WeirdChess`, staging `weirdchess-staging`. Staging chưa có lịch sử migration (việc khác đang lo).

## Dữ liệu (Supabase)

### Bảng

`skins`: danh mục skin.
- `id text primary key` (ví dụ `royal-crimson`, không đổi sau khi phát hành)
- `base_theme text check in ('dark','light')`: dùng cho `color-scheme`
- `price_wp integer null`: null = không bán bằng Wpoint
- `source text check in ('default','shop','event','topup')`
- `rarity text check in ('common','rare','epic','legendary')`
- `active boolean default false`: chỉ skin active mới hiện và mua được
- `sort integer`, `released_at timestamptz`
- Đọc: mọi người, kể cả khách. Ghi: chỉ service_role.
- Tên và mô tả không nằm trong bảng; lấy từ i18n theo `id`.

`wallets`: số dư hiện tại.
- `user_id uuid primary key references profiles on delete cascade`
- `balance integer not null default 0 check (balance >= 0)`
- `updated_at timestamptz`
- Đọc: chỉ chủ ví. Ghi: chỉ hàm SQL.
- Tạo cùng lúc với profile (sửa trigger `handle_new_user`) và tạo bù cho người dùng hiện có trong migration.

`wpoint_ledger`: sổ ghi, chỉ thêm, không sửa, không xóa.
- `id bigint generated always as identity primary key`
- `user_id uuid not null references profiles`
- `delta integer not null check (delta <> 0)`
- `balance_after integer not null`
- `reason text check in ('game_win','game_draw','game_loss','purchase','event','topup','refund','admin')`
- `ref text not null`: id ván, id skin, id sự kiện, mã giao dịch nạp
- `created_at timestamptz default now()`
- `unique (user_id, reason, ref)`: gọi lại cùng ván hay cùng giao dịch không cộng hai lần
- Đọc: chỉ chủ. Ghi: chỉ hàm SQL.

`user_skins`: skin đã có.
- `user_id`, `skin_id references skins`, `source`, `acquired_at`; `primary key (user_id, skin_id)`
- Đọc: chỉ chủ. Ghi: chỉ hàm SQL.
- Skin `default` không cần dòng; ai cũng có.

`profiles.equipped_skin text not null default 'default' references skins`.

### Hàm

- `wp_apply(user, delta, reason, ref)`: nội bộ, `security definer`, không cấp cho anon/authenticated. Khóa dòng ví (`for update`), bỏ qua nếu `(user, reason, ref)` đã có, kiểm tra số dư không âm, thêm dòng sổ, cập nhật số dư. Mọi đường cộng trừ đều qua hàm này.
- `buy_skin(p_skin_id text) returns integer` (số dư mới): `security definer`, cấp cho authenticated, dùng `auth.uid()`. Kiểm tra skin active, `price_wp` không null, chưa sở hữu, đủ Wpoint. Trừ qua `wp_apply(..., 'purchase', skin_id)` rồi thêm `user_skins`, trong một giao dịch.
- `equip_skin(p_skin_id text)`: `security definer`, cấp cho authenticated. Chỉ cho trang bị `default` hoặc skin đã có.
- `grant_event(user, amount_or_skin, event_id)`: chỉ service_role, cho sự kiện.
- Cộng điểm ván, phần 1: sửa `record_game` để sau khi lưu ván, nếu `p_rated` và không `p_engine_suspicious` thì gọi `wp_apply(..., 'game_result', id ván)` cho cả hai người với điểm kết quả đã nhân thưởng Elo. Cùng giao dịch, nên lưu ván và cộng điểm cùng thành công hoặc cùng thất bại.
- Cộng điểm ván, phần 2: khi máy chủ phân tích xong ván, gọi hàm chỉ service_role `award_game_analysis(game_id, user, accuracy, counts)` để cộng điểm độ chính xác và đánh giá nước đi qua `wp_apply(..., 'game_analysis', id ván)`. Xem mục Phân tích ván trên máy chủ.

### Cách tính Wpoint mỗi ván rank

Wpoint của một ván = (điểm kết quả + điểm độ chính xác + điểm đánh giá nước đi) × (1 + thưởng Elo). Chỉ tính nước đi của chính người chơi. Tổng âm thì tính 0, một ván không bao giờ trừ Wpoint.

| Phần | Wpoint |
| --- | --- |
| Thắng | 50 (chủ dự án chốt) |
| Thua | 10 (chủ dự án chốt) |
| Hòa | 25 (đề xuất) |
| Độ chính xác | +1 cho mỗi 1%, ví dụ 85% được +85 (đề xuất cách hiểu) |
| Mỗi nước Thiên tài | +20 (chủ dự án chốt) |
| Mỗi nước Tuyệt | +5 (chủ dự án chốt) |
| Mỗi nước Xuất sắc | +3 (chủ dự án chốt) |
| Mỗi nước Bỏ lỡ | −1 (chủ dự án chốt) |
| Mỗi nước Sai lầm nghiêm trọng | −5 (chủ dự án chốt) |
| Nước Sai lầm, Thiếu chính xác | 0 (đề xuất) |
| Thưởng Elo | +10% cho mỗi 100 Elo trên 1200, tối đa +100% (chủ dự án chốt có thưởng theo %, mức là đề xuất) |

Ví dụ: thắng ở Elo 1500, độ chính xác 82%, 1 Thiên tài, 2 Tuyệt, 3 Xuất sắc, 1 Bỏ lỡ, 1 Sai lầm nghiêm trọng. Wpoint = (50 + 82 + 20 + 10 + 9 − 1 − 5) × 1,3 = 165 × 1,3 ≈ 214.

- Elo dùng để tính là Elo trước ván.
- Giới hạn (đề xuất): tối đa 20 ván có thưởng mỗi ngày theo giờ Việt Nam, thay cho giới hạn theo số Wpoint.
- Giá skin đề xuất, nhân khoảng 10 lần vì mỗi ván cho khoảng 100 đến 250 Wpoint: thường 3.000, hiếm 8.000, sử thi 15.000, huyền thoại chỉ từ sự kiện hoặc nạp.
- Lưu các con số ở một chỗ (bảng `wpoint_rules`) để chỉnh không cần sửa logic.
- Phân loại nước đi dùng đúng các mức trong `web/src/analysis/judge.ts` (book, brilliant, great, best, excellent, good, inaccuracy, miss, mistake, blunder) và hàm `accuracy`, để người chơi thấy cùng con số ở trang xem lại ván.

### Nạp tiền (chỉ chừa chỗ)

- Sau khi chọn cổng thanh toán: bảng `topup_orders` (mã đơn, gói, số tiền, trạng thái), một Edge Function nhận webhook đã ký của cổng thanh toán, gọi `wp_apply(..., 'topup', mã giao dịch)`. Ràng buộc unique trên sổ chặn cộng hai lần khi webhook gửi lại.
- Hoàn tiền dùng `reason = 'refund'` với delta âm.

## Giao diện (web)

### Cách skin đổi giao diện

- Thêm `data-skin` trên `<html>`. Mỗi skin là một file `web/src/ui/skins/<id>.css` với khối `[data-skin='<id>'] { … }` ghi đè toàn bộ token trong `theme.css`. Dùng selector `[data-skin='<id>']` (không gắn `:root`) để khung xem trước trong shop cũng dùng được skin trên một phần tử con.
- Skin khác `default`: ẩn nút Ngày/Đêm, đặt `data-theme` theo `base_theme` của skin để `color-scheme` đúng.
- Hình quân: `pieceSrc` đọc skin đang dùng, lấy `/art/skins/<id>/pieces/<code>.png`, thiếu thì dùng bộ mặc định. Khung và ô bàn cờ lấy qua token `--board-frame`, `--sq-*`.
- Âm thanh và nhạc theo skin: mỗi skin có bộ âm thanh riêng, nối với `audio/themes.ts` có sẵn.
- Cài đặt "Hiện skin đối thủ" (mặc định tắt, chỉ ván online): bật lên thì nửa bàn phía đối thủ dùng màu ô của skin đối thủ, và quân của đối thủ dùng bộ quân của họ. Khung bàn, giao diện và âm thanh vẫn theo skin của mình. Trình duyệt đọc `profiles.equipped_skin` của đối thủ (người đã đăng nhập đọc được profiles), nên không phải sửa máy chủ Node. Cần làm ở cả `board.tsx` và `GameBoard.tsx` (react-chessboard có `customSquareStyles` và `customPieces` cho việc này).
- Lưu skin đang dùng: trong `profiles.equipped_skin` để theo người chơi qua máy khác; chép vào localStorage để trang mở lên không nháy màu mặc định. Khách luôn dùng `default`.

### Trang và thành phần mới

- Số dư Wpoint ở thanh trên cùng khi đã đăng nhập.
- Trang `/shop` (cần đăng nhập): lưới thẻ skin (ảnh xem trước, tên, độ hiếm, giá hoặc cách nhận). Trạng thái thẻ: Mua được, Không đủ Wpoint, Đã có (nút Trang bị), Đang dùng, Chỉ từ sự kiện.
- Xem trước: bấm thẻ mở hộp thoại có bàn cờ nhỏ và một khung giao diện mẫu dùng skin đó (gắn `data-skin` lên khung).
- Xác nhận mua: hộp thoại ghi tên skin, giá, số dư sau khi mua.
- Lịch sử Wpoint: danh sách dòng sổ (ngày, lý do, +/−, số dư sau).
- Cài đặt: chọn skin trong các skin đã có, và công tắc "Hiện skin đối thủ".
- Sau ván rank: hiện điểm kết quả ngay, rồi hiện thêm điểm độ chính xác và đánh giá nước đi khi máy chủ phân tích xong.

### Hiệu ứng khi chơi (giai đoạn sau)

- Mỗi skin có một bộ hiệu ứng (đi quân, ăn quân, chiếu, phong cấp) gắn theo `data-skin` trong `board-effects.css`.
- Chỉ là hình ảnh. Tắt hoặc giảm khi người chơi bật giảm chuyển động.

## Kế hoạch theo giai đoạn

1. **Nền móng:** đổi màu viết cứng sang token; thêm `data-skin`; `pieceSrc` theo skin; hai loại bàn cờ đọc token.
2. **Skin đầu tiên:** theo checklist làm skin mới. Ẩn sau cờ thử nghiệm cho tới giai đoạn 3. Xem mục "Skin đầu tiên" bên dưới.
3. **Wpoint và shop (điểm kết quả):** migration, sửa `record_game` để cộng điểm kết quả nhân thưởng Elo, trang shop, lịch sử, cài đặt. Chờ việc đưa lịch sử migration của staging về đúng (việc khác đang lo), rồi áp lên staging, kiểm tra bằng script SQL (mua đủ tiền, thiếu tiền, mua lại, gọi `record_game` hai lần, người khác đọc ví), rồi mới lên prod khi chủ dự án đồng ý.
4. **Điểm độ chính xác và đánh giá nước đi:** phân tích ván trên máy chủ (xem mục bên dưới), bảng kết quả phân tích, `award_game_analysis`, hiện thêm điểm sau ván.
5. **Sự kiện:** `grant_event` và skin chỉ từ sự kiện.
6. **Weird rank online:** cần làm chế độ Weird online trước; sau đó cộng Wpoint điểm kết quả như cờ thường.
7. **Nạp tiền:** sau khi chủ dự án chọn cổng thanh toán.
8. **Hiệu ứng theo skin.**

## Phân tích ván trên máy chủ (chủ dự án chốt máy chủ tính)

- Máy chủ Node chạy Stockfish 19 bản lite single-thread (gói `stockfish` trên npm, khoảng 1,7 MB, chạy được trong Node), trong một tiến trình con để không chặn socket.io.
- Hàng đợi lưu trong Supabase (cột trạng thái phân tích trên `games` hoặc bảng `game_analysis_jobs`), phân tích từng ván một. Render free ngủ hoặc khởi động lại thì lúc chạy lên đọc lại hàng đợi và làm tiếp.
- Cùng cách chấm với trang xem lại ván: depth 12, 2 dòng, cùng sách khai cuộc. Đưa phần chấm thuần (`judge.ts`, `classify.ts`, `facts.ts`, `material.ts`, tra sách khai cuộc) sang gói `shared` để máy chủ và trang xem lại dùng chung, cho ra cùng con số.
- Kết quả mỗi bên (độ chính xác, số nước mỗi loại) lưu vào bảng `game_analysis`, chỉ service_role ghi, người chơi đọc được ván của mình. Trang xem lại ván rank có thể dùng luôn kết quả này.
- Không cộng điểm phân tích cho ván bị nghi dùng engine. Dùng kết quả này để chống gian lận (`engineReview.ts` đã có) là việc riêng, vì nó đụng tới Elo đã cộng.
- Cờ Weird: Stockfish không hiểu luật Weird, nên ván Weird rank chỉ nhận điểm kết quả nhân thưởng Elo, cho tới khi có cách chấm riêng.
- Rủi ro: Render free chỉ có khoảng 0,1 CPU, nên một ván có thể mất vài phút và có thể làm ván đang chơi chậm đi. Đo thật ở giai đoạn 4. Nếu quá chậm: giảm depth (khi đó số khác trang xem lại) hoặc lên gói Render trả phí, việc này do chủ dự án quyết.

## Skin đầu tiên (quyết định của Claude, chủ dự án sửa được)

- Màu Đêm hiện tại gần với classic-dark, màu Ngày hiện tại gần với meadow-light. Hai chủ đề này gộp vào skin `default` miễn phí (vẫn có Ngày/Đêm).
- Skin bán đầu tiên: `sakura-blossom` (thường, 3.000 Wpoint) và `royal-crimson` (hiếm, 8.000 Wpoint).
- Hiện chưa có hình riêng cho skin nào: chỉ có bộ quân mặc định, hình bàn Ngày/Đêm và khung. Nhạc nền mà `audio/themes.ts` trỏ tới (`audio/music/*.wav`) chưa có file. Mỗi skin cần thêm khung bàn (dùng làm `border-image`), ô bàn, 12 quân và ảnh xem trước.

## Hình cho skin (chủ dự án đã chốt)

- Chủ dự án hoặc người khác vẽ hình. Phần code làm trước; một skin chỉ bật `active` khi đủ hình.
- Quy cách cho người vẽ (theo hình hiện có):
  - 12 quân: PNG 40×40 px, nền trong suốt, pixel art, tên `wp wn wb wr wq wk bp bn bb br bq bk`.
  - Khung bàn: PNG 360×360 px, dùng làm `border-image` cắt 20 px mỗi cạnh như `art/board/frame.png`.
  - Ô bàn: mặc định là màu (token `--sq-light`, `--sq-dark`); hình ô 40×40 px là tùy chọn.
  - Ảnh xem trước cho shop: PNG, kích thước người làm chọn và ghi vào checklist.
  - Đặt trong `web/public/art/skins/<id>/`.

## Âm thanh theo skin (chủ dự án chốt)

- Mỗi skin có bộ âm thanh riêng, đi theo skin khi trang bị. Không chọn bộ âm thanh tách khỏi skin nữa.
- Bốn bộ âm thanh chủ đề hiện có chuyển thành âm thanh của skin tương ứng. Skin mặc định giữ bộ chuẩn và bộ pixel để chọn.

## Hiện Wpoint sau ván (quyết định của Claude)

- Không sửa máy chủ Node cho phần 1. Sau khi nhận `rating:update`, trình duyệt đọc dòng sổ `game_result` của chính mình có `ref` = id ván và hiện số Wpoint, hoặc "Đã đạt giới hạn hôm nay" nếu không có dòng nào.
- Phần 2 hiện khi có dòng `game_analysis` (đọc lại khi mở lịch sử, hoặc theo dõi bằng Supabase Realtime).

## Để người làm tự quyết

- Tên file, cấu trúc component, cách gom CSS.
- Ảnh xem trước tạo tay hay chụp tự động.
- Cờ thử nghiệm đặt ở đâu.

## Câu hỏi còn mở

- Các mức ghi "đề xuất" ở phần Cách tính Wpoint chờ chủ dự án chỉnh.
- Cổng thanh toán cho nạp tiền.
