# WeirdChess · Quân Bóng Tối sinh từ Vết Rách · V1

Mẫu VFX 360 × 614, 25 FPS, dựng ngoại tuyến trên bàn/quân cờ thật; không sửa luật, không cho phép gameplay mới. Hai cảnh độc lập, không phải liên tiếp trong cùng một ván.

- **Định kỳ:** Đen H7–H6 ở nước chung 20; D4 trống phát sương và hiện Quân Bóng Tối giống bản V1 đã duyệt, không có đường dẫn từ Vết Rách.
- **Từ Vết Rách:** Vết Rách 1×1 đã hoạt động tại F5 trước nước 14, không tự sinh quân khi chỉ đang mở. Tốt Đen F6–F5 bị khe nuốt. Sau khi Tốt tan hết, một xung tím lướt từ F5 đến ô trống D4 ở hàng giữa. Giữ nguyên sprite trung lập và hoạt ảnh tụ sương tại đích: đó là Quân Bóng Tối mới, không phải quân đã mất được hồi sinh. Xung chỉ đi tới D4 đã có từ kịch bản. UI ẩn tọa độ đích trong toàn bộ cảnh trước khi xung rời khe; bản định kỳ là cảnh độc lập.
- **Không thêm nước:** Mất quân và sinh Bóng là dữ kiện cùng nước chung 14. Các nước thường tiếp theo đưa chờ 4→3→2→1→0. Ở nước 18, Bóng D4×E5 sau đúng 4 nước chờ, số nước chung vẫn là 18. Cú đánh để nhận biết Bóng hết chờ; không kiểm thử khả năng đi bằng engine.
- **Vết Rách giữ nguyên luật hình trong mẫu:** Dùng nguyên hàm vẽ 1×1 và thu khe ở V4. Vết Rách đã gần hết hạn trong thế dựng, hết ở nước 15, trước khi mốc báo nở giả định ở nước 16 xảy ra; không dựng trường hợp hai mốc trùng nhau. Bóng không biến mất theo khe. Không thêm quy tắc về trần số quân, hết ô hay đồng hạng mục tiêu.

Nguồn được ghim: [Quân Bóng Tối V1](https://github.com/3danhvu-art/co-vua-online/tree/507883d9b8eeef98bd05db1b0b93491132fe7e9e/docs/previews/quan-bong-toi-v1) và [Vết Rách V4](https://github.com/3danhvu-art/co-vua-online/tree/0c6dc216693a789cdb1df9e9685d18abc35010e5/docs/previews/vet-rach-v4). `shadow.py`, `rift.py` và `wormhole.py` sao nguyên văn từ bộ nguồn, asset icon/sprite/bàn sao đúng tệp gốc; font Noto Sans có giấy phép kèm theo.

`python render.py ../` cần Python 3 + Pillow, không cần mạng. GIF được kiểm đối chiếu từng frame giải mã (các frame trùng có thể gộp), nước chờ, hai Vua không đổi pixel, ô D4 sạch trước khi có mất quân. `node verify-fixture.mjs /đường-dẫn-checkout/package.json` kiểm các nước người chơi bằng chess.js có sẵn trong dự án và mục tiêu E5 là duy nhất ở khoảng cách 1 trong thế mẫu. Hàm này không chứng minh engine Rift và Bóng: chúng là sự kiện mô phỏng có chủ ý trong `fixture.json`.
