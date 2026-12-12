# Horrorfic Chess · Tử Địa

Tài nguyên đã duyệt cho bàn Ấn đá cổ.

- `board.png` là nền 8 × 8 ở kích thước gốc 320 × 320. Màu gốc của ô sáng là `#525161` và ô tối là `#08121F`.
- `pieces/` gồm 12 quân chuẩn và hai biến thể Tốt zombie (`wz.png`, `bz.png`). Trong bố cục mẫu, Tốt a–d mang hình sọ và Tốt e–h mang hình zombie.
- `props/` chứa các sprite riêng. `placements.json` ghi vị trí, hướng lật và điểm gắn VFX theo pixel, tính từ góc trên bên trái ô a8. `props-layer.png` là bản ghép tĩnh, đặt trên nền và dưới quân.

Skin Huyền thoại đang mở để chơi thử trong shop.

Khung Ấn Mộ dùng ảnh 360 × 360, chừa tâm bàn 320 × 320. Các atlas trong `fx/` giữ nguyên pixel gốc. Ánh nền thắng dùng theo màu phe, xanh cho Đen và đỏ cho Trắng. Phong cấp dùng hai dải trong suốt 40 × 40 cho mỗi phe, phát sau chuyển động di quân.
