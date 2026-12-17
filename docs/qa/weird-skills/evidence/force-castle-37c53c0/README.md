# Force Castle: nước phụ được chiếu hết

**Đối chứng luật cũ:** `d9ad50f6e09f5b0a4e89b4f2db0de96f66788fd2`. **Bản sửa riêng:** `37c53c0dd139e76ad06e136dac90b10a5a257449`. Các SHA là mốc engine thử riêng; nhánh GitHub này chỉ chứa hồ sơ QA.

Sau khi nhập thành bằng Force Castle, chính Xe còn một hành động trong cùng lượt. Nếu đi một nước phụ không ăn, giữ Vua mình an toàn và **kết quả cuối thật sự là chiếu hết**, được công nhận thắng. Không có ngoại lệ cho Xe đang giữ Khiên trực tiếp chiếu hết; không mở rộng sang bắt quân hoặc chiếu thường khi đối thủ còn đường tránh. Bỏ bước phụ không đồng nghĩa thực hiện nước Xe đó.

## Tái hiện qua public playAction

Mọi thế dưới đây không cần RNG cho nước đi (seed `null`); chỉ Xe gốc được gắn khả năng `castle`, chưa dùng, không có Khiên. Chọn rõ `via: forceCastle`, không nhầm với nhập thành thường. Sau bước thứ nhất, bên đi chưa đổi, có ô Xe trong `extra`, ván chưa kết. Sau bước thứ hai, quyền đi đổi, `extra` rỗng và bên vừa đi thắng bằng `checkmate`.

| Bên / cánh | FEN ban đầu | Hai hành động cụ thể |
|---|---|---|
| Trắng / Vua | `7k/6pp/8/8/8/8/8/4K2R w K - 0 1` | e1→g1, f1→f8# |
| Trắng / Hậu | `7k/6pp/8/8/8/8/8/R3K3 w Q - 0 1` | e1→c1, d1→d8# |
| Đen / Vua | `4k2r/8/8/8/8/8/6PP/7K b k - 0 1` | e8→g8, f8→f1# |
| Đen / Hậu | `r3k3/8/8/8/8/8/6PP/7K b q - 0 1` | e8→c8, d8→d1# |

API cũ từ chối 4/4 nước Xe; API mới liệt kê và chấp nhận đủ 4/4. Ký hiệu của nước cuối có `#`; Xe vẫn là quân ban đầu, không có sự kiện ăn quân. Nếu bỏ bước phụ trong bốn thế này thì ván tiếp tục.

## Ca phối hợp & kiểm diện rộng

- 20 ca mới: 5 phép thử × hai màu × hai cánh. Bỏ Tốt để mở ô thoát ⇒ nước phụ chỉ chiếu, bị từ chối; thêm Khiên cho Xe ⇒ trực tiếp chiếu hết bị từ chối. Những lần từ chối không ghi nước/đổi trạng thái.
- Cho bên phòng thủ cầm lá Trợ Quân có thể đặt quân chắn đường Xe: không phải chiếu hết thật, nước phụ bị từ chối; nếu tay rỗng thì vẫn chiếu hết. Thế bài dùng seed test 7. Với thời tiết Băng yên, seed 7, đồng hồ chung 4 sau bước nhập thành và 5 sau nước Xe, không tăng hai lần.
- [208 thế, danh sách nước được thử (TSV)](matrix.tsv): hai màu, hai cánh, Vua phòng thủ ở góc trái/phải, thay quân chắn và trạng thái Khiên. Loại 32/256 cấu hình có Vua đối thủ đã bị chiếu từ trước và 16 cấu hình không thực hiện được bước nhập thành. So khớp luật công khai với chess.js **chỉ làm đối chứng hình học cờ chuẩn** và lớp quy tắc Force Castle/Khiên riêng. Tổng 2.384 nước ứng viên: 2.144 nước yên hợp lệ, 220 nước chỉ chiếu bị từ chối, 10 nước chiếu hết được nhận và 10 nước trực tiếp chiếu hết khi còn Khiên bị từ chối. 0 lệch giữa kết quả mong đợi, danh sách nước và API. Đây là thế dựng, không phải 208 ván tự đấu hay số liệu cân bằng.
- TypeScript đạt. Bộ 3 suite tập trung 46/46 (bao gồm 20 ca mới). Lượt hồi quy 15 suite đạt 254/255 lần chạy đầu; một ca sắp thứ tự ứng viên bot vượt giới hạn 5 giây khi chạy song song, sau đó đạt khi chạy riêng giữ cùng ngưỡng. Không cộng hai bộ với nhau.
- Không đổi ưu tiên khi nhiều quân cùng kích hoạt Lỗ Sâu hoặc trường hợp Khiên × Struggle Round đang chờ chốt; không mở quyền tự phá Khiên giữa lượt ghép. Không sửa `main` hay triển khai web.
