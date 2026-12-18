# WeirdChess: chuẩn bộ đếm lượt trên quân V4

**Phạm vi:** UI của bàn Weird Local và Weird Bot. Không đổi backend, trạng thái, tick, luật hoặc VFX trang trí. Chuẩn này lấy cách đọc từ bản [Thẻ Mù V2](https://github.com/3danhvu-art/co-vua-online/blob/ee1b1a70e0c9b3dce242907bee0e5117a87aef7e/docs/previews/the-mu-v2/README.md), không bật lá Mù hoặc phần luật mới.

| Trạng thái trên quân | Góc dưới phải | Bảng kiểm tra |
| --- | --- | --- |
| Không có hiệu ứng | Không vẽ | Không có mục của quân đó |
| Một đếm lượt | Số lượt nhỏ, không icon | Khung cạnh quân: icon nhỏ + nhãn và số lượt |
| Chỉ có Cháy | Số tầng nhỏ, không icon | Khung cạnh quân: số tầng Cháy, không phải lượt |
| Nhiều hiệu ứng | Một dấu nhóm 4 điểm + số **hiệu ứng**, không phải lượt | Khung cạnh quân: tất cả loại, số và đơn vị riêng |

- Chỉ một dấu trong suốt ở góc dưới phải vật lý của ô cờ, cả hai góc nhìn; không nền, khung hay viền quanh số. Bóng nhẹ chỉ bám nét số và dấu nhóm để đọc trên ô sáng/tối; không xếp icon trên đầu quân. Khi kéo, quân trượt hoặc VFX một lần có thể che số, tạm đóng khung và ẩn dấu đang bị chiếm chỗ. Khi xong, dấu trở về đúng ô hiện tại, không có bảng dưới bàn.
- Rê đúng dấu, chạm dấu trên cảm ứng hoặc dùng bàn phím đưa focus vào ô mở một khung cạnh đúng quân. Khung liệt kê mọi hiệu ứng, không nhận click và không nuốt nước đi/kéo. Tự lật trái/phải theo chỗ trống, chống tràn lên/xuống. Rời dấu bằng chuột, bấm ngoài, Escape, rời focus, mở dialog/nhắm bài hoặc bắt đầu di chuyển thì đóng. Nhãn truy cập đầy đủ vẫn ở ô cờ, kể cả khi viewport quá ngắn để mở nguyên khung.
- Chỉ chiếu lại các bộ đếm hiện có: chờ Khiên/Zombie/Trợ Quân, Choáng/Suy yếu/Băng Lạnh, buff tầm/Fear, dấu và mục tiêu Phục Sinh. Buff vẫn là +1 tầm, với **thời lượng riêng**. Tầng Cháy có số riêng, không trộn với lượt; VFX lửa gốc vẫn nguyên vẹn. Cảnh báo, Tường Băng, ô thời tiết và bộ đếm cả phe/cả bàn không tính vào dấu nhóm.
- Trợ Quân chưa lộ của đối thủ không hiện số chờ kể cả khi đang xem ô; quân bị ẩn không cấp dữ liệu cho bảng. Hết hiệu lực không để số 0. Giảm chuyển động giữ dấu tĩnh thay vì tạo nhịp đợi giả.
- Ca dồn chỉ báo 360 px cho thấy đủ các loại đang có với nhiều quân. Trên Mã mẫu có chín trạng thái đồng thời, gồm cả thời lượng, dấu/mục tiêu Phục Sinh và stack Cháy. Đây là fixture thử bố cục, không khẳng định tổ hợp đó đi ra từ một ván hợp lệ. Ba dạng chờ dùng cùng trường `wait`, nên Khiên, Zombie và Trợ Quân được thử trên các quân khác nhau. Kiểm tra thêm cảnh thật Hạ Nhiệt và quân trượt, cùng ảnh Picasso Ngày/Đêm.

Kiểm tra tại chỗ:

```sh
npm ci
npm run test -w web -- src/weird/pieceCounterData.test.tsx src/weird/hiddenLeaks.test.tsx
npm run test:e2e -w web -- piece-counters.spec.ts
```

Chưa merge hoặc triển khai.
