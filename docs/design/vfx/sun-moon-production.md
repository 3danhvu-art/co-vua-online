# Nguyệt Nhật · VFX đưa vào game

Skin: sun-moon-goddess. PNG đã duyệt được đưa nguyên byte vào web/public/art/skins/sun-moon-goddess/fx/approved/. Không gồm GIF xem thử, mã dựng, ZIP nguồn hay Tượng phong cấp V1. Tệp approved-vfx.json ghi thông số và SHA-256 của từng PNG. ZIP nguồn đi quân/bắt quân/idle lưu riêng trên nhánh bàn giao.

| Sự kiện | Tài sản | Chu kỳ |
| --- | --- | --- |
| Đi quân không bắt | 36 strip × 840×40. Ba lớp: vệt tại ô xuất phát, lớp dưới quân khi di chuyển, lớp dưới quân ở ô đáp. | 21 khung × 40 ms, 0,84 s, một lần |
| Bắt quân | 24 strip × 1120×40. Hai lớp dưới/trên tại ô đáp, theo màu và loại quân bắt. | 28 khung × 40 ms, 1,12 s, một lần |
| Idle V4 | 12 atlas × 800×240. 20 cột × 6 hàng, hai Hậu V4 và mười quân không phải Hậu giữ nguyên từ V3. | 120 khung × 40 ms, vòng 4,80 s |
| Phong cấp | 24 atlas × 280×160. 7 cột × 4 hàng. Ba lớp dưới/thân/trên, đủ Hậu/Xe/Tượng/Mã ở cả hai phe. | 28 khung × 40 ms, 1,12 s, một lần |

Phong cấp chỉ bắt đầu sau khi Tốt đáp vào ô cuối. Lớp thân đúng PNG Tốt ở đầu chuỗi và đúng PNG quân được chọn ở cuối chuỗi. Tượng sử dụng bản V2 bỏ khối vuông, nhận diện đầu trượng sớm. Hậu sử dụng V1 đã duyệt (promote-wp-to-wq-* và promote-bp-to-bq-* được chuẩn hóa tên triển khai thành promote-wq-* / promote-bq-*; nội dung PNG và SHA-256 không đổi). Xe/Mã giữ nguyên bản đã duyệt từ gói Tượng V2.

Dùng màu quân thực tế cho phe Nhật/Nguyệt, không lấy theo ô, góc nhìn hay nền Ngày/Đêm. Khi giảm/tắt chuyển động, dùng PNG tĩnh. Không được giữ lại trạng thái game để chờ hiệu ứng. Các manifest cũ tại fx/ không bị sửa.

Đã kiểm tra CRC của năm ZIP nguồn, SHA-256 của 96 PNG, kích thước tất cả atlas/strip và ảnh đầu/cuối của cả tám mẫu phong cấp.
