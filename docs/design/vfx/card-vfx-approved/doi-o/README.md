# Dời Ô · V3 đã duyệt

[Xem bốn biến thể](preview.gif) · [Tải nguồn](source.zip)

Ô cũ vỡ hoặc tan ngay tại chỗ. Ô đích báo nhẹ dưới chân quân rồi hình thành đúng chất liệu: Tường Băng, Thảm Lửa, Hàn Băng (Băng Lạnh trong giao diện hiện tại) hoặc Động Đất. Không có vật thể bay qua bàn. Nước thử c4 → e5 giữ quân Mã đứng yên, hiệu ứng kết thúc trong 0,96 giây.

Chỉ phát sau khi dữ liệu công khai xác nhận đúng ô thời tiết rời nguồn và xuất hiện ở đích. Không có thay đổi thì không báo thành công hoặc suy đoán nguyên nhân bị che. Đá Lửa và Sụp Đổ không phải mục tiêu hợp lệ của Dời Ô.

**Dựng lại:** Giải nén nguồn, dùng Node 22+ và Python có Pillow, NumPy. Các lệnh sau tạo lại GIF chính; bỏ `--materials` để dựng thêm bản riêng Tường Băng và bản cận cảnh.

```sh
mkdir -p res raw
python -c "from PIL import Image; open('res/knight.rgba','wb').write(Image.open('ref/art/pieces/wn.png').convert('RGBA').tobytes())"
node bake-v3.mjs
python render-v3.py --materials
```

- GIF 360 × 433, 25 fps, 8 giây. SHA-256: `f0b77f21d5cedaae3c7ae9750d5429821698329266e7f5a58c38865710f0b15b`.
- ZIP nguồn SHA-256: `0a17cfee4901e6dfbac1c084e25bf4c86e8b41c0ab58f8b01abac218f80fd965`.

Bản lưu thiết kế, chưa tích hợp vào game.
