# WeirdChess · QA 18-12-2026 L · Báo cáo điều phối và bàn giao

**72/100 · Thay đổi 0 điểm · D1 0/2 · Gate 01 BLOCKED.** Đây là đối chiếu QA K và phân công QA L, không phải kết quả chạy QA L.

## Nguồn và đối chiếu

| Nguồn | Bản ghim | Đối chiếu của điều phối |
| --- | --- | --- |
| [Mốc QA K](https://github.com/3danhvu-art/co-vua-online/blob/011d58aeb2bebdf73e972ec59c5470f531f0b406/reports/public-progress.md#qa-18-12-2026-k) | `011d58a` | Tiêu chí D1: sau đặt lại mật khẩu thành công, phải đăng nhập lại trên tất cả thiết bị, kể cả máy vừa đặt lại. Chưa duyệt khoảng chờ cho phiên cũ. |
| [AI Web](https://github.com/3danhvu-art/co-vua-online/blob/07c08acd0b7a89e496389c9b4b7de63ffa4c2795/reports/r32/web/20261218T123950Z-web-qa-k/final/report.md) | `07c08ac` | 14/14 SHA-256 khớp; build đạt, 15/15 ca giả lập và 97/97 hồi quy tập trung theo báo cáo. Full suite NOT RUN. Không dùng làm bằng chứng quyền ở dịch vụ thật. |
| [App/CLI](https://github.com/3danhvu-art/co-vua-online/blob/8900062b7d902cc5bedcae183fe6bb88348aa78c/reports/r32/phase-b/20261218T123945Z-app-cli-qa-k/report.md) | `8900062` | 11/11 SHA-256 khớp. 8/10 ca REC đạt ở tầng QA cô lập. Giữ mọi FAIL/NOT RUN gốc. |
| [Gói runtime WEB-K1](https://github.com/3danhvu-art/co-vua-online/blob/b1ac0b3741fc45fd3c738d53da13609b9fcfc378/reports/r32/web/20261218T123950Z-web-qa-k/early/report.md) | `b1ac0b3` | F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, cây chạy `29b7207c1abb4fc0e5f5de3275ba73ae755785e2`, DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. WEB-K2 chỉ thêm test, không dùng làm runtime App. |

Trước báo cáo này, so với mốc điều phối K, nhánh báo cáo chỉ thêm 36 tệp của Web/App QA K. Điều phối đọc lại hiện vật GitHub; không chạy lại ứng dụng.

## Kết luận REC

| Ca | Trạng thái | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| REC-01–05, 07–08, 10 | PASS theo phạm vi App K | [Ma trận K](https://github.com/3danhvu-art/co-vua-online/blob/8900062b7d902cc5bedcae183fe6bb88348aa78c/reports/r32/phase-b/20261218T123945Z-app-cli-qa-k/matrix.csv). Không suy rộng thành kiểm hồi quy toàn hệ thống, SMTP ngoài QA hoặc đạt D1. |
| REC-06 | NOT RUN cho tiêu chí đầy đủ | Lượt mở bằng hồ sơ khác không bác bỏ nguyên nhân thiếu xác minh cùng trình duyệt. Lượt đúng hồ sơ hết thời gian; [bằng chứng Auth đã lọc](https://github.com/3danhvu-art/co-vua-online/blob/8900062b7d902cc5bedcae183fe6bb88348aa78c/reports/r32/phase-b/20261218T123945Z-app-cli-qa-k/app-k2-expiry-native-summary.json) chỉ có chuyển hướng 303, không chứng minh hết hạn. |
| REC-09 | FAIL | [Bằng chứng đã lọc](https://github.com/3danhvu-art/co-vua-online/blob/8900062b7d902cc5bedcae183fe6bb88348aa78c/reports/r32/phase-b/20261218T123945Z-app-cli-qa-k/app-k2-session-supplement.json) ghi nhận một lượt đọc mới vẫn thành công ở +34.032 ms tính từ cập nhật mật khẩu, dù đăng xuất toàn cục trả 204. Đây là cận dưới quan sát, không phải thời hạn tối đa. Làm mới phiên tự nhiên, Socket.IO và production chưa được chứng minh. |

## QA L · Hai đầu việc độc lập

- **WEB-L1 · Đề xuất, không áp vào sản phẩm.** Xác định nơi máy chủ kiểm quyền cho dữ liệu riêng qua HTTP và kết nối đang mở. Chỉ xác nhận hoàn tất khi quyền truy cập mới của phiên trước đặt lại đã bị chặn; giữ riêng trạng thái đã đổi mật khẩu và kết thúc phiên chưa xác nhận. Xử lý tiếp bước kết thúc một cách an toàn mà không đổi mật khẩu lần hai. Không dùng giảm TTL hoặc chuyển giao diện về Đăng nhập thay cho bằng chứng server. Chuẩn bị ma trận mô phỏng và nêu phần cần QA thật trên bản vá đã được duyệt. [Supabase Auth](https://supabase.com/docs/guides/auth/sessions) · [Supabase Realtime](https://supabase.com/docs/guides/realtime/authorization) · [Socket.IO](https://socket.io/docs/v4/middlewares/).
- **APP-L1 · REC-06.** Nếu có đúng stack QA cô lập, chạy qua luồng bình thường bằng tài khoản giả: thư hết hạn tự nhiên mở trong hồ sơ yêu cầu; thư còn hạn làm đối chứng ở hồ sơ yêu cầu của nó. Dành đủ thời gian cho bộ chạy và chờ theo mốc phát hành/nhận thư, không sửa thư hay đồng hồ. Ghi kết quả giao diện và xác nhận dịch vụ đã lọc nếu có; không tính 303 đơn lẻ là PASS. Không có stack đủ điều kiện thì ghi BLOCKED/NOT RUN. Chỉ đọc lại REC-09 từ bằng chứng K; phần kiểm bản sửa chờ candidate được duyệt riêng.

**Tiêu chí nghiệm thu dự kiến:** Sau xác nhận hoàn tất, phiên cũ không thực hiện thao tác mới hay nhận dữ liệu riêng mới, phiên đăng nhập mới hoạt động và tài khoản khác không bị ảnh hưởng. Dữ liệu đã nhận hoặc thao tác đã ghi trước mốc đó không thể thu hồi. Không tính điểm từ bản đề xuất, mock hoặc thiếu đầu vào.

Chỉ thêm báo cáo, ma trận và checksum đã lọc trên `reports/gate01`; không ghi thông tin đăng nhập, thư, token, cookie, HAR hay log thô. Không đụng production, Render, nhánh sản phẩm, quyền/schema, DB35, PR, merge hoặc deploy. W04 vẫn mở; W05, W06, PR2 và P04 vẫn dừng.
