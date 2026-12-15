# Storyboard Trailer Shop — `sakura-blossom` (Anh Đào)

- **Skin ID:** `sakura-blossom`
- **Tên hiển thị (VN):** Anh đào (`Sakura Blossom`)
- **Độ hiếm:** Hiếm (`rare`) · **Base Theme:** `light`
- **Phong cách:** Nhẹ nhàng, hoa lá, mộng mơ — mở đầu bằng câu chuyện ngắn mùa xuân kiểu hoạt hình pixel (nhịp ấm áp, trong trẻo theo tinh thần *Soul Knight* nhưng chuyển sang sắc thái chữa lành/thơ mộng), tiếp nối mượt mà sang trình diễn 100% asset thật của Role 3.
- **Thời lượng:** **29.0 giây** (`870` khung hình @ `30 fps`, dựng gốc `480×270` nhân nguyên `2×` → `960×540` nearest-neighbor, giữ nguyên lưới pixel sắc nét).
- **Trạng thái:** Chủ dự án đã duyệt (2026-12-13) và đã tích hợp vào Shop trên nhánh `design/role2-sakura-trailer`.

## Bảng màu chủ đạo (đồng bộ `sakura-blossom.css` & `skin.json`)

| Vai trò | Mã màu | Ghi chú |
|---|---|---|
| Gỗ mận & viền mực | `#3b1a2b`, `#5a2a3e` | Khung gỗ, thân cây anh đào, viền chữ pixel |
| Hồng hoa anh đào | `#ffbcd0`, `#eba2ba`, `#d45684`, `#a3325c` | Cánh hoa, ô tối, tiêu đề nổi khối |
| Giấy Washi sáng | `#fff4f8`, `#fceef2` | Ô sáng bàn cờ, nền cuộn giấy Emaki |
| Xanh lá mùa xuân | `#8fd4a8`, `#58a878`, `#2f7a52` | Bãi cỏ, ô đang chọn `--sq-sel`, lá non |
| Vàng mật ong | `#ffd56f`, `#fff0a8` | Ánh đèn đá, nhụy hoa, nước vừa đi `--last-light` |

## Nhịp âm thanh (`29.0s`, 96 BPM, ngũ cung Rê trưởng Nhật Bản)

- **Nhạc nền (tự tổng hợp miễn bản quyền):** Đàn Koto & Kalimba gảy nhẹ nhàng, chuông gió thủy tinh, pad dây ấm áp và nhịp gõ gỗ nhỏ ở Act 2.
- **SFX thật của skin (`web/public/audio/sfx/sakura-blossom/`):** `ui-click.wav`, `game-start.wav`, `move.wav`, `capture.wav`, `game-win.wav`.
- **SFX bổ trợ (`media-use` / Pixabay miễn phí):** `chime.mp3`, `sparkle.mp3`, `whoosh-short.mp3`.

## Kịch bản chi tiết 9 cảnh (3 hồi liền mạch)

### Hồi 1 — Câu Chuyện Vườn Hoa Xuân (`0.0s – 12.5s`)
1. **S01 (`0.0s – 3.2s`) — Bình minh vườn anh đào:**
   - Bối cảnh vườn Nhật mộng mơ: trời bình minh pastel (tím oải hương → hồng anh đào → cam đào ấm), núi Phú Sĩ mờ sương, cổng Torii, chùa 3 tầng soi bóng xuống hồ nước lấp lánh, gốc cây anh đào cổ thụ (`bg-branch`/`bg-roots`) rủ bên trái và đèn đá Nhật (`bg-lantern`) tỏa sáng mật ong bên phải.
   - Quân Tốt hoa trắng (`wp`) nhảy lon ton trên lối đá vườn (`tobi-ishi`), nhìn một bông hoa anh đào phát sáng rơi xuống và chạm nhẹ vào hoa (`t=2.10s`, tiếng chuông gió `chime` + bong bóng nốt nhạc `♪`).
2. **S02 (`3.2s – 6.8s`) — Gió xuân đánh thức cả khu vườn:**
   - Cơn gió hoa lá nhẹ nhàng (`pixelfx` `nature/leaf-storm` recolor hồng-lá + mưa cánh hoa thật `fx-petal-1..3`, `fx-blossom`) thổi qua khu vườn (`t=3.25s`).
   - Đèn đá bừng ánh mật ong ấm, mặt hồ gợn sáng; các quân hoa (`wk`, `wq`, `bk`, `bn`) nhẹ nhàng đáp xuống lối đá theo làn cánh hoa bay.
