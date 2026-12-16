# Quy tắc thiết kế avatar và ảnh nhân vật WeirdChess

Chốt ngày 16/12/2026. Áp dụng cho avatar và ảnh nhân vật của các bộ skin/sự kiện tiếp theo. Bộ Nhật Nguyệt là mẫu tham chiếu đầu tiên.

## Hai hướng chính, một bản dự phòng

| Vai trò | Thiết kế | Cách dùng |
| --- | --- | --- |
| Chính 1 | **Chibi pixel ít chi tiết** | Đầu và mắt lớn, má tròn, thân gọn. Tóc, trang phục và phụ kiện gộp thành mảng lớn; giữ một dấu hiệu nhận diện chính. |
| Chính 2 | **Pixel ít chi tiết (không chibi)** | Giữ tỷ lệ và biểu cảm của nhân vật gốc, đơn giản hoá khối, màu và phụ kiện. Không phóng đầu hoặc mắt như chibi. |
| Dự phòng và mẫu chuẩn | **Bản nhân vật pixel chi tiết** | Lưu riêng, không dùng mặc định làm avatar. Dùng làm chuẩn để phát triển cả hai hướng chính, và dự phòng khi cần ảnh lớn. |

Cả hai hướng chính đều được dùng làm avatar. Với ảnh nhân vật ngoài hồ sơ, vẫn áp dụng cùng hai hướng và dùng bản chi tiết làm chuẩn. Các bản chi tiết vừa và chibi chi tiết đã làm trước đó được lưu, nhưng không nằm trong hai hướng avatar chính.

## Quy trình cho nhân vật mới

1. Đọc bộ skin thật trước: đối chiếu cảnh nền, vật liệu, hiệu ứng, quân cờ và khung; dùng bảng màu và mô-típ của bộ đó, không cần ép độ chi tiết về đúng cỡ sprite của web.
2. Lưu bản chi tiết làm mẫu. Chốt dáng mặt, biểu cảm, màu chủ đạo và một hoặc hai chi tiết giúp nhận ra nhân vật, như trâm hoặc kiểu tóc.
3. Vẽ hai nhánh từ cùng bản mẫu. Bản chibi đổi tỷ lệ; bản pixel ít chi tiết giữ tỷ lệ gốc. Cả hai đơn giản hoá có chủ ý, không chỉ thu nhỏ hay làm mờ bản chi tiết.
4. Xuất ảnh và khung riêng. So ở 32, 48 và 64 px với khung bật và tắt; kiểm tra mắt, mặt và dấu hiệu nhận diện không bị cắt hoặc chìm. Giữ file gốc; không ghi đè khi làm biến thể.

## Mẫu đã chốt: Nhật Nguyệt

- **Nhật:** đá ngà và vàng hổ phách; trâm mặt trời có cánh vàng. Hai file chính: `chibi-gon-nhat.png` và `it-nhat.png`. Bản chuẩn: `nu-than-nhat.png`.
- **Nguyệt:** lam đêm và lam bạc; trâm trăng ôm tinh thể. Hai file chính: `chibi-gon-nguyet.png` và `it-nguyet.png`. Bản chuẩn: `nu-than-nguyet.png`.
- **Hai khung đã duyệt (VFX 2, ngày 16/12/2026):** Nhật và Nguyệt là hai lớp khung **vuông** độc lập, theo [skin Nhật Nguyệt trong game](../../web/public/art/skins/sun-moon-goddess). Nhật dùng phù điêu đền, cánh vàng, vệt lửa đi lên và huy hiệu tỏa tia. Nguyệt dùng dây bạc, trăng khuyết và các pha trăng, không dùng họa tiết máy móc.
- **Tệp để tích hợp khi được duyệt đưa lên web:** trong gói `bo-khung-nhat-nguyet-vfx2.zip`, dùng `assets/khung-nhat-dong.webp` và `assets/khung-nguyet-dong.webp` cho Full Motion; dùng `assets/khung-nhat.png` và `assets/khung-nguyet.png` cho chế độ tĩnh/giảm chuyển động. Mặc định Theo hệ thống tôn trọng cài đặt giảm chuyển động. Mỗi khung là lớp trong suốt 192 × 192, vòng lặp 5,76 giây; giữ ảnh đại diện đứng yên bên dưới và kiểm tra không che mặt. `khung-nhat-nguyet-vfx2.gif` chỉ là ảnh minh họa ghép, không dùng làm lớp khung.
- **Lưu trữ:** khung bát giác lam/vàng chung và cặp khung vuông VFX 1 là các bản thử cũ, không dùng mặc định. Giữ nguyên các mẫu Mã Hoàng Hôn, Ấn Nhật Nguyệt và hai phong cách avatar đã chốt.

Tài liệu này chốt hướng mỹ thuật; không thay đổi avatar đang chạy trên web.
