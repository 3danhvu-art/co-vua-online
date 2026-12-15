# Choáng · V5 — Cú giật tại chỗ

[Bản GIF đã duyệt](preview.gif) · [Nguồn và atlas](source.zip). Bàn Weird rộng 360 px, mẫu động 25 fps. Chỉ lưu thiết kế, chưa tích hợp vào game.

Hai tia sét chạm cùng lúc ở mốc 160 ms, kéo theo vòng chấn động bung nhanh dưới chân. Mã nhún 3 px rồi về đúng vị trí hiển thị sau 120 ms. Không di chuyển quân trong luật, không rung camera. Sau cú đánh, vòng sao chỉ còn khi quân thật đang Choáng.

Cảnh thử dùng Mã Đen f5: nhận Choáng 2 lượt, giảm 2 → 1 → 0 theo lượt Đen. Mã chưa đi được ở mốc 2 hoặc 1, đi được f5 → h6 khi hết. Choáng tính nước. Không phát sét hay vòng sao cho bóng giả hoặc quân đang ẩn. Tắt VFX giữ dấu gốc; giảm chuyển động chỉ dùng dấu hoặc sao tĩnh, không có sét hay cú giật.

Tái tạo (Node.js, Python 3 với Pillow và NumPy):
```sh
unzip source.zip -d render
cd render
node bake-pr80.mjs
python3 render-v5.py
```
GIF xuất vào `out/`. Atlas đòn: 25 mẫu RGBA 84 × 120 px, 40 ms/mẫu; gốc (22, 67). Atlas vòng sao và tan giữ nguyên từ bản đã duyệt trước đó.
