# Storyboard Trailer Shop — `royal-crimson` (Hoàng Gia Đỏ)

- **Skin ID:** `royal-crimson`
- **Tên hiển thị (VN):** Hoàng gia đỏ (`Royal Crimson`)
- **Độ hiếm:** Sử thi (`epic`) · **Base Theme:** `dark`
- **Phong cách:** Oai phong, lộng lẫy kiểu đại sảnh vương quyền — mở đầu bằng câu chuyện ngắn trong Đại Sảnh Cung Điện theo tinh thần hoạt hình *Soul Knight*, chuyển mượt mà sang trình diễn 100% asset, bàn cờ Tứ Diệp, hiệu ứng `idle`, bộ 3 chiêu ăn quân riêng theo từng quân, lễ phong cấp đăng quang và chiếu hết pháo hoa của Role 3.
- **Thời lượng:** **33.0 giây** (`990` khung hình @ `30 fps`, dựng gốc `480×270` nhân nguyên `2×` → `960×540` nearest-neighbor, giữ nguyên lưới pixel sắc nét).
- **Trạng thái:** Chủ dự án đã duyệt (2026-12-13) và đã tích hợp vào Shop trên nhánh `design/role2-royal-crimson-trailer`.

## Bảng màu chủ đạo (đồng bộ `royal-crimson.css` & `skin.json`)

| Vai trò | Mã màu | Ghi chú |
|---|---|---|
| Nền hắc thiết & nhung tối | `#1b0a11`, `#2a111b`, `#381722` | Đại sảnh, viền chữ pixel, nền thẻ sử thi |
| Nhung đỏ rượu & hồng ngọc | `#5c162c`, `#8f2444`, `#d94a6c` | Thảm hoàng gia, ô tối bàn Tứ Diệp, cờ hiệu |
| Vàng kim hoàng gia | `#b8862e`, `#e0b040`, `#f4dc8a` | Khung mạ vàng, vương miện, nút chọn `--sq-sel` |
| Ngà hoàng gia & chữ | `#e8dabf`, `#cfb68d`, `#f4e7cb` | Ô sáng bàn Tứ Diệp, quân Trắng giáp ngà, chữ chính |

## Nhịp âm thanh (`33.0s`, 112 BPM, giao hưởng kèn đồng & dàn dây 16-bit)

- **Nhạc nền (tự tổng hợp miễn bản quyền):** Kèn đồng fanfare (Rê thứ → Rê trưởng đăng quang), đàn harpsichord cung đình, dàn dây pad, trống định âm (timpani) và trống diễu hành (snare) ở Hồi 2.
- **SFX thật của skin (`web/public/audio/sfx/royal-crimson/`):** `ui-click.wav`, `game-start.wav`, `castle.wav`, `move.wav`, `capture.wav`, `promote.wav`, `check.wav`, `game-win.wav`.
- **SFX bổ trợ (`media-use` / Pixabay miễn phí):** `chime.mp3`, `sparkle.mp3`, `riser.mp3`, `whoosh.mp3`, `whoosh-short.mp3`, `whoosh-cinematic.mp3`, `impact-bass-1.mp3`, `impact-bass-2.mp3`.

## Kịch bản chi tiết 10 cảnh (3 hồi liền mạch)

### Hồi 1 — Câu Chuyện Đại Sảnh Vương Quyền (`0.0s – 13.0s`)
1. **S01 (`0.0s – 3.2s`) — Đại sảnh thảm đỏ & Vương miện:**
   - Bối cảnh đại sảnh cung điện pixel nhiều lớp: tường gấm hoa huệ (`bg-damask`), dải ốp cung điện (`bg-frieze`), 4 cột đá cẩm thạch mạ vàng, cửa kính màu chiếu tia nắng xiên, hai cờ hiệu hoàng gia (`bg-banner`), đèn chùm nến sáng và sàn đá cẩm thạch có thảm đỏ chính giữa.
   - Bệ nhung đặt **Vương miện (`bg-crown`)** tỏa hào quang (`holy/sunburst`) & **Rương châu báu (`bg-chest`)** lấp lánh tia `fx-glint`. Quân Tốt Ngự Lâm (`wp`) bước dọc thảm đỏ nghiêm lễ trước vương miện (`t=1.80s`) → kèn đồng `game-start.wav` vang lên (`t=2.60s`).
2. **S02 (`3.2s – 6.8s`) — Hai Vương triều tiến cung:**
   - Đèn chùm đại sảnh bừng sáng: Vương triều Ngà Vàng (`wk`, `wq`, `wr`, `wn` quay mặt sang phải) tiến vào từ bên trái đối diện Vương triều Hắc Thiết (`bk`, `bq`, `br`, `bn` quay mặt sang trái) khóa đội hình nghiêm trang cùng tiếng nhập thành `castle.wav` (`t=4.40s`).
