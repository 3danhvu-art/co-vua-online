# WeirdChess · QA P · App/CLI độc lập

**2026-12-19 (UTC+7) · Gate 01 BLOCKED · Tiến độ giữ nguyên 72/100.** Đây là báo cáo QA, không phải phê duyệt phát hành. Không merge, deploy, chỉnh Auth/quyền/schema, thay hạ tầng hay dùng tài khoản thật.

## Nền kiểm thử

- [Phân công điều phối](https://github.com/3danhvu-art/co-vua-online/blob/6a5ef10f74942c5a979fe7e51926aeaf05c4f865/reports/r32/coordinator/qa-p-main-candidates-review.md) và main #120 `4213100d46a2c91ea1e4d76e1318ee072ba91161`. Ba build Windows: baseline `3b5ef698`, D2 `1881ddb9`, F1/F1a + fixture G `878199a9`; hai ứng viên dựng riêng từ nền ghim. Kiểm native git apply và tái dựng Git tree độc lập từ 8 blob. Xem [dấu vết cây và patch](trees-and-patches.json) và [đối chứng độc lập](source-provenance.csv).
- Windows Chrome 159.0.8154.60, Node 26.13.0; DB34 34 migration, PostgreSQL 17.12, GoTrue 2.199.0 và PostgREST 16.7 thật trên hai stack Docker riêng, chỉ loopback, tài khoản và dữ liệu giả. Không chạy APP-N2, recovery liên quan, Realtime, Socket.IO hay worker. [Phiên bản](runtime-versions.json), [phương pháp và giới hạn](operating-limits.md), [dọn tài nguyên](cleanup.json).
- HEAD báo cáo trước chạy `6a5ef10`, cuối thử nghiệm `e3930b1`; 13 tệp thêm chỉ thuộc báo cáo QA P của Web. Không thay nguồn, nền, patch hoặc phân công; không dùng kết quả Web làm PASS App.
- [Ma trận](app-runtime-matrix.csv): 55 dòng gồm 47 PASS, 1 FAIL của bộ đo được giữ, 3 BLOCKED, 4 NOT RUN. Có bước dựng fixture, đối chứng, lần bổ sung cùng phạm vi; đây không phải 55 tính năng riêng. Các FAIL cũ không đổi.

## D2 · Lịch sử và phát lại

**PASS trên DB34 QA. Schema đích: BLOCKED.** Trước/sau, dùng Chrome và cùng cấu hình DB34, bộ tài khoản và ván mới cho mỗi lượt. Hai ván tổng hợp đổi màu A/B (10+0 xếp hạng và 5+3 giao lưu); A và B mở cả hai ván và xác nhận SAN cuối. C dùng luồng UI bình thường nhận HTTP 200 và danh sách rỗng; khách không gọi games. Ứng viên trả đủ 13 cột và hai quan hệ tên hồ sơ, không lấy toàn bộ trường như baseline (28 trường cấp trên trong mẫu). Lượt A đầu không giữ được JSON sau HTTP 200: giữ FAIL/BLOCKED của harness; kiểm bổ sung A qua cơ chế chụp phản hồi riêng đạt. Không suy diễn chất lượng Stockfish hoặc 50 ván.

**Đề xuất:** trình D2 trước, có điều kiện. Cần hồ sơ đích đã được phép xác nhận đúng 13 cột, hai quan hệ/FK PostgREST và quyền đọc/RLS. Đọc catalog QA không thay thế bằng chứng này. Hai bản đều đọc/replay được trên DB34 QA nhưng chưa duyệt rollback đích. Xem [baseline](d2-O-baseline.json), [ứng viên lần đầu](d2-D-first.json) và [bổ sung A](d2-D-target.json).

## F1/F1a · Tiến độ học, câu đố và tab cũ

**PASS phạm vi đã chạy trên ứng viên. Quay lui/phát hành: BLOCKED.** A → đăng xuất → B → reload → A và tab cùng bản cho thấy dữ liệu bài học/câu đố theo từng người, kho cũ tổng hợp không bị nhận vào tài khoản; lượt đổi chủ không gửi ghi, không chuyển hay từ chối lần ghi nào và hàng DB không đổi. Hai lượt riêng với chủ giả mới mỗi lượt thực hiện một lần lưu hợp lệ qua UI: đúng một request chuyển tới PostgREST, HTTP 201 và một hàng đúng chủ/bài; A/B không đổi. Lượt thứ hai giữ phản hồi HTTP 201 ở tầng trình duyệt thêm 860 ms sau khoảng dịch vụ 321 ms; GET trễ, offline rồi reload và mở lại bản cũ chỉ kiểm cùng chủ. Giữ NOT RUN của định vị UI lần đầu.

Cùng origin, dùng tệp build thật cho tab cũ/mới và dịch vụ QA thật, nhưng **chỉ đọc, một chủ trong hồ sơ sạch**, không phải rollout song phiên bản hay thử quay lui tự do. Không tái hiện ghi lẫn trên bản cũ; không kiểm phản hồi từ chủ trước về muộn sau khi đổi chủ, hoặc thao tác ghi chờ của tab cũ lúc quay lui. Không sửa/xóa/gán dữ liệu cũ chưa biết chủ. [Đổi tài khoản](app-f1.json), [lưu hợp lệ](app-f1-single-save.json), [lưu cùng chủ có trễ](app-f1-delay-save.json), [tab cũ/mới và offline](app-f1-extra.json).

**Đề xuất:** giữ F1/F1a. Cần cơ chế đã kiểm chứng thực sự ngăn bản cũ ghi trước khi chuyển hoặc quay lui, cùng cách giữ và báo tiến độ chưa đồng bộ theo chủ. Không coi thông báo tải lại là biện pháp chặn ghi. Nếu D2 đi trước, ghim lại nền và kiểm lại F trên đúng ứng viên mới. Merge thay đổi Web vào main có thể tự kích hoạt Cloudflare, nên cần duyệt phát hành riêng; không suy ra trạng thái Cloud Run.

**Quyết định bàn giao:** chưa ứng viên nào đủ điều kiện phát hành ngay. Không mở W05/W06/PR2/P04 và không thay trạng thái Gate.
