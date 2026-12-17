# WeirdChess – Hư Không / Quân Bóng Tối V1

Mẫu VFX/UI 360 px, 25 FPS, bàn cờ 8×8 thật. Dùng icon Hư Không đã duyệt. Quân trung lập có sprite nguyên bản với áo choàng tím than, hốc mặt tối và khe mắt tím trắng; không giống quân Đen, cũng không có dáng Vua. Icon Quân Bóng Tối chính 24×24 và nhỏ 12×12 dùng motif mặt áo choàng, không dùng hình Vua.

- **Sinh ở nước chung 20:** Đen h7–h6, tia nhỏ báo ở D4 trống, sương sao kết thành Bóng từ chân lên. Mẫu này chỉ minh họa nhịp tự sinh; không phủ nhận nguồn sinh từ Vết Rách. D4 chỉ là một mẫu ô được chọn trong hai hàng giữa.
- **Chờ 4 lượt chung:** dấu nhỏ bên cạnh Bóng hiển thị 4→3→2→1 khi hai phe đi các nước thường. Bóng vẫn đứng và có sương tím nhẹ; không che các quân khác.
- **Bóng tự đi sau nước 24:** Đen h5–h4; Bóng D4×E5 theo một bước chéo và ăn Tốt Đen gần nhất trong tình huống. Nước đếm chung vẫn là 24. Không có kết luận về ưu tiên hòa khoảng cách hay thứ tự với cơ chế khác.
- **Bóng bị ăn ở nước 25:** Bóng giữ E5 sau khi bắt quân; chỉ tan thành khói sao khi Xe Trắng E1×E5 thật sự bắt Bóng. Xe giữ ô E5. Không phải tự hết hạn.
- Nguồn minh họa: `7k/7p/8/4p3/8/8/P7/K3R3 b - - 0 10`. Đây là video mô phỏng, không phải bản tích hợp luật.

Dựng offline bằng Python 3 + Pillow:

```sh
python render.py ../
```

`shadow.py` tạo sprite gốc, icon, khói, hiện hình và tan rã. Renderer đối chiếu toàn bộ nhịp ảnh GIF theo mẫu 40 ms, trạng thái chờ, việc đi tự động không cộng thêm lượt chung, hai Vua giữ pixel và Xe đứng đúng ô sau khi ăn Bóng.

## Bản lưu đã duyệt

[Xem GIF Quân Bóng Tối V1](../../media/WeirdChess-Hu-Khong-Quan-Bong-Toi-V1.gif). Đặt bản tĩnh của NotoSans-Regular.ttf và NotoSans-Bold.ttf trong assets/fonts/ trước khi dựng lại. Bản lưu chỉ gồm VFX/UI, không thay đổi engine hay triển khai game.
