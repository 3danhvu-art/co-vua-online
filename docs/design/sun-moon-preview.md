# Nhật Nguyệt Thần Điện: bản xem thử

Đường dẫn: `/events/sun-moon-launch`. Ảnh và bộ quân từ skin Nhật Nguyệt hiện có của WeirdChess.

- 40 thế cờ, hai tuyến, mỗi tuyến 20 câu (4 nhóm, mỗi nhóm 5). Nhật: chiếu hết; Nguyệt: thoát đòn hoặc phản công. Nguồn và điểm độ khó gốc ghi trong dữ liệu, không phải Elo xếp hạng của người chơi. Bộ câu đố Lichess: <https://database.lichess.org/#puzzles> (CC0).
- Đồng hồ 14 ngày để kiểm tra 7 mốc đăng nhập. Chỉ một mốc mỗi ngày mô phỏng; bỏ một ngày không đặt lại tiến độ và không cấp mốc đã bỏ.
- Đổi 150 Ấn lấy 1 Sao cùng tuyến; 250 Wpoint mô phỏng lấy 1 Sao tự chọn (tổng 10 Sao chung); 1 Sao miễn phí chung, ngoài hạn mức 10.
- Hai banner và hai bộ đếm riêng: Nhật chỉ ra bộ Ngày, Nguyệt chỉ ra bộ Đêm. Tỷ lệ cơ bản 1%; từ lượt 60 nếu chưa trúng, cộng 1 điểm phần trăm mỗi lượt từ nhánh Wpoint (quy tắc tạm của bản thử), lượt 70 bảo đảm. Trùng trả 30 Ấn cùng tuyến. Giá trị 100 Wpoint một lượt là số mô phỏng, không phải cấu hình phát hành. Hòm không mở trong bản thử vì chưa chốt pool.
- Tab kết quả đối kháng **mô phỏng**, không tạo trận thật, không tính rank. Bản thử cho chọn loại Ấn; ánh xạ chế độ thật chưa chốt.
- Không lưu ví mô phỏng, không ghi tài khoản, không kết nối thanh toán, không gọi hệ thống thưởng thật. Không thay đổi migration. Tiến độ thử đặt lại khi tải lại/rời trang.

## Ngoài phạm vi phát hành thử

Chưa có lịch thật, Wpoint/skin/hòm thật, giá/giới hạn từng sản phẩm shop, kết quả trận được máy chủ xác minh hoặc thanh toán. Một phiên bản quốc tế chung; tại Việt Nam không có giao dịch tiền thật; ở nơi khác thanh toán mặc định tắt trước khi rà soát từng thị trường. Khi triển khai thật, tách nguồn mua/kiếm và kiểm tra cả lúc mua lẫn lúc tiêu. Không bật phần thưởng thật hoặc dịch vụ công khai chưa đủ điều kiện chỉ vì mã xem thử đã sẵn sàng.

## Trang QA tách biệt

`/qa/nhat-nguyet/` chạy 8 kịch bản từ `web/src/events/sunMoonPreview.test.ts`, qua cùng reducer và bố cục. Không có liên kết từ game, không index; ai có URL vẫn có thể xem vì dữ liệu mẫu vốn công khai trong Git. Trang là một entry HTML riêng, không tải khung đăng nhập hay truy cập tài khoản. Cloudflare áp CSP cấm request kết nối, form và nhúng iframe ở riêng đường dẫn QA. Không có giá tiền thật, API mua, vật phẩm thật hay lưu tiến độ. Trang sự kiện thường tiếp tục khởi tạo từ ví trống.

Mẫu 14 ngày cho 61 Sao Nhật trước tái chế; mẫu lượt 70 cấp sẵn Sao để thử điều kiện bảo đảm. Đó không phải hai cách diễn giải của cùng một quỹ Sao. Trang QA không kiểm thử trạng thái tiêu nốt 24 giờ; kiểm thử SQL riêng kiểm chứng trạng thái đó trên schema thưởng hiện có.
