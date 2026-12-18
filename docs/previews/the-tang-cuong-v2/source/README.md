# WeirdChess · Thẻ Tăng Cường V2

Bản mẫu VFX/UI ngoại tuyến, dùng khung, lưới, quân mặc định WeirdChess, khung thẻ Buff nguyên bản và sprite Bóng Tối đã duyệt. Bộ icon mới 32/16 px có hai nấc hướng lên và dấu cộng. GIF 360×633, lấy mẫu nguyên 25 FPS. Dựng với Python 3 và Pillow:

```sh
python source/render.py
```

Kiểm thế cờ/nước đi thường (tùy chọn; cần cài chess.js, hoặc đặt `CHESS_JS` tới gói trong checkout):

```sh
node source/check-fixture.cjs
```

- Thẻ miễn lượt: lá rời tay, đáp tại tâm E5 rồi hai lớp viền lan ra đúng 3×3 (D4 tới F6). Không phủ màu đục hoặc chiếm các ô khác. Vùng duy trì là viền đồng hai lớp, góc vát bậc và chốt nhỏ chạy sáng. Ở trong có họa tiết khắc chìm: dấu hai nấc ở tâm, rãnh nối chéo và theo trục, vẽ phía dưới quân. Họa tiết không tô kín mặt ô và không phải hiệu ứng +1.
- D5 Xe Trắng nhận buff mới 2→3 lượt; G4 Mã Trắng ngoài vùng nhận 2→2. Sau đó F6 Tượng Đen nhận buff mới 2→3 với cùng vệt vòng thân và nhãn +1. Ô trống, Tốt E4 và Bóng Tối E6 không nhận buff trong mẫu, do đó không có xung +1. Bóng Tối không tham gia các nước theo cờ thường.
- Một số lượt 7×8 px ở góc dưới phải vùng, theo chuẩn Thẻ Mù V2. Khi đang mở vùng hoặc có xung +1, số chỉ ở bảng dưới. Giữ cùng giá trị khi qua phe không đánh thẻ. Khi 4→0, viền và bộ đếm vùng biến mất; trạng thái buff đang có trên quân giữ nguyên.
- Đây là thế trình chiếu cho hai lần nhận buff mới, dùng +1 vào thời lượng để đọc rõ. Không chốt cộng vào buff có sẵn, danh sách buff, cộng chồng, luật biên, hay phép tăng khác. Không chỉnh mã trong game.

Renderer xác minh 305 mẫu GIF giải mã đúng, màu và khung hình giữ nguyên sau xuất; viền vùng và xung lan không vẽ ngoài 9 ô. Hai lần nhận +1 trong vùng, một ca ngoài vùng và nhịp giảm bộ đếm có trong `fixture.json`. `proof.png` là bảng tám mốc hình, `verify.json` ghi thời lượng và SHA-256. Giấy phép phông kèm dưới `assets/fonts/`.

## So V1 → V2

Giữ nguyên xung lan lúc phát động, lá rời tay, hiệu ứng +1 trên thân, nhịp lượt và biểu tượng. Vẽ lại đường viền chọn/duy trì/tắt vùng và thêm rãnh bên trong. Bảng màu 256 của V1 nằm ở `assets/v1-quant.pal`.

```sh
python source/verify-revision.py /path/to/enhance-card-v1-delivery
```

Đối chiếu đủ 305 mẫu giải mã, mọi pixel ngoài vùng 120×120 trùng V1; 27 mẫu trùng hoàn toàn. Các hàm tạo hiệu ứng +1, đếm lượt, điều khiển phía dưới bàn, đường bay, xung lan và logic trình chiếu giữ nguyên. Ba PNG lá bài/icon và fixture trùng byte. `zone-comparison.png` đối chiếu viền cũ/mới khi chọn, duy trì và tắt dần.
