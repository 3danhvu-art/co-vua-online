# WeirdChess · Thẻ Đánh Cắp V2

Mẫu duyệt VFX/UI khổ 360 px, 25 FPS. Giữ nền, quân, bộ khung thẻ Đặc Biệt, dấu miễn lượt và mặt sau dùng chung của WeirdChess. Icon 32 px và 16 px dùng hình một lá được kéo xuống, không dùng màu để phân biệt loại lá úp.

- **Bên đánh lá:** Lá Đánh Cắp rời tay và hiện công khai trước. Giao diện chọn riêng có bốn lá úp giống nhau, chỉ là lựa chọn ẩn, không phải vị trí thật trong tay Đen. Nhấc đúng một lựa chọn; không hiện mặt trước hay đặc điểm riêng.
- **Khi chuyển:** Một lá úp vô danh rời khe trung lập cạnh tay Đen. Trong V2, đường kéo uốn cong liên tục: lá nghiêng và co nhẹ bề ngang khi lướt sát rìa, theo đuôi là dải sáng xanh thuôn dần. Lá nới về kích thước thật và giảm tốc khi tới tay. Hiệu ứng lướt sát rìa ngoài bàn, không nhắm vào bất kỳ ô nào và không thay đổi hình trên bàn. Lá Úp vào tay Trắng rồi mới lật ở góc nhìn riêng. Hai bên không cùng thấy mặt ở bất kỳ khung nào.
- **Phần công khai:** Không hiện lựa chọn riêng. Tay của mỗi bên chỉ là hình minh họa úp và số lá, không tiết lộ nhãn hoặc vị trí thật. Có thể thấy lá công khai Đánh Cắp; lá lấy được luôn úp. Phần này chỉ tái dựng thông tin công khai, không vẽ tay riêng của người đang phòng thủ.
- **Số lá:** Tay Trắng 3 → 2 khi đánh thẻ → 3 khi nhận, tay Đen 4 → 3 khi có chuyển đã chấp nhận. Minh họa chưa đánh lá vừa lấy, lượt cờ vẫn là Trắng. Không chốt điều kiện tay đầy/rỗng, hàng chờ, trùng lá, rút thất bại hoặc có thể đánh ngay lá lấy được hay không.

## Dựng lại và kiểm thử

Từ thư mục này chạy `python render.py <thư mục kết quả>` với Pillow và Noto Sans đi kèm. Không cần kết nối mạng hay dữ liệu ván thật. GIF nhận 344 mẫu 40 ms của hai góc xem. Thử đổi lá bí mật sang ba lá khác, cả loại hoặc mặt khác: so pixel mọi mẫu công khai và mọi mẫu của bên nhận trước lật. Chỉ ảnh tay riêng sau thời điểm lật được đổi. Ngoài ra kiểm tra khung bàn không đổi pixel, một lá vào/ra và độ chính xác giải mã GIF. Đây không phải kiểm tra quyền truy cập/ẩn dữ liệu của server; mẫu chưa thêm luật hay dữ liệu nhạy cảm vào game.

## Đối chiếu V1 và V2

Chạy `python verify-revision.py <đường dẫn GIF V1>`. Chỉ 30 mẫu của đoạn chuyển ở mỗi góc nhìn được sửa; việc chọn, đường bay của lá Đánh Cắp đã đánh, nhịp số lá, mặt úp/mặt lật sau khi nhận và mọi mẫu khác giữ nguyên khi giải mã. `assets/v1-review.pal` dùng bảng màu của bản cũ để thay mỗi đoạn mà không đổi màu của phần còn lại.
