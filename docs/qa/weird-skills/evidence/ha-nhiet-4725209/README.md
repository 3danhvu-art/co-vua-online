# Hạ Nhiệt: cộng đúng trạng thái đang có

> **Mốc lịch sử:** quy định Tường Băng không cộng Thiếu Nhiệt ở bản này đã được thay bởi [luật mới trên 00316e9](../lanh-tu-thoi-tiet-00316e9/README.md). Kết quả bên dưới chỉ áp dụng cho SHA ghi trong báo cáo.

Bản thử riêng `4725209f6d592b4df839a25cd8654c5aff325b8c` (nền Mưa Tuyết `407f809665784e3645eaa88eb4c439307ab76fbd`). Không phải bản đã phát hành. Nhánh QA chỉ chứa báo cáo và dữ liệu.

| Trước khi nhận Băng Lạnh mới | Lá Hạ Nhiệt | Băng Lạnh mới từ ô/sóng lạnh |
|---|---|---|
| Không có Thiếu Nhiệt/Cấp Tốc | Băng Lạnh cũ, không tạo stack | Băng Lạnh cũ, không tạo stack |
| Thiếu Nhiệt 1/2/3 | Cộng đúng 1 Thiếu Nhiệt | Cộng đúng 1 Thiếu Nhiệt |
| Thiếu Nhiệt 4 | Đủ 5: xóa Thiếu Nhiệt, mở Cấp Tốc 1; đóng băng một lượt chủ quân (trừ Vua) | Cùng ngưỡng chuyển hóa |
| Cấp Tốc 1 | Tăng lên 2 nếu chưa được cộng trong lượt chung | Cùng điều kiện |
| Cấp Tốc 2 | Chỉ Băng Lạnh; không làm mất quân | Nhiễm mới thực sự có thể đủ 3 và mất quân (trừ Vua) |

Lá giữ cơ chế cũ: miễn lượt, áp/làm mới Băng Lạnh lên 3 lượt. Nếu chỉ dập cháy hoặc Băng Lạnh từ lá đã đủ 3, không thêm stack. Đứng yên trong ô Băng Lạnh cũ không phải một lần áp mới. Băng Lạnh lúc bước vào ô có hiệu lực hoặc một đợt Băng Lạnh mới chạm quân được kiểm riêng với xung Thiếu Nhiệt mỗi lượt chủ quân của Mưa Tuyết. Tường Băng không phải nguồn cộng thêm Thiếu Nhiệt mới trong bản điều chỉnh này. Thẻ/nguồn lạnh không cộng thêm Cấp Tốc ngay tại cùng lần vừa chuyển hóa; Cấp Tốc tối đa một điểm mỗi lượt chung. Vua vẫn chịu Băng Lạnh thường, không bị đóng băng/chết do chuỗi Mưa Tuyết.

## Bằng chứng
- [Bảng 240 ca thẻ qua API thật](matrix.tsv): hai màu quân nhận × hai bên đi × Xe/Vua × trạng thái ban đầu × Băng Lạnh 0/1/3, dập cháy, hay đã nhận Cấp Tốc trong lượt (chỉ khi hợp lệ). 240/240 khớp bảng luật; hai bản khác nhau đúng 64 ca có Thiếu Nhiệt và được áp/làm mới Băng Lạnh thật. Tất cả giữ nguyên phe đi và lượt chung, tiêu đúng một lá. Đây là các ca dựng, không phải 240 ván.
- Tái hiện: seed tay bài 55, hai bộ Hạ Nhiệt, thời tiết Kỷ Băng Hà RNG 7, lượt chung 10, không ô hiệu ứng trong ma trận, không skill riêng. Trắng: `7k/p7/8/8/3R4/8/P7/K7 w - - 0 1`; mục tiêu Xe d4 hoặc Vua a1. Đen: `k7/p7/8/3r4/8/8/P7/7K b - - 0 1`; mục tiêu Xe d5 hoặc Vua a8. Thay phe đi bằng cột actor; đặt trạng thái chỉ định lên mục tiêu rồi đánh Hạ Nhiệt. Ví dụ: với Thiếu Nhiệt 2, Băng Lạnh 0, trước sửa sau lá vẫn là 2; nay Băng Lạnh 3 + Thiếu Nhiệt 3. Với Thiếu Nhiệt 4: Băng Lạnh 3 + Cấp Tốc 1, không cộng thành 2.
- 26 ca luật mới (hai màu) nằm trong **387/387** ca kiểm thử mục tiêu, 31 bộ; TypeScript đạt. Kiểm cả đóng băng đủ một lượt chủ quân dù bị đánh lá từ phía đối phương; hạn dùng bài cùng lượt rồi đi vào ô lạnh; miền Băng Lạnh khi bước vào ô và khi phát sóng; đối chứng Vua, dập cháy và ở yên trên ô cũ.
- Lượt kiểm này không chạy thêm 5.000 ván hoặc suy luận cân bằng. Lịch bốc hai trong ba và luật Mưa Tuyết cũ không đổi. Các vấn đề riêng về đồng hồ Dịch Bệnh và Force Castle qua cổng không nằm trong phạm vi.
