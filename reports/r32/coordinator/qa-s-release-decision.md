# WeirdChess · Kết luận QA S và đối chiếu trên main sau #128

**19/12/2026 (UTC+7) · Gate 01 BLOCKED · 72/100 · Chưa duyệt merge hoặc triển khai**

| Hạng mục | Kết luận điều phối |
| --- | --- |
| SS · Weird trượt lại khi xoay | Đã đóng khoảng trống 375 px trên nền S. Trình xét riêng **hai bản vá chuyển động cùng bản sửa điều hướng chỉ cho test**. Cần kiểm trình duyệt và hồi quy trên nền #128 trước khi xét phát hành. |
| RP → SF2 · Tiến độ học | Hai lỗi R đã hết trong mô phỏng trên SF2. **F1/F1a vẫn BLOCKED**. Cần bằng chứng dịch vụ cho chính SF2, xử lý kết quả chưa rõ và chặn đường ghi cũ. |
| FLIP · Xoay bàn sớm | Tiếp tục tách riêng theo [QA Q](qa-q-release-decision.md). Không có FLIP trong các bản dưới đây. |

[Phân công S](qa-s-main-handoff.md) · [Web 745710d](https://github.com/3danhvu-art/co-vua-online/blob/745710dae3f427299985ff1ab38603d45d5aec04/reports/r32/web/20261219T095133Z-web-qa-s/report.md) · [SS sớm của App](https://github.com/3danhvu-art/co-vua-online/blob/f0892e8c26804254a236d1ee2a5af77b73aeac4b/reports/r32/phase-b/20261219T095140Z-app-cli-qa-s/ss-early.md) · [App f0892e8](https://github.com/3danhvu-art/co-vua-online/blob/f0892e8c26804254a236d1ee2a5af77b73aeac4b/reports/r32/phase-b/20261219T095140Z-app-cli-qa-s/report.md) · [Bước tiếp theo](qa-t-main-handoff.md)

## Vì sao phải dựng lại

- Hai nhóm kiểm chính trên [fc43ee2](https://github.com/3danhvu-art/co-vua-online/commit/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d). Web có kiểm bổ sung trên [22be9c4 sau #126](https://github.com/3danhvu-art/co-vua-online/pull/126). App ghi nhận nền này nhưng giữ bộ kiểm chính trên fc43ee2. Khi điều phối kiểm, [main f34b017](https://github.com/3danhvu-art/co-vua-online/commit/f34b017eda8ad651703d5a5a2c2df3ad43c02df0) đã có [#128](https://github.com/3danhvu-art/co-vua-online/pull/128), tổng cộng 45 commit và 105 tệp khác nền ghim. [Workflow Cloudflare](https://github.com/3danhvu-art/co-vua-online/actions/runs/50474810869) trên main trả success. Không suy ra đã có SS, SF2 hoặc FLIP trên web.
- #126 thay phần luật Weird, UI, CSS và VFX. [Tài liệu luật 4](https://github.com/3danhvu-art/co-vua-online/blob/f34b017eda8ad651703d5a5a2c2df3ad43c02df0/docs/qa/weird-skills/v4-p1-handoff.md) giữ đường tạo ván thông thường trên luật cũ. #128 thay 5 tệp, gồm xử lý mục tiêu và bot khi có Con Bạc ẩn. Giữ ca Vua a8 thoát sang a7 có và không có thẻ. Không bật luật mới cho người chơi trong QA.
- Nhánh báo cáo từ `f54b54a8f84d81db2ea46145e681c9db8c88b9bf` tới `f0892e8c26804254a236d1ee2a5af77b73aeac4b` có 3 commit thêm 34 tệp. Đã kiểm danh sách gốc 18/18 Web và 14/14 App, cộng 2 danh sách. Ba danh sách con của App cũng khớp. Sáu tệp SS sớm không thay đổi. [Dọn QA](https://github.com/3danhvu-art/co-vua-online/blob/f0892e8c26804254a236d1ee2a5af77b73aeac4b/reports/r32/phase-b/20261219T095140Z-app-cli-qa-s/cleanup.json) ghi không còn container, mạng hoặc listener do App tạo.
- Đã đối chiếu 10 đầu vào S với cả hai nhóm, kiểm Git blob, SHA-256 và mã cây từng bước của cả 3 tệp vá bổ sung trên nền cũ. Dựng lại [13 bước tách hai chuỗi](qa-t-inputs.tsv) từ `f34b017eda8ad651703d5a5a2c2df3ad43c02df0`, cây `a2fcfc84062c98353e0669508ad8ef332b2de164`. Mã cây chỉ mô tả nội dung tệp, không phải commit đã đẩy.

## Điều phối kiểm trực tiếp trên f34b017

Node 22.24.0, dùng lại phụ thuộc theo lockfile không thay đổi, hai worktree tách biệt. Build Web và chạy Vitest với 2 worker. Các test chẩn đoán chép tạm được chạy riêng. Chưa chạy lại Chrome hoặc dịch vụ Docker trong lượt điều phối. Bằng chứng trình duyệt, DB34 và giới hạn môi trường nằm trong báo cáo của từng nhóm.

| Bản và phạm vi | Kết quả |
| --- | --- |
| SS cùng kiểm thử Nhật ký, cây `92046d1cbf5bbfe3ed0c439ae350d6faedbb50ab` | Build đạt, **1.124/1.124** Web trong 114 tệp |
| Đối chứng `board-reorientation.qa.test.tsx` | Cùng test thất bại ở bản gốc và SLIDE bước 1, đạt trên SS |
| Phần dùng chung của SS | Build shared đạt. **925/925** trong 59 tệp của shared và **128/128** trong 6 tệp prototypes/weird-skills |
| SF2, cây `2617572c930af7e7a622c15b8ea9504aaf37f62b` | Build đạt, **1.168/1.168** Web trong 119 tệp |
| [7 ca điều phối R](qa-r-save-probe.tsx.txt) | RP mới **5/7**, SF2 mới **7/7**, đúng hai lỗi phân biệt hai bản |
| [4 ca đổi chủ tách riêng](qa-s-owner-probe.tsx.txt) | **4/4** theo điều kiện cô lập tài khoản và không tự gửi lại. Chưa có chức năng đối soát an toàn sau mất xác nhận. |

Lệnh chính gồm `npm run build -w web`, `npm test -w web -- --maxWorkers=2`, `npm run build -w shared`, `npm test -w shared -- --maxWorkers=2` và `node_modules/.bin/vitest run prototypes/weird-skills --maxWorkers=2`. Không cộng số ca giữa các bản. Không coi Vitest là bằng chứng hoạt ảnh trên trình duyệt.

## Chuyển động SS

- [Web](https://github.com/3danhvu-art/co-vua-online/blob/745710dae3f427299985ff1ab38603d45d5aec04/reports/r32/web/20261219T095133Z-web-qa-s/motion.tsv) đo click ở +61,6 ms trên 1280 px và +47,1 ms trên 375 px. [App](https://github.com/3danhvu-art/co-vua-online/blob/f0892e8c26804254a236d1ee2a5af77b73aeac4b/reports/r32/phase-b/20261219T095140Z-app-cli-qa-s/motion.tsv) đo hai lần mỗi cỡ, +94,4 / +91,4 ms và +112,9 / +79,7 ms. Khi xoay giữa lúc trượt không có khởi động lại. Đúng 3 lần bắt đầu cho 3 nước ở chuỗi đã đo. App độc lập hoàn tác qua Nhật ký, tải lại và đi tiếp ở 375 px.
- Giữ FAIL của spec gốc ở 375 px và mẫu đọc hướng sớm của App. [Bản sửa test](https://github.com/3danhvu-art/co-vua-online/blob/745710dae3f427299985ff1ab38603d45d5aec04/reports/r32/web/20261219T095133Z-web-qa-s/slide-log-navigation-test-only.patch) mở Nhật ký nếu chưa thấy Đi lại, giữ các kiểm tra cũ. Không đổi UI. Màn hình 375 px là mô phỏng, chưa đo FPS vật lý. [CI hiện hành](https://github.com/3danhvu-art/co-vua-online/blob/f34b017eda8ad651703d5a5a2c2df3ad43c02df0/.github/workflows/pr-checks.yml) lọc trình duyệt theo `@pr-smoke`. Cần chạy đích danh spec Weird khi chuẩn bị phát hành.
- Phạm vi dự kiến chỉ gồm `web/src/ui/board.tsx`, `web/src/ui/board-reorientation.qa.test.tsx` và `web/e2e/weird-motion.spec.ts`. Không phát hành bản một bước. Không mở PR sản phẩm trong lượt điều phối này.

## Tiến độ học SF2

1. **Hai nhóm kiểm hai bản khác nhau.** [App](https://github.com/3danhvu-art/co-vua-online/blob/f0892e8c26804254a236d1ee2a5af77b73aeac4b/reports/r32/phase-b/20261219T095140Z-app-cli-qa-s/learning-db.tsv) có 31 PASS, 6 FAIL, 7 NOT RUN và 1 BLOCKED trên RP. Lưu hợp lệ tuần tự cùng chủ ghi một hàng 1 → 2 bài. Giữ phản hồi 457 ms sau commit không chứng minh thứ tự ghi đảo an toàn. [Web](https://github.com/3danhvu-art/co-vua-online/blob/745710dae3f427299985ff1ab38603d45d5aec04/reports/r32/web/20261219T095133Z-web-qa-s/learning-ui.tsv) kiểm bản SF2 mới với dịch vụ giả, không phải App kiểm SF2 trên DB34. Các lỗi còn ghi trên RP không phủ định kết quả SF2.
2. **Kiểm lại hai lỗi R.** Giữ lần lưu đầu trước commit, RP vẫn ghi 2 → 1 rồi báo đã lưu 2. SF2 ghi 1 → 2. Với 1.000 ID trên máy chủ cộng 1 trên máy, RP vẫn bỏ sót 1 ID cũ. SF2 giữ 1.001 cục bộ trong mô phỏng, 0 lần gửi và không nhận đã đồng bộ đủ. [Web Locks](https://github.com/3danhvu-art/co-vua-online/blob/745710dae3f427299985ff1ab38603d45d5aec04/reports/r32/web/20261219T095133Z-web-qa-s/service-and-rollback.md) chỉ giúp các tab mới hợp tác khi có hỗ trợ. Trong 8 kịch bản hỗn hợp, 2 POST từ tab gốc đều bị bộ kiểm chặn trước dịch vụ. Máy chủ chưa chứng minh chặn phiên bản cũ.
3. **Đổi A → B → A.** Dùng JSDOM với cùng trình duyệt mô phỏng, 4 ca gồm lưu bình thường, đọc A về trễ, lệnh A chưa gửi và phản hồi A muộn sau khi đã ghi. Không thấy dữ liệu A hay ghi cho B. Bình thường khi A quay lại và làm thêm bài, dịch vụ giả có đủ 2. Nếu xác nhận đến sau khi A rời trang, quay lại A vẫn thấy `unknown/1` dù bản đọc có 1 bài. Làm thêm bài cho `unknown/2`, dịch vụ còn 1 và không có POST thứ hai. Đây là hành vi ngăn gửi lại khi chưa rõ kết quả. Cần lối đối soát để tiếp tục lưu. Không tự xóa dấu chờ, không giả định phản hồi đọc là biên nhận.
4. **Hướng dịch vụ.** [Đề xuất App](https://github.com/3danhvu-art/co-vua-online/blob/f0892e8c26804254a236d1ee2a5af77b73aeac4b/reports/r32/phase-b/20261219T095140Z-app-cli-qa-s/service-proposal.md) là cơ sở phù hợp để thử riêng. Cần ràng buộc chủ và dự án phía dịch vụ, chặn ghi cũ, kiểm revision, biên nhận theo operation_id và nội dung, cùng giao dịch với dữ liệu. Đối soát thao tác đã biết trước khi áp điều kiện revision mới. Biên nhận cũ không xác nhận các thay đổi cục bộ mới hơn. Bảo toàn phần chờ và đóng đường ghi cũ khi quay lui. Phạm vi được làm ở lượt tiếp theo ghi trong [phiếu T](qa-t-main-handoff.md).

Để tái lập 4 ca, chép nguyên byte `qa-s-owner-probe.tsx.txt` vào bản sao SF2 tại `web/src/lib/t-late.test.tsx`. SHA-256 `3072f59105ada5189e1dc7ba8072b2a171b7644be29cc5e251eb570e17dd4c44`. Chạy `npm test -w web -- --maxWorkers=1 --silent=false --reporter=verbose src/lib/t-late.test.tsx`. Gỡ bản sao tạm trước khi đo toàn bộ. Giữ đối chứng này khi thử đường đối soát mới.

Giữ REC-09 FAIL, APP-N2 thật BLOCKED, D1 0/2 và W04-W01 còn mở. Không mở W05/W06, PR2 #107, P04 hoặc thử Cloud. Không thay đổi điểm hay duyệt Gate.
