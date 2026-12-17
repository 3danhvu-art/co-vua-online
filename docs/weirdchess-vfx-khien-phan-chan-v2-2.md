# VFX Khiên và Phản Chấn — bản mới V2.2

- **Bản cũ, đối chiếu nguyên trạng:** [archive/vfx-khien-break-cu](https://github.com/3danhvu-art/co-vua-online/tree/archive/vfx-khien-break-cu), commit `3ee0e95`. Dùng làm mốc trước Phản Chấn; Khiên và Break giữ VFX gốc.
- **Bản mới đã duyệt về hình ảnh:** `archive/vfx-khien-phan-chan-moi-v2-2`. Khiên xanh ngọc giữ icon đã duyệt; Khiên và Phản Chấn bật quân tấn công về ô cũ bằng chuyển động cục bộ. Phản Chấn dội mảnh sáng vàng hổ phách. Break xuyên Phản Chấn giữ cùng màu vàng ở vòng chắn và mảnh vỡ; quân ăn đáp đúng ô rồi chịu choáng. Không rung cả bàn.
- Đây là bản lưu và lab cục bộ, không phải bản phát hành. Luật thử bật riêng bằng `guardRules: 2`; mặc định và replay cũ không tự đổi. Phản Chấn chưa đưa vào bộ kỹ năng có thể trang bị ở game chính. Quy tắc riêng cho bước một ô của Mã mang Khiên vẫn chưa chốt.
- Cần chọn bản theo **tên nhánh**, không chép đè các hiệu ứng gốc. Các module gốc vẫn có mặt trên bản mới để giữ tương thích; Break thường vẫn dùng bảng màu gốc.

## Mở bản thử mới

Chạy `npm ci`, rồi `npm run dev --workspace web -- --host 127.0.0.1 --port 4179`. Mở `http://127.0.0.1:4179/qa/guard/`. Thử Khiên, Phản Chấn và Break × Phản Chấn; đổi chế độ giảm chuyển động để xem dấu trạng thái không cần cú văng.

Kiểm thử tập trung: `npm test --workspace web -- src/vfx/vfx.test.ts src/weird/vfxPlan.test.ts src/weird/weirdSfx.test.ts src/weird/guardImpactPose.test.ts`; kiểm thử logic: `npm test --workspace shared -- src/weird/abilities/guard-v2.test.ts`. Có thể chạy kiểm tra UI bằng `node web/qa/guard/smoke.cjs` sau khi cài Chromium Playwright và chạy Vite.
