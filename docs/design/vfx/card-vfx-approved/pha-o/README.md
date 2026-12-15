# Phá Ô · V2 đã duyệt

[Xem đủ năm loại ô](preview.gif) · [Tải nguồn](source.zip)

Ba nhát đục ngắn phá đúng ô đã chọn. Hai đoạn Tường Băng và Thảm Lửa giữ nguyên khung hình và nhịp bản V1 đã duyệt; bổ sung Băng Lạnh rạn mặt, Động Đất gãy mép khe và miệng hố Sụp Đổ sụm vào trong. Không di chuyển vật liệu sang ô khác; ô thử d4 sạch sau khoảng 0,73 giây.

Lá tính nước. Chỉ bỏ ô đích khỏi hiệu ứng thời tiết phù hợp đầu tiên đang chứa nó. Các ô còn lại tiếp tục theo luật, kể cả nhịp giảm thời lượng tự nhiên. Không phát hiệu ứng khi không có thay đổi công khai; giữ lớp khác nếu hiệu ứng chồng ô. Đá Lửa đánh tức thời và không tạo ô đang hoạt động, nên không mô phỏng phá Đá Lửa.

**Dựng lại:** Giải nén nguồn, dùng Node 22+ và Python có Pillow, NumPy.

```sh
mkdir -p res
python -c "from PIL import Image; open('res/br.rgba','wb').write(Image.open('ref/art/pieces/br.png').convert('RGBA').tobytes())"
node bake.mjs
python render-v2.py
```

- GIF 360 × 536, 25 fps, 13,44 giây. SHA-256: `a75511ca1ce75b70d58022fc9ff179c6f365d631fd6b3a5829b671afd9b63395`.
- ZIP nguồn SHA-256: `05f49ed94cba7d26e62c8b7dd7ade334dec64b2c94b2069f102684bb0ff308af`.

Bản lưu thiết kế, chưa tích hợp vào game.
