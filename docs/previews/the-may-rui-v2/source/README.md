# WeirdChess · Thẻ May Rủi V2

Mẫu offline để duyệt giao diện/VFX, **chưa tích hợp luật**. Bàn và quân thật 360 px, 25 FPS. Hai xúc xắc men trắng/chấm đỏ đổ từ phía phe đánh lá ra **giữa bàn cờ**, chạm và nảy ở hai nhịp rồi mới hiển thị tổng. Không có khay xúc xắc; vùng dưới bàn chỉ thông báo kết quả chung. Cả hai góc nhìn dùng cùng vị trí bàn, cặp mặt và mốc dừng; góc Đen xoay bàn 180° nhưng không hiện tay bài Trắng. Trong mẫu tổng 10, máy quay đổi từ Trắng sang Đen sau khi hai viên dừng, giữ nguyên `4 + 6 = 10`. Ảnh `proof-two-views.png` đặt hai góc ở cùng frame đang lăn và cùng frame đã chốt. Đây là kiểm tra trình chiếu cục bộ, không phải kiểm tra đồng bộ multiplayer. Năm đoạn ghi rõ “Mẫu riêng”; kết quả đặt sẵn để duyệt thiết kế, không mô phỏng tung lại hoặc RNG khi trình chiếu. Không tự chốt phí lượt, cách giải khi đang chiếu, hay hạn chế của nước thêm.

| Mẫu đặt sẵn | Phản hồi trong GIF |
| --- | --- |
| 1 + 1 = 2 | Dấu gạch riêng cho **lượt kế của phe đánh lá**, không nhảy mất lượt ngay khi tổng xuất hiện. |
| 2 + 3 = 5 | Hàng 3–4 có dấu Fear, minh họa trên Xe C4, Tốt E4, Mã G3. Dùng lớp Fear gốc; góc nhìn, đối tượng và thời hạn chưa chốt. |
| 3 + 5 = 8 | +1 quyền dùng thẻ và +2 năng lượng ở hai dấu khác nhau; không thêm lượt đi, không tự rút lá trong mẫu. |
| 4 + 6 = 10 | Dấu +1 lượt đi quân ngay; không thêm quyền đánh lá, không tự đi quân. |
| 6 + 6 = 12 | Hiện ba lựa chọn Tốt, Mã, Tượng, minh họa chọn Mã rồi chọn ô trống D2 trong ba hàng sân nhà; chỉ một quân xuất hiện sau xác nhận. Không suy ra luật chặn ô đang chiếu từ bố cục này. |

## Dựng lại

Chạy **python render.py [thư_mục_xuất]** với Pillow và Node.js. Các PNG game, khung lá, phông chữ và mã PixelFX cần thiết đều kèm nguồn; giữ giấy phép. bake-fear.mjs xuất tệp cache native-fear.raw từ lớp Fear gốc; cache có thể tái tạo và không cần lưu vào Git. dice.py dẫn xuất từ die.py của Con Bạc V3: bổ sung hướng 5/6, hai quỹ đạo quay khác nhau và giữ chấm đỏ.

Chạy **node check-fixture.cjs** với chess.js của dự án trong đường dẫn module để xác minh thế thử, cặp xúc xắc, ô D2 trống đúng vùng và hai Vua an toàn trong ví dụ. Đây không phải kiểm thử luật mới. verify.json ghi 470 mẫu giải mã khớp, kiểm tra lớp xúc xắc không vẽ quá khung bàn, và so mặt xúc xắc/tổng trên cùng mốc hình của hai góc nhìn. Tỷ lệ kết quả và luật không đổi vì đây là các thế mẫu đặt sẵn. Icon 32/16 px và mặt lá là tài sản riêng.
