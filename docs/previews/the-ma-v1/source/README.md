# WeirdChess · Thẻ Ma V1

Demo offline dựng từ khung/quân WeirdChess thật (bàn 8×8); không thay luật, không triển khai lên game. Dùng Python 3.11+ và Pillow 10+:

    PYTHONDONTWRITEBYTECODE=1 python render.py ../rerender

GIF 360×682, lấy mẫu cố định 25 FPS. Bốn đoạn là hai ví dụ độc lập, mỗi ví dụ phát cùng lượt đánh ở góc Trắng và Đen. Tăng Cường là mẫu lá buff có art đã duyệt; Thêm Thẻ là minh họa cho nhóm cho phép, không đăng ký một lá mới. Không hiện bất kỳ loại bị cấm nào trong trình chọn.

- Phe dùng chọn dạng lá giả, thấy lớp đổi mặt và dấu GIẢ riêng. Hai luồng khí về chỉ báo năng lượng thật 0→1→2 trên thanh tay bài. 2/3 trong tình huống minh họa không rút bài.
- Đối thủ thấy đúng mặt lá ngụy trang bay từ phía người đánh, không thấy tay bài thật, thao tác chọn, dấu GIẢ, luồng khí hoặc năng lượng riêng. Không khẳng định log mạng hoặc thứ tự tốn lượt.
- Xung thoáng tại tâm chỉ là nhịp đánh bài. Không tạo vùng tăng cường, không tăng buff của quân, không rút/thêm bài. Không chọn đích hay đổi trạng thái bàn.
- Kiểm tra đối chiếu từng mẫu bằng cách thay năng lượng/tay bài riêng của chủ lá và yêu cầu khung đối thủ không đổi, đồng thời đối chiếu vùng bàn trước/sau hoạt ảnh. GIF tổng 384 mẫu × 40 ms; mã hóa có thể gộp mẫu giống.
