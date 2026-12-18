# WeirdChess · QA 18-12-2026 I · App/CLI

Phân công: [QA I, 5670721](https://github.com/3danhvu-art/co-vua-online/blob/56707217095552dbc80dd72430c338d5e1534b22/reports/public-progress.md#qa-18-12-2026-i). **70/100 · Gate 01 BLOCKED.** Gửi bằng chứng để điều phối xét D2; không tự chốt D2 hoặc thay điểm. Giữ riêng lỗi Web B3 gốc, W04-W01 (`40P01`) và các FAIL/NOT RUN trước.

App dùng Windows Docker QA, Chrome và GoTrue/PostgREST/PostgreSQL thật. Web F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4` và DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c` (34 migration). Không ghép thêm đề xuất. Dữ liệu và tài khoản giả, dịch vụ nội bộ, Chrome chỉ truy cập loopback. Không sửa quyền, mã chạy hoặc nhánh sản phẩm.

## APP-I1 · Liên lạc sau chặn: 23/23 ở lớp đã kiểm

- **Dịch vụ:** A chặn B; dùng chính phiên GoTrue hợp lệ của A và B qua bộ kiểm thử tích hợp trực tiếp tới PostgREST. Cả sáu yêu cầu (kết bạn, nhắn tin và mời đấu; mỗi loại hai chiều) trả HTTP 400, `P0001 / unavailable`. Mỗi lượt không tạo bản ghi liên lạc/lời mời hay thông báo; hai tin cũ nguyên vẹn, cả hai chủ thể vẫn đọc được. Hai lời mời có sẵn chuyển từ chờ sang hủy do thao tác chặn, không phải do sáu lượt kiểm.
- **Đối chứng:** C/D chưa kết bạn và chưa chặn trả `not_friends` khi nhắn/mời đấu, khác với `unavailable`. Lời kết bạn hợp lệ hoạt động mỗi chiều trên cặp đối chứng; sau khi trở thành bạn, hai chiều gửi tin và mời đấu đều thêm đúng một bản ghi và một thông báo mỗi lần.
- **Chrome và gateway:** Hai phía A/B tìm nhau không có kết quả, không phát sinh lệnh liên lạc từ UI. Đối chứng C/D tìm thấy nhau. Không ép nút đã khóa, không chỉnh yêu cầu trình duyệt hay giả mạo phiên. Hành vi gửi mới của UI/gateway không được gọi và vẫn **NOT RUN** ở lớp đó; sáu mã từ chối là bằng chứng của chính PostgREST, không phải gateway. Không chạy WebSocket hay lặp kiểm replay.
- Lượt chuẩn bị đầu dừng ở truy vấn đối soát fixture (kiểu UUID và text); không gửi lệnh liên lạc và giữ **NOT RUN**. Chỉ sửa truy vấn kiểm thử rồi dùng tài khoản giả khác. Tài nguyên QA của I1 đã dọn, DB staging sẵn có báo healthy.

[Bằng chứng I1](app-i1.json) · [Lượt chuẩn bị đầu](app-i1-first.json).

## APP-I2 · Tạm dừng sớm khi phản hồi còn hiệu lực: 5 PASS, 1 NOT RUN

- Kiểm nhịp tự nhiên trước khi mua: hai phản hồi chế độ liên tiếp cách 20.028 ms. Chỉ xác nhận một lần khi ước lượng lượt kiểm tiếp theo còn 4.484 ms. Checkout native đã ghi ở +557 ms, sau đó mới chuyển Shop sang tạm dừng ở +852 ms.
- Nút Mua khóa ở +43 ms. Chrome nhận HTTP 200 với chế độ tạm dừng mới ở +4.436 ms; banner hiện ở +4.444 ms khi hộp còn mở và nút vẫn khóa. Hộp đóng +4.462 ms, nhả phản hồi +4.689 ms (trước cả mốc ngắt QA 8 giây và timeout ứng dụng 10 giây), Chrome nhận checkout HTTP 200 +4.699 ms, không hủy yêu cầu. Biên nhận gốc hiện +4.702 ms.
- Mẫu DOM ngay khi biên nhận hiện vẫn là ví **60.000**; DB đã là **28.000**. Observer dừng ở mẫu đó nên **chưa xác minh ví có tự cập nhật sau đó trên cùng trang**. Giữ NOT RUN của điều kiện gộp biên nhận + ví. Không gọi đây là ví sai vĩnh viễn, cũng không đánh dấu toàn bộ ca đã đạt. Đối soát native đúng một checkout, một bút toán −32.000, 6 món và 1 skin.

## APP-I3 · Hết hạn và tra lại biên nhận chỉ đọc: 6/6

Dùng tài khoản và dữ liệu giả riêng. Xác nhận một lần, native ghi trước khi Shop tạm dừng. Giữ phản hồi qua mốc ứng dụng tự kết thúc: ghi được `AbortSignal/TimeoutError` +10.143 ms và sự kiện `requestfailed` (aborted) của Chrome +10.146 ms; giao diện vẫn hiện giao dịch đang chờ. Tải lại thông thường trong lúc Shop tạm dừng chỉ phát sinh một lượt tra biên nhận, không đặt mua lại. Kết quả khớp mã biên nhận gốc; UI hiện biên nhận và ví **28.000**. Native xác nhận đúng một bút toán −32.000 và đủ 6 món + 1 skin. Không suy ra giao dịch SQL chạy chồng nhau.

[Lượt Shop chính](app-i-shop.json) · [NOT RUN chuẩn bị](app-i-shop-initial.json) · [Chẩn đoán gateway QA, không mua](app-i-shop-gateway-not-run.json). Bộ chuẩn bị cũ trỏ sai địa chỉ dịch vụ trong bản sao; chỉ sửa gateway QA, không sửa sản phẩm. Cả stack I1 và Shop đã dọn container/network/listener thuộc phạm vi; DB staging sẵn có vẫn healthy.

[Ma trận](matrix.csv) · [SHA-256](SHA256SUMS) · [Cây và môi trường](provenance.txt). Không merge, deploy, đổi Render, chạm production hay chuyển W05/W06/PR2/P04.
