# Sương Mù · V5 — Mép sương mềm

[GIF đã duyệt](preview.gif) · [Nguồn tái tạo](source.zip). Bàn 360 px, 25 fps, 13,08 giây. Góc nhìn Trắng; camera xoay theo Đen để sương của Đen tràn từ cạnh dưới vào giữa bàn.

- Mở đầu: sương trắng ngà cuộn từng lớp từ thấp lên; lúc dày nhất mép sương ngoằn và tan mềm qua ranh hàng 4–5, không cắt ngang viền hay tọa độ. Phần làn sương tràn nhẹ là trang trí, không đổi 32 ô chịu hiệu ứng.
- Lượt 1–2 không thấy quân địch dưới sương; lượt 3 chỉ ló bóng chung rất mờ; lượt 4–5 mở dần từ hàng giữa về cuối bàn. Hàng sâu nhất hiện hẳn khi sương tan. Không đếm nước đánh lá trong năm lượt của phe đánh, theo thiết kế đã duyệt.
- Mã Trắng đi f3 → e5 thì mờ nhẹ hòa vào sương, vẫn rõ dáng để nhận và điều khiển; sắc trở lại khi ra g4. Không làm lộ loại thật của quân địch đang bị che. Khi tắt hoặc giảm chuyển động vẫn giữ đúng quyết định ẩn/hiện.

Năm lượt phe đánh là thiết kế mô phỏng trong GIF, không phải thay đổi luật đã triển khai. Nguồn thử dùng nước đi được engine hiện tại xác nhận hợp lệ, nhưng tách timeline hiển thị riêng. Bộ đếm game và việc lọc trạng thái có thẩm quyền không thuộc bản lưu tài liệu này.

Tái tạo: giải nén nguồn, chạy `python3 render.py` với Python 3.12, Pillow 13.0.0 và NumPy 2.3.5. So khớp tệp xuất theo `qa/baseline.json` trong ZIP.
