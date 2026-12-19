# WeirdChess · QA Q trên nền fc43ee2

**19/12/2026 (UTC+7) · Đã phân công, chờ hai báo cáo độc lập · Gate 01 BLOCKED · 72/100**

Ưu tiên cao nhất là ngăn lẫn tiến độ học giữa hai người dùng khi đổi tài khoản, cập nhật và quay lui. Song song, kiểm hai lỗi bàn cờ riêng biệt. Gọi ba ứng viên là **F** (F1/F1a), **FLIP** (xoay bàn sớm) và **SLIDE** (quân Weird trượt hai lần). Mỗi ứng viên có kết luận riêng. Lượt Q chỉ cho phép kiểm trên máy cục bộ và dịch vụ QA cô lập bằng dữ liệu giả.

## Nền đã xác minh

- [main](https://github.com/3danhvu-art/co-vua-online/commit/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d) tại `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`, cây `bfc0afbe08f16c5ec199ae52771c837c5600f862`. Đọc [mốc báo cáo trước Q](https://github.com/3danhvu-art/co-vua-online/commit/d9d8917862646ffb3981ca9ef0eafcf189aab6f6) và so các cập nhật trên `reports/gate01` trước khi bắt đầu.
- [D2 #121](https://github.com/3danhvu-art/co-vua-online/pull/121) đã lên Cloudflare. Thư mục Lịch sử trên nền Q khớp ứng viên D2 đã duyệt. Không áp lại D2. [Biên bản D2](20261219-d2-cloudflare-release/report.md) giữ trạng thái chưa kiểm replay đăng nhập trên production. [#122](https://github.com/3danhvu-art/co-vua-online/pull/122) hoàn tác đúng phần hình hồ sơ của #114. Giữ bố cục, ảnh thu nhỏ và hiệu ứng từ #123–125. [CI](https://github.com/3danhvu-art/co-vua-online/actions/runs/50456717671) và [Cloudflare](https://github.com/3danhvu-art/co-vua-online/actions/runs/50457145366) đạt. Tệp JS và CSS quan sát trên web khớp lượt phát hành.
- Tiếp nối [Web P](../web/20261218T193346Z-web-qa-p/report.md), [App P](../phase-b/20261218T193600Z-app-cli-qa-p/report.md), [kết luận QA P](qa-p-release-decision.md) và [cập nhật riêng D2](qa-p-d2-target-review.md). Kết quả P trên #120 chỉ dùng để so sánh. Giữ REC-06 đạt trong QA, REC-09 FAIL, APP-N2 thật BLOCKED, D1 0/2 và W04-W01 còn mở. Chưa mở W05/W06, PR2 #107, P04 hoặc thử Cloud.

## Dựng và đối chiếu

Hai nhóm lấy [danh sách 8 tệp vá](qa-q-inputs.tsv) từ đúng commit ghi ở cột `source_commit`. Mỗi ứng viên bắt đầu bằng bản sao sạch của `fc43ee2`. Lấy nguyên byte qua `git show <source_commit>:<path>`, so Git blob và SHA-256, chạy `git apply --check --index`, `git apply --index`, rồi đối chiếu `git write-tree` từng bước với cột `tree_after_apply`. Không checkout mã cây như commit. Nếu lệch, dừng kết luận của ứng viên đó, ghi chênh lệch và tiếp tục phần độc lập.

| Ứng viên | Thứ tự từ nền Q | Cây sau khi áp | Kiểm tra điều phối trên máy cục bộ |
| --- | --- | --- | --- |
| F | F1, test F1, F1a, test F1a, G1 và G2 chỉ cho test | `7b652216e29368468ef7864929f3128c4e92f6df` | Build đạt. 85/85 tập trung, toàn Web 1.108/1.108 |
| FLIP | Chỉ early-flip-proposal | `fc023e0c3bbee298163870bbbb131b17b33bd8a0` | Build đạt. Hook 5/5, nhóm bàn cờ 138/138 |
| SLIDE | Chỉ weird-slide-proposal | `042e35cf688f55b63cfc856e01318512f18b2316` | Build đạt. Nhóm bàn cờ 137/137. Chờ Chromium trên nền Q |

Đã đối chiếu 8/8 tệp và mã cây từng bước trên chỉ mục Git riêng. Node 22.24.0, dùng lại bản cài theo cùng lockfile, không đặt biến dịch vụ. `npm run build -w web` và `npm test -w web -- --maxWorkers=2`. Nhóm bàn cờ gồm useTurnOrientation, GameBoard, LocalGame, WeirdLocal, board-fx, vfx và skin. Bản gốc đạt 137/137 ca có sẵn. Các ca Web F tập trung và cách chạy được nêu trong [hướng dẫn P](../web/20261218T193346Z-web-qa-p/reproduction.md). Các nhóm tập trung có thể trùng với bộ đầy đủ.

**Hai đối chứng cần giữ**

- Mã gốc và dịch vụ giả trong bộ nhớ, A có bài Tốt, B có bài Khai cuộc Ý. Sau khi đồng bộ A rồi B trên cùng kho, hàm đồng bộ gọi ghi cho B với cả hai bài. Kho trống của B không sinh ghi. Đây là tái hiện rủi ro ở hàm đồng bộ, chưa chứng minh có ghi lẫn vào DB của người chơi.
- Chỉ thêm ca mới của FLIP để kiểm mã gốc. Xoay ở 60 ms, sau 500 ms mong Đen nhưng nhận Trắng, 4/5 ca đạt. Bản sửa đạt 5/5. Với SLIDE, Web P từng ghi hai lần trượt trên một nước thật. Phải đo lại trên Q. Bộ Vitest không chứng minh số hoạt ảnh trình duyệt.

## Tình huống chung cho hai nhóm

| Mã | Thao tác và điều kiện đạt |
| --- | --- |
| Q-F1 | Hồ sơ giả A và B có bài học và câu đố khác nhau. So kho sạch với kho cũ chưa rõ chủ. A → đăng xuất → B → tải lại → A, thêm tab cùng bản. Từ lần hiển thị đầu, không hiện dữ liệu chủ trước. Đăng nhập và đổi chủ không tự tải tiến độ cũ lên. Đối chứng dương bằng một lần lưu hợp lệ, chỉ thay đúng hàng của chủ đã thao tác. |
| Q-F2 | Cùng origin QA và cùng backend. Mở tab gốc trước rồi tab F, sau đó thử thứ tự ngược với hồ sơ mới. Tách ba ca gồm phản hồi đọc A về sau khi chuyển B, lệnh lưu A còn chờ gửi lúc đổi chủ và lệnh đã tới dịch vụ nhưng trả lời muộn. Tách ý định, gửi, bị từ chối, ghi DB và UI xác nhận. Ghi đã hoàn tất dưới A không được gán sang B. |
| Q-F3 | Sửa tiến độ khi mất mạng, chuyển chủ, mở lại rồi nối mạng và thử quay lui trong QA. Giữ riêng phần chưa đồng bộ theo chủ và môi trường. Không gán, xóa hay tự nhập kho cũ. Phân biệt lưu cục bộ thất bại với chờ đồng bộ. Cần chứng minh bản cũ không thể ghi sai, kể cả lệnh đã phát. Nếu chỉ có thông báo tải lại hoặc chỉ đọc với một chủ, giữ phát hành F ở BLOCKED. |
| Q-M1 | `/local/classic` trên gốc và FLIP. Ghi thời điểm bấm thực tế trước và sau mốc 450 ms, trạng thái ban đầu, sau bộ hẹn giờ và sau nước tiếp theo. Thử bấm sớm, muộn, bấm liên tiếp, tự xoay bật/tắt và tải lại. Khi chưa đi nước, giữ hướng đã chọn. Khi đổi lượt, tuân theo chế độ đã chọn. |
| Q-M2 | Weird trên gốc và SLIDE. Chạy nguyên [spec gốc](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/e2e/weird-motion.spec.ts) trước khi đo bổ sung. Kiểm e2–e4, d7–d5, e4×d5, tải lại và đi tiếp. Đối chiếu số nước, ô, quân, hướng, phần tử, tên hoạt ảnh và thời điểm. Với chuyển động đầy đủ ở bàn mặc định, mỗi nước trên có đúng một lần trượt. Giảm chuyển động không phát trượt. Không phát lại nước cũ sau tải lại. |

Sau kết quả riêng, có thể kiểm **tương tác** FLIP rồi SLIDE trên bản sao thứ tư, cây dự kiến `6e07672db097ce023e7b9f07239f330939abd183`. Điều phối chỉ kiểm mã cây kết hợp. Giữ F riêng. Dùng đối chứng để biết bản sửa nào thay đổi hành vi. Không gộp hồ sơ phát hành.

## AI Web

1. **Q-F1–F3 trước.** Dùng mock có thể điều khiển thời điểm trả lời. Ghi theo từng lần hiển thị ở Sảnh, Sự kiện, Học, Khóa học và Câu đố, kể cả khi chưa xác định chủ. Kiểm form đăng nhập/đăng ký, dữ liệu khác môi trường và thao tác lưu đầu tiên sau khi đổi chủ. Ghi riêng trường hợp mất mạng khi đang học và thất bại ghi cục bộ. Đề xuất giao diện giữ tiến độ chưa đồng bộ và bản quay lui còn giữ kho theo chủ. [Giới hạn của phương án cũ](../web/20261218T193346Z-web-qa-p/rollback.md).
2. **Q-M1 và Q-M2.** Dùng Chromium desktop và 375 px mô phỏng. [Phép đo xoay P](../web/20261218T193346Z-web-qa-p/classic-controlled.spec.ts) và [bộ đo Weird P](../web/20261218T193346Z-web-qa-p/weird-instrumented.spec.ts) chỉ dùng bổ sung trên bản sao riêng. Phân biệt click lập lịch với thao tác chuột hoặc chạm. So tự xoay và khóa hướng. Thử xoay giữa lúc trượt, ngắt hoạt ảnh, nước kế nhanh, ăn quân và đổi chế độ giảm chuyển động. Lưu ý [180 ms trượt](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/ui/board.css#L113-L128), [450 ms xoay](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/game/useTurnOrientation.ts#L7) và [1.200 ms hiệu ứng chung](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/ui/board-fx.tsx#L17). Kiểm bàn mặc định, một skin có hiệu ứng riêng và một skin có cách di chuyển riêng. Giữ hành vi đặc thù, không cắt hiệu ứng khác hoặc hạ chuẩn [24 fps của #125](https://github.com/3danhvu-art/co-vua-online/blob/fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d/web/src/vfx/bridge.ts#L91).
3. Nếu còn lỗi, tách bản vá đề xuất cho từng lỗi kèm test bắt lỗi trước sửa. Không đổi timeout hoặc hạ kỳ vọng để lấy PASS. Kiểm hồi quy Hướng dẫn #120, Lịch sử #121 và hình Shop #122. Ghi rõ phần đã kiểm và phần chưa chạy. Bàn giao `learning-ui.tsv`, `motion.tsv` và `rollback.md` tại `reports/r32/web/<UTC>-web-qa-q/`.

## AI App/CLI

1. **Q-F1–F3 trước.** Tự dựng bản gốc và F, kiểm độc lập trên Chrome với [Docker QA đã được phép ở P](../phase-b/20261218T193600Z-app-cli-qa-p/runtime-versions.json). DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, PostgreSQL 17.12, GoTrue 2.199.0, PostgREST 16.7. Dùng mạng riêng, loopback, tài khoản và DB giả dùng một lần. Không lấy DB đích thay cho DB34. Xác minh bản thực tế của từng tab. Giữ riêng snapshot dữ liệu từng ca và dọn tài nguyên do mình tạo.
2. Kiểm lần lưu bình thường, lần đang chờ gửi và lần đã ghi xong nhưng còn chờ phản hồi. Đối chiếu UI với số lần yêu cầu, HTTP và hàng trước/sau của từng chủ. Phân biệt chặn ở bộ đo với từ chối thật từ dịch vụ. Nếu phát hiện lẫn chủ, dừng nhánh ghi đó, giữ bằng chứng đã lọc và chỉ tiếp tục ca độc lập trên dữ liệu mới. Tìm biện pháp sẵn có ngăn bản cũ ghi trước chuyển và quay lui. Nếu cần quyền hoặc cơ chế mới, chỉ lập đề xuất. [Các ca P còn thiếu](../phase-b/20261218T193600Z-app-cli-qa-p/operating-limits.md).
3. **Q-M1 và Q-M2.** Sau khi chốt số liệu F hoặc khi F bị chặn, chạy đối chứng trình duyệt độc lập trên đúng gốc và từng ứng viên. Kiểm thủ công và tự xoay, tải lại và đi tiếp. Đối chiếu thế cờ, số nước, hướng và lần phát hiệu ứng. Ghi riêng phần mô phỏng, không dùng kết quả Web để điền PASS. Bàn giao `learning-db.tsv`, `motion.tsv`, `rollback.md` và xác nhận dọn môi trường tại `reports/r32/phase-b/<UTC>-app-cli-qa-q/`.

## Điều kiện bàn giao

- Cả hai làm song song. Chốt kết quả của mình trước khi đối chiếu bên kia. Nếu phần nào thiếu điều kiện, ghi BLOCKED hay NOT RUN và tiếp tục phần độc lập. Không ghi đè ca FAIL bằng lần chạy sau. Nếu phát sinh patch, ghi cây trước/sau, SHA-256 và cách tái lập.
- Mỗi nhóm thêm `report.md` và `SHA256SUMS` cho các tệp đã lọc. Ghi HEAD đầu/cuối, mã cây, lệnh, phiên bản, giới hạn, kết quả theo từng mã ca và đề xuất riêng cho F, FLIP, SLIDE. Tách PASS mô phỏng, PASS trình duyệt và PASS có dịch vụ QA. Nếu nền thay đổi, nêu phần bị ảnh hưởng trước khi dùng kết quả cho phiên bản mới.
- Chỉ thêm tệp vào thư mục lượt chạy của mình trên `reports/gate01`, commit `[skip ci]` theo [quy tắc đồng bộ](../../README.md#cách-đồng-bộ-cho-cả-ba-ai). Không đưa khóa, phiên, định danh thật, đường dẫn cá nhân, dump hay trace thô lên repo. Đọc lại SHA và trả liên kết báo cáo sau khi đẩy.
- Không sửa nhánh sản phẩm, mở PR sản phẩm, merge, deploy, truy cập production, thay quyền, Auth, schema hay hạ tầng. Không chạy APP-N2 thật, khôi phục #118 hoặc tự duyệt Gate. Kết quả của từng hồ sơ được điều phối xét riêng.
