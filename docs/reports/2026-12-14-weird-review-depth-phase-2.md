# Weird Review: độ sâu thực và bộ nhớ khi tua ván (Phần 2)

Mốc so sánh: bản local đã hoàn tất Phần 1 (tree `832ea2d6b517172ca56982242ee0bbf0f3400134`). Bản này chưa push/deploy. Không bao gồm đợt nghiệm thu phát hành của Phần 3.

## Thay đổi

- Review cập nhật ngay khi hoàn tất một độ sâu, đồng thời tiếp tục đào sâu trong Worker. Chuỗi dở, điểm dở và độ sâu được yêu cầu không được đưa lên giao diện. Chỉ phản hồi cuối mới có thể gắn nhãn; ngưỡng d18 cho nhãn dựa trên điểm và ngoại lệ có chứng minh (thắng ngay, Brilliant) giữ nguyên.
- Cache trong bộ nhớ trên từng ván đã kết thúc: lưu tối đa 128 thế theo vị trí tua; hủy Worker khi chuyển thế hoặc thoát Review. Quay lại thế xong dùng ngay kết quả cũ. Quay lại thế chưa xong hiện kết quả sâu nhất có trước đó trong khi tìm lại.
- Mỗi lượt tìm kiếm giữ một số trạng thái trên **cùng đường đi** giữa các vòng, không đánh đồng bàn giống nhau nhưng khác lịch lặp thế, thẻ hay thời tiết. Giữ nước thực ở đầu gốc để có điểm cùng độ sâu, còn thứ tự phía dưới ưu tiên nước tốt nhất đã tìm trước đó. Kiểm tra nút lá dừng ở nước hợp lệ đầu tiên, dùng cùng quy tắc an toàn Vua và bỏ lượt do thời tiết; không giảm độ sâu bằng cách bỏ bớt nước ứng viên.
- Chỉ Review tăng trần từ 4.000 lên 8.000 ms và từ 200.000 lên 400.000 nút; mục tiêu d20 giữ nguyên. Bot, Hint và Live không nhận ngân sách mới. Không mở luồng phân tích thêm khi chơi; Hint tiếp tục chỉ nhận dữ liệu đã lọc. Mô hình Review vẫn không xét mọi lá tùy chọn; trường hợp Lượt Ma/lá bắt buộc vẫn ghi giới hạn và không gắn nhãn.

## Kết quả đo trên 14 thế cố định

Tất cả thiết lập dùng cùng trạng thái, nước thực và bộ đánh giá. Lượt chạy kiểm đúng từng bước gợi ý bằng `playAction`. Node 4 giây giữ cùng trần 200.000 nút; đây là phép so sánh tách cải thiện tìm kiếm khỏi tăng ngân sách. Chromium đo từ lúc tạo Worker đến khi nhận báo cáo; thời gian có thể cao hơn ngân sách engine một chút do khởi động Worker, truyền tin và kiểm tra đồng hồ theo lô. Thời gian 100 ms chờ khi người dùng lướt các thế không nằm trong phép đo này. Mỗi thế một lần chạy cho từng thiết lập, nên số thời gian là mốc tham khảo của máy thử, có thể dao động do tải nền và không phải cam kết mọi thiết bị.

| Thế thử | Node P1 (4s) | Node P2 (4s) | Node P2 (8s) | Chromium P1 (4s) | Chromium P2 (8s) |
|---|---:|---:|---:|---:|---:|
| opening | d4 | d4 | d4 | d4 | d4 |
| opening-basic | d4 | d4 | d4 | d4 | d5 |
| middlegame | d3 | d3 | d4 | d3 | d4 |
| force-castle | d4 | d5 | d6 | d4 | d5 |
| extra-rook | d5 | d7 | d8 | d5 | d7 |
| ghost-own | d8 | d7 | d8 | d7 | d9 |
| ghost-opponent | d7 | d8 | d8 | d7 | d8 |
| fog | d5 | d5 | d6 | d4 | d5 |
| card-only | d4 | d6 | d7 | d4 | d7 |
| sacrifice | d5 | d5 | d6 | d5 | d6 |
| mate-in-one | d1 | d1 | d1 | d1 | d1 |
| struggle | d5 | d5 | d6 | d4 | d6 |
| lava-burn | d12 | d13 | d13 | d12 | d14 |
| unknown-weather | d8 | d8 | d8 | d8 | d8 |

- **Cùng 4 giây trong Node:** trung vị d5,0 → d5,0; 5 tăng, 8 giữ nguyên, 1 giảm. Nút đã duyệt là 387,298 → 352,546 trên 14 thế (bao gồm phần đã chạy của vòng dở).
- **Cấu hình mới trong Chromium:** trung vị d4,0 → d6,0; 11 tăng, 3 giữ nguyên, 0 giảm. Độ sâu cao nhất d12 → d14. Báo cáo đầu tiên có trung vị 64.5 ms, chậm nhất 123 ms tính cả tạo Worker. Không có bước nào sai luật trong 70 hành động đề xuất của bản mới.
- **Mục tiêu d18–20: 0/14 thế trên Chromium, 0/14 trên Node với cấu hình mới.** Độ phủ nhãn Chromium 2/14 → 2/14. Các thế chưa đạt d18 tiếp tục để trống nhãn dựa trên điểm; giữ nhãn đã chứng minh khi có.
- Kết quả khi tua: Chromium mở ván thật đã kết thúc, kiểm thấy chuỗi Lượt Ma hiện trong lúc tìm sâu, sang nước khác thì hủy lượt tìm cũ, quay lại/đóng rồi mở Review vẫn thấy cùng chuỗi và độ sâu mà không yêu cầu Worker tính lại thế đã xong. Fog Hint không trả điểm/chuỗi thật. Worker dùng được lá Trợ Quân khi không có nước bàn.
- Đối chiếu bổ sung: 42 cặp kết quả theo độ sâu yêu cầu d1–3 giống nhau về độ sâu hoàn tất, điểm gốc và điểm nước thực; thử lặp thế, bỏ lượt do thời tiết và lá cứu chiếu. Có 1,262 lần đối chiếu trạng thái nút lá với luật thật, gồm 1,046 trường hợp có thời tiết, 646 trường hợp có bài, 23 có Lượt Ma và 1 có nước Xe thêm.
- Build cả 3 workspace; Shared 328 bài test, Web 154 bài test, và nhóm 6 bài kiểm thử trình duyệt mục tiêu. So sánh 28 phép tìm Bot ở ngân sách nút cố định cho danh sách ứng viên, điểm và độ sâu giống Phần 1. Chưa đo trên điện thoại thật, chưa kiểm tra lại 9.000 ván; đợt này không đánh giá Elo hay tuyên bố d18 đã đạt.

## Cách chạy lại kiểm thử trong repo

`npm run build` · `npm run test -w shared -- src/weird --maxWorkers=2` · `npm run test -w web -- src/weird --maxWorkers=2` · `npm run test:e2e -w web -- weird-analysis.spec.ts weird-cards.spec.ts --grep 'Weird Review|Weird Hint|Worker Weird|hiện đủ|trên điện thoại' --workers=1`.

Số đo chi tiết ở các file JSONL trong gói bản vá. File `phase1` là đối chứng đã có cả tính năng Phần 1, không phải bản live. Muốn phát hành cần chạy Phần 3 trên bản vá cộng dồn và xác minh Worker đã phát hành; không đổi ngưỡng chấm để bù cho độ sâu còn thiếu.
