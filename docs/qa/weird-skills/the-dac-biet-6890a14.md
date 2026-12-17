# WeirdChess: QA thế đặc biệt
Commit luật riêng: 6890a14fbca7932b515c98b685172137a6beb5b9. Chỉ đọc và chạy lớp luật, không sửa hoặc triển khai web. Chạy engine native ở SHA trên. Tất cả các nước trong log đều qua playAction, không gán kết quả bằng suy đoán.
## Phạm vi
5 thế nhân 250 seed chính sách (700001..700250), nhân 2 màu, nhân 2 biến thể có/không ward hoặc hồi Khiên = 5.000 lượt tự đấu. Các nước chủ đích đầu tiên thử theo mẫu, nếu không hợp lệ thì bot đi nước khác. Trường expectedProbeRejected trong log nguồn chỉ ghi yêu cầu thăm dò bị từ chối, không phải danh sách bug. Chặng sau dùng bộ sinh nước, chọn ưu tiên ăn và phong cấp có nhiễu xác định; dạng nhập thành Force Castle được gọi qua via tường minh. Không tìm toàn bộ chiến thuật, không thử tự phá Khiên làm chiến lược hay mở các subsystem khác. 64 hành động là trần của bộ thử, không phải hòa. Ghi 3.224 chuỗi phân biệt; seed khác mà chuỗi giống không phải bằng chứng độc lập. Đặc biệt CASTLE bị ép kết thúc ngay nước đầu ở cả hai biến thể. Không ngoại suy ra tỷ lệ người chơi hay buff/nerf.
## Kết quả
2.144 kết thúc: 1.268 chiếu hết, 802 engine xử hòa thiếu quân, 42 lặp ba, 32 hết nước; 2.856 chạm trần. Không ca bộ thử không tìm được nước. 224.870 hành động được chấp nhận. 26 ca so cặp ngoài tập 5.000, có cả FEN, trạng thái đầy đủ trước/sau.
**P1: nhập thành lọt luật Khiên.** FEN 4rkr1/4p1p1/8/8/8/8/8/4K2R w K - 0 1; h1 có Khiên. Chính Xe nếu đi h1→f1 bị cấm vì sẽ chiếu hết. Vua e1→g1 lại được O-O#, Xe f1 vẫn còn Khiên và là nguồn chiếu duy nhất. Nhập thành xa tương tự; cả hai màu. Force Castle rồi bỏ nước phụ cũng lặp lại đường tắt. Không Khiên: chiếu hết đúng. Để một ô thoát thì nhập thành chiếu thường và đối thủ thoát được. Đề nghị kiểm mọi quân đã dời và nguồn chiếu thực tế lúc kết lượt, kể cả nhập thành và bỏ bước phụ; bảo toàn nhập thành chiếu thường và mate không Khiên. Chưa sửa mã.
**Cần chốt: Khiên và Struggle Round.** FEN 6k1/5ppp/8/3n4/8/8/8/R5K1 w - - 0 1; Mã d5 còn Struggle. Xe không Khiên a1→a8+ kích hoạt lên ngôi của Mã, ván tiếp tục. Giữ Khiên trên Xe, cùng nước bị từ chối, mặc dù có quân lên ngôi kế vị. Chọn thứ tự: ngăn mate hình học trước Struggle, hoặc xét kết quả thực sau lên ngôi. Không tính là lỗi đã chốt.

## WX-EP • Ăn qua đường vào ô trống sau khi Tốt chết vì khói

FEN: `7k/8/8/8/3p4/8/4P3/K7 w - - 0 1`. Tốt e2 mang 96 độc, ô e4 có khói thêm 4 độc sau nước đi, thời hạn 2. Không có RNG. Trắng đi e2–e4: độc đạt 100, Tốt thực sự rời bàn và bản ghi có sự kiện mất quân. Kỳ vọng Đen không có d4×e3; thực tế trường en passant vẫn trỏ tới e3. Danh sách nước liệt kê d4–e3, playAction thực sự di chuyển Tốt đen và chuyển lượt, không có sự kiện capture. Đổi 96→92: Tốt còn sống ở 96, đáp d4×e3 lấy đúng quân. Ca đảo màu: e7–e5, d5–e6. Đây không phải quy tắc thứ tự hiệu ứng chưa chốt.

Đã quét đủ 14 cặp cột kề × 2 màu × 5 mức độc ban đầu (0, 92, 95, 96, 99) × 4 bề mặt (thường, axit, khói, vắc-xin) = 560. Tất cả 56 ca Tốt chết đều phát sinh nước sai; cả 504 ca Tốt sống thu được nước ăn thật. Khuyến nghị kiểm tính tồn tại/đúng loại/đúng phe của Tốt bị bắt khi tạo và áp dụng quyền qua đường sau khi mọi hiệu ứng kết thúc. Không xoá quyền hợp lệ trên vắc-xin/ô thường.

## WX-GATE • Xử hòa thiếu quân trước khi Tượng tới cổng chiếu hết

FEN: `k7/2K5/1B6/2B5/8/8/8/8 w - - 0 1`. Cổng đơn a7↔c8, seed/rng=7, ply=5, left=9. Không quân nào có kỹ năng. Hai Tượng cùng màu ô: engine tuyên hòa thiếu quân ngay, chặn b6–a7 khi gọi playAction. Tuy nhiên chính bộ sinh nước có b6–a7; khi dùng phép chuyển trạng thái thuần của engine trên nước đó, cổng đưa Tượng về b7 và chiếu hết thật. *Phép chuyển trạng thái này không phải nước được nhận từ public API của thế lỗi.*

Đối chứng độc lập qua API: thêm duy nhất Tốt đen ở ô vào a7. Tượng b6×a7 ăn Tốt trước khi qua cổng, kết thúc ở đúng bàn cờ, trạng thái cổng và kết quả chiếu hết như phép chuyển nguyên gốc. Đảo màu: b3→a2, cổng a2↔c1 đưa Tượng tới b2#. Không có kích hoạt đồng thời, mất cả hai Vua hay thẻ bài.

Kết quả 128 seed × 2 màu = 256. Có 70/256 cấu hình đáp vào ô chiếu hết ngay. 186 cấu hình còn lại có ô đáp khác, không kết luận bên nào thắng hoặc hòa vì không tìm thấy chiếu hết ngay qua nước này. Tất cả 256 có bàn cuối/seed trạng thái cổng/trạng thái ván giữa phép chuyển và đối chứng trùng nhau. Khuyến nghị sửa suy luận thiếu quân để xét khả năng đổi màu ô do Lỗ Sâu; giữ đối chứng tàn cuộc cờ thường khi không có hiệu ứng thay đổi trạng thái. Không cần chốt thêm quy tắc xử nhiều quân để sửa hai lỗi trên.


Đã phát lại 20/20 biểu ghi đối chiếu khớp từng trường. Các probe độc lập không cộng vào 5.000 ván. [Dữ liệu các ca](evidence/README.md).
