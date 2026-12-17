# Ban Phước V3 — VFX đã duyệt

Bản lưu riêng của kỹ năng quân Ban Phước. V3 giữ icon đã xem thử, tăng độ sáng và chi tiết của vòng phước. Vòng chủ động và vòng khi chết cùng tâm ô, có hai đường khắc tròn và tám họa tiết ở lớp dưới quân. Khi bị ăn, chỉ quân bị ăn biến mất lúc chạm; quân ăn đáp và còn hiện trên ô. Chỉ đồng minh liền kề nhận hiệu ứng gỡ trạng thái hoặc dấu chặn một lần.

## Chạy trực tiếp từ nhánh lưu

Sau khi checkout nhánh này, chạy `npm ci` rồi `npm run dev --workspace web -- --host 127.0.0.1 --port 4181`. Mở `http://127.0.0.1:4181/qa/bless/`. Không cần áp patch khi đã checkout nhánh này. Có thể thử chủ động, bị ăn, xoay bàn và hai lần Choáng lên quân có dấu.

- Engine thử bật riêng qua `blessRules: 1`; không bật cho ván thường hoặc kho kỹ năng. Phí kích hoạt, thời hạn dấu, các nguồn trạng thái còn lại và chết do thời tiết chưa chốt.
- Kiểm thử logic: `npm test --workspace shared -- src/weird/abilities/bless-v1.test.ts`. Kiểm thử VFX và đường dẫn: `npm test --workspace web -- src/vfx/vfx.test.ts src/weird/vfxPlan.test.ts src/weird/weirdSfx.test.ts`.
- Chromium: khi Vite đang chạy và browser Playwright có sẵn, chạy `node web/qa/bless/smoke.cjs`. Có ca xoay bàn và xác nhận sprite quân ăn ở đúng ô. Kiểm thử planner cũng có bắt tốt qua đường: kích hoạt ở ô quân mất, khác ô quân ăn đáp xuống.
- Đây là bản lưu thử nghiệm, không phải merge hay bản web phát hành.
