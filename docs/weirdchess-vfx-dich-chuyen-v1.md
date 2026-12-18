# Dịch Chuyển — mẫu V1

Mẫu mới dùng mốc `6ee887e1b0c70ef768ddf2f42d4225b6a8c0e3fa`, bản lưu Khiên và Phản Chấn V2.2 đã duyệt. Không áp đè lên nhánh gốc trước mốc này.

1. Checkout đúng mốc đó trong bản sao riêng. Chạy `git apply --check dich-chuyen-v1.patch` rồi `git apply dich-chuyen-v1.patch`.
2. Chạy `npm ci`, sau đó `npm run dev --workspace web -- --host 127.0.0.1 --port 4180`.
3. Mở `http://127.0.0.1:4180/qa/transpose/`. Chọn quân có kỹ năng rồi chọn quân đồng minh có ô đích. Thử cả hai cảnh, đổi chỗ thường và đổi chỗ tạo chiếu.
4. Test luật: `npm test --workspace shared -- src/weird/abilities/transpose.test.ts`. Với Vite chạy và Chromium Playwright có sẵn, chạy `node web/qa/transpose/smoke.cjs`.
5. Gói nguồn làm hình là tệp ZIP lồng bên cạnh patch; GIF minh họa trên tài sản WeirdChess, không phải quay từ bản phát hành.

Kỹ năng hoán đổi hai quân cùng phe trong 2 ô xung quanh (tính cả đường chéo), hết một lượt, không ăn quân. Được tạo chiếu cho đối thủ nếu kết quả hợp lệ. Luật thử chỉ bật tại `swapRules: 1`; không kích hoạt mặc định, không đưa vào kho kỹ năng chính. Dùng một lần và các ngoại lệ với Vua, ô băng, trạng thái cấm di chuyển, phong cấp là giới hạn bảo thủ của bản thử, chưa phải chốt cho bản phát hành.

Đây là bản V1 đã duyệt về hình ảnh. Nhánh lưu riêng, không tự bật kỹ năng trong ván thật và không phải bản phát hành.
