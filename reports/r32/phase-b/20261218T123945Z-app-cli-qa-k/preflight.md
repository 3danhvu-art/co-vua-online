# QA K · App/CLI · checkpoint APP-K1

Phân công tại `011d58aeb2bebdf73e972ec59c5470f531f0b406`. DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. Baseline F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, chưa có WEB-K1 tại lần đọc đầu. Chỉ là mốc môi trường, **không nghiệm thu khôi phục**.

5 kiểm tra đạt: Chrome, GoTrue, PostgREST, DB34 và Mailpit trong mạng nội bộ Docker dùng một lần; không publish cổng dịch vụ/SMTP và không relay. Redirect cấu hình cho xác nhận và phục hồi về loopback QA. Một đăng ký giả bằng UI tạo một thư; kiểm đường dẫn và đích trước khi mở; Chrome ghi nhận 303, chuỗi chuyển hướng stay loopback, PostgreSQL ghi nhận đúng một tài khoản đã xác nhận. Không sửa URL thư. Baseline không có luồng khôi phục; thư/redirect khôi phục thật và toàn bộ REC chưa chạy.

[Lượt chuẩn bị đầu](app-k1-first.json) giữ FAIL: guard chạy trước khi Auth Mailpit sẵn sàng, không gửi và không mở thư. [Kết quả K1](app-k1.json) là lượt sau khi kiểm đúng cấu hình. OTP 90 giây và phiên 3.600 giây là cấu hình QA ghim lúc dựng; không sửa đồng hồ hoặc dữ liệu Auth để tạo hết hạn. Không suy ra SMTP ngoài QA hoặc thu hồi phiên production.

Đang kiểm nhánh báo cáo để nhận gói Web; Gate 01 vẫn BLOCKED.
