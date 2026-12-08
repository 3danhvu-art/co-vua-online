# Thiết kế: Game cờ vua online

Ngày: 2026-12-08. Trạng thái: chờ duyệt.

Mục có dấu **(đề xuất)** là do Claude tự chọn, bạn có thể đổi.

## 1. Mục đích

Làm game cờ vua 2D cơ bản, luật bình thường, sau đó cải tiến thêm tính năng. Tính năng chính là chơi online với người được ghép ngẫu nhiên. Có hai nơi chơi: web trước, app sau khi web hoàn thiện.

## 2. Mục tiêu

- Chơi đúng luật cờ vua.
- Đăng nhập, bấm "Tìm trận", được ghép với người cùng trình.
- Thắng thua được tính điểm, xem lại được lịch sử ván.
- Web hoàn thiện rồi mới đóng gói thành app Android.

**Chưa làm trong bản này:** app (làm sau), iOS, chơi với máy, mời bạn bằng mã phòng, chat, bảng xếp hạng, đổi luật cờ.

**Coi là thất bại nếu:** người chơi gian lận được bằng cách sửa code trên trình duyệt, ván bị treo khi một bên bỏ đi, hoặc giao diện không dùng được trên màn hình điện thoại.

## 3. Cách làm đã cân nhắc

| Cách | Đánh đổi |
|---|---|
| **Server riêng (Node.js + Socket.IO) + Supabase** (đã chọn) | Dễ hiểu, dễ mở rộng; phải triển khai 2 thứ |
| Chỉ dùng Supabase | Không nuôi server; đồng hồ, hàng chờ, mất kết nối rắc rối |
| Cloudflare Durable Objects | Chịu tải tốt; khó học hơn, phải tự ghép đăng nhập |

Chọn cách 1 vì ghép trận và đồng hồ cần một tiến trình chạy liên tục.

Phần giao diện: TypeScript + React + Vite, `chess.js` (luật), `react-chessboard` (bàn cờ). App sau này đóng gói bằng Capacitor.

## 4. Cấu trúc

Một kho mã, ba phần **(đề xuất)**:

- `web/`: giao diện. Không tự quyết định kết quả ván online.
- `server/`: ghép trận, kiểm tra nước đi, đồng hồ, tính điểm.
- `shared/`: kiểu dữ liệu và tin nhắn dùng chung.

Một nước đi online: web gửi nước đi → server kiểm tra bằng `chess.js` → server cập nhật bàn cờ và đồng hồ → gửi cho cả hai. Nước không hợp lệ bị từ chối và web trở về trạng thái của server.

Server xác minh phiên đăng nhập Supabase khi kết nối. Chỉ server được ghi điểm và kết quả ván.

## 5. Màn hình

1. **Đăng nhập / đăng ký:** email, mật khẩu, tên hiển thị (không trùng). **(đề xuất)**
2. **Trang chủ:** điểm của bạn, "Tìm trận", "Chơi 2 người chung máy", "Lịch sử".
3. **Đang tìm trận:** thời gian đã chờ, nút huỷ.
4. **Ván đấu:** bàn cờ, tên, điểm, đồng hồ hai bên, danh sách nước đi, nút đầu hàng và xin hoà.
5. **Lịch sử:** đối thủ, kết quả, điểm thay đổi, xem lại từng nước.

Giao diện tiếng Việt, co giãn được cho điện thoại. **(đề xuất)**

## 6. Luật và quy tắc online

- Đủ luật: nhập thành, bắt tốt qua đường, phong cấp (được chọn quân), chiếu hết.
- Hoà khi: hết nước đi, lặp 3 lần, 50 nước, không đủ quân chiếu hết, hai bên đồng ý.

Các quy tắc sau đều là **(đề xuất)**:

- Đồng hồ 10 phút mỗi bên, không cộng giây, server giữ giờ.
- Hết giờ là thua; nếu đối thủ không đủ quân chiếu hết thì hoà.
- Điểm Elo, khởi đầu 1200, hệ số K = 32.
- Ghép trong khoảng ±100 điểm, mỗi 10 giây chờ nới thêm 100.
- Màu quân chọn ngẫu nhiên.
- Mỗi tài khoản một ván cùng lúc; mở tab mới sẽ thay tab cũ.
- Mất kết nối: đồng hồ vẫn chạy, quá 60 giây không quay lại thì thua.
- Bên đến lượt không đi nước đầu trong 30 giây: huỷ ván, không tính điểm.
- Không có ai để ghép: tiếp tục chờ cho đến khi người chơi huỷ.

## 7. Dữ liệu (Supabase)

- `profiles`: mã người dùng, tên hiển thị, điểm.
- `games`: hai người chơi, danh sách nước đi (PGN), kết quả, lý do kết thúc, điểm trước và sau, thời điểm.

Lưu ván và cập nhật điểm trong cùng một giao dịch. Nếu lưu lỗi thì server thử lại.

Ván đang chơi nằm trong bộ nhớ server. Server khởi động lại thì các ván đó bị huỷ, không tính điểm. **(đề xuất)**

## 8. Kiểm thử

- Test tự động: tính Elo, ghép trận, đồng hồ, từ chối nước sai, các cách kết thúc ván, xử lý mất kết nối.
- Chạy thử thật bằng hai trình duyệt với hai tài khoản, cả khổ màn hình điện thoại.

## 9. Thứ tự làm

Mỗi chặng chạy thử được trước khi sang chặng sau.

1. Cờ hai người chung máy trên web.
2. Đăng nhập và chơi online ghép ngẫu nhiên.
3. Tính điểm và lịch sử ván đấu.
4. Hoàn thiện và đưa web lên mạng.
5. App Android (chỉ bắt đầu khi bạn xác nhận web đã ổn).

## 10. Để người làm tự quyết

Màu sắc và bố cục chi tiết, tên tin nhắn giữa web và server, thư viện test, nơi đặt web và server (hỏi lại trước khi đăng ký dịch vụ).

Cần bạn làm: tạo tài khoản Supabase trước chặng 2.
