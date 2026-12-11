# WeirdChess · Huấn luyện bộ đánh giá engine riêng

Thử nghiệm chạy offline bằng luật Ability V2 hiện có. Không thay worker, màn hình web hoặc bộ điểm mặc định. Trọng số thử không được nạp vào game.

## Phương pháp

- Mỗi ván bắt đầu từ bộ trang bị hợp lệ, có seed cố định cho việc chọn hành động thăm dò. Dùng luật thật Weird để đi, giữ chính xác kiểu nước, phong cấp và lượt thêm. Phát lại danh sách hành động rồi so toàn bộ trạng thái cuối với ván đã mô phỏng.
- Engine tham chiếu dùng cùng bộ luật Weird và tìm kiếm tới 2.048 nút, tối đa 4 hành động. Chỉ lấy nhãn khi nó hoàn tất độ sâu từ 3. Mỗi nhãn so một nước được ưu tiên với nước ngẫu nhiên hợp lệ và, khi khác nhau, nước do cấu hình 512 nút chọn. Kết quả khi ván đã kết thúc vẫn do luật xử lý.
- Học bộ đánh giá tuyến tính trên 12 ván. Tập kiểm tra giữ riêng 8 ván và các cặp preset khác, gồm hai chiều màu quân ở các cặp với bộ Phòng thủ. So cả khả năng xếp hạng cặp trạng thái và mức trùng nước khi đưa bộ đánh giá đã học trở lại tìm kiếm 512 nút.
- Nhãn đến từ engine tìm kiếm sâu hơn, nên tỷ lệ trùng là thước đo bắt chước chứ chưa đo sức mạnh thi đấu. Bộ chuẩn 2800+ trước đây hữu ích cho cờ tiêu chuẩn với trang bị rỗng.

Chạy lại từ thư mục gốc repo bằng `node --import tsx shared/training/weird.ts --duels`. Script in số mẫu, trọng số, kết quả và độ trễ đo trên máy chạy. Cờ `--duels` đấu từ bốn thế kiểm tra, đổi màu ở mỗi thế. Ván đạt giới hạn 36 hành động mà chưa có kết quả được báo là chưa kết thúc.

## Kết quả lượt đầu

Cả 20 ván mô phỏng, tổng cộng 1.040 hành động, đều dựng lại đúng trạng thái cuối. Các ván phát sinh hiệu ứng của 7 kỹ năng. Bộ huấn luyện dùng 123 cặp trạng thái và bộ giữ riêng có 87 cặp.

| Chỉ số | Bộ điểm hiện tại | Trọng số học được |
|---|---:|---:|
| Xếp đúng theo nhãn trên tập học | 66,3% | 72,4% |
| Xếp đúng theo nhãn trên tập giữ riêng | 54,0% | 57,5% |
| Chọn cùng nước với engine tham chiếu khi tìm ở 512 nút | 30/59 | 29/59 |

Trong tám ván đấu đổi màu, bộ điểm mới thắng một ván, bảy ván chưa kết thúc ở giới hạn. Trọng số mới cải thiện xếp hạng tĩnh nhưng chưa cải thiện quyết định của cả bộ tìm kiếm. Đây là thử nghiệm trên mẫu nhỏ, chưa dùng bộ điểm đã học cho web. Build Shared và 220/220 unit test Shared và Server đạt.

## Kiểm thử cần có khi nối luật thời tiết

Luật thời tiết vẫn đang được tích hợp trên nhánh riêng. Trainer cần gọi bộ sinh nước và bộ áp dụng hành động của luật thật sau khi có mã dùng chung.

| Nhóm | Điều kiện ca đối chứng |
|---|---|
| Lịch và seed | Hai ván cùng trang bị, seed và hành động phải cho cùng loại thời tiết, ô phát động, trạng thái từng bước và kết quả. Tách seed và cặp trang bị giữa tập học và tập kiểm tra. |
| Đổi lượt | Kiểm tra đủ bảy bước đã chốt, nhất là quân rơi ở đúng mốc hố sắp hết hạn, phát động kỹ năng thứ hai, Đá Lửa tức thời và việc giữ trạng thái Cháy bỏng hoặc Choáng sau khi đợt kết thúc. |
| Force Castle và bỏ lượt | Nửa đầu Force Castle không chạy lịch. Nước từ Xe về Xe kết thúc nước thêm. Nước từ Vua về Vua là bỏ lượt do thời tiết. Hai hành động cần nhãn riêng trong dữ liệu và replay. |
| Truyền cháy | Truyền sau hiệu ứng ăn quân. Shield chặn hoặc quân ăn đã bị loại thì không truyền. Quân ăn tự thiêu làm lộ Vua thì nước bị cấm. Vua ăn rồi tự thiêu là nước hợp lệ và ván thua ngay. |
| Tầm với và kết quả | Mã có buff trên Băng Lạnh giữ (1,2), mất (1,3). Thử Tường Băng, choáng, suy yếu, cháy ngưỡng 5, hố và nhánh chết do thời tiết dừng ngay trước mọi hiệu ứng còn lại. |
| Gợi ý và quyền biết | Dữ liệu cho gợi ý chỉ chứa thời tiết đã công bố, thời hạn và trạng thái nhìn thấy. Hai vị trí chỉ khác seed tương lai hoặc đồ ẩn của đối thủ phải cho cùng kết quả gợi ý với cùng ngân sách. Replay sau ván có thể dùng seed đầy đủ. |

Huấn luyện lại theo từng họ thời tiết và có tập ca biên riêng trước khi đo đấu chéo với phiên bản hiện tại ở cùng ngân sách tìm kiếm.
