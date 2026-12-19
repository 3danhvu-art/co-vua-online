# Cấu hình nhẹ khi chạy engine trên trình duyệt · d14–16

Bản cộng dồn local dựa trên `main` tại [`75c892d`](https://github.com/3danhvu-art/co-vua-online/commit/75c892d1ec4490c26b82cdc353858c849640aca0), giữ cả ba điểm sửa của gói trước và thay đổi giao diện Minimalist mới trên main. Chưa merge, push hay deploy.

| Luồng | Hoạt động trên trình duyệt |
|---|---|
| **Basic Bot và Bot phòng thủ trong Tàn cuộc** | Thế thường d14; thế khó/đang bị chiếu có nhiều cách thoát nhỏ hoặc sắp phong cấp tối đa d15. Riêng Elo 3600 tối đa d16. Thế đã kết thúc không cần tìm; nước bắt buộc và sách ECO theo luồng hiện hành. Thời gian, Elo, cách chọn nước, ưu tiên đồng hồ và trần 8 giây giữ nguyên. Lớp gửi UCI của browser có trần d16 phòng cấu hình lạc. |
| **Basic Phân tích** | Mặc định d16; chọn được d14 hoặc d15 để xem điểm và phương án, không gắn nhãn nước đi theo điểm ở mức thấp. Lựa chọn d20/d22/d24 cũ được đọc thành d16. Sách khai cuộc và chiếu hết đã chứng minh không cần đợi máy chấm. |
| **Basic Coach, Review, chấm nước** | D16; dùng kết quả thật sự đã hoàn tất. Không mở thêm bộ phân tích độc lập trong lúc Bot đang tính. Hiển thị trong ván người–người vẫn chỉ dùng Thiên tài đủ điều kiện. |
| **Weird Bot** | Trần d14 thường, d15 thế khó. Dạng nước trong Weird tính theo hành động đặc thù, không đồng nhất với nửa nước Stockfish. Giữ ngân sách Easy/Vừa/Khó, xử lý thẻ và luật ẩn. |
| **Weird Hint / Review** | Hint tối đa d15, 1,6 giây và 45.000 nút; Review tối đa d16, 4 giây và 120.000 nút. Hiện dần vòng đã hoàn tất, giữ cache khi tua và hủy tìm cũ. Giữ giới hạn riêng tư/special; nhãn dựa trên điểm chỉ xuất hiện ở vòng cuối d16 đã hoàn tất. Thiên tài và thắng ngay đã chứng minh vẫn được phép. |

Độ sâu là **trần tìm kiếm**, không phải lời hứa mọi thế đều đạt trần. Thế đã chiếu hết/hòa được xử lý theo luật, không cố chạy d15. Mục tiêu giảm tải có ưu tiên cao hơn độ sâu 18–20 lúc chưa có hạ tầng phù hợp; d16 của trọng tài trình duyệt bằng trần Bot Basic 3600, không cao hơn.

## D17+ vẫn giữ

- **Weird:** profile `deep` lưu nguyên cấu hình Hint d18 và Review d20 cùng ngân sách cũ, chỉ gọi khi bên ngoài UI chủ động bật. Worker trình duyệt luôn dùng profile `browser`. Không tạo dịch vụ phân tích mới.
- **Basic:** engine Stockfish dùng ngoài trình duyệt vẫn hỗ trợ độ sâu cao; nhánh chấm server d18 hiện hữu không đổi. D20/d22/d24 cũ không còn là lựa chọn trình duyệt. Nếu cần chuyển phân tích sâu lên server, sẽ tách triển khai và xác nhận riêng.

## Đo mẫu

**Stockfish 19 WASM** dùng cùng 3 thế và MultiPV 3, từ gửi lệnh tới `bestmove`. Đây là máy thử local; không phải đo FPS hay trải nghiệm trên máy Windows của người dùng.

| Thế | D20 | D16 | PV đầu |
|---|---:|---:|---:|
| development | 4,87 s | 1,07 s | c2c3 → c2c3 |
| castling | 4,31 s | 1,45 s | a1c1 → a1c1 |
| in-check | 0,66 s | 0,36 s | e1d1 → e1d2 |

Trung vị 4,31 s → 1,07 s trên 3 thế. Một số phương án có thể đổi khi giảm độ sâu; ưu tiên này nhằm giảm tải, không giữ nguyên chất lượng tìm kiếm sâu.

**Weird Review** chạy Worker Chromium từ build sản phẩm, giữ nguyên bộ đánh giá và thế, luân phiên thứ tự hai bản; thời gian gồm tạo Worker và đưa kết quả cuối về giao diện. Trần cũ 8 giây, mới 4 giây.

| Thế | Trước | Sau | Bước của chuỗi cuối hợp lệ (sau) |
|---|---:|---:|---:|
| opening | 8,04 s / d4 | 4,11 s / d4 | 4 |
| middlegame | 8,06 s / d4 | 4,04 s / d3 | 3 |
| ghost-own | 8,13 s / d8 | 4,03 s / d7 | 7 |
| extra-rook | 8,04 s / d7 | 4,05 s / d7 | 7 |
| lava-burn | 8,03 s / d13 | 4,04 s / d13 | 3 |
| mate-in-one | 0,07 s / d1 | 0,05 s / d1 | 1 |

Trung vị 5 thế không phải thắng ngay: 8,04 s → 4,04 s. Phát lại mọi chuỗi cuối qua API luật thật, kể cả Ghost/Force Castle. Kiểm tra thêm Hint với sương mù/Lượt Ma/lá bắt buộc vẫn không rò điểm hay chuỗi. Thiết bị và tải nền ảnh hưởng số ms; không đo độ mượt từng khung hình. Thử Worker thật riêng: Bot Weird trả nước hợp lệ trong các thế thường, bị chiếu và phong cấp; ván chiếu hết trả rỗng; ca nhỏ Hint d15 và Review d16 hoàn tất.

## Kiểm thử và bàn giao

- Build cả 3 workspace; Shared Weird 330 test, Web chọn lọc 410 test, Server chọn lọc 13 test.
- Chromium tích hợp 17 ca chọn lọc với Bot Basic thường/khó/3600, phân tích và cài đặt cũ, Coach, bài tập, Weird Review và Hint, Bot Weird, tương tác thẻ. Trên mốc main mới chạy thêm 4 ca kiểm tra cấu hình và 2 ca giao diện Minimalist. Không chạy lại 9.000 ván hoặc kiểm thử thiết bị vật lý.
- Chỉ dùng **một** bản vá cộng dồn trên nhánh riêng lấy đúng gốc nêu trên; không áp chồng các gói cũ. Kiểm bằng `git apply --check` trước. Nếu `main` đổi, rà lại xung đột và kiểm thử; ghép `main` có thể tự deploy.