3. **S03 (`6.8s – 10.5s`) — Vũ điệu cánh hoa:**
   - Hai quân Mã hoa (`wn` & `bn`) tung mình vẽ vòng cung cánh hoa nhẹ nhàng giữa bãi đá (`t=6.80s`).
   - Khi hai luồng cánh hoa giao nhau (`t=8.90s`), đóa hoa ánh sáng (`pixelfx` `nature/healing-bloom` 100 khung hình) vươn chồi và nở bung rực rỡ thành muôn vàn đốm sáng hồng-vàng chữa lành, cả khu vườn tung hoa chúc mừng.
4. **S04 (`10.5s – 12.5s`) — Bảng tên giấy Washi & cành anh đào:**
   - Làn gió cánh hoa quét chéo màn hình (`t=10.55s`), hé lộ bảng tiêu đề cầu kỳ chế tác từ viền cành anh đào thật của `frame.png`, nền giấy Washi, hai ô cửa sổ tròn Nhật (`Marumado`) lồng `wk` & `bk`, tiêu đề nổi khối **`ANH ĐÀO · SAKURA BLOSSOM`**, huy hiệu **`✿ HIẾM ✿`** và dải bùa hồng thả rủ (`t=10.90s`).

### Hồi 2 — Trình Diễn Asset & Hiệu Ứng Thật Role 3 (`12.5s – 26.0s`)
5. **S05 (`12.5s – 16.0s`) — Bàn cờ giấy Washi & khung cành hoa nổi:**
   - Lướt cận `1:1` trên bàn cờ thật `360×360` (`light.png`, `dark.png`, `frame.png`) rồi thu về toàn cảnh 32 quân bên trái kèm thẻ giới thiệu Washi bên phải (`Ô giấy Washi`, `Khung nổi 3D`, `Vườn đèn đá`).
6. **S06 (`16.0s – 19.8s`) — Bộ 12 quân cờ hình hoa:**
   - Sân khấu chia đôi Kem Hồng Washi / Mận Chín điểm viền vàng lá hoa. Cả 12 quân hoa nhảy vào hàng ngũ (`16.0s–17.9s`), sau đó phóng cận `2×` (`80×80`) 4 thiết kế tiêu biểu: **Vua Tán Hoa (`wk`)**, **Hậu 5 Cánh (`wq`)**, **Xe Chùa Cổ (`wr`)**, **Mã Bờm Hoa (`wn`)**.
7. **S07 (`19.8s – 22.4s`) — Hiệu ứng di chuyển thật (`fx/move.png`):**
   - Cận cảnh `2×` bàn cờ thật với ô chọn xanh lá `#8fd4a8` và ô nước trước vàng mật `#fff0a8`.
   - `wn` và `bq` lần lượt đi nước (`t=20.15s`, `t=21.35s`), phát trọn 6 khung hình `fx/move.png` (`layer: "under"`, `12 fps`) cùng tiếng `sakura-blossom/move.wav`.
8. **S08 (`22.4s – 26.0s`) — Hiệu ứng ăn quân thật (`fx/capture.png`):**
   - Cận cảnh `2×`: Hậu hoa trắng (`wq`) lướt chéo ăn `bn` (`t=22.90s`), kích hoạt trọn 8 khung hình `fx/capture.png` (`layer: "over"`, `12 fps` — cành anh đào quét ngang nở vòng cánh hoa xoay) kèm tiếng `sakura-blossom/capture.wav` và mưa cánh hoa bay lên.

### Hồi 3 — Kết Màn Sưu Tập Shop (`26.0s – 29.0s`)
9. **S09 (`26.0s – 29.0s`) — Thẻ trưng bày Shop Anh Đào:**
   - Bàn cờ đầy đủ 32 quân bên trái tỏa ánh sáng ấm áp bên khung gỗ mận; bên phải là thẻ sưu tập Washi viền cành anh đào (`wk` & `bk`, **`ANH ĐÀO`**, **`✿ HIẾM ✿`**, mô tả chính thức trong Shop và nút nổi khối **`✿ XEM TRONG SHOP ✿`**), khép lại bằng hợp âm kết `game-win.wav` & chuông gió êm dịu.
