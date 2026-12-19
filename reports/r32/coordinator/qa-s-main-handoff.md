# WeirdChess · Phân công QA S

**19/12/2026 (UTC+7) · Giao AI Web và AI App/CLI làm song song · Gate 01 BLOCKED · 72/100**

Mục tiêu là ngăn trạng thái đồng bộ sai trên F và hoàn tất đối chứng độc lập trên màn hình hẹp để xét SS. Không chờ nhóm còn lại mới bắt đầu. Chưa có quyết định phát hành.

[Đọc kết luận R trước](qa-r-release-decision.md) · [10 bước vá](qa-s-inputs.tsv) · [7 ca điều phối](qa-r-save-probe.tsx.txt) · [Web R](../web/20261219T084649Z-web-qa-r/report.md) · [App R](../phase-b/20261219T084655Z-app-cli-qa-r/report.md) · [Đồng bộ báo cáo](../../README.md#cách-đồng-bộ-cho-cả-ba-ai)

## Bản kiểm chung

Đọc HEAD `reports/gate01` và so với [mốc trước S](https://github.com/3danhvu-art/co-vua-online/commit/767a815bd81b48c849e0e28c70ca0da8ab999b94). Ghi HEAD main đầu và cuối. Dùng hai bản sao sạch riêng của `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`, cây `bfc0afbe08f16c5ec199ae52771c837c5600f862`. Dùng `git show <source_commit>:<path>` lấy nguyên byte từng bước trong bảng, so Git blob, SHA-256, chạy `git apply --check --index`, `git apply --index` và kiểm `git write-tree`. Mã cây không phải commit.

| Chuỗi | Đối chứng | Bản cần kiểm |
| --- | --- | --- |
| Tiến độ | F 1–6 là F, 1–7 là F kèm cảnh báo | F 1–8 là **RP** `4adaf39ad2b54f58a6305fa570eee49dabcfd360` |
| Trượt quân | Gốc và SLIDE bước 1 | SLIDE 1–2 là **SS** `f28455a4eddc4bcd9808c8177f3fe1d60ff0d6d7` |

Không ghép hai chuỗi, FLIP hoặc D2. Kiểm đúng bundle của từng tab. Nếu mã cây lệch thì dừng ứng viên đó và tiếp tục phần khác. Nếu main tiến, giữ bằng chứng trên nền đã kiểm, ghi khác biệt và dựng lại đối chứng riêng trước khi đề xuất trên nền mới.

## AI Web · Ưu tiên lưu đúng dù các yêu cầu hoàn tất ngược thứ tự

1. **S-F1.** Dựng RP, chạy lại bộ 7 ca theo [hướng dẫn](qa-r-release-decision.md) trước sửa. Trên một chủ A, giữ lần lưu đầu trước khi máy chủ giả lập ghi. Sửa tiếp lần hai. So hai thứ tự hoàn tất và ca chỉ trả lời muộn sau khi đã ghi. Kiểm cùng màn hình, chuyển Khóa học ↔ Câu đố và hai tab. Theo dõi số lần gửi, nội dung, thứ tự ghi, phản hồi, trạng thái UI, tải lại và đọc từ hồ sơ sạch. Không để bản cũ ghi đè phần mới hoặc báo lưu đủ khi dịch vụ chưa xác nhận. Thử giải pháp tối thiểu phía Web cho cùng phiên. Nêu riêng rủi ro hai tab hoặc hai thiết bị cần dịch vụ xử lý. Không tự gửi lại lệnh chưa rõ kết quả.
2. **S-F2.** Thử 999, 1.000, 1.001 ID riêng biệt cho từng danh sách, trùng ID và trường hợp máy chủ đã có 1.000 ID rồi máy thêm 1. Giữ dữ liệu trên máy, không âm thầm làm mất mục cũ hoặc gắn nhãn đã đồng bộ đủ. Khi không thể lưu đủ, ưu tiên giữ phần đang chờ, thông báo rõ giới hạn và không ghi đè dữ liệu đã biết. Giữ giới hạn hiện hành, không tự chọn chính sách xóa hay tăng giới hạn. Kiểm quota, mất mạng và trạng thái trong màn hình bài học, không chỉ trang tổng quan.
3. **S-F3.** Có thể cập nhật hai kỳ vọng khởi tạo của `learningSyncComponents.test.tsx` trong bản vá kiểm thử theo kết luận R. Giữ đối chứng chưa xác nhận → chờ → đang gửi → đã xác nhận, cùng lỗi, mất phản hồi và đổi chủ. Dùng phản hồi điều khiển được để kiểm trạng thái trung gian. Kiểm lại 8 tình huống cũ/mới với dịch vụ giả, tách số yêu cầu theo tab. Không sửa test để che lỗi. Ghi build và toàn bộ Vitest trước/sau. Bàn giao bản vá tách bạch trên RP, không sửa bản đã ghim.
4. **S-M.** So spec gốc với luồng hẹp bên dưới. Nếu nguyên nhân chỉ là điều hướng, đề xuất bản vá **riêng cho kiểm thử** thêm đường đi qua Nhật ký khi cần. Giữ nguyên các kiểm tra số nước, số trượt, hiệu ứng, nút Đi lại, tải lại và đi tiếp. Không thay UI chỉ để thỏa spec, không tăng timeout. Nếu phát hiện lỗi sản phẩm mới, tách bằng chứng và đề xuất riêng trên SS.

Ghi tại `reports/r32/web/<UTC>-web-qa-s/` gồm `report.md`, `learning-ui.tsv`, `motion.tsv`, cách tái lập, bản vá nếu có và `SHA256SUMS`.

## AI App/CLI · Chốt SS độc lập trước, sau đó đối chứng RP trên QA

1. **S-M trước.** Dựng đúng SS, dùng Chrome Windows trên bản đóng gói. Làm luồng hẹp bên dưới và đối chứng 1280 px. Ghi sớm kết luận riêng SS với SHA và ma trận nếu đã xong, không chờ F. Không dùng kết quả Web để điền PASS.
2. **S-F1.** Dựng đúng RP bước 8, chạy lại 7 ca điều phối trong mô phỏng. Tiếp đó kiểm cùng một chủ giả trên Docker QA cô lập như R, [đúng các phiên bản](../phase-b/20261219T084655Z-app-cli-qa-r/versions.json), DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, PostgreSQL 17.12, GoTrue 2.199.0, PostgREST 16.7. Phân biệt giữ trước khi gửi, trước khi DB ghi và sau commit. Dùng dữ liệu giả riêng có thể bỏ, không thay cơ chế dịch vụ. Kiểm hai lần lưu hợp lệ rồi đọc lại hàng từ nguồn độc lập. Chỉ làm ca đảo thứ tự khi cùng phiên và có thể kiểm soát an toàn. Nếu không, giữ mô phỏng riêng và đánh dấu thiếu bằng chứng dịch vụ. Không phát lại lệnh.
3. **S-F2.** Đối chiếu giới hạn từng danh sách trong mã và catalog QA chỉ đọc với kết quả 999/1.000/1.001 ở mock. Không gửi dữ liệu vượt giới hạn vào DB. Kiểm một lần lưu bình thường, quota, ngoại tuyến, hai thứ tự mở tab cùng chủ, đổi A → khách → B → A. Gắn yêu cầu với đúng tab, phiên bản và đồng hồ chung từ đầu. Chặn mọi ghi từ bản cũ hoặc bất thường trước dịch vụ. Không hồi suy nguồn Q. Đo riêng trường hợp phản hồi đọc A tới sau khi chuyển B và phản hồi ghi A về muộn **sau khi đã đối chiếu commit dưới A**. Không chuyển tiếp lệnh cũ khi đổi chủ.
4. **S-F3.** Dựa trên [đề xuất App R](../phase-b/20261219T084655Z-app-cli-qa-r/rollback.md) và [Web R](../web/20261219T084649Z-web-qa-r/rollback.md), viết một phương án dịch vụ tối thiểu để chủ dự án xét riêng. Mô tả quyền nào cần đổi, chặn ghi trực tiếp cũ, chống ghi đè theo phiên bản, nhận diện thao tác, biên nhận khi không rõ kết quả, kiểm tra đối soát và quay lui giữ dữ liệu đúng chủ/dự án. Ghi rõ phần cần phê duyệt, không triển khai. Nếu thiếu chứng cứ dịch vụ giữ F BLOCKED, tiếp tục nhánh độc lập.

Ghi tại `reports/r32/phase-b/<UTC>-app-cli-qa-s/` gồm `report.md`, `motion.tsv`, `learning-db.tsv`, `service-proposal.md`, cách tái lập, xác nhận dọn đúng tài nguyên QA do mình tạo và `SHA256SUMS`.

## S-M · Điều kiện xét SS trên web chung

- Chạy nguyên [spec gốc](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/e2e/weird-motion.spec.ts) trước trên gốc, SLIDE, SS. Giữ FAIL ban đầu. Ở 375 px, mở **Các nước đã đi · Nhật ký trận** trước khi bấm **Đi lại** hoặc **Xoay bàn** nếu đang ẩn. Sau khi chọn ô có thể phải mở lại. Ghi ảnh hoặc trạng thái điều khiển đã lọc nếu không truy cập được.
- Đối chiếu e2–e4, d7–d5, e4×d5. Sau tải lại d5 có Tốt trắng, không phát lại. Hoàn tác còn 2 nước và Tốt đen ở d5, ăn lại được đúng 1 lần trượt. Tách ca tải lại rồi đi tiếp h7–h6. Ở cả 1280 và 375 px, ghi hướng trước thao tác và sau khi ổn định cùng số nước. Thử giảm chuyển động, bật lại, xoay liên tiếp và giữ hiệu ứng skin.
- Với thao tác giữa hoạt ảnh, ghi thời điểm bấm **thực tế** của chuột do trình duyệt xác nhận so với `animationstart` của `wcb-slide`. Cần nằm trong 180 ms và trước hủy/kết thúc. Không dùng click DOM, thời điểm lập lịch hoặc click trễ để thay thế. Ghi ô, quân, mã nước, chuỗi sự kiện và số lần lưu. SS cần đúng 3 lần bắt đầu cho 3 nước khi bật đủ chuyển động, không khởi động lại sau xoay, giảm chuyển động bằng 0. Ngoài cửa sổ ghi NOT RUN. Phân biệt viewport, cảm ứng mô phỏng, thiết bị thật và FPS đo được.

## Quy tắc chung

Chỉ QA cục bộ, loopback và dữ liệu giả trong phạm vi đã duyệt. Không truy cập production, thay Auth, schema, quyền, Cloud hoặc hạ tầng. Không sửa nhánh sản phẩm, mở PR, merge, deploy, tự duyệt Gate hoặc mở APP-N2 thật. Không nhập, xóa hoặc gán lại kho cũ chưa rõ chủ. Nếu có dấu hiệu lẫn chủ, dừng nhánh ghi liên quan và giữ bằng chứng đã lọc.

Ghi đầu/cuối, phiên bản, lệnh, mã cây trước/sau, SHA-256 và từng PASS/FAIL/BLOCKED/NOT RUN. Chỉ thêm thư mục mới của mình lên `reports/gate01` với `[skip ci]`. Không để thông tin thật, thông tin đăng nhập, dữ liệu thô hoặc đường dẫn máy trong repo công khai. Không force push, không ghi đè. Đọc lại commit, kiểm checksum và trả SHA cùng liên kết.
