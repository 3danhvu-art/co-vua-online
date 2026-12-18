# Chạy lại bộ dò cố định (không ghi vào engine)

Kiểm bằng Node 22+ và dependency được khóa của repo; checkout code ở đúng `7033b55d910241110c26567e7fc1e34aa8a5b473`, chạy `npm ci` trong checkout biệt lập. Giữ thư mục chứng cứ trên nhánh tài liệu riêng. `EVIDENCE` là đường dẫn tuyệt đối đến thư mục chứa file này.

```sh
node -r tsx/cjs "$EVIDENCE/weather-clock.cjs" > weather-replay.json
node "$EVIDENCE/card-gate.cjs" "$(pwd)" > cards-replay.json
```

**Weather.** Khởi tạo `newWeirdGame` với preset 0 cho cả hai màu, mở ở lượt Trắng, không deck; mỗi seed 1..48 chọn nước từ `legalMoves` theo LCG riêng rồi ghi `playAction`. JSON chứa `rows[].moves` theo tọa độ (`=q` nếu phong cấp; `/via` là loại hành động khi có). Ghi `skill` tại thời điểm engine phát event, chỉ tính dự báo có `at > ply`, đo từ lần đầu thấy `(at,skill)` trong plan hoặc pending. Phân phối `gap` không tính từ đầu ván tới lần phát thứ nhất. `maxMulti` đo số dự báo tương lai đồng thời trong state chứ không kiểm DOM. Chạy thứ hai ghi toàn bộ chuỗi nước, xác nhận cùng số action, lần phát, khoảng cách, lead như lần đầu.

**Thẻ.** Fixture có bàn/seed, tay do test chuẩn bị, rồi gọi trực tiếp `weirdStatus`/`playAction`; so đúng từng trường kỳ vọng trong [cards.json](cards.json). Không khai thác tài khoản hay DB.

**Save.** [Bộ tái hiện cùng hướng dẫn](legacy/README.md). Các payload và log hoàn toàn tự tạo, không phải lịch sử người chơi. So sánh chính SHA ghi trong bảng; không mở ván thật để thử lỗi.

**Tích hợp.** Dùng checkout sạch main và parent; cùng diff `git diff e66b78f 7033b55 -- shared/src/weird/game.ts shared/src/weird/moves.ts` đưa qua `git apply --check` ở hai checkout, không apply. Dùng cả diff đủ tệp để xác nhận đối chứng trên parent. Đọc fixture public đã dẫn trong checkpoint rồi replay qua API native trên từng build.