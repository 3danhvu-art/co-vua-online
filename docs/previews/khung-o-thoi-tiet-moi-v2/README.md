# WeirdChess · Khung ô cảnh báo thời tiết mới V2

Đã duyệt ngày 18/12/2026 (giờ Việt Nam). Đây là bản lưu đúng [GIF đã duyệt](../../media/WeirdChess-Khung-O-Canh-Bao-6-Ky-Nang-Thoi-Tiet-V2.gif), không tích hợp mã chạy hoặc triển khai lên web.

- Bản xem thử: 360 × 570, mẫu thời gian 40 ms (25 FPS), 24,24 giây. Các khung trùng được GIF gộp. SHA-256: `54454ca53cc2c70eee045da818b9c965d150ff5f576e8d7c770670c8ac61084c`.
- Ba mức thị giác: **Dự báo** (nét thưa ở mép ô), **Đang tới gần** (nét dày và sáng hơn), **Sắp kích hoạt** (viền rõ nhất). Không che quân, không biến ba mức thành ba lượt mới.
- Cảnh báo đúng các ô đã được công bố. Không báo trước điểm đáp ngẫu nhiên của Lỗ Sâu hay mục tiêu của Quân Bóng Tối. Không dùng cảnh báo để suy ra ô tác động nếu sự kiện thực tế có vị trí khác.
- Vết Rách: phân biệt vết đang mở với ô sắp nở. Giữ hai nhịp **2 → 1**; ô được bổ sung ở nhịp 1 không đặt lại đồng hồ.

Mẫu VFX dùng làm đối chiếu: [Lỗ Sâu V3](https://github.com/3danhvu-art/co-vua-online/commit/5464e154b34892d98942670c82cef6dc2fb24043), [Vết Rách V4](https://github.com/3danhvu-art/co-vua-online/commit/0c6dc216693a789cdb1df9e9685d18abc35010e5), [Quân Bóng Tối V1](https://github.com/3danhvu-art/co-vua-online/commit/507883d9b8eeef98bd05db1b0b93491132fe7e9e), [Mưa Axit V2](https://github.com/3danhvu-art/co-vua-online/commit/216687017858ebba2ef49b4dd24b2f67754d1a79), [Ăn Mòn V4](https://github.com/3danhvu-art/co-vua-online/commit/e0a5d61e7fe4573e0557fb8d2c6cdc3e2c0a014d), [Vắc-xin V2](https://github.com/3danhvu-art/co-vua-online/commit/996c75569a78304aee302ae5a1cf5908c6a37980). Nhánh này lưu bản GIF và ghi chú, không chứa bộ dựng riêng của GIF.
