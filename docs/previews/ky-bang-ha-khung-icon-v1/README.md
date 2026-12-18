# WeirdChess · Kỷ Băng Hà · Khung cảnh báo và icon Mưa Tuyết V1

Bản xem thử 360 × 582, 25 FPS, 9,80 giây. Hai PNG trong suốt: icon Mưa Tuyết chính **32 × 32** và bản dùng trên quân/UI **16 × 16** (vẽ riêng từng cỡ, không thu nhỏ hình). Dáng mây bè ngang và ba hạt tuyết phân biệt với biểu tượng tinh thể Băng Lạnh và khối Tường Băng. GIF đặt cùng hai biểu tượng sẵn có để so ở kích cỡ thực, kèm ví dụ icon nhỏ trên ô D4. Các mẫu nhỏ của hai biểu tượng cũ trong bảng chỉ là bản thu nhỏ phục vụ đối chiếu, không thay tài sản trò chơi.

## Hành vi khung

- Đường băng mỏng nằm trong rãnh khung hiện có, có vân sương ở bốn góc và nhãn Kỷ Băng Hà nhỏ ở chính giữa mép trên. Không phủ quân, lưới, tọa độ hoặc UI nút bấm. Cảnh báo sáng dần qua các ảnh chụp ở 8/4/1 lượt, không tự thêm lượt.
- Khi một kỹ năng phát động, các chớp ngắn trên **khung** canh theo hàng/cột của các ô sự kiện thực tế. Chúng tắt khoảng 0,68 giây sau lúc bắt đầu phần minh họa, khi VFX trên ô đã hiện rõ. Không vẽ vệt bay che lưới. Tín hiệu ô dự báo và hiệu ứng đang áp dụng vẫn là hai lớp riêng.
- Ví dụ Mưa Tuyết (B3/D4/F6) giữ nguyên lấy mẫu cục bộ của V3; ví dụ Băng Lạnh cũ (F3/C3/D5) độc lập sử dụng thế thử mở đầu gốc. Không gộp hai đoạn thành một đợt giả hoặc thêm sự kiện bắt đầu đợt thứ hai.
- Bộ dựng xác nhận mọi điểm ảnh trong lưới 8×8 giữ nguyên khi chồng lớp khung; lớp này trống sau mẫu thứ 17 kể từ lúc hiện kỹ năng. Không sửa mã luật, không merge hay phát hành.

## Tái dựng

`python source/render.py` ở thư mục chứa `source` (Pillow, Noto Sans đi kèm). `icons.py` vẽ hai PNG, `ice_frame.py` vẽ tín hiệu trên vành. `snow_scene.py`, `stock.py` và các mô-đun đi kèm giữ nguyên mẫu Mưa Tuyết V3 / Băng Lạnh V2 để đối chiếu. Sau khi dựng, `verify.json` ghi checksum, thời lượng, cỡ icon và tọa độ xảy ra hiệu ứng. Giấy phép phông ở `assets/fonts/LICENSE.txt`.
