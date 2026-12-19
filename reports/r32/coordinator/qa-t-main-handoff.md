# WeirdChess · QA T sau #128

**19/12/2026 (UTC+7) · Hai nhóm làm song song · Gate 01 BLOCKED · 72/100**

Ưu tiên bàn giao sớm SS trên đúng nền hiện hành. Sau đó xác nhận SF2, đặc biệt ở tình huống không biết lần lưu trước đã thành công hay chưa. Chưa duyệt merge hay phát hành.

[Đọc kết luận S](qa-s-release-decision.md) · [13 bước vá](qa-t-inputs.tsv) · [Web S](../web/20261219T095133Z-web-qa-s/report.md) · [App S](../phase-b/20261219T095140Z-app-cli-qa-s/report.md) · [Đề xuất dịch vụ](../phase-b/20261219T095140Z-app-cli-qa-s/service-proposal.md) · [Quy tắc báo cáo](../../README.md#cách-đồng-bộ-cho-cả-ba-ai)

## Nền và ứng viên

Đọc HEAD `reports/gate01` và so với [mốc trước T](https://github.com/3danhvu-art/co-vua-online/commit/f0892e8c26804254a236d1ee2a5af77b73aeac4b). Ghi HEAD main đầu/cuối. Dùng hai bản sao riêng của [f34b017](https://github.com/3danhvu-art/co-vua-online/commit/f34b017eda8ad651703d5a5a2c2df3ad43c02df0) sau #126 và #128, cây `a2fcfc84062c98353e0669508ad8ef332b2de164`. Không ghép hai chuỗi, FLIP, D2 hay thay đổi khác.

| Chuỗi | Áp từ đầu theo qa-t-inputs.tsv | Mã cây cuối |
| --- | --- | --- |
| SLIDE | Bước 1 làm đối chứng, bước 2 là SS, bước 3 chỉ sửa mở Nhật ký trong spec | SS sau bước 2 `cc32fa3257e783564de0983840dbebf1fd4d6a3f`. **Bản trình xét sau bước 3** `92046d1cbf5bbfe3ed0c439ae350d6faedbb50ab` |
| F | Bước 1–8 là RP, bước 9 thêm mã lưu S, bước 10 thêm test S | RP `43d15d732af2e8c15a27e5f73536a380b3319ee6`. **SF2** `2617572c930af7e7a622c15b8ea9504aaf37f62b` |

Lấy đúng byte từng bản vá `git show <source_commit>:<path>`. So blob và SHA-256, chạy `git apply --check --index`, `git apply --index`, kiểm `git write-tree` từng bước. Mã cây không phải commit. Nếu lệch thì tách phần bị ảnh hưởng, không gắn PASS cho bản khác. Nếu main tiến lên, giữ bằng chứng trên bản đã ghim, so thay đổi và kiểm lại phần liên quan trên bản sao mới trước khi trình. Không tự merge hay sửa nhánh sản phẩm.

## T-M · Cả hai nhóm kiểm SS trước

1. **AI Web** chạy Chromium trên build cục bộ. **AI App/CLI** tự dựng và chạy Chrome Windows độc lập. Ở 1280 và 375 px chạy nguyên [weird-motion.spec.ts](https://github.com/3danhvu-art/co-vua-online/blob/f34b017eda8ad651703d5a5a2c2df3ad43c02df0/web/e2e/weird-motion.spec.ts) trước trên gốc và SS. Giữ kết quả. Sau đó chạy đích danh bản sửa test bước 3 ở cả hai chiều rộng. Không dựa vào bộ lọc `@pr-smoke`. Nếu các điều khiển bị ẩn, mở **Các nước đã đi · Nhật ký trận**. Không tăng timeout, không bỏ kiểm tra.
2. Ghi chuỗi e2–e4, d7–d5, e4×d5, mỗi nước đúng một lần bắt đầu trượt. Đối chứng gốc, SLIDE bước 1 và SS khi xoay giữa hoạt ảnh. Phải có sự kiện bấm chuột do trình duyệt xác nhận trong 180 ms sau `animationstart` của `wcb-slide` và trước hủy/kết thúc. Ghi ô, quân, hướng đã ổn định, số nước lưu, thời điểm bắt đầu/hủy/kết thúc, kể cả xoay hai lần. Tách click DOM và lượt ngoài khoảng. Tải lại không trượt lại. Hoàn tác còn 2 nước, Tốt đen d5, ăn lại đúng một lần. Tách ca tải lại rồi h7–h6. Kiểm cài đặt Giảm → Đầy đủ, Horrorfic và Minimalist. Phân biệt viewport, thiết bị thật và FPS thực.
3. **Phần mới sau S.** Đối chiếu ván lưu v2 và v3 có/không thẻ trên luật mặc định, không tự chuyển luật. Web kiểm hiệu ứng, chọn ô, Nhật ký, VFX và không che nút ở màn hình hẹp. App kiểm thêm [ca Con Bạc ẩn của #128](https://github.com/3danhvu-art/co-vua-online/blob/f34b017eda8ad651703d5a5a2c2df3ad43c02df0/shared/src/weird/abilities/gambler.test.ts), Vua a8 được tô a7 và đi hợp lệ có và không có thẻ. Dùng fixture riêng cho [luật 4](https://github.com/3danhvu-art/co-vua-online/blob/f34b017eda8ad651703d5a5a2c2df3ad43c02df0/docs/qa/weird-skills/v4-p1-handoff.md), không bật trong luồng người chơi. Chạy bộ hồi quy liên quan. Không đánh đồng test engine với thao tác UI.
4. **Bàn giao sớm** `ss-early.md`, `motion.tsv` và checksum. Ghi SHA nền, mã cây bước 2 và 3, hash bundle, kết quả trước/sau, giới hạn và khuyến nghị. Không chờ F. Nếu có lỗi mới, Web tách bản vá đề xuất sau bước 3, App giữ bằng chứng đối chứng trước khi nhận bản vá mới. Chỉ đề xuất SS nếu cả hai kích thước đạt trên đúng nền và không có hồi quy. Chủ dự án duyệt riêng trước khi có thao tác phát hành.

## T-F · Kiểm đúng SF2

Cả hai chạy lại [7 ca R](qa-r-save-probe.tsx.txt) và [4 ca S](qa-s-owner-probe.tsx.txt) trên bản sao tạm theo [hướng dẫn](qa-s-release-decision.md). Ghi riêng 5/7 trên RP nếu tái hiện, 7/7 trên SF2 và kết quả đổi A → B → A. Ca 4/4 bảo vệ việc không tự gửi lại, không phải đã phục hồi. Khi thêm cơ chế đối soát, giữ đối chứng không biên nhận cùng test mới có biên nhận.

### AI Web

- Kiểm cùng chủ một tab, hai tab có/không Web Locks và hai hồ sơ trình duyệt độc lập dùng chung dịch vụ giả. Giữ trước commit và giữ phản hồi sau commit riêng. Kiểm đóng tab khi đang gửi, đăng nhập lại, offline, quota và 999/1.000/1.001 ID. Xác minh bằng hồ sơ sạch. Ghi số lần gửi, thứ tự ghi và dữ liệu còn trên máy.
- Trên bản sao SF2, làm mẫu giao diện đối soát bằng dịch vụ giả. Mô phỏng phản hồi A về sau khi đã chuyển B rồi quay lại A làm thêm bài. Tách thao tác cũ đã được xác nhận, phần mới chưa gửi, xung đột và không có biên nhận. Biên nhận cũ chỉ xác nhận thao tác cũ. Không xóa chờ chỉ vì đọc thấy giống, hết thời gian hay có mạng. Không tự gửi lại. Chỉ cho xử lý tiếp khi có căn cứ đúng chủ, dự án, mã thao tác, phiên bản và nội dung. Chưa đủ căn cứ thì giữ dữ liệu và giải thích rõ cho người chơi.
- Nếu cần sửa, gửi bản vá đề xuất riêng trên SF2, có test trước/sau và toàn bộ build, Vitest. Không thay API đang phục vụ. Tách bản mẫu khỏi SS.

### AI App/CLI

- Dùng Chrome và Docker QA cô lập như S, DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, PostgreSQL 17.12, GoTrue 2.199.0, PostgREST 16.7, chỉ dữ liệu giả và loopback. Xác nhận đúng bundle **SF2 bước 10**. Không lấy kết quả RP thay cho SF2.
- Trên DB34 đối chứng không đổi, kiểm lưu hợp lệ tuần tự cùng chủ, đọc độc lập, phản hồi muộn sau commit, đổi A → B → A, reload và tình huống chỉ còn RAM. Giữ riêng 3 mốc trước gửi, trước ghi và sau commit. Không chuyển lệnh A sang B, không phát lại lệnh chưa rõ, chặn mọi ghi từ bản cũ hoặc ngoài dự kiến trước khi đến DB đối chứng. Không ép ghi đè hoặc gửi quá giới hạn vào DB đối chứng.
- Kiểm mẫu hợp đồng dịch vụ theo [đề xuất S](../phase-b/20261219T095140Z-app-cli-qa-s/service-proposal.md). Ràng buộc chủ và dự án phía dịch vụ. Hai yêu cầu cùng revision chỉ một ghi. Cùng mã thao tác và nội dung trả đúng biên nhận không ghi lặp dù revision đã tiến, khác nội dung bị từ chối. Bảo toàn dữ liệu chờ nếu hết hạn biên nhận, không truy ra kết quả hay xung đột. Kiểm cả đóng đường ghi cũ, đọc hợp lệ và quay lui không mở cửa cũ. Phân biệt HTTP thực với chặn của bộ kiểm.

**Phạm vi dịch vụ mới chỉ ở mức mô phỏng.** Dùng đối tượng giả hoặc mẫu chạy trong bộ nhớ cho cơ chế revision và biên nhận. Lập hồ sơ kỹ thuật nếu cần thay schema, RPC hoặc quyền. Chưa áp dụng những thay đổi này kể cả trên bản sao dùng một lần. Không thay DB34 đối chứng. Chỉ chuyển sang thử trên DB tách riêng khi có xác nhận cụ thể của chủ dự án.

## Bàn giao và giới hạn

Web ghi tại `reports/r32/web/<UTC>-web-qa-t/`. App ghi tại `reports/r32/phase-b/<UTC>-app-cli-qa-t/`. Mỗi nhóm thêm `report.md`, ma trận lưu, ma trận chuyển động, cách tái lập, phiên bản, cây trước/sau và SHA256SUMS. Giữ nguyên bàn giao sớm khi bổ sung tệp. App thêm biên bản dọn các tài nguyên do mình tạo. Tách mô phỏng, trình duyệt và dịch vụ. Ghi từng PASS/FAIL/BLOCKED/NOT RUN. Nếu một phần bị chặn, tiếp tục phần độc lập.

Chỉ ghi bằng chứng đã lọc và tệp vá vào thư mục riêng trên `reports/gate01` với `[skip ci]`. Cập nhật đầu nhánh trước khi ghi, không force push hoặc ghi đè. Không công khai bí mật, định danh thật, dump, trace thô hay đường dẫn cá nhân. Đọc lại commit và trả SHA, link cùng kết luận. Không PR sản phẩm, merge, deploy, thay Auth, truy cập production, staging, cơ sở dữ liệu đang dùng hoặc Cloud. Không tự duyệt Gate.
