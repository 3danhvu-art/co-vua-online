# WeirdChess – Dịch Bệnh / Mưa Axit V2

Mẫu VFX và UI riêng cho Mưa Axit, bàn cờ thật 8×8 ở khổ 360 px và 25 FPS, chưa tích hợp gameplay. Icon thời tiết chính/nhỏ (24/12 px) dùng hạt bệnh có nhánh trên nền xanh đồng; icon kỹ năng chính/nhỏ dùng hai giọt axit có vệt xèo bên dưới.

- Cảnh báo thời tiết hiện trên viền bàn. Bốn điểm giọt tụ dưới D4, E4, D5, E5 báo đúng vùng 2×2 trước khi mưa hiện hình. Không suy ra có thêm lượt cảnh báo. Cụm mây xám xanh đậm tụ ngay đầu mưa, nhiều thùy mềm có chuyển động nhẹ. Giọt vàng lục ló dần dưới đáy mây gợn, không cắt ngang. Mưa và vệt nước xèo vẫn giới hạn trong vùng 2×2; không phủ mù xanh cả ô.
- Xe D4 có các rãnh axit bám thật trên thân, đi kèm số tầng. Mỗi lượt chung trong mưa cộng 1, tới trần 6; tầm của Xe vẫn còn tối thiểu 1 ô. Tầng do Mưa Axit trong mẫu này không phải quá trình 100 tầng của Ăn Mòn.
- Lượt 7 Xe rời D4 đến C4 bằng một ô, không rũ hết tầng. Sau hai lượt Trắng trọn vẹn tiếp theo ở ngoài vùng, mẫu hiện 6→5. Hai mốc giữa được tua, không chốt lượt rời vùng có tính là lượt ngoài đầu tiên hay không.
- Lượt chung 12, mưa ngưng, giọt và vệt xèo rút khỏi vùng. Mây tản mỏng riêng ở phía trên, không mang tầng ăn mòn theo. Vệt ăn mòn trên Xe và số 5 vẫn còn. Không minh họa lây độc, mất quân hay tương tác với Vua.

Bàn mẫu: `7k/6pp/8/8/3R4/8/PP6/K7 w - - 0 1`. `acid.py` tạo icon/cảnh báo/mưa và lớp vệt trên quân; `render.py` dùng các nước đi minh họa đặt trước, không phải luật đang chạy.

Dựng offline bằng Python 3 + Pillow:

```sh
python render.py ../
```

Renderer đối chiếu tất cả mẫu GIF sau giải mã và kiểm tra vùng mưa, vùng mây trên đầu mưa, tích tầng/trần, Xe rời vùng, tầng giữ lại khi mưa hết hạn, cùng pixel của hai Vua.

## Bản lưu đã duyệt

[Xem GIF Mưa Axit V2](../../media/WeirdChess-Dich-Benh-Mua-Axit-V2.gif). Đặt bản tĩnh của NotoSans-Regular.ttf và NotoSans-Bold.ttf trong assets/fonts/ trước khi dựng lại. Bản lưu này chỉ gồm VFX/UI, không thay đổi engine hay triển khai game.
