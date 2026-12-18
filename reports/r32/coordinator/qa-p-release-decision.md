# WeirdChess · Kết luận QA P trước khi đưa lên web chính

**19/12/2026 (UTC+7) · Chưa duyệt phát hành D2 hoặc F1/F1a.** Giữ Gate 01 BLOCKED, tiến độ toàn lộ trình 72/100. Xét riêng từng bản. D2 được ưu tiên xét lại ngay khi có hồ sơ đích. Không cần chờ F1/F1a.

## Phạm vi đối chiếu

- [Phân công QA P](qa-p-main-candidates-review.md) · [Web e3930b1](../web/20261218T193346Z-web-qa-p/report.md) · [App/CLI f417fd3](../phase-b/20261218T193600Z-app-cli-qa-p/report.md) · [Ma trận Web](../web/20261218T193346Z-web-qa-p/matrix.tsv) · [Ma trận App](../phase-b/20261218T193600Z-app-cli-qa-p/app-runtime-matrix.csv).
- [main #120](https://github.com/3danhvu-art/co-vua-online/commit/4213100d46a2c91ea1e4d76e1318ee072ba91161) vẫn ở `4213100d46a2c91ea1e4d76e1318ee072ba91161`. Đã đối chiếu 12/12 SHA-256 của Web, 14/14 của App, 8/8 tệp vá đầu vào, lockfile và hai mã cây. Chạy lại Vitest tập trung, Node 22.24.0, 2 worker. Kết quả Chrome và dịch vụ Docker dưới đây lấy từ hồ sơ hai nhóm.
- Ma trận App có 55 dòng gồm 47 PASS, 1 FAIL, 3 BLOCKED và 4 NOT RUN. Có các lượt kiểm lại và chuẩn bị dữ liệu. Không dùng tỷ lệ này để tính điểm hay thay cho quyết định phát hành.

## D2 · Đạt trên DB34 QA, còn thiếu xác nhận đích

Cây `1881ddb9010ba55fa9bc083e08b589602a8de653` đạt 11/11 khi kiểm lại. Web đã so 50 ván mới nhất từ 53 hàng giả. App kiểm hai ván trên DB34 qua Chrome và PostgREST với hai người chơi đổi màu, phát lại đến cuối, người ngoài ván nhận danh sách rỗng và khách không gọi games. [Lượt đầu](../phase-b/20261218T193600Z-app-cli-qa-p/d2-D-first.json) không thu được thân phản hồi của A. [Lượt bổ sung A](../phase-b/20261218T193600Z-app-cli-qa-p/d2-D-target.json) đạt trên cùng mã cây và cùng mã băm index. Giữ kết quả lỗi bộ đo ban đầu.

**Điểm cần phân biệt** — Trường `schema.source` trong `d2-D-target.json` ghi `QA DB34 only`. Tệp này kiểm lại tài khoản A. Chưa có xác nhận schema của môi trường web chính. D2 gọi đích danh các cột, nên thiếu một cột có thể làm hỏng cả truy vấn dù bản cũ vẫn đọc được.

**Đầu vào cần để xét lại D2** — Đầu mối phụ trách hạ tầng cung cấp bằng chứng đã lọc, được phép sử dụng, ghi nguồn, thời điểm, phiên bản schema và liên hệ với đích Supabase mà bản web phát hành sử dụng. Đối chiếu từng mục sau, không cần dữ liệu người chơi.

| Nội dung | Điều cần xác nhận |
| --- | --- |
| 13 cột games | `id`, `white_id`, `moves`, `winner`, `reason`, `white_before`, `white_after`, `black_before`, `black_after`, `finished_at`, `rated`, `integrity_reason`, `time_control` |
| 2 quan hệ | PostgREST nhận diện `games_white_id_fkey` và `games_black_id_fkey` đến `profiles(display_name)` |
| Quyền đọc | Quyền SELECT và RLS hiện hành cho phép đọc đúng lịch sử của người tham gia, giữ giới hạn với người ngoài ván và khách. Xác nhận khả năng đọc tên hồ sơ theo quyền đã thiết kế |

Sau khi có bằng chứng, đối chiếu lại nền, phạm vi hai tệp D2 và phương án quay lui. Trình duyệt phát hành riêng trước merge. [Workflow Cloudflare](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/.github/workflows/deploy-web.yml#L3-L13) tự chạy với thay đổi `web/**` trên `main`. Không gộp F1 hay các sửa đổi hiệu ứng.

## F1/F1a · Chưa đủ bằng chứng chuyển phiên bản và quay lui

Cây `878199a9e00e860bbc7dd23a552fb7eee5580b7f` đạt 85/85 khi kiểm lại. [Đổi tài khoản cùng bản](../phase-b/20261218T193600Z-app-cli-qa-p/app-f1.json) không sinh yêu cầu ghi. [Lưu thường](../phase-b/20261218T193600Z-app-cli-qa-p/app-f1-single-save.json) và [lưu có phản hồi trễ](../phase-b/20261218T193600Z-app-cli-qa-p/app-f1-delay-save.json) mỗi lượt có một lần ghi hợp lệ, một hàng đúng chủ, HTTP 201 và các hàng đối chứng giữ nguyên.

[Tab cũ/mới](../phase-b/20261218T193600Z-app-cli-qa-p/app-f1-extra.json) chỉ đọc cùng một chủ trong hồ sơ sạch, không có lần thử ghi. Phản hồi trễ được thử khi vẫn cùng chủ. Chưa kiểm được thao tác từ tab cũ đang chờ ghi hoặc phản hồi của A về sau khi chuyển sang B. Chưa có cơ chế đã kiểm chứng để ngừng ghi từ bản cũ trước khi chuyển hoặc quay lui.

- **Web** — Theo [phương án tương thích](../web/20261218T193346Z-web-qa-p/rollback.md), đề xuất bản quay lui vẫn giữ kho theo môi trường và chủ, trạng thái chưa đồng bộ khi ngoại tuyến và khi lưu cục bộ thất bại. Giữ nguyên dữ liệu cũ không xác định chủ. Thông báo tải lại không chặn được lệnh ghi.
- **App/CLI** — Xác định khả năng chặn ghi của bản cũ bằng biện pháp đã được phép. Nếu chưa có, trình phương án riêng. Ở QA cô lập, kiểm hai thứ tự mở tab, A sang B đang có phản hồi trễ, ghi đang chờ, mất mạng và quay lui. Tách số lần gửi, chấp nhận và ghi DB theo chủ. Đối chứng một lần lưu hợp lệ và xác minh dữ liệu chưa đồng bộ còn đúng chủ. Nếu D2 lên trước, dựng và kiểm lại trên nền mới.

Không cấp quyền truy cập production, thay đổi Auth, DB, quyền, hạ tầng, mở PR sản phẩm, merge hay deploy trong biên bản này. Chưa giao triển khai. Chỉ bàn giao bằng chứng đã lọc trên nhánh báo cáo, không gửi thông tin xác thực hoặc dữ liệu người chơi.
