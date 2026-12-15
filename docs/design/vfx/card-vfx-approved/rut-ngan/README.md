# Rút Ngắn · V2 đã duyệt

[Xem đồng hồ và năm loại ô](preview.gif) · [Tải nguồn](source.zip)

Đồng hồ nhỏ tua ngược bốn nấc. Chọn một ô làm giảm **4 nước cho cả hiệu ứng thời tiết chứa ô đó**, không tính nước đi. Ca 6 → 2 giữ nguyên chất liệu; ca 3 → hết hạn tắt đồng thời cả cụm. Tường Băng tan, Thảm Lửa nguội, Băng Lạnh rút viền, Động Đất khép khe, Sụp Đổ lấp hố. Mọi nhịp kết thúc trong khoảng 0,94 giây.

Chỉ phát khi thời lượng hoặc trạng thái của đúng hiệu ứng công khai thay đổi; không hiện số âm, không giả lượt. Nếu nhiều hiệu ứng chồng ô, giữ các hiệu ứng khác. Đá Lửa không phải mục tiêu của Rút Ngắn.

**Dựng lại:** Giải nén nguồn, dùng Node 22+ và Python có Pillow, NumPy. Bỏ `--all` để dựng bản đồng hồ riêng.

```sh
mkdir -p res
python -c "from PIL import Image; open('res/br.rgba','wb').write(Image.open('ref/art/pieces/br.png').convert('RGBA').tobytes())"
node bake-v2.mjs
python render-v2.py --all
```

- GIF 360 × 538, 25 fps, 11,04 giây. SHA-256: `83f611f701be0e9cee12924e6b2d56dfcaac8331c1c7667538185455197f05d6`.
- ZIP nguồn SHA-256: `8593d15f7f3f96b3f2f43a4cb55012ba51f5d67829bb829525010d2f52b8e144`.

Bản lưu thiết kế, chưa tích hợp vào game.
