# Suy Giảm · V2 — Dấu tím còn hiệu lực

[Bản GIF đã duyệt](preview.gif) · [Nguồn và atlas](source.zip). Bàn Weird rộng 360 px, mẫu động 25 fps. Chỉ lưu thiết kế, chưa tích hợp vào game.

Làn sóng tím, hai mũi tên ép xuống và nhịp khóa quanh quân vẫn như bản đã duyệt. Sau cú đánh mới có dấu tím sát chân, và chỉ trên quân địch có trạng thái thực sự bị đổi nhưng vẫn còn. Cảnh thử: Mã c5 còn Choáng 1 → 2 và Tượng e6 còn Tăng cường 2 → 1 nên có dấu; Xe f5 mất Tăng cường 1 → 0 nên không có. Hai lần tua lượt Đen cho thấy từng dấu tắt đúng lúc. Suy Giảm tính nước, không chọn ô và không tự đặt thêm Suy Yếu.

Chỉ một dấu mỗi quân; không đánh dấu quân ẩn, quân giả hoặc hiệu ứng đã chạm giới hạn mà không đổi. Bỏ dấu khi các trạng thái được đánh dấu đã hết, khi quân bị bắt/ẩn hoặc đổi ván. Giảm chuyển động dùng mẫu tĩnh; tắt VFX giữ nguyên nhãn gốc.

Tái tạo (Node.js 22+, Python 3 với Pillow và NumPy):
```sh
unzip source.zip -d render
cd render
(cd frozen-v1 && node bake-pr80.mjs)
python3 render-v2.py
```
GIF xuất vào `out/`. Dấu tím: 50 mẫu RGBA 40 × 40 px, 40 ms/mẫu, gốc góc trên trái của ô. Gói phát hành bỏ một mã tham chiếu riêng trong tài liệu nguồn; renderer và asset không đổi.
