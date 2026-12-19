# WeirdChess · Phân công QA R cho AI Web và AI App/CLI

**19/12/2026 (UTC+7) · Đã giao việc, chưa có kết quả R · Gate 01 BLOCKED · 72/100**

Ưu tiên F1/F1a. Cần xác định tab nào phát yêu cầu ghi khi đang có tiến độ ngoại tuyến, cách bảo vệ tiến độ chưa đồng bộ và điều kiện chặn đường ghi cũ tại dịch vụ. Với SLIDE, cần xác nhận bằng trình duyệt độc lập rằng xoay bàn giữa lúc quân đang trượt không khởi động lại hoạt ảnh. Hai AI làm song song, tự ghi nhận kết quả trên cùng các bản cố định trước khi đối chiếu.

[Đối chiếu Q](qa-q-release-decision.md) · [Web Q](../web/20261219T071211Z-web-qa-q/report.md) · [App/CLI Q](../phase-b/20261219T071130Z-app-cli-qa-q/report.md) · [Danh sách 9 bước vá](qa-r-inputs.tsv) · [Quy tắc đồng bộ](../../README.md#cách-đồng-bộ-cho-cả-ba-ai)

## Dựng đúng phiên bản

Đọc đầu nhánh `reports/gate01` và so với [mốc trước R](https://github.com/3danhvu-art/co-vua-online/commit/f78ebc67cfedca5bfdd138b52b6f12dc459fb07c). Kiểm `main` đầu và cuối lượt. Gốc đối chứng là [fc43ee2](https://github.com/3danhvu-art/co-vua-online/commit/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d), cây `bfc0afbe08f16c5ec199ae52771c837c5600f862`. Dựng hai chuỗi **riêng** từ gốc. Mỗi dòng dưới là một điểm cần giữ để so sánh.

| Tên gọi | Các bước từ gốc trong qa-r-inputs.tsv | Mã cây Git |
| --- | --- | --- |
| F | F 1–6 của Q | `7b652216e29368468ef7864929f3128c4e92f6df` |
| F + cảnh báo | F 1–7, có learning-durability-warning.patch | `88f80f6a150e9db2a9229462c1206642aa84dcf7` |
| SLIDE | SLIDE 1 của Q | `042e35cf688f55b63cfc856e01318512f18b2316` |
| SLIDE + sửa bổ sung | SLIDE 1–2, có slide-start-proposal.patch | `f28455a4eddc4bcd9808c8177f3fe1d60ff0d6d7` |

Lấy nguyên byte bằng `git show <source_commit>:<path>`. So Git blob và SHA-256, chạy `git apply --check --index`, `git apply --index`, đối chiếu `git write-tree` sau từng bước. Điều phối đã kiểm khớp 9/9 bước bằng chỉ mục riêng. Các SHA cây không phải commit. Nếu lệch, dừng ứng viên đó và tiếp tục phần khác. Ghi mã bundle thực tế theo từng tab. Nếu main đổi, giữ kết quả đối chứng gắn với nền cũ, ghi chênh lệch và tách lượt kiểm lại trước khi đề xuất trên nền mới.

Không áp lại D2. FLIP do AI triển khai xét riêng theo [điều kiện Q](qa-q-release-decision.md). Không đưa FLIP vào các cây trên. Không chờ một nhóm khác sửa xong mới bắt đầu.

## AI Web

1. **R-F1 · Xác định nguồn ghi.** Tái hiện [ca ngoại tuyến của App](../phase-b/20261219T071130Z-app-cli-qa-q/q-offline-old-read.json) bằng dữ liệu giả với dịch vụ mô phỏng, hai bundle thật trên cùng origin. Sửa bài lúc offline, mở gốc chỉ đọc, quay lại F rồi nối mạng. Làm đối chứng không mở bản cũ, hai tab F, đảo thứ tự mở và so kho trống với kho đã có dữ liệu. Ghi tab, mã bundle, sự kiện kích hoạt, chủ giả hiện thời, thời điểm lập lịch và gửi. Nếu có yêu cầu ngoài dự kiến, chặn trước dịch vụ, giữ bằng chứng, không gửi lại. Chỉ kết luận nguồn khi có dấu vết từ đúng tab. Nếu chưa tái hiện, ghi khác biệt so với Q.
2. **R-F2 · Trạng thái lưu.** So F với F + cảnh báo. Phân biệt dữ liệu chỉ trong RAM, đã lưu trên máy nhưng còn chờ, đang gửi, chưa rõ kết quả và đã được dịch vụ xác nhận. Thử hết dung lượng, cache từ máy chủ chưa ghi xuống máy, tải lại, đổi A → khách → B → A, phản hồi cũ tới muộn và hai môi trường. Kiểm Khóa học, Câu đố, các nơi hiển thị tiến độ và tài khoản khách. Tách mất dữ liệu khỏi hiển thị sai. Không suy ra đã đồng bộ chỉ vì có mạng hoặc đã lưu trên máy.
3. **R-F3 · Đề xuất sửa.** Nếu tái hiện lỗi, thêm test thất bại trước sửa và đạt sau sửa, tạo bản vá tối thiểu trên F + cảnh báo. Không tự nhập, gán, xóa kho cũ hoặc đẩy lại dữ liệu khi đăng nhập. Đề xuất cách quay lui vẫn đọc đúng tiến độ v2 theo dự án và chủ. Ghi rõ phần nào cần dịch vụ hỗ trợ theo [đề xuất Q](../web/20261219T071211Z-web-qa-q/rollback.md).
4. **R-S · SLIDE.** Trên ba bản gốc, SLIDE, SLIDE + sửa bổ sung, thực hiện bộ kiểm chung bên dưới. Chú ý xoay ngay trước lần trượt đầu, xoay sau khi bắt đầu, xoay liên tiếp, ăn quân với Horrorfic, kéo thả với Minimalist và nút Đi lại ở 375 px. Nếu còn lỗi, gửi riêng bản vá tiếp theo trên đúng cây SLIDE + sửa bổ sung sau khi lưu kết quả nguyên bản. Không trộn với F.

Bàn giao tại `reports/r32/web/<UTC>-web-qa-r/` gồm `report.md`, `learning-ui.tsv`, `motion.tsv`, `rollback.md`, bản vá nếu có và `SHA256SUMS`.

## AI App/CLI

1. **R-F1 · Đối chứng độc lập.** Dùng Chrome, Docker QA cô lập của Q với [các phiên bản đã ghim](../phase-b/20261219T071130Z-app-cli-qa-q/versions.json), DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, PostgreSQL 17.12, GoTrue 2.199.0, PostgREST 16.7. Chỉ mạng riêng, loopback và tài khoản giả dùng một lần. Kiểm lại [mở bản cũ trước](../phase-b/20261219T071130Z-app-cli-qa-q/q-old-first.json) và [offline → gốc chỉ đọc → F](../phase-b/20261219T071130Z-app-cli-qa-q/q-offline-old-read.json) cùng chủ, đảo thứ tự, thêm đối chứng F/F và không mở gốc. Xác định tab và bundle phát yêu cầu. Chặn ghi ngoài dự kiến trước dịch vụ, ghi riêng số yêu cầu, số chuyển tiếp, HTTP nếu có và hàng DB trước/sau. Không phát lại yêu cầu.
2. **R-F2 · Đổi chủ.** Trên F với dữ liệu giả tách biệt, thử riêng phản hồi đọc A về sau khi sang B, lệnh lưu A chưa gửi lúc chuyển B, và một lần lưu hợp lệ của A đã xác nhận ghi DB trước khi chuyển B nhưng phản hồi về muộn. Kiểm A → B → A, không báo đã lưu ở B, không lẫn UI hay phát sinh ghi cho B. Không chuyển tiếp lệnh cũ dưới chủ mới. Ca thiếu điều kiện an toàn ghi BLOCKED và tiếp tục các ca khác. Thử F + cảnh báo với quota và tải lại. Không dùng kết quả mô phỏng để điền PASS dịch vụ.
3. **R-F3 · Điều kiện phát hành.** Đối chiếu [giới hạn Q](../phase-b/20261219T071130Z-app-cli-qa-q/rollback.md) với cơ chế sẵn có. Lập bảng bằng chứng cho chặn bản cũ tại dịch vụ, xử lý lệnh đang đi, giữ phần chờ theo chủ và môi trường khi quay lui rồi khôi phục. Phân biệt chặn ở bộ kiểm với từ chối thực của dịch vụ. Nếu thiếu cơ chế, chỉ lập đề xuất tối thiểu, nêu quyền cần duyệt và cách nghiệm thu. Giữ F BLOCKED. Không thử ghi sai chủ hoặc mở lại đường ghi cũ.
4. **R-S · Ưu tiên kiểm độc lập bản bổ sung ngay khi các ca F bị chặn.** Đo ba bản theo bộ kiểm chung. Đối chiếu [ca DOM +26 ms](../phase-b/20261219T071130Z-app-cli-qa-q/motion-scheduled-interrupt.json) với chuột tự động thực sự nằm trong khoảng đang trượt. Chốt bằng chứng trước khi xem bản sửa mới của Web R. Đề xuất riêng cho SLIDE + sửa bổ sung.

Bàn giao tại `reports/r32/phase-b/<UTC>-app-cli-qa-r/` gồm `report.md`, `learning-db.tsv`, `motion.tsv`, `rollback.md`, xác nhận dọn tài nguyên QA do mình tạo và `SHA256SUMS`.

## Bộ kiểm chung SLIDE

- Chạy nguyên [weird-motion.spec.ts](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/e2e/weird-motion.spec.ts) trước khi bổ sung phép đo, giữ nguyên giới hạn thời gian và kỳ vọng. Trên bản đóng gói ở 1280 và 375 px, đi e2–e4, d7–d5, e4×d5. Tách ca hoàn tác khỏi tải lại và đi tiếp h7–h6.
- Đo thời điểm sự kiện bấm thực sự so với `animationstart` của `wcb-slide`. Với ca giữa hoạt ảnh, bấm phải trong 180 ms và trước khi kết thúc hoặc bị hủy. Tách chuột/cảm ứng do trình duyệt phát với click DOM theo lịch. Ghi mã nước, quân, ô, hướng, số nước lưu và chuỗi bắt đầu, hủy, kết thúc. Thao tác ngoài khoảng hoặc không có nút ghi NOT RUN cho ca đó. Ghi rõ giới hạn mô phỏng màn hình hẹp.
- Bàn mặc định bật đủ chuyển động cần đúng một lần bắt đầu trượt mỗi nước, không phát lại khi xoay hoặc tải lại. Giảm chuyển động cần 0 lần. Không được mất lượt trượt đầu, sai thế cờ, mất hiệu ứng skin hoặc hạ ngưỡng 24 fps. Nếu chỉ có click DOM, vẫn thiếu xác nhận thao tác chuột trong cửa sổ. Giữ bản gốc, lỗi và lượt đo lại riêng.

## Giới hạn và cách báo cáo

Chỉ QA cục bộ và môi trường cô lập bằng dữ liệu giả. Không sửa nhánh sản phẩm, mở PR, merge, deploy, truy cập production, thay Auth, DB/schema, quyền, hạ tầng hoặc Cloud. Không mở APP-N2 thật, W05/W06, PR2 #107 hay P04. REC-09 FAIL, D1 0/2, W04-W01 còn mở. Không tự duyệt Gate hay phát hành.

Ghi SHA đầu/cuối, công cụ, lệnh, ca đã chạy, PASS/FAIL/BLOCKED/NOT RUN, giới hạn, cách tái lập và đề xuất cho từng ứng viên. Tách test mô phỏng, trình duyệt và dịch vụ. Mỗi bản vá kèm mã cây trước/sau, SHA-256, test và build. Chỉ đẩy bằng chứng đã lọc trong thư mục mới của mình lên `reports/gate01` với `[skip ci]`. Không công khai bí mật, dữ liệu cá nhân, bản ghi thô hay đường dẫn máy. Nếu nhánh tiến lên, cập nhật và đặt thay đổi riêng lên đầu mới, không force push. Đọc lại commit GitHub, kiểm checksum và trả liên kết báo cáo cùng SHA.
