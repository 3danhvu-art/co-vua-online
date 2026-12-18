# WeirdChess · QA 18-12-2026 G · App/CLI

- Phân công: [QA G tại `f228489`](https://github.com/3danhvu-art/co-vua-online/blob/f228489893d4347bb18f5c1e326cbb208cf3cde1/reports/public-progress.md#qa-18-12-2026-g).
- Mốc điều phối giữ nguyên: **70/100 · Gate 01 BLOCKED · D2 chưa đóng**. Kết quả dưới đây chỉ dành cho bản sao kiểm thử; không tự duyệt Gate hoặc xóa kết quả trước.
- Hạ tầng: Windows Docker Desktop, Chrome headless 159.0.8154.60, GoTrue, PostgREST và PostgreSQL thật. Dịch vụ trong mạng nội bộ Docker dùng một lần; Chrome chỉ truy cập loopback. Dữ liệu giả, không sử dụng phiên, tài khoản, kho trình duyệt hay DB đang dùng.

## APP-G1 · Tách tiến độ trên WEB-F1a: 16/16 + 7/7 xác nhận bổ sung

Bản Web cuối `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. Kiểm SHA-256 của cả 4 patch F1/F1a; từng lần `git apply --check --index` và giá trị cây khớp với điều phối; build đạt. Không dùng patch test QA G của AI Web.

- **Giao diện:** A → đăng xuất → B → tải lại B → A trong cùng hồ sơ Chrome, và tab đồng phiên. Hai tài khoản có dấu nhận biết khác nhau ở Sảnh, Sự kiện, Học, trang Khóa học và Câu đố. 60 mẫu DOM thay đổi trên các lượt xem đã ghi, không mẫu nào mang tiến độ của chủ trước hoặc số liệu khách/kho cũ trên màn hình đã xác minh của A/B. Mẫu trung tính khi đang nạp không được tính là dữ liệu chủ khác. Sảnh dùng nút chuyển banner qua thao tác thường; không có kết luận cho các banner chưa hiển thị.
- **Đăng xuất đang mở màn hình:** chạy riêng với năm tab mở trên năm màn hình, đăng xuất từ tab điều khiển. Sảnh, Học, Khóa học, Câu đố về form đăng nhập; Sự kiện chuyển sang số liệu khách giả, không quay lại số liệu A. Không thấy yêu cầu đọc/ghi tiến độ mới sau các điểm chốt quan sát ở các tab đó.
- **Kho cục bộ và dữ liệu thật:** kho giả không rõ chủ và kho giả của khách giữ nguyên, không nhập vào A/B. Các lượt GET đã quan sát về đúng chủ. Lượt chuyển tài khoản không tạo POST. Ca lưu riêng dùng tài khoản giả S và Chrome context riêng trong DB34 QA: làm một bài theo thao tác UI chuẩn, một POST HTTP 201, đúng một hàng cho S, hàng A và B giữ nguyên. Hàng đối chứng được đọc trực tiếp từ PostgreSQL. Bộ lọc QA chỉ cho duy nhất payload hợp lệ của S đi qua; **không** dùng kết quả này để suy ra DB sẽ tự từ chối một POST sai chủ.
- **Độ bao phủ:** observer cập nhật theo biến đổi DOM và kiểm tra khi ổn định. Không chứng minh các frame ngoài mẫu, mọi ngôn ngữ/trình duyệt, phản hồi A bị trả muộn theo mọi lịch biểu hay mọi dữ liệu lịch sử. Các lần đầu NOT RUN được giữ: bridge từ chối do nhãn harness cũ; sau đó tour chào mừng che nút đổi banner, không phải lỗi tiến độ. Bỏ qua tour bằng nút UI chuẩn rồi mới kiểm lại.

## APP-G2 · Form đăng ký với GoTrue và Mailpit: 3/3 ở lượt kiểm lại

Cùng cây Web/DB. Dùng một phiên giả đã thu hồi để tạo ca khách chưa được xác định: Chrome gửi yêu cầu làm mới bình thường; GoTrue thật trả HTTP 400 và harness chỉ giữ thời điểm giao phản hồi để nhập form. Trước và sau khi giải phóng phản hồi, tên, email, mật khẩu, tiêu điểm và nút gửi giữ nguyên; không có yêu cầu đăng ký tự gửi. Một lần bấm hợp lệ: nút khóa khi chờ, một POST browser, một POST tới GoTrue, HTTP 200. PostgreSQL có đúng một tài khoản mới chưa xác nhận. Mailpit nội bộ nhận đúng một thư gửi đến tài khoản giả, ứng dụng hiện thông báo xác nhận. Không bấm liên kết xác nhận, không kiểm SMTP bên ngoài hay khôi phục mật khẩu.

Lượt đầu giữ nguyên **FAIL do phép chấm của harness**: bộ chấm so số HTTP 400 với boolean; dữ liệu gốc đã ghi đủ các điều kiện DOM đúng, nhưng dừng trước gửi (**NOT RUN**). Chỉ sửa điều kiện chấm để kiểm lại, không sửa app và không lặp đăng ký.

## APP-G3 · Đối soát Shop trước reload: 8/8

Chạy sau G1/G2, trên cây Shop riêng `ee62e09515a504e26c1ea681a9da364629c75223` và DB34 dùng một lần, fixture mới. Ghi DOM trước click. Cùng phiên báo giá, giá gói từ **32.000 → 32.800**; người dùng xác nhận báo giá mới đúng một lần. RPC thật trả HTTP 200 /`committed`; DB có đúng một biên nhận, một bút toán **−32.800**, 6 quyền lợi và 1 skin, ví từ 60.000 xuống **27.200**.

Không điều hướng, tải lại hay mua lại. Trên cùng trang sau click: khung chờ ở +42 ms, biên nhận thành công ở +92 ms, ví mới ở +115 ms, đủ quyền sở hữu ở +195 ms (tính từ lúc bắt đầu quan sát, không phải độ trễ mạng). Cửa sổ quan sát 8 giây. [NOT RUN của APP-F3](https://github.com/3danhvu-art/co-vua-online/blob/a89477ef43d9b97e703a638a562f3f013d1b4f9a/reports/r32/phase-b/20261218T073227Z-app-cli-qa-f/report.md) được giữ nguyên.

## Bằng chứng và giới hạn

- [Ma trận](matrix.csv) · [SHA-256](SHA256SUMS) · [Cây và môi trường](provenance.txt).
- [G1 đổi tài khoản và lần lưu](app-g1-filtered.json) · [G1 đăng xuất khi mở năm màn hình](app-g1-logout-routes.json) · [G2 GoTrue/Mailpit](app-g2.json) · [G3 Shop](app-g3.json).
- Dọn container, mạng nội bộ và listener loopback thuộc hai stack QA; xóa fixture phiên đã thu hồi. DB staging sẵn có vẫn healthy. Không truy cập production, không đổi Render/quyền DB/nhánh sản phẩm, không merge hoặc deploy. W05/W06/PR2/P04 vẫn dừng.
