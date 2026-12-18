# WeirdChess — Thẻ Đôi V1

Mẫu GIF offline 360 px, 25 FPS, dùng khung thẻ, mặt lưng, quân và bàn gốc WeirdChess. Cắt đúng một lá Thẻ Đôi khỏi 3 lá trong tay Trắng khi đánh; tay Đen vẫn là bốn lá úp giống nhau. Không thay đổi nước đi, năng lượng hay bất kỳ ô nào; toàn bộ khung skin cũng giữ nguyên.

Nhịp đánh: lá rời tay hướng lên cụm hành động; hai dấu vé tách rồi chụm vào dấu `QUYỀN DÙNG THẺ · +1`. Dấu gọn hiển thị bên ngoài bàn, có icon hai lá và chữ `ĐANG CHỜ`, không dùng kiểu đồng hồ hay gắn vào quân. Bản thử chỉ xem trước Thanh Tẩy (miễn lượt, không kích hoạt) và Suy Giảm (tốn lượt, ví dụ đủ điều kiện), **không đánh Suy Giảm**, không tự thêm lá vào tay, không khẳng định có giữ lượt để đánh lá thứ hai và không quyết định luật cộng dồn, thời điểm mất hiệu lực hay xử lý chồng quyền.

**Dựng:** Python 3 + Pillow, chạy `python render.py /đường/dẫn/output` trong thư mục này. Không cần server hay repo cài dependency. Font Noto Sans kèm giấy phép; assets bàn/quân/thẻ được sao chép từ project WeirdChess. `fixture.json` mô tả trình chiếu, không phải ván runtime. `verify.json` kiểm đối chiếu mọi mẫu GIF và khung/bàn trong cả clip; 32/16 px PNG và thẻ gốc kèm riêng.
