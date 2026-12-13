# Báo cáo Role 2: Board Cutscene / Trailer Shop

- **Cập nhật:** 2026-12-13
- **Nhánh:** `design/role2-horrorfic-trailer`
- **Trạng thái:** Chủ dự án đã duyệt bản xem thử v3 (2026-12-13) và xác nhận tích hợp vào Shop.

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

### Tích hợp mã nguồn (đúng phạm vi Role 2)
- `web/src/shop/cutscenes/trailers.ts`: đăng ký tài nguyên trailer theo mã skin (`getSkinTrailer`).
- `web/src/shop/cutscenes/TrailerPlayer.tsx`: trình phát nhẹ WebM/MP4, phóng pixel `image-rendering: pixelated`, nút Tạm dừng/Phát và Tắt/Bật tiếng, tự fallback tắt tiếng nếu trình duyệt chặn autoplay có âm thanh, và hiển thị ảnh tĩnh `preview.png` (không tự phát video) khi bật `prefers-reduced-motion` / `data-motion='reduce'`.
- `web/src/shop/SkinShowcase.tsx` & `web/src/shop/showcase.css`: skin có trailer chạy `TrailerPlayer`, skin chưa có trailer giữ nguyên màn chiếu bàn cờ cũ; toàn bộ CSS chỉ dùng token màu của skin (không có mã màu cứng), responsive tốt từ `360px` đến `1440px`.
- `web/src/shop/cutscenes/TrailerPlayer.test.tsx`: bộ unit & UI test kiểm tra đăng ký trailer, phát/bỏ qua/xem lại/kết thúc và chế độ giảm chuyển động.

---

## 2. Nguồn & Giấy phép tài nguyên
- **Hình ảnh bàn cờ, quân cờ, khung, đạo cụ & VFX trong trận:** Tài nguyên gốc của Role 3 trong `web/public/art/skins/horrorfic-chess/`.
- **Cảnh nền & hiệu ứng dựng thêm:** Dựng procedural pixel art bằng `pixelcore` (MIT) & `pixelfx` (MIT, `spawn/spawn-portal`, `shadow/shadow-flames`, `explosions/plasma-explosion`, `melee/double-slash`).
- **Âm thanh & SFX:**
  - Nhạc nền chiptune dark-fantasy 128 BPM: tự tổng hợp bằng mã nguồn (original procedural audio, không bản quyền bên thứ ba).
  - Hiệu ứng nước đi/ăn quân/phong cấp/chiếu/thắng: dùng lại bộ SFX có sẵn trong repo (`web/public/audio/sfx/royal-crimson/`).
  - Hiệu ứng chuyển cảnh/va chạm (`impact-bass-1/2`, `riser`, `whoosh`, `whoosh-short`, `whoosh-cinematic`, `chime`, `pop`, `sparkle`): từ thư viện Pixabay đi kèm gói `media-use` theo **Pixabay Content License** (miễn phí cho mục đích thương mại và phi thương mại, không yêu cầu ghi nguồn bắt buộc).
- **Chữ tiếng Việt trong video:** Render từ bộ font hệ thống mã nguồn mở `DejaVu Sans Bold` (Bitstream Vera / DejaVu free license) với ngưỡng pixel cứng.
