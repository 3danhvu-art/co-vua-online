# WeirdChess · QA 18-12-2026 H · App/CLI

Phân công: [QA H, b6bf3ab](https://github.com/3danhvu-art/co-vua-online/blob/b6bf3ab3dca19cce4507671d5aba1bbb31f8e8c2/reports/public-progress.md#qa-18-12-2026-h). **70/100 · Gate 01 BLOCKED · D2 còn mở.** Không tự tính lại điểm hoặc xoá FAIL/NOT RUN, kể cả W04-W01 (40P01) và lỗi ShopPage B3 gốc.

Dùng Windows Docker Desktop và các bản sao độc lập của Web F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4` và DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c` (34 migration). Không áp thêm patch Shop, Chat, Lịch sử hoặc patch test G. Không đổi mã ứng dụng, quyền DB hay migration. Dịch vụ nội bộ trong mạng cô lập và đầu vào giả. Không dùng dữ liệu hay tài khoản thật.

## APP-H2 · Phạm vi đọc tiến độ qua PostgREST thật: 6/6

| Vai trò | HTTP qua gateway QA | HTTP trực tiếp từ PostgREST | Kết quả |
| --- | --- | --- | --- |
| A (đăng nhập GoTrue thật) | 200 | 200 | 1 hàng, đúng chủ và dữ liệu A |
| B (đăng nhập GoTrue thật) | 200 | 200 | 1 hàng, đúng chủ và dữ liệu B |
| C (chưa có tiến độ) | 200 | 200 | Rỗng |
| Khách (anon) | 401 | 401 | Native từ chối, không phải gateway chặn |

Cùng một GET thường trên bảng, chọn các cột cần đối soát nhưng không lọc theo ID để tránh chứng minh nhầm bộ lọc ứng dụng. Dùng phiên thật của đúng người dùng giả trên cả hai đường. Hai hàng fixture còn nguyên về số lượng trước/sau; trong lượt đọc không gửi ghi hoặc dùng phiên sai chủ. Kết quả không mở rộng sang quyền ghi hoặc cột ngoài mẫu. [Bằng chứng](app-h2.json).

## APP-H3 · Vòng đời tài khoản trên GoTrue + Mailpit: 7/7 ở bản sao đã cấu hình đúng

- Lượt đầu giữ **FAIL/NOT RUN**: GoTrue trong stack QA phát thư dùng `/verify` thay vì đường dẫn `/auth/v1/verify` mà gateway QA phục vụ. Trình kiểm dừng trước khi mở. Không sửa đường dẫn bên trong thư hay dùng lại thư đó.
- Trên DB34 và Mailpit rỗng mới, cấu hình riêng GoTrue QA cho đường dẫn xác nhận đúng gateway (`GOTRUE_MAILER_URLPATHS_CONFIRMATION`). Không đổi app, DB hay hạ tầng thường dùng. Đã xác minh SMTP chỉ trỏ đến Mailpit trong mạng Docker nội bộ, không publish cổng, không chuyển tiếp.
- Một lần gửi đăng ký trên Chrome: GoTrue HTTP 200, đúng một tài khoản chưa xác nhận và đúng một thư. Đăng nhập trước xác nhận bị GoTrue trả 400 `email_not_confirmed`. Sau khi kiểm origin của liên kết và đích chuyển hướng đều là loopback QA, Chrome mở đúng một lần; GoTrue trả 303, PostgreSQL ghi nhận tài khoản đã xác nhận.
- Liên kết khởi tạo phiên tự động. Sau khi đăng xuất phiên đó, đăng nhập bằng mật khẩu đúng một lần (HTTP 200), tải lại vẫn có phiên, đăng xuất lần cuối về khách và `/learn` yêu cầu đăng nhập. Mailpit vẫn chỉ có một thư trong lượt hoàn tất. SMTP ngoài QA, khôi phục mật khẩu và các dịch vụ email thật không được kiểm.

[Bằng chứng vòng đời](app-h3.json) · [Lượt đầu](app-h3-first.json) · [Dạng đường dẫn, không chứa liên kết](app-h3-first-link-shape.json). Dịch vụ QA đã dọn, DB staging sẵn có vẫn healthy.

## APP-H1 · Checkout đã ghi khi Shop chuyển tạm dừng: quan sát được một phần

Chạy Chrome headless 159.0.8154.60 trên F1a/DB34 riêng. Lượt chuẩn bị đầu không qua điều kiện quan sát trước click nên **NOT RUN** và không mua. Lượt tiếp theo chỉ một lần xác nhận gói giá 32.000 từ UI thường. Harness giữ phản hồi **sau khi** lệnh native đã HTTP 200 và DB ghi xong, không giữ khóa SQL. Sau đó chuyển Shop sang tạm dừng bằng dữ liệu điều khiển QA; trang Shop nhận revision tạm dừng 2 qua truy vấn bình thường khi người dùng trở lại tab, không reload.

- Timeline DOM tính từ mẫu trước click: nút Mua được khóa khi hộp vẫn mở (+115 ms); nút biến mất (+10.143 ms); hộp đóng (+10.155 ms); thông báo tạm dừng xuất hiện (+18.725 ms). Hộp đóng trước khi nhả phản hồi, **nhưng cũng trước khi trình duyệt quan sát Shop tạm dừng**. Thời điểm phù hợp với giới hạn chờ 10 giây trong mã, chưa có sự kiện thất bại của request để xác nhận nguyên nhân. Không kết luận trạng thái tạm dừng gây đóng hộp hoặc ca B3 gốc đã được giải quyết.
- Trước khi nhả, DOM vẫn hiện ví 60.000 và chưa có biên nhận. Trình kiểm không nhận được phản hồi gốc trong cửa sổ quan sát sau khi nhả: **NOT RUN cho đối soát DOM sau nhả**. Không reload, không truy xuất lại biên nhận qua UI và không mua lần hai. Đối soát DB độc lập sau đó: đúng 1 checkout có biên nhận, 1 bút toán −32.000, ví 28.000, 6 món và 1 skin. Không suy ra giao dịch SQL chồng nhau.
- [Lần chuẩn bị](app-h1-first.json) · [5 kết quả quan sát và 1 NOT RUN](app-h1.json) · [Đối soát DB cuối](app-h1-final-ledger.txt) · [Dấu vết build](app-h1-build.txt). Tài nguyên QA riêng đã dọn; DB staging sẵn có vẫn healthy.

[Ma trận](matrix.csv) · [SHA-256](SHA256SUMS) · [Cây và môi trường](provenance.txt). Chỉ thêm báo cáo và bằng chứng đã lọc vào nhánh báo cáo. Không merge, deploy, chạm production hoặc đổi Render; W05/W06/PR2/P04 vẫn dừng.
