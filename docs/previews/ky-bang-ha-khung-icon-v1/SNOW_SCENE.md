# WeirdChess · Kỷ Băng Hà · Mưa Tuyết V3

Mẫu VFX và UI ngoại tuyến, 360 × 582, 25 FPS. Không phải bản chơi thử của engine. Các cảnh nhảy qua những nước không cần minh họa; giao diện trong GIF không ra quyết định, không đặt thêm mốc lượt.

- Dự báo: ba ô 1×1 B3/D4/F6, không chồng. Viền bạc xám/tím sát cạnh ô dùng các dấu gió và nét bồi tuyết ở mép để phân biệt rõ với các nhánh tinh thể xanh của Băng Lạnh. Mốc 8/4/1 chỉ là ví dụ theo ba mức cảnh báo.
- Kích hoạt: chụp mây xám xanh viền bạc che đầu mưa tuyết. Các hạt trắng lớn nhỏ rơi xéo vào vùng; tuyết bột tản thấp và vun mềm ở chân quân, không tạo mấu băng. Hạt, nền tuyết và đụn tuyết được cắt trong đúng ô; vùng hiển thị mây cao hơn ô tối đa 3 px và không tạo tác động ở ô khác. Ba ô duy trì 10 lượt chung. Xe D4 nhận từng mức Thiếu Nhiệt theo lượt phe; khi đạt 5, xóa Thiếu Nhiệt, tạo **ô Tường Băng trên D4** và khóa di chuyển đúng một lượt của phe quân đó; đặt Cấp Tốc 1, chỉ một lần. Đây là ô Tường Băng với VFX bản địa đặt cố định ở ô, không phải vỏ băng đi theo quân; không minh họa thời lượng 8 lượt chung của kỹ năng Tường Băng riêng.
- Sau đó cắt sang thời điểm tuyết đã hết: Cấp Tốc 1 tồn tại, vết nứt rất nhẹ trên quân. Thẻ Hạ Nhiệt (nhánh áp lạnh thật) minh họa 1→2; thẻ không tự mở từ 0 hoặc gây chết ở 2. Một lần nhiễm lạnh mới **khác** sau thẻ mới lên 3 và gây cái chết lạnh giá. Mảnh vỡ dựng từ các phần sprite gốc, không làm tăng kích thước ô hay làm quân khác bị trúng. Hạn chế tối đa một lần cộng mỗi lượt chung là đặc tả, không để nhiều nhánh cùng lúc cộng trong mẫu.
- Khi quân ra khỏi tuyết, Thiếu Nhiệt giảm 1 theo lượt phe (không minh họa một đường đi riêng ở GIF này); Cấp Tốc không tự giảm. Vua miễn Đóng Băng và tử trận. Việc điều phối thời tiết cũ chọn hai trong ba kỹ năng không nằm trong GIF này.

## Tái dựng

`python source/render.py` từ thư mục chứa `source`, cần Pillow và phông đi kèm. `stock.py` giữ các hàm vẽ tài sản bàn cờ, tinh thể nền và định lượng GIF từ mẫu Băng Lạnh V2; dữ liệu mẫu cũ không phải luật chạy cho Mưa Tuyết. `snow_v2.py` chứa thiết kế mây, tuyết và viền mới. `assets/fonts/LICENSE.txt` có giấy phép Noto Sans. Bộ dựng kiểm tra GIF giải mã khớp các khung đã định lượng và ghi `verify.json`. Không có thay đổi repo/gameplay.

### Tường Băng bản địa ở ngưỡng Thiếu Nhiệt 5

Bản V3 chỉ thay 34 mẫu hiển thị 186–219 (đoạn chuyển hóa). Vùng tuyết, viền dự báo, Hạ Nhiệt và mảnh vỡ lúc mất quân giữ nguyên: cả 331 mẫu giải mã ngoài đoạn đó trùng từng pixel với V2. Tường Băng dùng lớp back/front tạo từ `pixelfx/fx/weird/ice-block.js`, với đúng sprite Xe trắng và mặt nạ mọc/tan từ bộ Tường Băng đã duyệt. `raw/wall-d4.rgba` lưu 39 mẫu nguồn, mỗi mẫu hai lớp RGBA 40×40. Có thể dựng lại các mẫu bằng cách tạo `raw/wr.sprite` từ RGBA thẳng của `assets/pieces/wr.png` (Pillow `Image.open(...).convert("RGBA").tobytes()`), rồi chạy `node bake-wall.mjs` từ thư mục nguồn. Bộ dựng GIF khóa bảng màu V2; `verify.json` báo đối chiếu ngoài đoạn chuyển hóa nếu V2 còn nằm trong thư mục anh em. Đây là mẫu ngoại tuyến, không hàm ý đã có tile mới trong engine.
