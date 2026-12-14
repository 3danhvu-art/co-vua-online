# Bàn giao & Tài liệu Preview — Skin `minimalist` (Legendary — Phi-pixel góc cạnh sắc nét)

> **Trạng thái:** Đã hoàn thiện & chủ dự án duyệt bản nền tảng (12 quân, ô cờ, khung tạm, icon ô đi, Blur Trail di chuyển & 2 VFX ăn quân đỏ target) để **tạm thời mở bán và thử nghiệm trên Shop**. Skin được định vị ở bậc **`legendary`** và sẽ được **tiếp tục phát triển phần nền trang (`PageAmbience` / background art), mặt bàn mở rộng và hiệu ứng nâng cao** ở đợt tiếp theo.

## 1. Hình ảnh Preview & Đối chiếu

### Toàn cảnh bàn cờ 8×8, tỉ lệ thật 1×, Shop preview & Icon ô đi
![Toàn cảnh bàn cờ Minimalist](./minimalist_board_preview.png)

### Từng khung hình Blur Trail (dưới layer quân cờ) & 2 VFX ăn quân đỏ kiểu target
![Khung hình Blur Trail và 2 VFX ăn quân](./minimalist_pieces_and_vfx.png)

### Minh họa động (Icon vuông giãn-thu chậm 2.6s | Blur Trail Trắng/Đen | 2 VFX ăn quân)
![Animation Minimalist V4](./minimalist_vfx_anim.gif)

### Bảng Concept ban đầu (tham khảo phong cách & nguồn cảm hứng hình học)
![Concept sheet Minimalist](./minimalist_concept_sheet.png)

---

## 2. Hệ màu & Thông số thiết kế chuẩn (để người làm tiếp nền trang & bàn cờ bám theo)

| Token / Hạng mục | Giá trị | Ghi chú thiết kế |
|---|---|---|
| **Phong cách render** | **Vector-sharp phi-pixel** (`image-rendering: auto`) | 12 quân `256×256px` (supersampled 4×), ưu tiên góc cạnh sắc nét, khối phẳng 2–3 sắc độ bóng cắt chéo (Concept A: Geometric Faceted), không viền đen bao ngoài |
| `--sq-light` (ô sáng) | `#d4cab9` (`L* 81.7`) | Cát ấm Bắc Âu / Scandinavian Warm Sand — tách rõ thân quân Trắng `#ffffff` |
| `--sq-dark` (ô tối) | `#668096` (`L* 52.4`) | Xanh phiến Bắc Âu sáng vừa — chênh **29.3 L\*** với ô sáng và tách mạnh quân Đen `#2b313a` |
| **Quân Trắng** | `#ffffff` / `#e0e6ee` / `#bec8d6` | Bóng thả kiến trúc cứng mảnh `2.2%, 2.6%` (`rgba(22,28,38,0.3)`) |
| **Quân Đen** | `#2b313a` / `#1c2027` / `#0e1116` | Chênh **78.3 – 78.8 L\*** so với quân Trắng |
| `--sq-sel` (ô chọn) | `#d98276` | Đỏ san hô dịu (không trùng đỏ chiếu) |
| `--last-light` / `--last-dark` | `#c9b69a` / `#55768f` | Giữ độ ấm-lạnh hài hòa |
| `--capture` / **Target Red** | `#e53935` (sáng `#ff7d7d`) | Đỏ kiểu target reticle cho 2 VFX ăn quân, vòng ăn quân & 4 chấm góc khung |
| **Khung bàn** (`frame.png`) | `#1f2630` / viền `#12161c` | `360×360px` (viền `20px` khớp `border-image-slice: 20`) |

## 3. Bộ tài sản & Script hiện có

- **Thư mục tài sản:** `web/public/art/skins/minimalist/`
  - `pieces/{wk,wq,wr,wb,wn,wp,bk,bq,br,bb,bn,bp}.png` (`256×256px`)
  - `light.png`, `dark.png` (`128×128px`), `frame.png` (`360×360px`), `preview.png` (`180×180px`), `skin.json`
  - `target-white.png`, `target-black.png`, `target.png` (`128×128px` — hình vuông chuẩn 4 cạnh đều nhau xoay 45°, 2 lớp không viền, nhịp giãn-thu chậm `2.6s`, tự đổi màu theo phe trên cả PixelBoard & GameBoard)
  - `fx/move-white.png`, `fx/move-black.png` (`1024×288px` = 8 frame × `128×288px` — Blur Trail kiểu pixel-stretch kéo 2.25 ô nằm dưới layer quân cờ `z-index: 0`, chạy `300ms`)
  - `fx/capture-slash.png` (Tốt, Xe, Vua) & `fx/capture-target.png` (Mã, Hậu, Tượng) (`1024×128px` = 8 frame × `128×128px`)
- **Script tái tạo:** `web/scripts/skin-decor/minimalist_skin.py`
- **CSS & VFX đã gắn sẵn:** `web/src/ui/board-effects.css` (mục `Skin: minimalist`)

## 4. Gợi ý cho người đảm nhận tiếp phần nền trang & nâng cấp bàn cờ Legendary

1. **Nền trang (`PageAmbience` / `web/src/ui/skins/minimalist.css`):**
   - Đi theo phong cách **kiến trúc Bắc Âu / Bauhaus / Swiss Poster** (mảng hình học phẳng góc cạnh, không pixel art, nền giấy ấm `#ebe6dc` cho Ngày hoặc xanh phiến than `#18202a` cho Đêm, nhấn đường kẻ mảnh `#668096` và hình tròn/góc đỏ `#e53935`).
2. **Nâng cấp mặt bàn & khung bậc Legendary (đợt sau):**
   - Có thể vẽ `board.png` độ phân giải cao (ví dụ `1024×1024px`) có các đường lưới kiến trúc/toạ độ tinh tế hoặc mặt đá mịn đồng bộ nền trang, kèm hiệu ứng `idle` / `result-win` / `result-lose` phong cách đồ họa tối giản.
3. **Nâng cấp hướng Blur Trail theo vector di chuyển thật (tùy chọn phối hợp Role 1):**
   - Hiện `move-white.png` / `move-black.png` kéo dọc (dưới lên cho Trắng, trên xuống cho Đen). Nếu Role 1 truyền thêm biến CSS hướng `--move-angle` / `--move-dist` từ `from → to` lên `.wc-fx[data-fx='move']`, dải Blur Trail có thể xoay khớp chính xác 100% đường đi từng ô (ngang, chéo, chữ L của Mã).

## 5. Gốm mờ & mạch âm trong khung

Hai ô `light.png` / `dark.png` giữ màu cát và xanh phiến, thêm men gốm mờ và mép ô nổi nhẹ. Khung kim loại vát có rãnh sáng khắc liền, nối tới bốn khe trên viền. Ảnh `frame.png` là trạng thái tĩnh; `fx/frame-inlaid.svg` là bản chuyển động 7,2 giây, tự chứa và không chạy JavaScript. Cả hai giữ cùng ảnh nguồn 360 px và lát viền 20 px; không phủ lên ô, quân hay dấu nước đi.

Giảm chuyển động hoặc tắt hiệu ứng thì dùng khung tĩnh. Bố cục hẹp giữ nguyên chính sách khung của từng bàn. Nguồn tái tạo: `python web/scripts/skin-decor/minimalist_finish.py` (Pillow, NumPy). Đợt này chỉ thay mặt gốm, khung và ảnh cửa hàng; không thay hiệu ứng nước đi, kết ván hay luật.
