# WeirdChess · Khung cảnh báo thời tiết cũ V3

Mẫu riêng trên bàn cờ WeirdChess 8×8, 360×582, 25 FPS. Ba cấp cảnh báo kế thừa nhịp đã có của game: **6–10 nước chung** (dấu nhẹ), **3–5** (nét viền dài hơn), **1–2** (viền rõ hơn, sáng nhẹ theo nhịp). GIF cắt tới ba mốc có thật trong các thế thử: còn 8, 4, 1 nước. Thời lượng xem trong GIF không phải độ dài mỗi nước. Ca phụ cuối dùng một kỹ năng thứ hai mới được lên lịch khi chỉ còn **1 nước**, vào thẳng cấp 3 không thêm thời gian chờ. Thuật ngữ và biểu tượng từ UI tiếng Việt trong game.

| Kỹ năng | Dấu riêng | Hiệu ứng sau dấu |
| --- | --- | --- |
| Tường Băng | Gạch băng xanh, mặt sáng theo lớp | Băng trồi từ chân ô, có mặt kính trước/sau quân. |
| Băng Lạnh | Tinh thể rìa xanh ngọc, râu sương ngắn | Sương và vảy băng dưới chân, không dựng thành khối. |
| Thảm Lửa | Rãnh nóng đỏ cam | Nền dung nham và mép lửa cũ. |
| Đá Lửa | Nét chĩa vào tâm, vàng hổ phách | Đá lửa hiện sau nước kích hoạt; không phải ô duy trì. |
| Động Đất | Nét đá gãy nhịp vàng đất | Nền rung và nứt cũ. |
| Sụp Đổ | Mép lún đứt đoạn màu tro tím | Hố thật xuất hiện sau kích hoạt; Mã D5 rơi theo hoạt ảnh cũ. |

Only drawn overlays change; no engine, rule, timer, turn, legal target, overlay priority, or web integration. Forecast is distinct from an active hazard and is clipped to affected squares and away from the central 20×20 px. The true event (including existing King fallback) continues to decide what rises and where; fixture chooses placements where no King fallback occurs. The Tường Băng chapter uses archived fixture seed 16129; for other first-skill sections a named skill is forced only in test setup and footprints are selected by the native seeded planner, then verified from the legal game replay. The extra Thảm Lửa skill is the native second event from the Đá Lửa fixture, at move 17. No timer is introduced or overridden for live play.

## Rebuild

`python render.py` with Pillow and Node 22+. Optional output path as first argument. Native onset shader sources and licenses are under `pixelfx/`, and direct asset copies from WeirdChess plus licensed fonts under `assets/`. The wall rise mask is from the approved Dời Ô V3 reference. `build-fixture.ts` plus `fixture.json` document retained engine replay: from a workspace containing companion `weirdchess-minimalist`, bundle the TS using that checkout's esbuild, then write its standard output to `fixture.json`. The supplied JSON is enough for isolated animation playback. No need to package generated `raw/` or `__pycache__/`.

Review outputs: `proof.png` whole boards at the final forecast level, `levels-proof.png` material comparison, and `onset-proof.png` real post-activation assets. The renderer verifies lawful demo's original occupancy via engine fixture snapshots, 366 forecast samples clipped to exact planned footprints and away from piece centers, escalating opacity and coverage in all six warning designs, and all 646 animation samples decoded at 40 ms each. Raw assets are calculated at 25 fps, with duplicates combined via GIF metadata.

## V2: đúng 40×40 theo mép ô

Chỉ đổi vị trí nét cảnh báo: chuyển hoa văn về mép vật lý của ô (tọa độ 0/39) thay vì viền lùi ở quanh quân. Nét giai đoạn cuối phủ đủ bốn cạnh và bốn góc; hai ô tiếp giáp dùng nét thấp sáng hơn tại mép chung để đọc như một đường phân cách. Tim ô/ký hiệu ngoài ô không bị tô ngoài vị trí đã dự báo. Giữ nguyên mô-típ, tông màu, số tầng cảnh báo, các mốc, nước đi, hiệu ứng khi phát động và ca phụ.

- V2 dùng đúng bảng màu GIF V1 (`assets/v1.palette`); không lượng tử hoá lại cảnh cũ với bảng màu khác.
- So sánh với GIF V1 ở tất cả 646 mẫu: mọi pixel ngoài các ô mang khung báo giữ nguyên; **280/280** mẫu đã kích hoạt giống V1 từng pixel.
- `verify.json` lưu giá trị kiểm từng cạnh trên 927 mẫu ô theo đúng khung thực tế, không chỉ dựa trên kích thước lớp ảnh. So sánh chi tiết quân cờ V1/V2: `edge-comparison-v1-v2.png`.
- Bản dựng chạy độc lập; khi có GIF V1 ở thư mục sibling theo tên trong `render.py`, bản dựng tự so sánh chính xác và xuất bảng so sánh nói trên.

## V3: chỉ sửa cảnh báo Sụp Đổ

Thay viền tím cũ của Sụp Đổ bằng vết sứt từ mép, lớp đá nâu than và đất thô đồng tông bảng vật liệu hố gốc (`pixelfx/fx/weird/_pit.js`). Bụi mảnh ở sát bờ chuyển nhẹ vào trong. Không có hố đen ở tâm trước khi kích hoạt và không dùng vệt nứt cắt ngang như Động Đất. Ba mức cảnh báo, độ dài, khu vực D5/E1 và hiệu ứng xuất hiện của hố vẫn như V2. Năm kỹ năng còn lại không thay đổi.

- GIF ngắn `WeirdChess-Khung-Canh-Bao-Sup-Do-V3.gif` cắt chính xác phần Sụp Đổ từ montage V3; 97 nhịp 40ms, 3,88 giây. Montage đầy đủ vẫn chứa 646 nhịp, 25,84 giây.
- So sánh decoded với V2: 589/646 mẫu hoàn toàn giống V2. 57 mẫu khác chỉ đổi pixel trong hai ô D5/E1 của phần cảnh báo Sụp Đổ; cả 280 mẫu sau kích hoạt hoàn toàn giống V2. Giữ nguyên bảng màu, fixtures, HUD và toàn bộ các kỹ năng khác.
- `sup-do-comparison-v2-v3.png` so ba cấp và hố đã mở bằng đúng khung hình của V2/V3. Nếu không có GIF V2 ở đường dẫn sibling, quá trình dựng vẫn xuất được hai GIF bằng nguồn đi kèm.
