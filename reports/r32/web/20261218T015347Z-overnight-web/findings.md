# Phát hiện và danh sách ưu tiên

P1 dưới đây là **điều kiện nghiệm thu/phát hành còn thiếu**, không phải sự cố production hay kết quả khai thác. Không có P0 mới được xác nhận trong phạm vi kiểm.

| Mức | Mục | Phát hiện và bước tiếp theo khi được giao |
| --- | --- | --- |
| P1 | REL-DB | Hai cặp số migration trùng trên main, fixture chuỗi ghim không thay cho sổ nâng cấp đích. Đối chiếu blob và lịch sử đã áp trên bản sao được duyệt. [WEB-04](web-04/checkpoint.md) |
| P1 | REL-ONLINE | Chưa có bản tích hợp chứng minh WEB_ORIGINS, handshake, ACK và drain. Kiểm cặp client/server, hai origin, reconnect/replay và xác minh riêng outbox, lease và gateway trước chuyển phiên. Không bật fallback ghi cũ. [WEB-04](web-04/findings.md) |
| P1 | REL-W04 | FAIL lịch sử 40P01 vẫn mở; worker thật trước không có RPC ghi chồng nhau. Hồi quy rollback SQL không thay cho phục hồi worker. Không dựng lại lỗi cũ. [WEB-02](web-02/checkpoint.md) |
| P1 | SEC-020 | Giờ ghi ván và ngày thưởng có thể khác ngày ván khi lưu/chấm trễ. Owner cần chốt nguồn giờ, cửa sổ, thứ tự và bucket quota; không tự đổi Elo hoặc sổ quá khứ. [WEB-06](web-06/checkpoint.md) |
| P1 | REL-AUTH-PROOF | Mock và role PostgreSQL giả không chứng minh xác nhận email, khôi phục hay thu hồi phiên. Trước nghiệm thu, kiểm staging/luồng thư thử được duyệt và xác định yêu cầu khôi phục/gửi lại. [WEB-05](web-05/checkpoint.md) |
| P2 | WEB03-UX-01 | Escape không trả focus desktop (2/2) và tablet (1/2). Không gửi mua khi đóng; khi được giao sửa, trả focus về nút mở còn dùng được, kiểm Escape và Để sau. [WEB-03](web-03/findings.md) |
| P2 | WEB05-ACCOUNT | Thông báo đăng ký phân biệt tình trạng tài khoản ở tầng mã/mock; nhà cung cấp thật chưa kiểm. Ưu tiên thông báo công khai trung tính. [WEB-05](web-05/checkpoint.md) |
| P2 | WEB05-SESSION | Không thấy kiểm tra hết hạn/thu hồi trên socket đang mở (SEC-004); chưa kiểm runtime. Rà tuổi thọ/tái xác thực phía máy chủ và hồi quy reconnect. [WEB-05](web-05/source-evidence.md) |

Không mục nào trong báo cáo cho phép tích hợp, đổi score hay duyệt Gate.
