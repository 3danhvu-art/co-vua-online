# Storyboard Trailer Skin: Horrorfic Chess · Tử Địa

- **Skin ID:** `horrorfic-chess`
- **Độ hiếm:** Huyền thoại (`legendary`)
- **Trạng thái:** **Đã duyệt bản v3 (2026-12-13) và đã tích hợp vào Shop**
- **Định hướng sáng tạo:** 1 trailer liền mạch theo phong cách **trailer skin Soul Knight** — mở đầu bằng hoạt hình pixel ngắn sống động có cốt truyện nhỏ, cắt cảnh dứt khoát sang trình diễn trực tiếp bàn cờ, bộ quân cờ và chuỗi VFX thực tế của skin.
- **Tổng thời lượng:** **31.0 giây** (tối ưu dưới mốc 40 giây).
- **Nhịp dựng & Âm nhạc:** Dark-fantasy chiptune / pixel-orchestral (~128 BPM) — mở đầu rùng rợn nhẹ (0–6.5s), bùng trống & giai điệu kịch tính kiểu boss Soul Knight từ 6.5s trở đi, khớp từng cú cắt cảnh và hiệu ứng.

---

## Bảng màu & Tài nguyên gốc nhận từ Role 3

- **Nền & UI (`web/src/ui/skins/horrorfic-chess.css`):** nền đêm `#101119` / `#1a1a25`, ô sáng `#525161`, ô tối `#08121f`, viền đồng cũ `#927864`, chữ xương ngà `#f0e4d6`, nhấn vàng xương `#e3b58f`.
- **Hai phe đối lập trong bộ quân thật (`web/public/art/skins/horrorfic-chess/pieces/`):**
  - **Phe Trắng (Hỏa Hồn):** Xương ngà + lửa đỏ cam (`wk`, `wq`, `wr`, `wb`, `wn`, Tốt Sọ `wp`, Tốt Zombie `wz`).
  - **Phe Đen (U Hồn):** Hắc thạch tối + linh khí xanh lam băng (`bk`, `bq`, `br`, `bb`, `bn`, Tốt Sọ `bp`, Tốt Zombie `bz`).
- **Bàn cờ, Khung & Đạo cụ:** `board.png` (Ấn Đá Cổ 320×320), `frame.png` (Khung Ấn Mộ 360×360 chạm đầu lâu), `props-layer.png` (hài cốt, kiếm cắm, rìu cắm, giáo cắm, dao găm, đá vụn).
- **VFX thật trong trận (`fx/`):** `idle-brighter.png` (Ấn đá thở sáng), `frame-vfx.png` (linh khí viền khung), `idle-*.png` (APNG idle của từng quân), `move-w/b.png`, `capture-w/b.png`, `promote-w/b-under.png` & `over.png` (**Nghi thức hồi sinh**), `win-white.png` (đỏ) & `win-black.png` (lam).

---

## Kịch bản từng cảnh (Shot-by-shot · 31 giây · Bản duyệt v3)

### PHẦN 1: HOẠT HÌNH CỐT TRUYỆN — "THỨC TỈNH TỬ ĐỊA" (0:00 – 0:13)
*Công cụ dựng: bối cảnh gothic đa lớp + mặt đất nứt nẻ hòa liền Ấn cổ tự + hiệu ứng phép/va chạm pixel bằng `pixelfx`.*

