# P0 → Dịch Bệnh: hồ sơ các bản chạy đầu
| Bản riêng | Phạm vi đã chạy | Kết quả |
|---|---|---|
| `746e5152232ddb1606bf24093e4f60d48c71f0f7` | 7 thế có thể chơi về Khiên → Phản Chấn → Break, thêm đảo màu | 18/18 ca luật mới. Kết quả rộng có bài chậm và bộ fixture thiếu, không kết luận toàn bộ xanh. |
| `9e9b34b8e63d36fe0f6417d2d097952ed72b21b9` | Giữ 7 thế trước, thêm D01–D07 | 71/71 bài đã chọn (19 Dịch Bệnh + 18 P0 + 34 hồi quy). |

**P0.** Trên thế `7k/8/8/3r4/8/2N5/8/K7 w - - 0 1`, Xe đen d5 mang Khiên; Mã trắng c3×d5 bị đỡ. Đối chứng luật cũ khiến d5→d4 không được, quân khác vẫn hoạt động. Bản riêng cho thử bước hồi của quân đỡ; Phản Chấn đánh dấu choáng quân đã đánh ở lượt kế của phe nó ngay cả khi Break ăn xuyên. Không có RNG; đối màu theo hạng. Không chạy lại trên main. Chi tiết phạm vi Khiên cuối cùng (1 ô trống hình dấu +) xem [5312b1c](khien-5312b1c.md).

**Dịch Bệnh.** D01/D02: cùng nước d4×e4, lượng độc 64+40=104. Ô thường: cả hai quân biến mất; đổi riêng ô đáp thành vắc-xin: bên ăn còn sống, xóa cả độc và axit. D03/D07: Vua khóa kỹ năng tại ngưỡng rồi hồi sau khi giải độc. D04: axit tối đa 6; sau khi ra ngoài mưa, giảm 1 sau hai lượt của phe sở hữu, không phải sau hai nước chung. D05: khói +4 và mất quân khi tới ngưỡng. D06: seed 417 tạo lại 12 ô axit, 5 khói, 4 vắc-xin; kiểm 120→121 và reset. Đây là snapshot cho QA, **không** phải luật tự mở đợt thời tiết mới. Chưa chốt ưu tiên với phòng thủ/hiệu ứng chồng, chưa suy ra cân bằng. [Ca thời tiết phát hiện muộn hơn](the-dac-biet-6890a14.md).

[Bảy thế D01–D07: FEN, chuỗi thao tác và kết quả kỳ vọng](evidence/dich-benh-7.json).
