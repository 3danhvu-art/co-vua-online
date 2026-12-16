# Nhật Nguyệt · Bảng kiểm thử staging (chưa phải cấu hình phát hành)

**Đã duyệt hướng:** mở sau khi chủ dự án duyệt staging; chơi 15 ngày + đúng 24 giờ chỉ tiêu. Giải đố một mình đủ lấy **khung Nhật Nguyệt chắc chắn**. Skin Ngày và Đêm là hai quyền riêng của hai banner, không dùng tiền thật, Wpoint hay tiền có thể mua.

**Mọi con số bên dưới là ứng viên staging.** Không áp tự động vào production, không dùng làm lời hứa hay công bố tỷ lệ trước khi duyệt.

## Điểm và ví

| Nguồn | Mẫu thử | Giới hạn |
|---|---:|---|
| Giải một câu mới | 30 Ấn đúng tuyến + 15 điểm mốc chung | 40 câu, 20 mỗi tuyến, mỗi câu tính một lần trong mùa |
| Trận Basic xếp hạng thực | 15 Ấn vào tuyến chọn + 15 điểm mốc chung | 3 trận/ngày, một lần với cùng đối thủ/ngày, đủ ít nhất 20 nửa nước, không tính trận bỏ/rút, trận giao lưu hoặc kết quả không hợp lệ |
| Quà mốc chung | Khung Nhật Nguyệt tại 300 điểm | Tự cấp; 20 câu hoặc 20 trận hợp lệ, không cần dùng cả hai đường |
| Đổi Sao | 150 Ấn đúng tuyến → 1 Sao đúng tuyến | Không đổi chéo ví |
| Quà đầu | 1 Sao tự chọn | 1 lần cho cả hai tuyến, chỉ trong giai đoạn tích |
| Đổi trang sức | 450 Ấn → Khung Nhật Điện hoặc Khung Nguyệt Điện của tuyến tương ứng | Không bán quà mốc chắc chắn, không mua lại vật đã sở hữu |

### Điểm danh tích lũy

| Mốc | Nhật | Nguyệt |
|---|---|---|
| 1 | Không | 100 Ấn + 1 Sao |
| 2 | 100 Ấn + 1 Sao | Không |
| 3 | 150 Ấn | 150 Ấn |
| 4 | 50 Ấn + 2 Sao | 50 Ấn + 2 Sao |
| 5 | 1 Sao | Không |
| 6 | Không | 1 Sao |
| 7 | 3 Sao | 3 Sao |

Một lần/ngày theo giờ Việt Nam, không cần liên tục. Bỏ ngày không mất mốc đã đạt.

### Vòng quay và hòm

| Kết quả | Tỷ lệ cơ bản cho từng banner | Trùng |
|---|---:|---|
| Skin Ngày hoặc Đêm đúng tuyến | 1% | Hoàn 30 Ấn đúng tuyến |
| Khung riêng của tuyến | 15% | Hoàn 30 Ấn đúng tuyến |
| Ảnh kỷ niệm trong túi đồ | 9% | Hoàn 30 Ấn đúng tuyến |
| 25 Ấn | 40% | Không áp dụng |
| Hòm Thần Điện | 35% | Có thể mở: 80% nhận 25 Ấn, 20% nhận Ảnh kỷ niệm |

Ứng viên này tăng cơ hội giải lớn **5 điểm % từ lượt 8** khi chưa trúng
(6%, 11%, 16%, 21%; trừ đúng mức tăng vào nhánh 25 Ấn), và **lượt 12 chắc chắn**
trúng giải lớn của tuyến. Reset bộ đếm tuyến vừa trúng, không đụng tuyến kia.

**Lý do không giữ ngưỡng 70 lượt của bản QA:** một người chơi đơn, giải đủ 20
câu của tuyến và lấy đủ 7 mốc, kiếm 900 Ấn + 7 Sao/tuyến. Nếu dồn Ấn để quay,
họ có 13 lượt mỗi tuyến trước đồ trùng, hoặc 14 ở tuyến chọn Sao miễn phí.
Ngưỡng 12 khả thi mà không cần mua, ghép trận, hay trông vào hòm. Đổi khung
450 Ấn đồng nghĩa bớt 3 lượt, nên hiển thị giá và lựa chọn này rõ ràng.
Mốc khung 300 điểm hoàn toàn tách khỏi ngưỡng bảo đảm vòng quay.

## Checklist duyệt trên staging

1. Tài khoản chưa có đồ: nhận các mốc vào những ngày khác nhau; gửi trùng không cấp lại.
2. Giải câu mở đầu và một câu có nước đáp của máy; kiểm ví sau reload và từ tài khoản khác.
3. Cấp khung bằng 20 câu không ghép trận rồi trang bị trong Cài đặt. Một tài khoản khác không được trang bị khung chưa sở hữu.
4. Xem tỷ lệ của hai banner; đi qua ranh giới lượt 7/8 và 11/12 bằng tài khoản thử cấp số dư.
5. Ghép hai tài khoản xếp hạng, hoàn thành một ván, kiểm server ghi đúng một ván và mỗi người nhận tối đa một lần.
6. Sát giờ khóa tích và khóa tiêu: không nhận thêm sau giờ đầu, chỉ tiêu và mở hòm trong 24 giờ cuối; hết giờ cuối số dư/hòm chưa dùng hết hạn, quà đã cấp còn nguyên.
