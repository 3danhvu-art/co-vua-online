# WeirdChess: nối 11 VFX thẻ đã duyệt vào web

Mốc thiết kế: [kho bản duyệt](card-vfx-approved/README.md). Dùng hiệu ứng sao chổi bước pixel từ PR #80 làm lớp tay bài, không lấy toàn bộ PR đó và không sửa shared/server, số lượt, luật chọn ô hay danh tính quân.

## Nhịp đánh lá

- Rút/lật 3D, nhấc lá, ngắm và dây chấm, trả về khi thả sai, trượt khe sau giao dịch giữ cơ chế có sẵn. Khi kéo lá nhiều đích, đích thứ nhất là chọn, không phải phát hiệu ứng trúng.
- Kết quả từ engine quyết định phóng hay không. Khi lá hợp lệ nhưng không có đích được phép hiện, chỉ có dấu chi ở tay, không có tín hiệu trúng giả. Một sao chổi khoảng 190 ms, sau đó hiệu ứng của từng thẻ thay cho một ping lặp.
- Chơi chung máy giữ màn che chuyền lượt; ghi ván trước khi chờ phần hình thoát của lá. Chỉ người đang chơi thấy đường phóng của tay mình; đối phương không nhận màu mặt lá hoặc dữ liệu ẩn từ bộ sinh hình. Đã đánh và kéo/thả sai là hai nhánh khác.
- Hoạt ảnh thử cho quân Trợ Quân chưa bổ sung tín hiệu mạng “đang chọn ô” hay màn che trên máy đối phương. Chủ thấy dấu chân, số chờ và bóng theo trạng thái thật; đối thủ không nhận các dấu riêng của chủ. Đây không phải triển khai multiplayer Weird.
- Sương Mù V5 áp dụng màu sương và mép mềm, sương rút về phe phát, quân mình dưới sương vẫn đọc được. Độ dày lấy từ bộ đếm công khai đã có; không thêm vị trí bóng tự suy ra từ bản đồ thật. Luật hiện hành vẫn là 6 nước gồm lượt đánh. Chưa mở dần bóng/sprite quân địch theo từng hàng khi game vẫn ẩn chúng; chỉ hình sương đổi độ dày. Nhịp 5 lượt phe đánh và các mốc cấp quyền nhìn trong GIF thuộc lần chỉnh luật riêng. Tắt/giảm chuyển động giữ sương tĩnh và dữ liệu góc nhìn.
- Các hiệu ứng thời tiết làm theo vật liệu và số ô thật đổi; không cho ô cũ trượt ngang lên quân. Tia quét, dấu chờ, vòng aura, và đích phục sinh đều chỉ là lớp nhìn. Hào quang gắn định danh, không đổi pha chỉ vì quân dời sang ô khác.

## Kiểm tra

Chạy kiểm tra đơn vị web/shared/server, build web, và spec Chromium `approved-card-vfx.spec.ts` cạnh các spec giữ/thả/điều khiển Weird. Kiểm thử xác định hiệu ứng phải qua nước thực, không chỉ khung minh họa; tài nguyên trong kho duyệt vẫn có thể dựng riêng.
