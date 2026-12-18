# WeirdChess · Kỷ Băng Hà · Băng Lạnh V2

Bản xem thử đồ họa 360 × 582 ở 25 FPS (11,72 giây). Thời tiết **Băng Lạnh** nằm thấp trên nền ô: các mạch tinh thể lan dưới chân quân và hay lóe ánh sáng; lúc hết lượt, sương rút và lớp tinh thể tan từ mép vào giữa. Không có khối tường, không đẩy quân, không lưu hiệu ứng trên người quân. Cảnh báo sử dụng họa tiết viền ô đã duyệt trước đó; xung trên khung báo bắt đầu và không rung lưới.

**V2:** Khi có quân trên ô lạnh, hai mấu tinh thể và lớp sương mỏng bám nền ô ôm phần chân quân. Chúng không phủ thân, không khóa quân, không bám theo quân. Lúc Xe D4–F4, mấu băng căng rồi vỡ tại ô D4: chỉ thay đường cong hoạt ảnh trong cùng 12 mẫu đã có, không sửa luật, độ dài nước đi, đầu vào hay cách tính lượt. Sương ở D4 và mấu mới không xuất hiện tại F4. Đối chiếu V1 nằm trong `grip-proof.png`: ngoài chân quân trên ô lạnh và chính phần nội suy nước Xe tại D4–F4, hình bàn cờ giữ nguyên ở nguồn RGB.

## Thế thử và kiểm tra

- Đoạn mở lấy trực tiếp cảnh báo và kết quả từ bộ luật WeirdChess sẵn có, hạt giống 2. Báo ở nước 8/12/15 (còn 8/4/1 nước). Nước 16 kích hoạt Băng Lạnh trên F3/C3/D5, bắt đầu còn 10 nước chung. Ba đợt minh họa bằng mẫu thời điểm, không thêm lượt.
- Đoạn giải thích là thế thử khác có ba ô lạnh D4/F6/C2. Xe trắng ở D4 đi được F4 nhưng không tới G4. Xe đi D4–F4, D4 vẫn lạnh và không có trạng thái cá nhân trên Xe. Đen H8–H7 rồi Xe F4–F7 hợp lệ, đi xa 3 ô và chiếu.
- Đoạn hết hạn là một ảnh chụp thế thử cuối hiệu ứng tại nước 25, có ô lạnh còn 1 nước. Vua H7–H8 hợp lệ, đến nước 26 nền lạnh hết hạn, không còn ô lạnh. Hoạt ảnh tan là đồ họa sau kết quả đã xác nhận, không trì hoãn cập nhật bộ luật.

## Dựng lại

- Kiểm tra `fixture.ts` bằng esbuild/Node với checkout repo bên cạnh thư mục dự án, tên `weirdchess-minimalist` (hoặc chỉnh import nếu đặt khác). Bản kiểm tra dùng checkout `eada139044a190b90ead1a842968f3f87ed53ea6`; giữ `fixture.json` để dựng khi không có app.
- Ví dụ từ thư mục cha: `weirdchess-minimalist/node_modules/.bin/esbuild legacy-chill-v1-delivery/source/fixture.ts --bundle --platform=node --outfile=/tmp/legacychill-fixture.cjs`; chạy Node và ghi kết quả vào `fixture.json`.
- `python source/render.py` từ thư mục bản xem thử. Yêu cầu Pillow (có hỗ trợ phông TrueType). Bộ nền, quân, biểu tượng bắt nguồn từ đồ họa WeirdChess đã dùng trong mẫu cảnh báo. Giấy phép phông Noto Sans nằm trong `assets/fonts/LICENSE.txt`.
- Bộ dựng kiểm tra mọi mẫu hình sau khi giải mã GIF bằng các khung đã định lượng và xác nhận thời lượng; `verify.json` ghi checksum và dữ liệu luật. Chỉ là mẫu đồ họa, không sửa mã chơi hoặc đưa lên web.
