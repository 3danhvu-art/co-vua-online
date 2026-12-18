# WeirdChess · QA 18-12-2026 K · App/CLI

[Phân công K tại `011d58a`](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/public-progress.md#qa-18-12-2026-k). **72/100 · D1 chưa được tính điểm · Gate 01 BLOCKED.** Giữ các FAIL và NOT RUN trước đây.

## APP-K1 · Môi trường cô lập đã kiểm

**5 PASS, 1 NOT RUN** trên F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, Chrome 159.0.8154.60, GoTrue 2.199.0, PostgREST 16.7 và Mailpit 1.31.3. Docker chỉ dùng mạng nội bộ thuộc QA; không publish cổng SMTP, không relay, Chrome chỉ đi loopback. Đích xác nhận và khôi phục của GoTrue trỏ vào đường dẫn `/auth/v1/verify` qua gateway loopback. TTL OTP riêng của stack là 90 giây, TTL phiên 3.600 giây; không sửa đồng hồ hoặc Auth DB để tạo hết hạn.

Một đăng ký giả trên F1a tạo đúng một thư. Kiểm đích trước khi mở mà không sửa liên kết; GoTrue trả 303, toàn bộ hướng về loopback, DB ghi nhận đã xác nhận. Đây là thư **xác nhận đăng ký**, không phải khôi phục. Lượt guard đầu FAIL vì GoTrue chưa chuyển sang cấu hình Mailpit; đã chặn trước khi gửi/mở. [Mốc ban đầu](preflight.md) · [Kết quả K1](app-k1.json) · [Guard ban đầu](app-k1-first.json).

## APP-K2 · Ma trận qua Chrome, GoTrue, PostgREST và Mailpit thật

Dùng đúng [gói runtime WEB-K1](https://github.com/3danhvu-art/co-vua-online/blob/b1ac0b3741fc45fd3c738d53da13609b9fcfc378/reports/r32/web/20261218T123950Z-web-qa-k/early/report.md), chưa áp patch test. Đối chiếu **7/7 checksum của gói sớm**, áp `--check --index` trên bản sao F1a, cây sau áp `29b7207c1abb4fc0e5f5de3275ba73ae755785e2`, build đạt. Chỉ cho Auth QA dùng đích loopback `/reset-password` và kiểm liên kết thư thực có đích đó cùng dữ liệu tương quan PKCE đúng dạng trước khi mở; không sửa liên kết. [Nguồn phiên bản](handoff-provenance.txt).

- **REC-01/02:** Địa chỉ giả có hoặc không có tài khoản cùng HTTP 200 và cùng thông báo UI trung tính. Chỉ ca có tài khoản nhận đúng một thư; hồ sơ yêu cầu chưa có quyền đọc dữ liệu riêng. Không đo side-channel thời gian hay trích nội dung thư.
- **REC-03/04/08:** Liên kết hợp lệ mở đúng form, không tự cập nhật mật khẩu. Thiếu xác nhận nhập lại, không khớp và mật khẩu ngắn đều báo lỗi mà không phát PUT/PATCH mật khẩu. Điều hướng thẳng vào form mà không có ngữ cảnh khôi phục không mở form hoặc cấp phiên.
- **REC-05/07/10:** Đổi mật khẩu được GoTrue trả 200; đăng nhập sạch bằng mật khẩu cũ bị từ chối, mật khẩu mới hoạt động. Hồ sơ vừa đặt lại phải đăng nhập lại. Liên kết đã dùng không mở được form hay tạo phiên trong ngữ cảnh sạch. Đăng ký/xác nhận/đăng nhập vẫn hoạt động trên fixture riêng, không tính là bằng chứng recovery.
- **REC-09: FAIL theo tiêu chí “mọi thiết bị phải đăng nhập lại”.** Trước khi đổi, hai hồ sơ Chrome độc lập của cùng tài khoản đều đã đăng nhập. GoTrue trả **204** cho yêu cầu đăng xuất toàn cục; hồ sơ vừa đặt lại về đăng nhập và không phát lượt đọc tiến độ. Hồ sơ còn lại **vẫn nhận HTTP 200 mới từ PostgREST** khi mở lại Học, cả ngay sau đổi và ở lượt kiểm khoảng **34 giây** sau. Đây không chỉ là dữ liệu cũ trên màn hình. Không quan sát làm mới phiên tự nhiên; đây là cận quan sát, **không** kết luận phiên tồn tại tối đa bao lâu, cũng không ngoại suy ra Socket.IO hay production.

[Lượt chính](app-k2.json) giữ 3 NOT RUN ở phần sau reset vì trình điều khiển Chrome không hoàn tất các quan sát kế tiếp. [Lượt bổ sung](app-k2-session-supplement.json) dùng fixture mới, không gửi lại reset cho tài khoản cũ. [Lượt chuẩn bị fixture bổ sung](app-k2-session-first.json) giữ BLOCKED do tên fixture vượt giới hạn UI; không phát gửi thư/đổi mật khẩu ở lần đó.

### REC-06 · Chưa đủ bằng chứng cùng hồ sơ

Lượt chính mở thư sau thời hạn OTP QA 90 giây (đợi ít nhất 95 giây) và không vào được form hoặc dữ liệu riêng; mật khẩu cũ vẫn đăng nhập được. Giữ dấu PASS của phép quan sát đó. Tuy nhiên, lượt chính **mở ở hồ sơ khác** với nơi yêu cầu, nên verifier PKCE không có sẵn cũng có thể giải thích việc không mở form. Ca bổ sung thực sự dùng **cùng một hồ sơ** và chờ tự nhiên, URL không bị sửa, nhưng trình điều khiển Chrome hết thời gian quan sát trước khi ghi đủ kết quả. [Tóm tắt GoTrue](app-k2-expiry-native-summary.json) chỉ xác nhận có phản hồi chuyển hướng 303 ở lượt đó, không xác nhận riêng mã hết hạn. Giữ **NOT RUN** cho kết luận cùng hồ sơ; không dùng nó để đóng REC-06. [Bằng chứng ca bổ sung](app-k2-expiry-supplement.json).

**Kết luận App:** 8/10 REC có bằng chứng đạt, REC-09 FAIL, REC-06 còn thiếu bằng chứng ở đúng hồ sơ. D1 chưa đủ điều kiện. Gate 01 vẫn BLOCKED, 72/100. Không kiểm SMTP ngoài QA. Đã dọn container, mạng nội bộ và listener của ca thử; DB staging sẵn có vẫn healthy. Không đổi nhánh sản phẩm, merge, deploy, chạm production hoặc chuyển W05/W06/PR2/P04.

[Ma trận](matrix.csv) · [SHA-256](SHA256SUMS).
