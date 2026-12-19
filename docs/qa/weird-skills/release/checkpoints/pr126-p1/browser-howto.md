# Bản lưu cũ và đường dự phòng của Bot trước khi merge #126

- Base `777c8206bc09137f6c22d2112b8a502cb50460fc`, head `4497584ce94ebe0954eb307bae6d5a4451f1ab7d`, merge giả lập của GitHub `2deb8b894a43a7fcd33804f07d6d18b42c7f6232`. Dữ liệu hoàn toàn tổng hợp; không truy cập tài khoản, DB hoặc web production.
- 12/12 checkpoint native (head so với base) tái hiện cùng trạng thái bàn, bài, lượt, đồng hồ, thời tiết, quyền nhập thành/bắt qua đường và nước phụ. Gồm ba Ice cũ seed 7/8/9, ba thời điểm Force Castle v2 và sáu Sương Mù (cardRules 2/3 ở 0, 1, 3 hành động).
- Chromium 138.0.7204.0, mở cùng bản lưu trên component thật của base rồi merge: **18/18 luồng**, hai chế độ (WeirdLocal và WeirdBot), mỗi chế độ ba Ice và sáu Sương Mù. Đúng 64 ô, bộ nhãn ô, lượt, bài hiển thị giống main; raw trong storage không tự đổi, người chơi đi tiếp một nước hợp lệ, tải lại còn nước đó. Outer v3 ở Local và v1 ở Bot không phải cardRules. Seed 7 đi tiếp e4–e3; seed 8 c5–c4; seed 9 c4–c3. Đây là phép thử hẹp, không chứng nhận mọi seed, CSS hay mọi chức năng trang.
- **Bot v4 dự phòng: 8/12 đúng, 4/12 kẹt.** Harness Chromium gắn hook thật `useWeirdBot` vào state v4 có chủ đích, không giả vờ v4 đã mở ở web hay có thể nạp state thử qua màn chơi công khai. Chạy Worker thật và Worker trả đúng giao thức nhưng kế hoạch trống. Khi chỉ Ban Phước hoặc đặt quân Nghỉ về mới có thể đi tiếp, Worker thật xử lý 4/4 (hai màu); Worker trống 0/4: console báo không có nước đi, callback không ghi hành động và hook ngừng nghĩ trong khi ván còn tiếp diễn. 4/4 trường hợp đối chứng có nước thường vẫn đi được. Không đo tỉ lệ hỏng Worker ngoài thực tế. Đây là lỗi của kỹ năng giai đoạn 1, khác trường hợp Hạ Nhiệt thuộc gói lá bài.
- Ví dụ Trắng: `k7/8/8/8/8/8/5RPP/r6K w - - 0 1`, Tốt g2 mang Ban Phước, Xe f2 choáng 2; đúng: ban ở g2 rồi Xe f2–f1 chặn chiếu. Ví dụ quân Nghỉ: `k7/8/8/8/8/8/5q2/7K w - - 0 1`, Mã g1 đang nghỉ, left=0. Đen đảo màu/hàng. Các ca trực tiếp dựa trên fixture đã có của PR. Sửa rồi chạy lại với Worker bình thường, Worker không dùng được và không có kế hoạch; callback phải đưa đến lượt đối phương ở cả hai màu.

## Tái chạy

Dùng checkout sạch tại ba SHA dưới tên thư mục `main`, `candidate`, `merge` trong một thư mục thử. Đặt dependencies theo khóa dự án ở `node_modules` của thư mục thử. Đặt dữ liệu fixture gốc `docs/qa/weird-skills/release/checkpoints/legacy/native.json` từ QA `8034d12b39acc1d375a75f9533c4e8bea39f8772` vào đường dẫn biến `FIXTURES`. Từ `runners/`, chép replay.cjs, web-build.cjs, browser.cjs và bot.cjs vào `evidence/` của thư mục thử, chạy tại thư mục thử:

```sh
node evidence/replay.cjs > evidence/native-results.json
node evidence/web-build.cjs
CHROMIUM=/path/to/chromium node evidence/browser.cjs
CHROMIUM=/path/to/chromium node evidence/bot.cjs > evidence/bot-results.json
```

Chỉ bundle component/hook chính xác của kho; cô lập origin, không gọi mạng ngoài trong thử nghiệm. Xem từng ca và nước được lưu ở JSON. Tên thư mục vật lý có thể thay đổi qua `ROOT` và `FIXTURES`.
