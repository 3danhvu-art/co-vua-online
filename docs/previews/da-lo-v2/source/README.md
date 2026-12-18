# WeirdChess · Đá Lở V2

Mẫu VFX riêng cho Thiên Tai, chạy ngoại tuyến trên bàn mặc định 8×8 ở 360×596 và 25 FPS. Giữ cảnh báo ba mức, biểu tượng, nhịp lăn và vị trí va chạm của V1.

- Đuôi đá sáng và rõ hướng hơn, có các vệt đậm/nhạt chạy bám phía sau tảng đá. Trên nền, từng phần dải đất bụi cùng tông nâu đá chỉ xuất hiện sau khi tảng lăn qua. Lớp nền lắng và tự tan dần theo tuổi của từng đoạn, không biến mất đồng loạt khi đá rời bàn. Hai dải giao nhau vẫn ở trong hàng/cột tương ứng; quân sống được vẽ trên lớp bụi nền.
- Quân đã Choáng sẵn và quân mới trúng đều dùng đúng một VFX Choáng gốc: ba sao vàng quay qua trước/sau đầu và cùng mẫu bộ đếm lượt như nhau. Tác động vật lý giữ bụi, không thêm sét. Bộ đếm chỉ ghi số lượt còn trên quân; không phải đồng hồ hoạt ảnh.
- Đá Đè: quân bị nén theo chiều dọc ngay tại ô, phần chân không trượt. Bóng quân dẹt mỏng còn nhận ra, ngả màu đất rồi hòa vào nền và tan, không nổ mảnh hay văng sang ô khác.

Đợt đầu có một hàng ngang (hàng 5, sang phải). Tượng C5 trước đó thường, còn nguyên và có Choáng 3 lượt của phe mình. Mã F5 đã có Choáng trước đợt nên bị đè mất. Đợt sau là thế minh họa độc lập, trước đợt đã có một quân mất do Hố Sụt và một quân do Đá Đè, nên có hai dải: hàng 5 và cột E. Xe E5 trước đó không Choáng, trúng đường ngang trước rồi trúng đường dọc ~0,6 giây sau; đây vẫn là cùng một đợt, không tốn thêm lượt. Hai Vua đứng ngoài mọi đường trong mẫu; không suy ra luật chọn đường, hiệu ứng lên Vua, Khiên, số đường tối đa, trùng đường hay thời gian báo trước.

Chạy `python render.py` (Pillow và Node; Python tự gọi `bake-stun.mjs` để lấy nửa sau/trước từ mã PixelFX gốc kèm giấy phép, không phụ thuộc file .raw). `fixtures.json` và tài sản hình quân/bàn không đổi; dùng bảng màu GIF V1 để giữ đúng màu ở các phần không chỉnh. `verify_revision.py .. /path/to/WeirdChess-Da-Lo-V1.gif` đối chiếu hai bản và xác minh liên tiếp khung hình. GIF tách thành 309 mẫu 40 ms, tổng 12,36 giây. `proof.png` cho toàn bàn; `crush-and-crossing-proof.png` zoom tiến trình nén, ngả màu và tan. Không chỉnh gameplay hoặc tích hợp web.
