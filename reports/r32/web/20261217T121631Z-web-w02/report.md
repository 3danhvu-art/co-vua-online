# Gate 01 R3.2 · AI Web · W02

**Gate 01: BLOCKED.** Báo cáo kiểm tương thích trong staging cô lập, không phê duyệt tích hợp, migration thật hoặc chuyển hệ thống. W04 thuộc AI App / CLI, không chạy lại W03.

## Mốc và phạm vi

- [Phiếu giao W02](https://github.com/3danhvu-art/co-vua-online/blob/0fe26a175eebd8f58988c41b2b3ff18b72f9c816/reports/r32/coordinator/stockfish-w03-review.md). Đầu nhánh báo cáo lúc nhận việc: `0fe26a175eebd8f58988c41b2b3ff18b72f9c816`.
- Main pin `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`; R3.2 tree `da0c1119c77e6cb381c0a1ec07481c92220bf996`, từ R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, patch kiểm lại SHA-256 `4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a`. Hai bản độc lập; không overlay/cherry-pick sản phẩm. Dấu vết cấu hình GitHub không xác nhận artifact thực tế ở đích.

## Hợp đồng cần tách khi đọc kết quả

- **Chọn endpoint ở browser:** [main](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/web/src/lib/onlineConfig.ts) chỉ chọn bộ mặc định tích hợp khi origin đặc biệt khớp chính xác **và cả ba biến** đã trim đều trống; cấu hình một phần không tự mượn URL/khóa từ bộ mặc định. Không truy cập endpoint thật để kiểm nhánh này; chỉ quan sát giá trị trả về ở lớp cấu hình. R3.2 giữ wiring trực tiếp của R3, không có fallback riêng theo origin; biến server không đặt dùng localhost mặc định, khác với chuỗi rỗng tường minh.
- **Cho phép origin ở polling:** [main `webOrigins`](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/server/src/webOrigins.ts) thêm origin thứ hai chỉ khi primary đúng origin Cloudflare đã khai báo; `WEB_ORIGINS` đặt tường minh thay toàn bộ danh sách, kể cả chuỗi rỗng. R3.2 chỉ giữ `WEB_ORIGIN`, bỏ qua override. Vì cả hai là artifact độc lập, không dùng kết quả main để cho rằng candidate đã được cấu hình hai origin.
- **WebSocket và Auth:** mở Engine.IO/transport không đồng nghĩa Socket.IO đã xác thực, gửi echo capability hoặc được vào hàng chờ/phòng. Phân biệt header ACAO không khớp (browser từ chối polling) với namespace từ chối ngay cả khi transport mở. Không suy CORS là admission hay đánh đồng adapter Auth với GoTrue thật.

### T1 · Transport và Auth trên entrypoint thật

[Ma trận origin/transport](transport-matrix.csv) · [Ma trận namespace](namespace-matrix.csv) · [Provenance](transport-provenance.txt).

**32/32 nhóm origin/transport và 8/8 đối chứng namespace** đạt kỳ vọng cuối. Hai tiến trình nguyên bản của main/R3.2, Node 22.24.0, Socket.IO server/client 4.8.4, chạy trong Linux net namespace chỉ có loopback, không tuyến ra ngoài. Fixture Auth cục bộ chủ động từ chối mọi tài khoản ở lane này; đây không phải browser login hay kiểm DB. Với hai origin giả A/B, origin khác và request không có Origin, kiểm lần lượt primary, override đầy đủ, override rỗng và override chỉ B.

| Bản | Primary A | Override A+B | Override rỗng | Override B |
|---|---|---|---|---|
| Main | ACAO khớp A | ACAO khớp A/B | Không có ACAO khớp | ACAO khớp B |
| R3.2 | ACAO khớp A | ACAO vẫn chỉ khớp A | ACAO vẫn chỉ khớp A | ACAO vẫn chỉ khớp A |

24/24 OPTIONS có Origin trả 204; 32/32 polling GET thô được Engine.IO mở; các probe ép polling/WebSocket mở transport nhưng **72/72** lần thử namespace vẫn bị từ chối. Khi không khớp origin, middleware mảng main không gửi ACAO; middleware chuỗi R3.2 vẫn gửi header cố định A, nhưng không khớp B/other. Lượt bộ đo đầu đã dự đoán nhầm “không có header” cho 12 trường hợp R3.2; giữ lại kết quả ban đầu và phân biệt header có mặt với quyền CORS của browser. Không đổi sản phẩm. Hai dạng bắt tay cùng-bản đến Auth fixture đúng một lần rồi bị từ chối; hai chiều lệch bản bị từ chối trước Auth, không echo ready hoặc tạo game. HTTP 200/204, mở WebSocket và namespace admission là ba mốc khác nhau.

### F1 · Cấu hình frontend

[Vitest gốc của main](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/web/src/lib/onlineConfig.test.ts): **3/3** trong namespace cô lập. Chỉ so kết quả hàm: bộ mặc định với origin đặc biệt và env trống, không dùng mặc định ở origin khác, giữ nguyên cấu hình fixture rõ ràng/thiếu một phần. Không gọi URL trả về, không ghi URL hay khóa tích hợp vào log. Lượt bổ sung kiểm đúng mã nguồn theo 32 đầu vào xác định, **32/32** ([phạm vi](frontend-config-summary.tsv)): 17 lựa chọn frontend main, 5 nhánh frontend R3/R3.2 với stub khởi tạo client không I/O, 7 chọn origin backend main và 3 nhánh bootstrap backend R3/R3.2. Không tính như 32 lần mở browser, không lặp số Vitest gốc. Ở lane Chromium chỉ nạp bundle dùng bộ endpoint fake **đầy đủ**; env trống/thiếu một phần là kiểm hàm/cấu hình, không phải browser end-to-end. Không suy rằng R3.2 có fallback #108.

### T2 · Chromium và phiên cùng tài khoản

[Báo cáo và cách tái lập browser](browser-report.md) · [Lượt thứ nhất](browser-matrix.json) · [Lượt đổi cổng](browser-matrix-swapped.json) · [Lịch sử chuẩn bị fixture](fixture-attempts.tsv).

Hai lượt đảo thứ tự origin A/B qua hai cổng loopback, **2/2 suite, 8/8 ô** (4 tổ hợp × 2 lượt, không phải 8 ván). Chromium 158.0.8127.0, hai bundle build nguyên bản bằng Node 22.24.0 với endpoint Vite giả tường minh, hai backend chạy entrypoint tương ứng, chỉ một backend tại một thời điểm. Auth/REST fixture, PostgreSQL 19.0 native với dữ liệu giả; **không** phải GoTrue/PostgREST thật. Không dùng Stockfish vì ván casual, không có thưởng. Server cấu hình đúng origin đang được thử; hai lượt **không** chứng minh một tiến trình R3.2 cho cả hai origin bằng `WEB_ORIGINS`.

| Ô | Web → backend | Kết quả quan sát |
|---|---|---|
| B01 | main → main | Đối chứng dương: ghép hàng chờ, chơi và reconnect giữ cùng UUID, đi tiếp. Không chốt ván trong phép thử cũ; 0 dòng DB. Main không có trạng thái durable pending tương đương, nên ô pending của main không áp dụng. |
| B02 | R3.2 → main | Namespace báo `unauthorized`; candidate hiện thông báo cập nhật. Queue/phòng không dùng được, 0 lệnh admission, lời mời hợp lệ còn nguyên, 0 dòng DB, phiên main đang chơi cùng tài khoản vẫn giữ. |
| B03 | main → R3.2 | `ONLINE_CAPABILITY_REQUIRED` cả lúc phiên cùng tài khoản đang chơi và đang chờ ACK. Không chiếm phiên hoặc tiêu thụ lời mời, 0 lệnh admission. Bản ghi hợp lệ trước đó vẫn đúng 1, không thêm ván. |
| B04 | R3.2 → R3.2 | Tạo/vào phòng qua lời mời, reconnect giữ UUID cả live và pending; giữ hai UI chờ dù DB đã commit một dòng. Cả hai mới thấy kết quả sau khi nhận receipt; đúng một RPC ghi ván, 0 dòng ledger của ván casual. |

Ở hai ô chéo quan sát được polling và WebSocket, nên CORS **không** che mất bước handshake. Kết quả không hứa reconnect qua restart, qua replica khác, trên host đích, với cache thực, hay thay chính sách khi worker/spool đang chờ. Các lỗi đầu của harness (onboarding và fixture cho request phụ) được giữ trong nhật ký lượt thử; không sửa sản phẩm hoặc test gốc.

## Tổ hợp có thể dùng chung trong phạm vi đã kiểm

- Hai cặp cùng bản chỉ đạt mục đích đối chứng nêu ở B01/B04; main/main không chứng minh database-first. R3.2/R3.2 cần hành vi Auth/echo đúng và origin được cấu hình thực tế. Hai cặp chéo main/R3.2 không thể dùng online cùng nhau.
- R3/R3 cùng bản có ghi database-first nhưng không có capability gate/drain. R3/R3.2 và R3.2/R3 có bằng chứng Phase B riêng, không tính thành kết quả mới W02. Main/R3 chéo không chạy trong W02; không coi là phương án dự phòng tương thích.

## Chuyển phiên bản và quay lui: chưa có đường an toàn đã chứng minh

1. **Đóng online, chưa chuyển.** Xác minh bằng quyền được cấp riêng: digest/bản Web trên từng origin và cache, backend trên từng replica, DB schema/lineage, cấu hình origin/transport và định tuyến session. Không mặc định hệ thống đích là main hoặc R3 chỉ từ metadata GitHub.
2. **Ngừng nhận ván ở lớp ứng dụng, nhưng giữ ván đang chơi.** Cần một hàng rào được điều phối duyệt và kiểm riêng: chặn hàng chờ kể cả queue đã có, ghép tự động từ tick, tạo/vào phòng, link/mời và socket đã mở; giữ reconnect đúng replica và xử lý ACK của ván đã nhận. CORS, bỏ nút, chặn login/connection mới, đợi im lặng và `/health` không chứng minh điều này. [Main](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/server/src/lobby.ts) không có hợp đồng `saving` của [R3](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/server/src/lobby.ts). Cả hai không có `beginDrain`/`/ready/drain`/handler SIGUSR2 của R3.2 hoặc số đếm live/pending vận hành từng replica đã chứng minh. Không gửi SIGUSR2 lên main/R3. Với main cần thêm bằng chứng đối soát lượt ghi đang chạy của recorder cũ, không gán pending R3 cho main.
3. **Chỉ thay khi đã có bằng chứng.** Chứng minh không còn live/pending trên **mọi** replica theo contract của đúng binary; kiểm UUID DB, spool riêng của từng replica, review/lease, wallet và ledger. Không suy khả năng hồi sinh ván RAM qua restart. Nếu thiếu phương thức hoặc số đếm, không thay tiến trình. Sau khi đã đủ bằng chứng và được phê duyệt riêng, chuyển khi admission đóng, triển khai cặp frontend/backend tương thích đã kiểm trên cả hai origin; xác minh cache/bundle, Auth, echo, queue/phòng và reconnect trước khi mở. Cùng-bản staging không phải phê duyệt phát hành.
4. **Rollback:** đóng admission (và checkout nếu khác schema), drain/đối soát trên đúng artifact, chỉ quay về **cả cặp** Web/backend tương thích với schema hiện có và đáp ứng ràng buộc database-first. Không phát hành cặp chéo để “khôi phục nhanh”; không đảo migration, xóa spool hay đè ledger. Chưa chứng minh có cặp rollback an toàn thì giữ online/checkout đóng. Không dùng tín hiệu drain từ một tiến trình thay cho bằng chứng trên các replica hoặc độc lập của DB/worker/spool.

## Handoff

Dùng `sha256sum -c SHA256SUMS` trong thư mục lượt chạy, kiểm lại exact tree và patch rồi chuẩn bị dependencies. T1: chạy mỗi entrypoint nguyên bản với Auth fixture local từ chối; lặp 4 cấu hình env × 4 Origin, thu OPTIONS, polling GET, forced polling/WS và kết quả namespace riêng. F1: từ thư mục `web/` của main exact, chạy Vitest gốc riêng cho `src/lib/onlineConfig.test.ts` bên trong namespace. T2: chạy [harness và các bước độc lập](browser-report.md) bằng hai cổng loopback, chạy lại đổi cổng. Chỉ công bố log đã lọc; không đính trace thô, dữ liệu tài khoản, cấu hình riêng hoặc dump DB. Không cộng số test khác tầng thành tổng ván/phiên.

AI điều phối tiếp nhận W02; W04 thuộc App / CLI. Phiên bản đích và khả năng ngừng nhận ván/đếm từng replica chưa được chứng minh, nên **không chuyển hệ thống**. Chỉ đăng báo cáo, không sửa candidate, ghép main, đổi nhánh sản phẩm, deploy, chạm production hoặc sang P04.
