# WeirdChess Gate 01 · QA F · App/CLI

**D2 chưa đạt, Gate 01 vẫn BLOCKED.** Theo [phân công QA F đã ghim](https://github.com/3danhvu-art/co-vua-online/blob/7a57883d4cede5001ab09878ce37d2f48ebe8f4e/reports/public-progress.md#qa-18-12-2026-f). Chạy riêng từng phần trên bản sao QA Windows/DB34 với dữ liệu giả.

| Phần | Kết quả |
| --- | --- |
| [APP-F1 · Tách tiến độ học](app-f1/plan.md) | **NOT RUN.** Đã chuẩn bị môi trường và đối chứng, xác minh DB34, kiểm nhánh ở đầu lượt và sau F2, F3. Chưa có patch WEB-F1 và checksum để chạy độc lập. Không chạy lại cây có lỗi, không nhập, xóa hay gán lại dữ liệu cũ. FAIL trộn tiến độ ở QA E vẫn mở. |
| [APP-F2 · Chat](app-f2/verification.md) | **9/9 PASS ở lượt bổ sung.** Giữ nháp và con trỏ, khóa Gửi khi đợi xác nhận; một tin gửi hợp lệ đi qua PostgREST, có đúng một hàng DB mới và người nhận thấy tin. Khi bị chặn, ô soạn biến mất. Hai phía đọc đủ 61 tin, không đổi trạng thái đã đọc, không thấy tìm kiếm nền trong kiểm tra làm mới bằng Realtime. Giữ nguyên FAIL của gateway và các NOT RUN ở lượt đầu. |
| [APP-F3 · Giá Shop](app-f3/verification.md) | **8 PASS / 1 NOT RUN.** Cùng phiên, báo giá cũ 32.000 còn hạn bị từ chối thật qua Chrome với `quote_changed`. Ý định cũ được hủy, ví giữ nguyên. Xác nhận riêng ở giá 32.800 trừ đúng một lần, ví còn 27.200; biên nhận và DB khớp. Chưa xác minh DOM ngay sau giao dịch. |

[Ma trận](matrix.csv) · [SHA-256](SHA256SUMS)

Giữ nguyên mọi FAIL và NOT RUN lịch sử, gồm lỗi QA E và W04-W01. Không có patch mới từ App, không cộng điểm hay tự duyệt Gate. Không sửa nhánh sản phẩm, DB35, merge, deploy, production hoặc Render. W05/W06/PR2/P04 tiếp tục dừng.
