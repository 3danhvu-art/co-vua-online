# WeirdChess – Dịch Bệnh / Ăn Mòn V4

Mẫu VFX/UI 360 px, 25 FPS, bàn 8×8/thế cờ thật, chưa tích hợp luật. Giữ icon thời tiết Dịch Bệnh và tín hiệu viền đã duyệt. Icon kỹ năng mới chính/nhỏ 24/12 px là luồng khói cuộn, khác giọt Mưa Axit.

1. **Khói độc:** báo nhẹ rồi khói xám rêu cuộn thành cụm mây lớn ngang một ô ở D4/F6, ôm gần kín ô với mép mềm. Một lớp sau quân, một lớp phủ thân dưới bán trong suốt; phần đầu và số tầng vẫn rõ. Vết độc xanh trên quân có mảng bám loang, rãnh và điểm bóng, vẫn thấy khi đã ra khỏi mây. Không phải mây mưa trên đầu. Xe đứng D4 nhận +4 mỗi lượt chung, lên 4 rồi 8. Xe đi ra C4 vẫn có 8; khi hai đám khói hết hạn ở lượt chung 10, Xe còn 8. Đây không phải tầng giảm tầm của Mưa Axit.
2. **Truyền khi bị ăn:** tình huống riêng đã gán sẵn trước, Xe Trắng 64 và Tốt Đen 40. Xe D4×D5 ăn Tốt trên ô thường; lớp độc bong khỏi chỗ Tốt vừa bị bắt, kéo dính sang thân Xe và quấn một nhịp; toàn bộ 40 tầng truyền đúng một lần. Hiển thị 100/100 vì chạm trần; không hiển thị một trạng thái 104 và không coi hai số cộng đúng bằng 100. Đủ ngưỡng, Xe lên men xanh, nứt thành từng mảnh của sprite gốc. Các mảnh đổ tách hẳn sang trái và phải. Dải nhầy xanh bám dày ở hai đầu, eo kéo mảnh rồi đứt; các đầu co lại, giọt rơi, hai cụm chạm sàn trong D5 rồi mới mục tan. Không có lần truyền thứ hai. Hình còn xuất hiện trong nhịp tan chỉ là hoạt ảnh.
3. **Vua chạm ngưỡng:** tình huống riêng với Vua có kỹ năng gắn sẵn và 96 tầng. Một lượt chung trong khói lên 100, chỉ khóa kỹ năng. Vua vẫn đứng được, rồi đi bước thường D4–C4, giữ 100 ở ngoài. Hình dấu cấm đặt trên biểu tượng kỹ năng, không phải Choáng, và không minh họa thay đổi cách giải chiếu hay nước đi Vua.

Không minh họa thứ tự Vắc-xin, các ngưỡng số ô tự tăng hoặc phối hợp luật khác. Bàn phôi lần lượt:

- `7k/7p/8/8/3R4/8/P7/K7 w - - 0 1`
- `7k/7p/8/3p4/3R4/8/P7/K7 w - - 0 1`
- `7k/7p/8/8/3K4/8/P7/8 w - - 0 1`

Dựng offline bằng Python 3 + Pillow: `python render.py ../`. `corrosion.py` dựng khói, dấu tăng độc, truyền một lần và tan rã; `acid.py` chỉ tái dùng ngôn ngữ viền Dịch Bệnh. Renderer kiểm tra từng mẫu GIF giải mã, giữ tầng khi hết khói, lớp khói trước quân và mất/không mất quân đúng từng tình huống. Nhịp và thế cờ giữ nguyên như V2. Không có ảnh tham khảo trong bộ nguồn.

## Chỉnh riêng lớp vết độc ở V4

- Vùng loang trên thân thu nhỏ (điểm vẽ co về tâm từng vệt); giảm chấm viền nặng mà giữ tương phản.
- Xe gần ngưỡng minh họa rạn xanh mảnh, tối viền và có nhánh trong thân. Ô so mẫu 8/96 chỉ minh họa trực quan, không là quân phụ hay đổi trạng thái lượt. Vua 96/100 vẫn chỉ mang vết độc gọn, không rạn như sắp vỡ.
- Các kịch bản, 397 mẫu thời gian, mây, dòng truyền độc, sáu mảnh rơi hai bên và dải nhầy kéo đứt vẫn như V3. Đối chiếu độc lập 24 mẫu mây, 26 mẫu truyền, 80 mẫu từ lúc đã tách mảnh và 397 trạng thái, khớp từng byte.

## Bản lưu đã duyệt

[Xem GIF Ăn Mòn V4](../../media/WeirdChess-Dich-Benh-An-Mon-V4.gif). Đặt bản tĩnh của NotoSans-Regular.ttf và NotoSans-Bold.ttf trong assets/fonts/ trước khi dựng lại. Bản lưu này chỉ gồm VFX/UI, không thay đổi engine hay triển khai game.