3. **S03 (`6.8s – 11.0s`) — Mã húc Tốt · Hậu chém kiếm vàng · Hai phe đối đầu:**
   - **Nhịp 1–2 (`6.8–8.25s`):** Mã đen (`bn`) chồm vó gồng lấy đà húc thẳng vào Tốt Ngự Lâm (`wp`, `t=7.42s`) kèm hitstop chớp trắng và tia lửa va chạm (`impacts/hit-spark`), hất văng `wp` trượt dài sang trái cùng đám bụi sàn và biểu cảm `!`.
   - **Nhịp 3 (`8.25–9.75s`):** Hậu trắng (`wq`) lao tới giương **Kiếm Vàng Hoàng Kim** vung đường chém bán nguyệt rực lửa (`t=8.82s` + `impacts/parry` + hit-spark), hất văng Mã đen bay ngược về bên phải.
   - **Nhịp 4 (`9.75–11.0s`):** Tốt trắng đứng dậy cùng toàn bộ hai Vương triều tiến lên đối đầu nghiêm trang giữa tia lửa Vàng–Đỏ trước khi vào Banner Hoàng Gia.
4. **S04 (`11.0s – 13.0s`) — Bảng tiêu đề Huy Hiệu Hoàng Gia:**
   - Đường kiếm quang vàng chém mở **Banner Huy Hiệu Cung Điện** chế tác từ viền mạ vàng nạm ruby thật của `frame.png`, 2 **Khiên Vương Quyền** lồng `wk` & `bk`, chữ nổi khối ánh kim **`HOÀNG GIA ĐỎ · ROYAL CRIMSON`**, huy hiệu **`✦ SỬ THI ✦`** và dải bùa vàng-nhung thả rủ (`t=11.35s`).

### Hồi 2 — Trình Diễn Asset & Kho VFX Sử Thi Thật Role 3 (`13.0s – 29.5s`)
5. **S05 (`13.0s – 16.5s`) — Bàn cờ Tứ Diệp & Khung Mạ Vàng:**
   - Lướt cận `1:1` dọc bàn cờ thật `360×360` (`board.png` họa tiết Tứ Diệp + `frame.png` nạm ruby) rồi thu về toàn cảnh 32 quân bên trái kèm thẻ Hoàng Gia bên phải (`Bàn cờ Tứ Diệp`, `Khung mạ vàng`, `Đạo cụ cung điện`).
6. **S06 (`16.5s – 20.0s`) — Bộ 12 quân Giáp & Lụa + `fx/idle` thật:**
   - Sân khấu chia đôi Ngà Vàng / Nhung Đỏ trưng bày đủ 12 quân cùng lớp hào quang **`fx/idle-{k,q,r,b,n}.png` thật** đang nhấp nháy, tiếp nối 4 thẻ phóng cận `2×` (`Vua Vương Miện`, `Hậu Miện Ngọc`, `Xe Tháp Nhung`, `Tốt Ngự Lâm`).
7. **S07 (`20.0s – 23.5s`) — Đặc sản Sử Thi: Chiêu Ăn Quân Riêng Theo Từng Loại Quân:**
   - Cận cảnh `2×` trên `board.png` (`80×80` nét căng) trình diễn nối tiếp:
     1. Nước đi `fx/move.png` (`t=20.20s`)
     2. **Xe** đập khiên (`fx/capture-rook.png`, `t=20.85s`)
     3. **Tượng** giáng sét vàng (`fx/capture-bishop.png`, `t=21.75s`)
     4. **Hậu** chém kiếm hoàng kim (`fx/capture-royal.png`, `t=22.65s`)
8. **S08 (`23.5s – 26.5s`) — Lễ Đăng Quang Phong Cấp (`fx/promote.png`):**
   - Cận cảnh `2×`: Tốt Ngự Lâm (`wp`) tiến hàng 8 kích hoạt trọn **12 khung cột sáng đăng quang (`fx/promote.png`)** thăng cấp thành Hậu Hoàng Gia (`wq`) cùng `promote.wav` (`t=24.15s`).
9. **S09 (`26.5s – 29.5s`) — Chiếu Hết Rơi Vương Miện & Pháo Hoa Chiến Thắng:**
   - Cận cảnh `2×`: Hậu (`wq`) chiếu hết Vua Đen (`bk`), kích hoạt trọn **12 khung vương miện rơi xuống (`fx/mate.png`)** (`t=27.10s` + `check.wav`) rồi bùng nổ **24 khung pháo hoa vàng-đỏ (`fx/result-win.png`)** (`t=28.00s` + `game-win.wav`).

### Hồi 3 — Kết Màn Sưu Tập Shop (`29.5s – 33.0s`)
10. **S10 (`29.5s – 33.0s`) — Thẻ Sưu Tập Sử Thi Hoàng Gia Đỏ:**
    - Bàn cờ 32 quân đầy đủ bên trái bên cạnh Thẻ Sưu Tập viền mạ vàng hồng ngọc (`wk` & `bk`, **`HOÀNG GIA ĐỎ`**, **`✦ SỬ THI ✦`**, mô tả chính thức và nút **`✦ XEM TRONG SHOP ✦`** lướt ánh kim), khép lại bằng hợp âm đăng quang Rê trưởng êm ái.