| Cảnh | Thời gian | Tên cảnh | Hình ảnh & Diễn xuất (Animation) | Chữ / Overlay | Âm thanh & SFX |
|---|---|---|---|---|---|
| **S1** | `0:00 – 0:03.0` | **Đêm Tử Địa & Quỷ Xương Kiếm** (Hook) | Khung hình đầu tiên sáng rõ: bầu trời trăng khuyết/rằm dither, dãy núi răng cưa, tháp chuông & nhà cổ gothic, hàng rào nghĩa địa, mặt đất đá nứt nẻ thô ráp hòa liền nét khắc **Ấn cổ tự** từ `board.png`, hai bên là **2 Cổng Đá Tròn** chạm cổ tự. Giữa ấn cắm **Quỷ Xương Kiếm** tỏa **aura trắng**. **Tốt Sọ Trắng (`wp`)** bước tới gõ nhẹ vào kiếm làm sóng sáng trắng bung ra (`?`). | *(Không chữ — để hoạt hình kể chuyện)* | Gió đêm + hộp nhạc rùng rợn, tiếng *keng* chuông khi chạm kiếm. |
| **S2** | `0:03.0 – 0:06.5` | **Cổng Đá Xanh Mở · U Hồn Xuất Hiện** (Nút thắt) | Rãnh Ấn cổ tự dưới đất bừng sáng **xanh lam**, **Cổng Đá Tròn bên phải** mở xoáy năng lượng lam (`pixelfx`): **Tốt Zombie Đen (`bz`)**, **Vua Xương Đen (`bk`)** và **Chiến Mã Lửa Ma (`bn`)** lần lượt bước & nhảy thẳng từ trong cổng đá ra sân. Tốt Sọ Trắng giật mình nhảy lùi lại (`!`). | *(Không chữ)* | Tiếng đá nứt rền, riser tăng áp lực, whoosh triệu hồi. |
| **S3** | `0:06.5 – 0:11.0` | **Cổng Đá Đỏ Mở · Hỏa Hồn Nghênh Chiến** (Cao trào) | **Cổng Đá Tròn bên trái** bùng xoáy lửa đỏ: **Vua Xương Trắng (`wk`)** và **Chiến Mã Bờm Lửa (`wn`)** lao thẳng từ trong cổng đá ra chắn trước Tốt Sọ, húc thẳng vào Chiến Mã Đen giữa Ấn cổ tự tạo vụ nổ năng lượng **Đỏ × Lam** (`pixelfx`) kèm hit-stop. | *(Không chữ)* | Tiếng nổ trầm + nhạc nền boss chiptune 128 BPM bùng lên. |
| **S4** | `0:11.0 – 0:13.0` | **X-Slash & Banner Gothic Ấn Mộ** (Chuyển hồi kiểu Soul Knight) | Vệt chém đôi Đỏ–Lam xé ngang màn hình. **Banner Gothic chạm đầu lâu** (đồng bộ từ `frame.png`), vương miện đính đá Đỏ–Lam, hai điện thờ vòm nhọn cho 2 Vua, chữ kim loại nổi ánh kim **HORRORFIC CHESS**, phụ đề **TỬ ĐỊA** kẹp giáo xương, và phù hiệu khiên **★ HUYỀN THOẠI ★**. | `HORRORFIC CHESS` / `TỬ ĐỊA` / `★ HUYỀN THOẠI ★` | Tiếng *slash* đôi + tiếng đập bass & chuông đồng. |

---

### PHẦN 2: TRÌNH DIỄN THỰC TẾ — BÀN CỜ, QUÂN CỜ & VFX (0:13 – 0:28)
*Công cụ dựng: ghép tài nguyên gốc của Role 3 ở tỷ lệ pixel nguyên (`image-rendering: pixelated`) trong `hyperframes`, cắt nhịp chặt theo beat nhạc.*

| Cảnh | Thời gian | Tên cảnh | Trình diễn tài nguyên thật | Chữ / Nhãn gọn | Âm thanh & SFX |
|---|---|---|---|---|---|
| **S5** | `0:13.0 – 0:16.5` | **Bàn cờ Ấn Đá Cổ & Khung Ấn Mộ** | Banner tách đôi mở thẳng xuống mặt bàn cờ thật (`board.png` + `frame.png` + `props-layer.png`). Camera lướt/zoom chuẩn pixel cho thấy các đạo cụ chiến trường (kiếm cắm, rìu cắm, hài cốt), đồng thời kích hoạt thật **`idle-brighter.png`** (Ấn Đá Cổ thở sáng) và **`frame-vfx.png`** (linh khí chạy quanh Khung Ấn Mộ). | `ẤN ĐÁ CỔ · KHUNG ẤN MỘ` | Nhịp beat đều + tiếng linh khí ngân nhẹ. |
| **S6** | `0:16.5 – 0:20.0` | **Điểm danh 14 Quân Tử Địa** | Màn hình chia đôi chéo kiểu Soul Knight khoe cả hai phe với animation **`idle-*.png` thật** (lồng ngực Vua cháy sáng, bờm lửa Mã rung, tháp chuông Xe đung đưa, mắt Hậu lóe sáng): nửa trên **Hỏa Hồn Trắng** (`wk wq wr wb wn wp wz`), nửa dưới **U Hồn Đen** (`bk bq br bb bn bp bz`). Nhấn cận 1 nhịp vào bộ đôi độc quyền **Tốt Sọ & Tốt Zombie**. | `14 QUÂN TỬ ĐỊA · HIỆU ỨNG IDLE RIÊNG` | Tiếng *whoosh* chuyển đội hình + tick nhịp pixel. |
| **S7** | `0:20.0 – 0:22.0` | **Hiệu ứng Di chuyển & Ăn quân** | Quay lại mặt bàn cờ thật ở góc nhìn cận: Chiến Mã Đen (`bn`) nhảy ô kích hoạt **`move-b.png`** (sóng lam) → lập tức Chiến Mã Trắng (`wn`) phản đòn ăn quân kích hoạt **`capture-w.png`** (vụ nổ lửa đỏ) kèm giật rung nhẹ bàn cờ. | `DI CHUYỂN & ĂN QUÂN THEO PHE` | Tiếng đặt quân chắc + tiếng ăn quân nổ gọn. |
| **S8** | `0:22.0 – 0:25.0` | **Điểm nhấn: Nghi Thức Hồi Sinh (Phong cấp)** | Tốt Sọ Trắng (`wp`) tiến lên hàng cuối (ô d8), camera zoom cận ô đích (giữ nguyên bội số pixel): vòng ma pháp **`promote-w-under.png` + `promote-w-over.png`** (đủ 12 khung hình nguyên bản) cuộn cột lửa hồi sinh, biến Tốt thành **Hậu Trắng (`wq`)**! | `PHONG CẤP · NGHI THỨC HỒI SINH` | Tiếng triệu hồi dâng cao + chớp hợp âm sáng. |
| **S9** | `0:25.0 – 0:28.0` | **Chiếu hết & Ấn Đá Bùng Sáng (Win VFX)** | Hậu Trắng (`wq`) lao tới chiếu hết Vua Đen (`bk`). Toàn bàn cờ kích hoạt **`win-white.png`** (vòng Ấn Đá Cổ bùng cháy đỏ rực), rồi cắt nhanh 1.2s sang góc chiếu hết phe Đen với **`win-black.png`** (Ấn Đá Cổ bùng sáng xanh lam) để người xem thấy đủ hiệu ứng thắng của cả hai phe. | `CHIẾU HẾT · ẤN ĐÁ BÙNG SÁNG` | Tiếng chiếu hết đanh + tiếng bùng năng lượng toàn bàn. |

