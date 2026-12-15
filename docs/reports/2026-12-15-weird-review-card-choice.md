# Weird: so sánh đánh thẻ với giữ thẻ sau ván

**Ngày:** 15/12/2026 · **Mốc tích hợp:** `3c50b00` (đã gồm #74, #73 và #75).

## Người chơi thấy gì?

Trong **Xem lại ván** của Weird đấu máy hoặc hai người, dừng ngay **trước** hành động đánh thẻ. Khung phân tích hiển thị hai điểm theo phía đã đánh lá, cùng độ sâu:

- **Đánh thẻ**: dùng đúng lá, vị trí trên tay, mục tiêu và loại quân như trong ván, rồi tính tiếp những lựa chọn tốt nhất trong phạm vi tìm kiếm.
- **Giữ thẻ**: đi ngay nước tốt nhất không dùng lá đó. Nếu đang trong Lượt Ma, lựa chọn hợp lệ là nước giả hoặc bỏ qua, không phải nước bàn thật.

Ví dụ kiểm tra trên Chromium: hạt giống 13, Hạ Nhiệt vào a2, bên Trắng nhận **−0,12** khi đánh thẻ và **0,00** khi giữ thẻ rồi đi **a2 → a4** ở d4. Một điểm xấp xỉ một Tốt. Số dương có lợi cho bên đánh lá, kể cả khi đó là Đen. Đây là ước tính thế cờ; điểm có thể thay đổi theo độ sâu và thiết bị. Không dùng ví dụ này để kết luận lá mạnh hay yếu.

## Cách tính và giới hạn

- Chỉ so sánh khi hành động đã ghi được `playAction` chấp nhận và có lựa chọn giữ lá. Không tạo phương án giữ lá giả nếu người chơi bắt buộc phải dùng lá cứu thế.
- Hai nhánh dùng cùng thế gốc, bên đánh, thời tiết và độ sâu. Mỗi nhánh có cửa sổ alpha–beta độc lập nhưng **dùng chung một Worker, một ngân sách 4 giây, 120.000 nút và trần d16**. Không cộng hai lần ngân sách. Dừng giữa vòng thì chỉ hiển thị cặp điểm của vòng đã hoàn tất gần nhất.
- Không trừ một lượt cho lá miễn phí. Hoàn tất nước giả đầu tiên của Trợ Quân, lựa chọn Phục Sinh hoặc nước Xe bổ sung nếu cần. Lượt bị bỏ tự động không được tính nhầm thành lần đi thêm.
- `playedScore` là điểm nhánh đánh thẻ, `keepCard.score` là điểm giữ lá, `keepCard.move` là hành động đầu tiên khi giữ. `score` và chuỗi đề xuất tương ứng với phương án cao điểm hơn; bằng điểm thì hiện phương án giữ. Các điểm này không phải Elo.
- Không dò mọi lá khác, mọi mục tiêu hoặc tối ưu toàn bộ tài nguyên trên tay trong các lượt tiếp theo. Vì vậy thẻ **không nhận nhãn** như Sai lầm hoặc Thiên tài. Chỉ chấm quyết định dùng thẻ, không gộp lỗi của nước đi thực tế sau đó.
- Không đổi luật, chỉ số thẻ, năng lượng, lựa chọn nước của bot, Basic, Hint hay Live. Bản dựng bot giữ nguyên mã băm; đánh giá Live vẫn chỉ trả về cờ Thiên tài.

## Kiểm chứng

- Bản đầu trên `473b3cd`: build thành công, 863/863 bài kiểm thử web và 76/76 server đạt. 276/276 bài chọn lọc của shared và 8/8 ca Chromium đạt. Sau #75 (chỉ đổi hình minh họa sự kiện), bản vá mã áp dụng nguyên vẹn, không có tệp trùng.
- Trên `3c50b00`: build thành công; chạy lại đạt 276/276 bài chọn lọc của shared (trong đó có 18 ca mới), 204/204 bài web liên quan Weird, ngôn ngữ và sự kiện, 8/8 ca Chromium.
- 18/18 tình huống chạy đối chiếu riêng với Worker đã build (Node VM): cả 11 loại thẻ đều có hai điểm hợp lệ, độ sâu thực tế d3–5, khoảng 4 giây mỗi vị trí trong mẫu. Các ca còn lại gồm nước giả, đặt quân hồi sinh, lá bắt buộc, 3 ca Hint có thông tin ẩn và 1 ca Live. Phát lại chuỗi tạm và cuối bằng luật thực.
- Chromium kiểm tra thao tác trên ván đã chiếu hết, bước thẻ và nước kế tiếp, tua về, không hiện cặp điểm trong lúc chơi. Ở cả ba mức bot, không có Worker Review khởi chạy giữa ván.
- Đây là kiểm thử cục bộ. Không chạy lại toàn bộ mô phỏng 4.000 ván, không đo hiệu năng trên máy người chơi và không xác nhận triển khai web.

## Chạy lại

Từ thư mục gốc sau khi cài phụ thuộc và Chromium cho Playwright:

```sh
npm run build
npm test -w shared -- src/weird/cardReview.test.ts src/weird/engine.test.ts src/weird/cards src/weird/abilities src/weird/bot/evaluate.test.ts src/weird/bot/search.test.ts --maxWorkers=2 --testTimeout=30000
npm test -w web -- src/weird src/i18n/locale.test.tsx src/events --maxWorkers=2 --testTimeout=20000
npm run test:e2e -w web -- weird-analysis.spec.ts weird-preflight.spec.ts --workers=1
```
