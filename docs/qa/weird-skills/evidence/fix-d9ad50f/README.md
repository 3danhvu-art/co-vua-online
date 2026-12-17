# Sửa ba lỗi tương tác luật trên bản thử d9ad50f

**Bản luật riêng đã kiểm:** `d9ad50f6e09f5b0a4e89b4f2db0de96f66788fd2`; bản trước sửa `6890a14fbca7932b515c98b685172137a6beb5b9`. Báo cáo ngày 18/12/2026 (UTC+7). Đây là tài liệu kiểm nghiệm, không chứa mã nguồn hay bản chơi. Chưa merge, deploy, hay thử trên web chính. [Báo cáo phát hiện cũ](../../the-dac-biet-6890a14.md) giữ nguyên làm đối chứng.

| Tập độc lập | Kết quả trên bản sửa |
|---|---|
| 5.000 ván dựng, cùng ID/seed/chính sách, mỗi ván tối đa 64 hành động | 1.740 engine kết ván (774 chiếu hết), 3.260 chạm trần, 0 dừng bất ngờ; 255.032 hành động chấp nhận. |
| 26 ca nhập thành/Struggle (không cộng vào số ván) | Cả 8 ca lách cũ qua nhập thành hoặc bỏ bước phụ đều bị chặn. 16 ca đối chứng giữ kết quả; 2 ca thứ tự xử Struggle vẫn chờ luật, không ghi đạt. |
| 560 ca Tốt bước đôi + Dịch Bệnh | 0/56 lần bắt qua đường khi Tốt đã chết (cũ 56/56). Cả 504/504 Tốt còn sống đều được bắt lại đúng quân. |
| 256 ca cổng đơn (128 seed × hai màu) | 256/256 nước qua cổng được public API chấp nhận và khớp bàn, trạng thái cổng và kết quả đối chứng. Cả 70 ca có chiếu hết ngay đều thực hiện được; 186 ca khác không bị ép thành chiếu hết. |

## Ba cách tự tái hiện

1. **Nhập thành + Khiên.** FEN `4rkr1/4p1p1/8/8/8/8/8/4K2R w K - 0 1`; Xe h1 có Khiên, seed không áp dụng. Trước sửa, e1→g1 cho O-O# trong khi h1→f1 bị chặn đúng. Nay cả hai đều bị từ chối, không mất Khiên/lượt; bỏ Khiên thì O-O# vẫn được. Với kỹ năng Force Castle, cho phép bước đầu khi còn cách đi tiếp hợp lệ, nhưng không thể bỏ nước phụ để kết lượt trong thế chiếu hết do chính Xe còn Khiên gây ra. Đã kiểm hai cánh và hai màu. Ca nâng cao: nhập thành chiếu **không** bị chặn nếu không còn nước quân nhưng đối phương thật sự có Trợ Quân để chắn; bộ 5.000 không mô phỏng các hand/trạng thái thẻ này.
2. **Bắt qua đường + độc.** FEN `7k/8/8/8/3p4/8/4P3/K7 w - - 0 1`; Tốt e2 mang 96 độc, khói ở e4 +4 độc. e2→e4, Tốt chết ngay: không còn đánh dấu e3, engine không liệt kê/chấp nhận d4×e3. Đổi sang 92 độc thì Tốt sống và d4×e3 bắt được thật. Đã đối chiếu mọi cột kề trên cả hai màu. Kiểm thêm Tốt bị Lỗ Sâu dời khỏi ô sau bước đôi: quyền qua đường cũng không được giữ.
3. **Hòa thiếu quân + Lỗ Sâu.** FEN `k7/2K5/1B6/2B5/8/8/8/8 w - - 0 1`; cổng a7↔c8 (ply 5, left 9), seed/rng 7. Nay b6→a7 qua cổng đến b7#, không còn bị xử hòa từ đầu. Ca đảo màu dẫn đến b2#. Đối chứng thêm Tốt đối phương ngay cửa vào để Tượng bắt trước khi di chuyển cho cùng bàn cuối, cổng và kết quả. Kiểm riêng cổng hết hiệu lực/không có đường vào phù hợp, không tự động xóa luật hòa thiếu quân ở thế đối chứng. Đây không phải quy định mới về kích hoạt đồng thời.

## Diễn giải số liệu

Bộ 5.000 dùng 5 nhóm thế × 250 seed 700001–700250 × đảo màu × hai biến thể. Trong nhóm CASTLE, cả 500 ván có Khiên nay từ chối nước mở đầu gây chiếu hết, còn cả 500 ván đối chứng không Khiên vẫn chấp nhận. Bot chơi tiếp nếu bị từ chối, nên tổng chiếu hết giảm từ 1.268 xuống 774, không có nghĩa Xe yếu đi từng ấy trong ván tự nhiên. 4.500 hồ sơ còn lại khớp toàn bộ với lượt trước, kể cả nước đi, sự kiện và kết quả. Tổng cộng có 3.724 chuỗi hành động phân biệt. Chạm trần không phải hòa. 26 ca và 816 ca tham số tách khỏi mẫu 5.000. Tầng native chạy 230/230 ca mục tiêu (16 suite, gồm 38 ca bổ sung cho API và các luật cũ), kiểm kiểu shared đạt. Bản HTML đối chiếu chạy đủ 16 luồng qua DOM và engine; chưa kiểm hình ảnh bằng trình duyệt hiển thị. Không tuyên bố toàn bộ website hoặc mọi combo đã được xác nhận.

**Chờ quyết định:** (a) Khiên × Struggle Round: ưu tiên ngăn mate hình học trước hay cho phép lên ngôi rồi xét kết quả thực; (b) thứ tự xử khi nhiều quân kích hoạt Lỗ Sâu cùng lúc. Không sửa hai luật này và không điều chỉnh cân bằng.

## Dữ liệu tra cứu

- [Số liệu tổng](aggregate.json), bảng từng ID/seed của [CASTLE](games-castle.tsv), [CROWN](games-crown.tsv), [PROMO](games-promo.tsv), [EP](games-ep.tsv), [FORCE](games-force.tsv). `same_row` so khớp cả log nước, sự kiện và phép thử bị từ chối, không chỉ thắng/thua.
- [26 ca đối chứng](targeted-26.json); [560 ca bắt qua đường](wx-ep-560.tsv); [256 ca Lỗ Sâu](wx-portal-256.tsv). FEN, seed hoặc null và nước trước/sau được giữ ở các ca dựng. Hồ sơ chỉ chứa dữ liệu mô phỏng.
