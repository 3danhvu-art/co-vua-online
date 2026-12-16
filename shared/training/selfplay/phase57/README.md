# Weird Chess 5.7 · Phòng thủ và phản công bằng thẻ

Kiểm tra lại quyết định đầu của bot Khó trên 304 thế khó trong bộ 800 ván của 5.6, lấy từ commit `6bc8276`. Giữ nguyên bộ bài, lịch sử, thời tiết, phe đi và cách áp hành động trên web. Không chơi lại toàn bộ 800 ván. Không dùng kết quả này để suy ra mức tăng Elo hoặc tỷ lệ thắng.

## Kết quả

| Phép đo | 5.6 | 5.7 |
| --- | ---: | ---: |
| Thế để đối thủ thắng ngay bằng nước bàn nhìn thấy được hoặc tự thua ngay | 41 | 40 |
| Thế mới mắc lỗi trên | — | 0 |
| Thế 12946 | Đen bỏ lỡ hòa | Đen giữ hòa |
| Phản công của Đen ở 13176 | Bỏ lỡ chiếu hết | Rút Ngắn e1 rồi b4–c4 |

Trong 304 quyết định phòng thủ, chỉ thế 12946 đổi lựa chọn. Đen bỏ lá Choáng thứ năm để lấy Phục Sinh, dẫn đến hòa do hết nước và không bị chiếu. Còn ở 12301, đổi mất lá Dời Ô cuối cùng có thể giải chiếu sẽ tự thua. Bot tránh đổi mất lá này. Phản công ở 13176 được thử riêng sau khi phát lại lượt phòng thủ Dời Ô h5–g7 của Trắng. Phép đếm 41 và 40 gồm cả gốc bị che, chỉ tính nước đáp trực tiếp trên bàn. Không dùng phép đếm này để kết luận không có đòn thắng bằng thẻ.

So sánh với 42 thế có đòn thắng được kiểm chứng ngoại tuyến ở 5.6, dùng lựa chọn cũ làm hành động cần xem lại.

| Kiểm tra | Buộc thua | Bỏ lỡ hòa | Có cách qua lượt đáp | Chưa kết luận |
| --- | ---: | ---: | ---: | ---: |
| Tối đa 4.096 hành động, không giới hạn giờ | 38 | 1 | 1 | 2 |
| Cấu hình trình duyệt chạy trong Node, một lần mỗi thế | 37 | 1 | 1 | 3 |

Cả hai phép thử ghi nhận đường hòa ở 12946 và đường thoát ở 12905. Hai thế 12709 và 13872 chưa được phân loại trong giới hạn hành động. Lần chạy theo đồng hồ còn thiếu 12730. Nếu không hoàn tất, phần xem lại tiếp tục tìm kiếm thông thường và không khẳng định mọi cách phòng thủ đều thua. Thời gian chạy phụ thuộc máy. Chưa đo FPS trên thiết bị người chơi.

## Phạm vi

- Bot Trung bình và Khó dùng góc nhìn riêng. Khi hết nước đi quân, chỉ chủ động đổi bài lấy hòa nếu mọi phương án không hòa đều thua ngay theo thông tin bot có. Bot không thử thẻ ẩn của đối phương. Tất cả các mức tránh đổi bài theo giá trị giữ lá nếu thao tác đó tự kết thúc ván.
- Trước khi đổi bài, bot Trung bình và Khó thử nước thắng trực tiếp và một số đòn thắng có Rút Ngắn, Thanh Tẩy hoặc Hạ Nhiệt. Với Hạ Nhiệt chỉ dò nhanh khi còn tối đa 12 quân. Các thẻ khác vẫn qua tìm kiếm thông thường. Bước này dùng tối đa 6% thời gian lượt, trần 512 lần thử. Trong phép đo cố định, mỗi lần tìm kiếm cũ vẫn có 96 nút, bước thử mới được tối đa 384 lần kiểm tra riêng.
- Phần xem lại dùng trạng thái đầy đủ sau ván. Khi có tối đa 4 nước bàn, kiểm tra đến hết lượt đáp, kể cả thẻ miễn phí, đổi bài, nước giả, phục sinh và lượt Xe thêm. Xác nhận buộc thua cần bác bỏ mọi nhánh phòng thủ. Đường thoát qua một lượt chưa bảo đảm kết quả cuối ván.
- Giới hạn kiểm tra riêng là 15% thời gian xem lại và 25% số nút, tối đa 4.096. Số nút và thời gian được tính trong ngân sách cũ. Không đổi độ sâu, điểm thưởng thẻ, thanh công khai trong ván hoặc cờ cơ bản.

## Chạy lại

Từ thư mục gốc, dùng Node 24 và các phụ thuộc của dự án. `summary.json` lưu kết quả cố định. `timing.jsonl` lưu lần đo theo giờ, gồm 42 lượt xem lại và 3 quyết định của bot. Lệnh đo theo giờ có thể cho kết quả khác.

```sh
P=shared/training/selfplay/phase56
Q=shared/training/selfplay/phase57
node_modules/.bin/tsx "$Q/verify.ts" "$P"
node_modules/.bin/tsx "$Q/timing.ts" "$P/games.jsonl.gz" "$P/pressure.jsonl"
npm test -w shared -- src/weird/turnTactics.test.ts
npm test -w web -- src/weird/WeirdAnalysisPanel.test.tsx src/weird/weirdJudging.test.ts
```