---

### PHẦN 3: HẠ MÀN / END CARD (0:28 – 0:31)

| Cảnh | Thời gian | Tên cảnh | Hình ảnh | Chữ / Overlay | Âm thanh & SFX |
|---|---|---|---|---|---|
| **S10** | `0:28.0 – 0:31.0` | **Chốt danh hiệu & Mở thẻ Shop** | Bàn cờ thu gọn sang khung trưng bày nổi bật với 2 Vua Xương đối diện hai bên; tên **HORRORFIC CHESS**, huy hiệu **HUYỀN THOẠI** và dòng mô tả gốc trong game hạ xuống sắc nét, giữ tĩnh 1.5s cuối để chuyển mượt sang thẻ Mua / Chơi thử của `SkinShowcase.tsx`. | `HORRORFIC CHESS` · `HUYỀN THOẠI` · *"Ấn đá cổ, quân cờ Tử Địa và hiệu ứng phong cấp Nghi thức hồi sinh."* | Nhạc chốt hợp âm cuối + tiếng chuông vang tắt dần. |

---

## Thông số kỹ thuật & Tích hợp Shop (sau khi duyệt storyboard)

- **Độ phân giải gốc / xuất:** Render pixel sắc cạnh tỷ lệ 16:9 (`480×270` → xuất `960×540` bằng nearest-neighbor `flags=neighbor`, 30 fps) — phóng nét hoàn hảo, không nhòe pixel.
- **Định dạng & Dung lượng mục tiêu:**
  - `web/public/art/skins/horrorfic-chess/trailer/trailer.webm` (VP9 + Opus, mục tiêu ≤ 2.2 MB)
  - `web/public/art/skins/horrorfic-chess/trailer/trailer.mp4` (H.264 + AAC fallback cho Safari/iOS, mục tiêu ≤ 3.0 MB)
  - `web/public/art/skins/horrorfic-chess/trailer/preview.png` (poster tĩnh lấy từ khung đẹp nhất)
- **Tích hợp `web/src/shop/SkinShowcase.tsx` & `showcase.css`:**
  - Skin có trailer (bắt đầu từ `horrorfic-chess`) sẽ phát trực tiếp video trailer có nút **Bật/Tắt tiếng**, **Xem lại**, **Bỏ qua**; các skin chưa có trailer vẫn giữ nguyên màn showcase cũ.
  - Khi người dùng bật `prefers-reduced-motion` hoặc `data-motion='reduce'`: không tự phát video, hiển thị `preview.png` và vào thẳng màn thẻ skin cuối.
  - Hiển thị đẹp từ màn điện thoại **360px** đến desktop **1440px**.
