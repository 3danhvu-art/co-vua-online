# WeirdChess – Con Bạc V3

Bản mẫu VFX 360 px trên bàn 8×8, chưa tích hợp gameplay. Quân mang Con Bạc là Tốt Trắng d4. Xúc xắc sứ trắng chấm đỏ chỉ xuất hiện sau khi phe Trắng hoàn thành lượt thứ 5 và 10, biến mất trước nước Đen kế tiếp.

- VFX trên quân đổi từ vòng sang những luồng khí pixel uốn dọc thân, có lớp sau và lớp trước. Tầm 1–3 đã tung được dùng khí xám tím than; tầm 4–6 dùng khí vàng với lõi trắng kem. Màu trung tính khi không còn kết quả đang chờ.
- Minh họa kết quả 3 và 4. Mặt 4 chạm đỉnh có một làn khí vàng ngắn, nhưng khí trên quân vẫn theo kết quả sắp dùng: 3, rồi đến 4 sau khi đã đi bằng 3. Không cộng thành 7 ô.
- Tốt d4–d7 tiêu lượt tầm 3. Đen đáp h7–h6. Tốt d7–d3 đi 4 ô theo d6, d5, d4 và tiêu lượt tầm 4. Hết hai lượt thì trở về tầm 1. Đây chỉ là tình huống minh họa không có vật cản; không thêm giả định về luật ăn, chiếu hay nhảy quân.
- Icon 24×24 và 12×12 giữ xúc xắc trắng chấm đỏ. Icon tĩnh trên tiêu đề không phải xúc xắc trên bàn.

Bản duyệt: [GIF Con Bạc V3](../../media/WeirdChess-Con-Bac-V3.gif). Nhánh này không thay đổi luật hay cấu hình triển khai.

Dựng từ thư mục này bằng Python 3 + Pillow. Đặt NotoSans-Regular.ttf và NotoSans-Bold.ttf (bản tĩnh Noto Sans) vào assets/fonts/ trước khi chạy:

```sh
python render.py ../
```

Kiểm tra từng mẫu thời gian của GIF sau giải mã (25 mẫu/giây, 40 ms/mẫu), hai lần tung trên mốc lượt chính chủ, nhóm màu khí theo đầu hàng, thứ tự tiêu kết quả, ô đáp và không hiện xúc xắc vào lượt đối thủ.
