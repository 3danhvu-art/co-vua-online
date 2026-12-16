# Thanh Tẩy · V5 — Hai dải xoắn dày hơn

[Bản GIF đã duyệt](preview.gif) · [Nguồn và atlas](source.zip). Bàn Weird rộng 360 px, mẫu động 25 fps. Chỉ lưu thiết kế, chưa tích hợp vào game.

Hai dải pixel xanh lam và trắng ngọc dày hơn, vẫn xoắn khoảng 0,8 vòng trong phạm vi 36 px của ô. Dải trước qua thân, dải sau khuất sau quân, không che đầu hoặc quân khác. Vòng chân, mảnh trạng thái và nhịp 1,08 giây không đổi.

Cảnh thử: Mã Trắng c3 bỏ Choáng 2 → 0 và Cháy Bỏng 2 → 0, giữ Tăng cường 1; Trắng vẫn đi được ngay trong lượt. Thanh Tẩy xóa Choáng, Suy Yếu, Fear, Cháy Bỏng và Băng Lạnh trên quân mình đủ điều kiện; không xóa dấu Phục Sinh, lượt chờ hoặc ô thời tiết. Chỉ phát khi tác động đã xác nhận lên quân thật đang hiện với người xem. Không tạo aura bám lại. Giảm chuyển động và tắt VFX giữ nhãn gốc.

Tái tạo (Node.js, Python 3 với Pillow và NumPy):
```sh
unzip source.zip -d render
cd render
node bake-pr80.mjs
python3 render.py
```
GIF xuất vào `out/`. Đặt ảnh nền và dải sau dưới quân, dải trước chỉ qua phần thân được phép. Hai dải dùng 27 mẫu RGBA 76 × 120 px, 40 ms/mẫu; gốc (18, 68).
