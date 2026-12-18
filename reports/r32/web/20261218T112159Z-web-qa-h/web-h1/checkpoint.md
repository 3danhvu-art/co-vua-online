# QA H · WEB-H1 · Shop B3

Cặp Web F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4` và G1→G2 `5ee5afd7fdce0d7b6c19c15bd32e55c3a9384939` được dựng đúng cây Git từ patch đã kiểm SHA-256. Các byte của test Shop, mã Shop và PixelDialog đều không đổi giữa hai cây.

**Test gốc: FAIL cả hai.** Mỗi cây chạy một lần với cùng cấu hình. Dòng 732 thấy hộp xác nhận còn hiện ngay khi có thông báo tạm dừng; test dừng trước khi nhả phản hồi. Không dùng lượt bổ sung thay kết quả gốc.

**Ca bổ sung mock: cả hai PASS.** Khi bắt đầu gửi, nút xác nhận và nút mua đã khóa; tại mẫu đầu có thông báo tạm dừng, hộp còn hiện nhưng cả hai nút vẫn khóa. Hộp đóng trong lúc phản hồi vẫn bị giữ. Sau khi nhả đúng một phản hồi, biên nhận và số dư đọc mới xuất hiện cùng mẫu DOM; thông báo dừng và khóa mua vẫn giữ. Có chính xác một mã intent khớp từ báo giá đến biên nhận và một lần gọi checkout. Đây là thứ tự quan sát, không phải đo thời điểm commit DB.

**Phân loại.** Hai cây tái hiện cùng hiện tượng. Nút mất khả năng mua trước khi hộp biến mất; không thấy mở lại khả năng mua. Bằng chứng jsdom phù hợp với cách đọc mã: điều kiện khóa áp dụng trong render, còn đóng hộp chạy qua effect theo thay đổi chế độ. Không có bằng chứng hiện tượng riêng do G, cũng không chứng minh mọi đường chạy trong Chrome hoặc hạ tầng thật. Nếu cần hộp đóng ngay trong cùng commit đầu tiên hiển thị trạng thái dừng, đó là kỳ vọng UX riêng chưa được đáp ứng ở mẫu này.

**Đề xuất test-only** `web-h1-paused-receipt-test-only.patch`: chỉ thêm test, không sửa test B3 gốc. Giữ yêu cầu khóa ngay khi thấy trạng thái dừng; đợi cả trạng thái native đã đóng lẫn hộp không còn được nhận diện trong khi phản hồi vẫn bị giữ, sau đó mới nhả; giữ chính xác một lệnh. Không tăng timeout. Giữ cả hai nháp bổ sung: ca mock đạt, nhưng nháp tăng kiểm native có TS2339 vì loại HTMLElement. Bản cuối kiểm cùng thuộc tính native qua hasAttribute, tsc đạt trên hai cây. Đây không phải bản sửa runtime. Không chạy full Web hay dùng dữ liệu thật; không push. Gate 01 **BLOCKED (70/100)**, D2 còn mở.
