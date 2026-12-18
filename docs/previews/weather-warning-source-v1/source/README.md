# WeirdChess · Nguồn phục dựng khung cảnh báo thời tiết mới

Gói nguồn độc lập này dùng GIF V2 đã duyệt làm mẫu thị giác, không phải bộ dựng ban đầu. GIF đã duyệt được giữ nguyên, SHA-256 `54454ca53cc2c70eee045da818b9c965d150ff5f576e8d7c770670c8ac61084c`. Tệp `doi-chieu-v2.png` so sánh ba mức của bản gốc với ba mức dựng lại. Các nét của bản dựng lại bám mép pixel 40×40; không bảo đảm trùng từng pixel với V2.

- Sáu kiểu: cổng tím có bốn điểm sáng; vết rách xanh tím răng cưa; dấu vuốt bóng tối; giọt axit vàng lục; vệt ăn mòn lục đậm; khung vắc-xin xanh ngọc ngắt quãng. Ba mức hình ảnh không phải ba lượt mới, không thêm thời gian chờ.
- Ô sắp nở của Vết Rách: vết nứt mảnh và dấu !; hiển thị 2 rồi 1 theo trạng thái công bố. Chỉ vẽ ô chờ nở đã công bố, không sửa khe đang mở. Thêm ô ở nhịp 1 không tạo lại đồng hồ hoặc mới đếm từ 2.
- Không báo trước ô đáp Lỗ Sâu, mục tiêu Bóng Tối, vị trí ngẫu nhiên hoặc ô chưa được công bố. Không dùng lớp cảnh báo để suy ra hiệu lực hoặc vị trí tác động.
- Giữ vùng giữa ô trong suốt với cảnh báo thường; không phủ quân. Các lớp dưới đây không xử lý thao tác, nên khi gắn vào bàn cờ, canvas chỉ làm lớp vẽ (ví dụ `pointer-events:none`); UI chữ/đếm lượt dùng nguồn riêng.
- Không sửa engine, không thay asset live, chưa tích hợp hoặc đưa lên web.

## API / tích hợp về sau

```js
import { publicWeatherWarningTiles } from './weather-warnings.mjs';
const tiles = publicWeatherWarningTiles([
  { skill: 'wormhole', stage: 2, squares: ['c4','f6'] },
  { skill: 'rift', mode: 'rift-growth', beatsRemaining: 1, squares: ['f4','g4','g5'] },
], { frame: 14, orientation: 'white', reducedMotion: false });
// {square, row, col, edge, detail} cho từng ô; edge/detail là RGBA 40×40.
```

- `squares` là các ô dự báo **đã công bố** do bộ chiếu trạng thái cung cấp. Riêng nhịp nở, chỉ gửi các ô thêm vào, không gửi các ô khe đã mở và không dự đoán phần nở sau.
- `stage` là mức cảnh báo hiện hành do nguồn trạng thái truyền vào. `frame` chỉ điều khiển nhịp sáng; không chứa logic số lượt. `reducedMotion:true` vẫn giữ dấu, không hoạt ảnh.
- Đặt hai lớp đúng chung một ô; có thể vẽ đường biên trước rồi dấu chi tiết, dưới sprite quân. Lưới 40×40 được phóng nearest-neighbor. Gốc `row=0,col=0` là góc trên trái; hướng đen xoay cả hai trục.
- Đoạn mã độc lập không tự báo hiệu, không đọc board hay RNG, không tự sinh danh sách đích. Loại kỹ năng hoặc mức không hợp lệ cho ra lớp trống.

## Dựng và kiểm

Chạy từ thư mục này: `node --test weather-warnings.test.mjs`, rồi `python render.py ../` (Node + Pillow). `render-samples.mjs` xuất mỗi hai lớp RGBA độc lập; không cần GIF cũ để dựng. `compare.py <GIF V2 cũ> <GIF mới> <ảnh PNG>` chỉ dùng để so hình. Vết Rách đang mở trong mẫu lấy nguyên hình dựng từ Vết Rách V4 đã duyệt; không dùng một lớp cảnh báo làm khe hoạt động. Sprite bàn/quân WeirdChess dùng lại từ kho đã lưu; giấy phép font đi kèm.

`verify.json` ghi SHA và kiểm phạm vi 410 mẫu: không tác động pixel ngoài ô đã công bố, 25 FPS, 16,4 giây. Đây là cảnh ghép để duyệt, không mô phỏng thêm nước đi.
