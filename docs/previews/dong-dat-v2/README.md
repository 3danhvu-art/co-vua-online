# WeirdChess · Động Đất V2

Mẫu VFX riêng, không đổi luật hay đưa lên web. Bàn 8×8 và quân dùng sprite gốc. Khe xé chạy chéo ngang ô, các mảng nền lệch hai tầng theo cú giật, bụi và vụn đá bật lên rồi hạ xuống. Khe mỏng còn lại trên nền sau nhịp mạnh. Quân rung ngang tại chỗ, không đi sai ô, không rơi hố hay biến mất. Dấu Choáng là sao nhỏ ở đầu; Suy Yếu là vệt chéo tím bên thân. Khung bảng có một nhịp xuất hiện, không lắc bàn hay UI.

- Đoạn 01 dùng C4/H7 và các trạng thái 8/4/1 từ thế kiểm tra của preview khung cảnh báo V3 (engine phân giải dấu, kỹ năng đầu được chỉ định trong thế thử). Sau H4–H3, hai ô kích hoạt, bắt đầu với hạn 5 nước chung. Tượng C4 nhận Choáng 1, Suy Yếu 2; H7 không có quân.
- Đoạn 02 là thế thử riêng, không phải phần tiếp của đoạn 01, với Động Đất đặt sẵn tại D4 còn 2 nước. H8–H7 khiến Xe D4 bị Choáng 1 + Suy Yếu 2, ô còn 1 nước. B2–B3 làm ô hết hạn, Choáng về 0 nhưng Xe giữ Suy Yếu 1. Sau H7–H8, D5 có trong các nước hợp lệ của Xe, D6 thì không. Xe đi D4–D5, Suy Yếu hết đúng nhịp. Không quân nào biến mất. build-expiry.ts chạy nguyên playAction và legalMoves của checkout WeirdChess; kết quả nguồn trong expiry.json.
- Xuất lại bằng python render.py với Pillow. quake_art.py là art mới; warning_art.py tái sử dụng đúng nét đã duyệt; asset bàn/quân và các biểu tượng gốc nằm dưới assets/ cùng license font. tile-impact-proof.png xem sát ô C4 và D4; proof.png bao quát cả hai cảnh.

Bản export đã kiểm 327 mẫu giải mã đúng 40 ms và kiểm từng mẫu: chỉ ô thật sự bị Động Đất nhận VFX, không sửa pixel ở các ô khác (ô D5 là dấu đích minh họa cho nước hợp lệ, không phải vùng hiệu lực). Mốc báo trước theo lượt engine, thời lượng dựng GIF chỉ để xem. Không push hoặc sửa mã trò chơi.

## V2: rung nền nhẹ liên tục khi ô vẫn hoạt động

Sau cú giật cũ, hai mặt nền quanh khe lệch luân phiên tối đa 1 px; vụn đá đã rơi rung nhẹ ngay mép nứt. Nhịp lặp mỗi 16 mẫu (~0,64s) và không tạo nhịp đánh mới, không rung quân / khung / UI. Chỉ thêm idle trong ô đang hoạt động, giữa các lần cập nhật lượt. Khe hết hạn và trạng thái chỉ còn Suy Yếu trở lại đúng bản V1.

Kiểm GIF V2 cùng bảng màu với V1, 327 mẫu so sánh trực tiếp; toàn bộ mẫu cú giật mạnh ở hai cảnh và mẫu sau hết hạn giống V1 tới từng pixel. Tất cả thay đổi V2 nằm trong các ô thực sự có Động Đất, không đổi thời gian, mốc luật, hình quân hay bản test. rumble-proof-v1-v2.png có tám mẫu cùng thời điểm ở ô H7; một hàng V1 và một hàng V2. Khi GIF V1 không có sẵn, script vẫn xuất được bản V2 từ chính nguồn này.
