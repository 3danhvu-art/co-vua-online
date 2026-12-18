# WeirdChess · QA G · AI Web

**WEB-G1 và WEB-G2 hoàn tất trên bản sao QA. Gate 01 vẫn BLOCKED; không tự thay mốc 70/100.** [Phạm vi](scope.md) · [SHA256SUMS](SHA256SUMS).

## WEB-G1 · Sửa dữ liệu kiểm thử, không sửa mã chạy

Hai test Sảnh và Sự kiện giữ nguyên thao tác và các giá trị kỳ vọng. Dữ liệu kiểm thử nay được cấp vào đúng kho của chủ đang đăng nhập, thay vì kho cũ không rõ chủ. Sáu ca bổ sung kiểm phiên chưa rõ, khách và tài khoản khác trên cả hai màn hình; kho cũ giữ nguyên. **15/15** ca G1 tập trung đạt. [Báo cáo](web-g1/report.md) · [Ma trận](web-g1/matrix.tsv) · [Patch G1](web-g1/web-g1-owned-fixture-test-only.patch).

## WEB-G2 · Phản hồi trễ và ý định lưu

Kiểm cả hai màn hình từ lần DOM đầu của phạm vi mới. Mock chủ động trả xong phản hồi của tài khoản trước sau khi đã đổi sang tài khoản khác hoặc khách, kể cả khi tín hiệu hủy đã phát. Hai màn hình vẫn theo đúng phạm vi, không hiển thị dữ liệu cũ hoặc tạo ý định lưu. Đối chứng thực hiện một thao tác học hợp lệ: ghi đúng một lần vào kho đúng chủ trong mock, không đổi chủ còn lại. Không tuyên bố đã kiểm Chrome hay PostgREST/DB34 thật trong lane Web.

[Bằng chứng WEB-G2](web-g2/checkpoint.md) · [Hiển thị theo từng lần cập nhật và số lần ghi](web-g2/timeline.tsv) · [Patch G2](web-g2/web-g2-learning-surfaces-test-only.patch). Đã kiểm áp hai patch sau cây `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, lần lượt thành `2d1e5a15b63229421242e3bd6b7c9a7b44bffed8` và `5ee5afd7fdce0d7b6c19c15bd32e55c3a9384939`. Chỉ có bốn đường dẫn test/fixture khác biệt. Cả **1.084 tệp** build khớp byte với cây gốc F1a.

| Cây | Tập trung | Build | Web đầy đủ |
| --- | ---: | --- | ---: |
| F1a nguyên trạng | 16/18 | đạt | 1.126/1.128, exit 1 |
| Chỉ đổi test G1/G2 | 27/27 | đạt | 1.136/1.137, exit 1 |

Hai test Sảnh/Sự kiện đã đạt trên fixture đúng chủ mà không bỏ điều kiện cũ. Cây cuối còn **một FAIL Shop B3**: hộp thoại vẫn mở trong ca kiểm biên nhận/tạm dừng. Lỗi này đã từng xuất hiện ở bản nháp F2 và không xuất hiện ở lần dựng nháp G; chưa xác định nguyên nhân. Không xem bộ Web là xanh, không chạy lại để đổi kết quả. [Log từng lượt và mã thoát](web-g2/runs.tsv) · [Dấu vết FAIL](web-g2/failures.tsv) · [Các lượt thiết lập nháp](web-g2/draft-tests.tsv).

Đây là handoff phía Web, không chạy thay APP-G1/G2/G3. Không dùng test fixture để tự duyệt D2/Gate. Giữ toàn bộ FAIL/NOT RUN lịch sử và nhánh sản phẩm nguyên trạng.
