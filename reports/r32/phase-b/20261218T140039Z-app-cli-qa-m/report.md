# WeirdChess · QA 18-12-2026 M · APP-M1

**PASS: sau khi thư reset hết hạn, bấm “Forgot password” một lần mở đúng trang yêu cầu thư mới.** Kiểm trên Windows Chrome với native GoTrue, Mailpit, PostgREST và PostgreSQL DB34 cô lập. [Ma trận](matrix.csv) · [Đo đã lọc](app-m1.json) · [Phiên bản](provenance.json) · [SHA-256](SHA256SUMS).

## Ca chạy

1. Tạo một tài khoản giả mới, xác nhận qua Mailpit nội bộ. Đối chứng ban đầu trên trang yêu cầu: đúng đường dẫn, tiêu đề tiếng Anh “Forgot password”, ô email hiển thị và nhập được, nút “Send reset link” bật. Bấm gửi đúng một lần; GoTrue ghi HTTP 200 lúc 14:02:56.715 UTC, Mailpit quan sát đúng một thư khôi phục lúc 14:02:58.040 UTC.
2. Với hạn QA 90 giây, chờ tự nhiên **97,012 giây** kể từ khi thấy thư. Mở nguyên link lúc 14:04:35.051 UTC trên chính trang và hồ sơ đã yêu cầu. GoTrue HTTP 303 với **`otp_expired`**, không có mã chuyển tiếp. Hiện thông báo hết hạn và không hiện form đổi mật khẩu.
3. Bấm đúng một lần vào liên kết đang hiển thị, không tải lại hoặc gõ địa chỉ thay thế. Mốc UTC và độ trễ đo từ lúc bắt đầu thao tác:

   | Mốc | UTC | Từ lúc bấm |
   | --- | --- | ---: |
   | Bắt đầu bấm | 14:04:36.463 | 0 ms |
   | Chrome đến đúng `/forgot-password`, cùng origin QA | 14:04:36.567 | 104 ms |
   | Form sẵn sàng, đã xác minh nhập được | 14:04:37.139 | 676 ms |

   Tiêu đề đúng tiếng Anh, ô email nhập được, nút gửi hiện và bật, khớp đối chứng ban đầu. Không bấm gửi lần hai. Hai thời lượng là một mẫu quan sát của bộ chạy, không phải ngưỡng hiệu năng.
4. Cuối ca có **1** POST yêu cầu khôi phục, **0** lệnh ghi mật khẩu, **0** lượt đổi mã PKCE. Một phép kiểm tách riêng sau khi đo form mở trang riêng qua luồng bình thường và bị đưa về Đăng nhập, **0** lượt đọc dữ liệu riêng HTTP 200. Không gửi thử mật khẩu mới hay kiểm lặp lại REC-09.

## Phiên bản và tái lập

[Mốc điều phối QA M](https://github.com/3danhvu-art/co-vua-online/blob/7695fbbb0a8eff79e0748196bf1aa0cabe5b15e5/reports/public-progress.md#qa-18-12-2026-m). Bản dùng Web K1 trên F1a, cây `29b7207c1abb4fc0e5f5de3275ba73ae755785e2`; checksum patch khớp; không ghép WEB-K2. DB34 cây `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, 34 migration. Chrome headless 159.0.8154.60; GoTrue 2.199.0, Mailpit 1.31.3, PostgREST 16.7 và PostgreSQL image 17.12.0.006. Dịch vụ chỉ trong Docker network internal, bridge Windows chỉ loopback, SMTP chỉ đến Mailpit và không chuyển tiếp. Không ghi địa chỉ, liên kết hoặc nội dung thư, giá trị mã, token, cookie hay dữ liệu định danh.

Để tái lập: dùng đúng hai cây ghim với Auth/Mailpit cô lập và OTP 90 giây; tạo và xác nhận một tài khoản giả; mở trang yêu cầu và chụp trạng thái logic của heading, input, submit; gửi một thư. Ghi thời điểm quan sát thư, chờ 97 giây tự nhiên, xác minh liên kết QA và mở không đổi trong hồ sơ yêu cầu. Ghi loại phản hồi GoTrue, xác nhận thông báo hết hạn và không có form reset. Bấm một lần rồi chờ đồng thời đường tới đúng origin, heading đúng, input nhập được và nút bật; cuối cùng kiểm số yêu cầu và phiên. Không dùng tải lại hoặc nhập đường dẫn để thay thao tác bấm. [Dọn tài nguyên chỉ thuộc lượt M](cleanup.json).

## Giới hạn và kết quả giữ nguyên

Lượt M không lặp thư còn hạn đã có bằng chứng ở [QA L](https://github.com/3danhvu-art/co-vua-online/blob/aee65b70321ace73318b3ef69c5293742c370b8d/reports/r32/phase-b/20261218T132920Z-app-cli-qa-l/report.md) và không sửa kết quả gốc L. REC-09 QA K giữ **FAIL**; không chạy hay áp bản sửa REC-09, không kiểm thu hồi Realtime/Socket.IO hoặc SMTP ngoài QA. Giữ tất cả FAIL, BLOCKED, NOT RUN cũ. **Gate 01 BLOCKED; 72/100, D1 0/2 tại mốc điều phối.** Không tự cộng điểm hoặc duyệt Gate. Không sửa candidate, nhánh sản phẩm, schema/quyền, không tạo DB35, merge, deploy, đổi Render, chạm production hay mở W05/W06/PR2/P04.

