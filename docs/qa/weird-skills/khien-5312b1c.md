# QA Khiên vỡ theo dấu + và tự phá Khiên

**Ngày:** 17/12/2026 (UTC+7). **Build cục bộ** `5312b1cdb64ffdc8c100573b103af71c36cec1c3`, dựa trên `66c5816`. Thay phán quyết thử trước cho phép ăn trong lượt hồi: phiên bản này cấm ăn sau cú đỡ. Chỉ chạy trên nền riêng, không chạy lại đối chứng `main@3ee0e95`, không deploy. Hai ảnh người dùng đã đối chiếu, không chép ảnh lên GitHub.

## Ca tái hiện
Không dùng RNG; seed null. Lặp cả hai màu bằng đảo hạng và màu quân (hạng mới = 9 trừ hạng cũ), không đảo cột.

| Ca | Trạng thái / nước | Kỳ vọng và thực tế |
|---|---|---|
| S02 | Mã c3×d5 bị đỡ; Xe thử d5×e5 rồi d5→d4 | Không ăn được Tốt e5 dù chỉ cách 1 ô; Xe đi d4 được |
| X01 | FEN `8/4k3/8/8/1N6/3n4/P3K3/8 b - - 2 2`, Mã d3 đang hồi sau vỡ Khiên | Đúng bốn đích trống c3/e3/d2/d4. d3×b4 bị từ chối. d3→d4 hiện dự báo đe dọa Vua e2, không báo đang chiếu |
| X02 | FEN `7k/8/8/8/3Bp3/8/1P6/K7 w - - 0 1`, Tượng d4 hồi | d4→d5 được; d4→e5 bị từ chối (chéo), d4×e4 bị từ chối (có quân) |
| X03 | FEN `7k/8/8/8/3P4/4p3/8/K7 w - - 0 1`, Tốt d4 hồi | Được đi ngang/lùi 1 ô, không đi chéo e3 |
| X04 | FEN `4r2k/8/8/8/4K3/8/P7/8 w - - 0 1`, Vua e4 hồi (dựng) | e4→d4/f4 được; e4→e5 còn trong đường chiếu của Xe, bị từ chối; không bước chéo |
| X05/X06 | Hậu/Quân phụ d4 hồi trong phòng thử | Được đi ngang/dọc 1 ô, ô chéo e5 không hợp lệ |
| X07 | FEN `7k/8/5KQ1/8/8/8/8/8 w - - 0 1`, Hậu g6 còn Khiên | Bình thường g6→g7 bị loại (chiếu hết khi còn Khiên). Bật tự phá, g6→g5 không hợp lệ, không mất Khiên. Hủy bằng Esc không mất Khiên. Tự phá + g6→g7# được, mất Khiên và chỉ tính 1 nước |
| X08 | FEN `4r2k/8/8/8/8/8/P3Q3/4K3 w - - 0 1`, Hậu e2 còn Khiên | Tự phá không cấp quyền bỏ ghim: e2→h5 bị từ chối. e2×e8+ được vì không bỏ Vua mình trong chiếu |
| X09 | Hậu g6 còn Khiên, Xe địch g7, Vua f6/h8 | Tự phá kèm nước hợp lệ Q×g7# được. Cùng đích có quân khi đã ở lượt hồi sau cú đỡ thì không được ăn |
| X10 | FEN `7k/8/8/8/1N6/3n4/7P/K7 w - - 0 1`, Mã đen d3 còn Khiên | Nb4×d3 bị đỡ, tạo thật trạng thái hồi; Nd3×b4 bị cấm, Nd3→c3 được. Tầm Mã trở lại sau nước đáp, không phải đổi tầm vĩnh viễn |

**Kiểm:** 197/197 bài thuộc 12 bộ đã chọn; 102 bài phòng thử, gồm 28 ca mới. TypeScript shared và xác minh bản vá vào ref gốc đạt. Chrome bấm 11 luồng mỗi màu và X07–X09 ở khung 360 px, có kiểm nút hủy và không ghi nhật ký thao tác sai. Bộ thử vẫn có 39 thế gồm Khiên, Phản Chấn, Break, Dịch Bệnh và Lỗ Sâu. Không kiểm thiết bị thật/online hoặc bộ performance đầy đủ.

**Phạm vi:** tự phá mang Khiên còn hoạt động vào **cùng một nước trực tiếp chiếu** của chính quân đó; không mở quyền bỏ qua ghim, chưa thay Break xuyên Khiên đối thủ. Chưa xét chiếu mở, chiếu đôi, tự động chiếu, kết hợp thẻ/thời tiết hoặc xếp hạng.
