# Hạ Nhiệt · V4 — Sương giá sát chân

[Bản GIF đã duyệt](preview.gif) · [Nguồn và atlas](source.zip). Bàn Weird rộng 360 px, mẫu động 25 fps. Chỉ lưu thiết kế, chưa tích hợp vào game.

- **Đang Cháy Bỏng:** hơi trắng bốc lên khi than lửa co lại. Giảm 2 tầng, tối thiểu 0; không tạo Băng Lạnh trong nhánh này.
- **Chưa cháy:** hai cụm tinh thể mọc hai bên chân quân. Sau cú đánh, sương trắng xanh lướt thấp sát đế. Hai cảnh Mã Trắng và Mã Đen e5 là hai lần dùng thẻ riêng. Các mốc sau lượt cho thấy Băng Lạnh 3 → 2 → 1 → 0. Hạ Nhiệt không tính nước.

Chỉ giữ aura trên quân thật đang hiện với người xem, còn Băng Lạnh và không Cháy Bỏng. Khi hết lạnh có thể tan dưới chân trong 160 ms; nếu bị che, biến mất hay đổi ván thì bỏ ngay. Tắt VFX giữ nhãn gốc; chế độ giảm chuyển động dùng mẫu tĩnh. Sương không che thân và không phải thời tiết Sương Mù.

Tái tạo (Python 3 với Pillow và NumPy):
```sh
unzip source.zip -d render
cd render
python3 render-v4.py
```
GIF xuất vào thư mục `out/`. Atlas sương: 72 mẫu RGBA 56 × 64 px, 40 ms/mẫu; gốc (8, 16) tính theo ô chứa quân.
