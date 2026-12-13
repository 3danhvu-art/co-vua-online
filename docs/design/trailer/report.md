# Báo cáo Role 2: Board Cutscene / Trailer Shop

- **Cập nhật:** 2026-12-13
- **Nhánh hiện tại:** `design/role2-sakura-trailer` (tiếp nối PR #32 đã merge cho `horrorfic-chess`)
- **Trạng thái:** Chủ dự án đã duyệt và xác nhận tích hợp vào Shop cho cả `horrorfic-chess` và `sakura-blossom`.

---

## 1. Sản phẩm bàn giao — Skin `horrorfic-chess` (Horrorfic Chess · Tử Địa · Huyền thoại)

### Tài nguyên video & poster (`web/public/art/skins/horrorfic-chess/trailer/`)

| File | Định dạng & Codec | Độ phân giải / FPS | Thời lượng | Dung lượng | Mục đích |
|---|---|---|---|---|---|
| `trailer.webm` | WebM (VP9 + Opus 80 kbps) | `960×540` (phóng nguyên 2× từ `480×270`), `30 fps` | `31.0s` | `~2.2 MB` | Nguồn ưu tiên trên trình duyệt hiện đại |
| `trailer.mp4` | MP4 (H.264 Main L3.1 + AAC 96 kbps, `+faststart`) | `960×540` (phóng nguyên 2× từ `480×270`), `30 fps` | `31.0s` | `~1.9 MB` | Nguồn dự phòng cho Safari / iOS |
| `preview.png` | PNG 256-color tối ưu | `960×540` | Tĩnh | `~17 KB` | Poster nạp tức thì & hiển thị khi bật giảm chuyển động |

### Cấu trúc trailer (1 video liền mạch phong cách Soul Knight · 31 giây)
- **Phần 1 — Hoạt hình cốt truyện (0:00 – 0:13):**
  - **S01 (0–3.0s):** Bối cảnh Tử Địa gothic đêm trăng, nền đất đá nứt nẻ hòa liền nét khắc Ấn Đá Cổ từ `board.png`, **Quỷ Xương Kiếm** cắm giữa ấn phát **aura trắng**; Tốt Sọ Trắng bước tới gõ vào kiếm.
  - **S02 (3.0–6.5s):** Ấn cổ tự bùng sáng xanh lam; **Cổng Đá Tròn bên phải** mở xoáy năng lượng lam — Tốt Zombie, Vua Xương Đen và Chiến Mã Lửa Ma bước/nhảy thẳng từ cổng ra.
  - **S03 (6.5–11.0s):** **Cổng Đá Tròn bên trái** bùng xoáy lửa đỏ — Vua Xương Trắng và Chiến Mã Bờm Lửa lao ra va chạm bùng nổ Đỏ × Lam giữa Ấn cổ tự.
  - **S04 (11.0–13.0s):** Nhát chém đôi X-Slash (`pixelfx`) mở ra **Banner Gothic Ấn Mộ** (dùng hoa văn đầu lâu 4 góc từ `frame.png` của Role 3, điện thờ vòm nhọn cho 2 Vua, chữ kim loại ánh kim `HORRORFIC CHESS · TỬ ĐỊA` và phù hiệu khiên `★ HUYỀN THOẠI ★`).
- **Phần 2 — Trình diễn tài nguyên & VFX thực tế của Role 3 (0:13 – 0:28):**
  - **S05 (13.0–16.5s):** Toàn cảnh bàn cờ thật (`board.png`, `frame.png`, `props-layer.png`, `idle-brighter.png`, `frame-vfx.png`) kèm bảng Gothic giới thiệu đạo cụ chiến trường.
  - **S06 (16.5–20.0s):** Chia đôi 2 phe khoe đủ **14 quân cờ** đang phát **APNG `idle-*.png` thật**, phóng cận cặp biến thể độc quyền **Tốt Sọ & Tốt Zombie**.
  - **S07 (20.0–22.0s):** Cận cảnh 2× nguyên pixel trên bàn thật: `move-b.png` (U Hồn) → `capture-w.png` (Hỏa Hồn).
  - **S08 (22.0–25.0s):** Điểm nhấn Huyền thoại: phong cấp **Nghi thức hồi sinh** đủ 12 khung `promote-w-under.png` + `promote-w-over.png`.
  - **S09 (25.0–28.0s):** Chiếu hết & hiệu ứng Ấn Đá Cổ bùng sáng cho cả hai phe (`win-white.png` đỏ & `win-black.png` lam).
- **Phần 3 — Hạ màn Shop (0:28 – 0:31):**
  - **S10 (28.0–31.0s):** End Card Gothic sưu tầm chốt khung bàn cờ đầy đủ quân, 2 Vua đối diện, huy hiệu Huyền thoại và mô tả gốc dẫn sang thẻ Shop.

---

## 2. Sản phẩm bàn giao — Skin `sakura-blossom` (Anh Đào · Hiếm)

### Tài nguyên video & poster (`web/public/art/skins/sakura-blossom/trailer/`)

| File | Định dạng & Codec | Độ phân giải / FPS | Thời lượng | Dung lượng | Mục đích |
|---|---|---|---|---|---|
| `trailer.webm` | WebM (VP9 CRF 34 + Opus 80 kbps) | `960×540` (phóng nguyên 2× từ `480×270`), `30 fps` | `29.0s` | `~2.4 MB` | Nguồn ưu tiên trên trình duyệt hiện đại |
| `trailer.mp4` | MP4 (H.264 Main L3.1 + AAC 96 kbps, `+faststart`) | `960×540` (phóng nguyên 2× từ `480×270`), `30 fps` | `29.0s` | `~1.9 MB` | Nguồn dự phòng cho Safari / iOS |
| `preview.png` | PNG 256-color tối ưu | `960×540` | Tĩnh | `~23 KB` | Poster nạp tức thì & hiển thị khi bật giảm chuyển động |

### Cấu trúc trailer (nhẹ nhàng, hoa lá, mộng mơ · 29 giây)
- **Hồi 1 — Câu chuyện vườn hoa xuân (0:00 – 0:12.5):**
  - **S01 (0–3.2s):** Vườn anh đào bình minh (trời pastel, núi Phú Sĩ mờ sương, cổng Torii, chùa 3 tầng soi bóng hồ, cây anh đào cổ thụ `bg-branch`/`bg-trunk`/`bg-roots` căn liền mạch, đèn đá Nhật `bg-lantern` tỏa ánh mật ong); Tốt hoa trắng (`wp`) nhảy trên lối đá vườn chạm cánh đào phát sáng ngân vang chuông gió.
  - **S02 (3.2–6.8s):** Gió xuân hoa lá (`pixelfx` `nature/leaf-storm` + cánh hoa thật `fx-petal-1..3`, `fx-blossom`) đón các quân hoa (`wk`, `wq`, `bk`, `bn`) nhẹ nhàng hạ cánh xuống lối đá.
  - **S03 (6.8–10.5s):** Vũ điệu cánh hoa giữa `wn` và `bn`, giao nhau nở bung đóa hoa ánh sáng chữa lành (`pixelfx` `nature/healing-bloom`).
  - **S04 (10.5–12.5s):** Làn gió cánh hoa hé lộ **Bảng tiêu đề giấy Washi & cành anh đào** (lấy viền cành hoa thật từ `frame.png`, 2 ô cửa tròn `Marumado` lồng `wk` & `bk`, chữ nổi khối `ANH ĐÀO · SAKURA BLOSSOM`, huy hiệu `✿ HIẾM ✿` và dải bùa hồng).
- **Hồi 2 — Trình diễn tài nguyên & VFX thực tế của Role 3 (0:12.5 – 0:26.0):**
  - **S05 (12.5–16.0s):** Lướt cận 1:1 bàn cờ thật `360×360` (`light.png`, `dark.png`, `frame.png`) rồi thu về toàn cảnh 32 quân kèm thẻ Washi giới thiệu chủ đề.
  - **S06 (16.0–19.8s):** Sân khấu Kem Hoa / Mận Chín trưng bày đủ **12 quân cờ hình hoa**, tiếp nối 4 thẻ phóng cận `2×` (`Vua Tán Hoa`, `Hậu 5 Cánh`, `Xe Chùa Cổ`, `Mã Bờm Hoa`).
  - **S07 (19.8–22.4s):** Cận cảnh `2×` hiệu ứng di chuyển thật (`fx/move.png`, 6 khung hình @ 12 fps) cùng ô chọn xanh lá `#8fd4a8`, ô vàng mật và `sakura-blossom/move.wav`.
  - **S08 (22.4–26.0s):** Cận cảnh `2×` hiệu ứng ăn quân thật (`fx/capture.png`, 8 khung hình @ 12 fps — cành anh đào quét ngang nở vòng cánh hoa xoay) cùng `sakura-blossom/capture.wav`.
- **Hồi 3 — Hạ màn Shop (0:26.0 – 0:29.0):**
  - **S09 (26.0–29.0s):** End Card sưu tập Washi đặt cạnh bàn cờ đầy đủ 32 quân với mô tả chính thức trong Shop và nút nổi khối `✿ XEM TRONG SHOP ✿`.

---

## 3. Tích hợp mã nguồn (đúng phạm vi Role 2)
- `web/src/shop/cutscenes/trailers.ts`: đăng ký tài nguyên trailer theo mã skin (`horrorfic-chess`, `sakura-blossom`) qua `getSkinTrailer`.
- `web/src/shop/cutscenes/TrailerPlayer.tsx`: trình phát nhẹ WebM/MP4, phóng pixel `image-rendering: pixelated`, nút Tạm dừng/Phát và Tắt/Bật tiếng, tự fallback tắt tiếng nếu trình duyệt chặn autoplay có âm thanh, và hiển thị ảnh tĩnh `preview.png` (không tự phát video) khi bật `prefers-reduced-motion` / `data-motion='reduce'`.
- `web/src/shop/SkinShowcase.tsx` & `web/src/shop/showcase.css`: skin có trailer chạy `TrailerPlayer`, skin chưa có trailer giữ nguyên màn chiếu bàn cờ cũ; toàn bộ CSS chỉ dùng token màu của skin (không có mã màu cứng), responsive tốt từ `360px` đến `1440px`.
- `web/src/shop/cutscenes/TrailerPlayer.test.tsx`: bộ unit & UI test kiểm tra đăng ký trailer (`horrorfic-chess` & `sakura-blossom`), phát/bỏ qua/xem lại/kết thúc và chế độ giảm chuyển động.

---

## 4. Nguồn & Giấy phép tài nguyên
- **Hình ảnh bàn cờ, quân cờ, khung, đạo cụ & VFX trong trận:** Tài nguyên gốc của Role 3 trong `web/public/art/skins/horrorfic-chess/` và `web/public/art/skins/sakura-blossom/`.
- **Cảnh nền & hiệu ứng dựng thêm:** Dựng procedural pixel art bằng `pixelcore` (MIT) & `pixelfx` (MIT — Horrorfic: `spawn/spawn-portal`, `shadow/shadow-flames`, `explosions/plasma-explosion`, `melee/double-slash`; Sakura: `nature/healing-bloom`, `nature/leaf-storm`).
- **Âm thanh & SFX:**
  - Nhạc nền dark-fantasy 128 BPM (Horrorfic) & Koto/Kalimba ngũ cung 96 BPM (Sakura): tự tổng hợp bằng mã nguồn (original procedural audio, không bản quyền bên thứ ba).
  - Hiệu ứng trong trận: dùng lại bộ SFX có sẵn trong repo (`web/public/audio/sfx/royal-crimson/` và `web/public/audio/sfx/sakura-blossom/`).
  - Hiệu ứng chuyển cảnh/chuông gió/va chạm (`impact-bass-1/2`, `riser`, `whoosh`, `whoosh-short`, `whoosh-cinematic`, `chime`, `pop`, `sparkle`): từ thư viện Pixabay đi kèm gói `media-use` theo **Pixabay Content License** (miễn phí cho mục đích thương mại và phi thương mại, không yêu cầu ghi nguồn bắt buộc).
- **Chữ tiếng Việt trong video:** Render từ bộ font hệ thống mã nguồn mở `DejaVu Sans Bold` (Bitstream Vera / DejaVu free license) với ngưỡng pixel cứng.
