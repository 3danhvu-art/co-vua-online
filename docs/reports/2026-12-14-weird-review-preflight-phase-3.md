# Weird Review · Kiểm nghiệm trước phát hành (Phần 3)

**Kết luận:** Bản thử vượt qua các bài kiểm tra luật, che thông tin và vận hành Bot đã chạy. **Chưa đạt điều kiện d18–20** trên bộ thế kiểm tra. Có thể cân nhắc phát hành riêng phần trải nghiệm xem lại, nhưng không nên công bố đã đạt d18–20 hoặc hạ ngưỡng chấm để tăng số nhãn. Không push/deploy trong đợt này.

- Ứng viên: tree `619d9b70167cef81f5a21e4ec35dab957a0c71f9` (Phần 1 + 2). Worker Review đo từ asset do Vite build cho production tại local.
- Đối chứng tốc độ Bot: nguồn của bản release `52853695b866c67c4c9ef52f80c548d46f768369`. Hai Bot Worker dùng cùng trình đóng gói và Chromium, thử theo cặp, luân phiên thứ tự. Đây là đối chứng từ đúng mã nguồn bản release, không phải phép đo gửi yêu cầu tới production.
- Đợt này thêm bài test và báo cáo, không sửa luật ván, ngưỡng nhãn, độ sâu hay thời gian Bot.

## 1. Thế gốc, độ sâu và nhãn

| Thế | Sâu nhất hoàn tất | Phản hồi gợi ý đầu từ Worker | Nhãn cuối |
|---|---:|---:|---|
| opening | d5 | 40 ms | Không |
| opening-basic | d5 | 31 ms | Không |
| middlegame | d4 | 42 ms | Không |
| force-castle | d6 | 55 ms | Không |
| extra-rook | d8 | 28 ms | Không |
| ghost-own | d9 | 32 ms | Không |
| ghost-opponent | d9 | 42 ms | Không |
| fog | d7 | 62 ms | Không |
| card-only | d7 | 108 ms | Không |
| sacrifice | d6 | 24 ms | brilliant |
| mate-in-one | d1 | 48 ms | best |
| struggle | d6 | 29 ms | Không |
| lava-burn | d14 | 31 ms | Không |
| unknown-weather | d8 | 29 ms | Không |

**14 thế:** trung vị d6.5, cao nhất d14, **0/14 đạt d18**, 76 bước trong chuỗi cuối được phát lại hợp lệ. Chỉ hai ngoại lệ có chứng minh được gắn nhãn: thắng ngay và Brilliant do thí quân bắt buộc. Ba ca Hint có Sương Mù, Lượt Ma hoặc chỉ còn lá đánh theo lượt không trả điểm hay chuỗi. Thời gian cột gợi ý gồm tạo Worker và truyền tin, không gồm thời gian giao diện chờ người dùng dừng tua.

## 2. Thẻ bài, thời tiết và Force Castle

- **21 kịch bản dựng bằng luật thật, 129 thế trước hành động:** phủ băng, dung nham, thiên tai; thẻ Sương Mù, Lượt Ma, Tiếp Tế và lá cứu thế khi không còn nước bàn. Phát lại 1,157 bước từ các vòng hoàn tất và chuỗi cuối; các chuỗi có thể lặp bước giữa nhiều vòng. Không phát hiện nước sai luật. Kiểm tra 18 nước Force Castle được ghi trong kịch bản: nhập thành giữ bên đi và không tăng nhịp thời tiết; khi Xe đi thêm hoặc bỏ, đổi bên và tăng đúng một nhịp.
- **18 đối chiếu Force Castle** với bộ đánh giá hòa điểm để buộc giữ nước đã ghi trong chuỗi và phát lại cả hai hành động. Đây là ca thử quy tắc và thứ tự bước, không phải tuyên bố bộ đánh giá thật luôn chọn Force Castle.
- **10 thế tổ hợp ở Worker Chromium:** phát lại 304 bước từ các vòng và kết quả cuối. Cao nhất d8, **0/10 đạt d18**. Không phát hiện hành động sai luật hoặc nhãn trên vòng đang chạy. Ca Dời Ô thực sự chặn chiếu; ca Trợ Quân chỉ xuất hiện khi không còn nước bàn.
- **Che thông tin:** 60 lượt Hint trong kịch bản bị che không trả điểm/chuỗi. Ba cặp bàn thay đổi tay bài, thứ tự bộ bài, kỹ năng chưa lộ, lịch thế và RNG nhưng cho cùng snapshot công khai và cùng phản hồi Live `false`. Ca thí quân thật trả đúng `true`; cả hai nhánh Live chỉ trả boolean, không trả điểm hay chuỗi. Qua giao diện khi Bot đang chơi không có Worker Review khởi chạy.

## 3. Thời gian Bot

| Mức | Worker đối chứng (trung vị) | Worker bản thử (trung vị) | Chênh lệch trung vị theo cặp | Từ gửi Worker tới lưu nước trên giao diện |
|---|---:|---:|---:|---:|
| Dễ | 0,798 s | 0,801 s | +6 ms | 1,324 s |
| Vừa | 2,159 s | 2,130 s | -30 ms | 2,649 s |
| Khó | 2,830 s | 2,837 s | +7.5 ms | 3,419 s |

**18 cặp Worker** (khai cuộc, trung cuộc, Xe đi thêm; ba mức, hai lượt lặp), chênh lệch theo cặp trung vị +2 ms, khoảng -96 đến +21 ms. Tất cả hành động máy áp dụng được đều phát lại qua luật thật. Không thấy mức chậm hơn rõ rệt cần chặn riêng trong mẫu này; thời gian có dao động do khởi tạo, tải nền và lịch trình của trình duyệt. Ba lượt UI dùng Worker thật ở khai cuộc và đều trong khoảng 0,5–8 giây; kiểm thử hẹn giờ cũng phủ mốc 500 ms, đường dự phòng 8.000 ms và bỏ yêu cầu cũ. Đây không phải đo trên điện thoại vật lý hay cam kết 1,5–3 giây ở mọi thế.

## 4. Bằng chứng và giới hạn

- Build cả 3 workspace, 37 kiểm thử Web nhắm vào chấm nước và lập lịch Bot, 20 ca Playwright Chromium gồm tua nhanh/khôi phục kết quả Review, chơi thẻ, giao diện di động mô phỏng và ba mức Bot.
- Kết quả kiểm chứng nằm trong các file JSONL, test log và checksum của gói kèm theo. Không chạy lại 9.000 ván ở bước này; không đo Elo, không đánh giá Basic Stockfish, và không xác nhận máy yếu sẽ đạt cùng độ sâu.
- Bước kỹ thuật phù hợp nếu d18 là bắt buộc: tối ưu tìm kiếm và lập bộ đo thiết bị thật; chỉ tăng độ phủ nhãn khi bằng chứng phân tích đạt ngưỡng. Cải thiện cảm giác xem lại và độ ổn định của luật được đánh giá riêng với độ sâu.

Chạy lại E2E: `npm run test:e2e -w web -- weird-preflight.spec.ts weird-analysis.spec.ts weird-cards.spec.ts --workers=1`.
