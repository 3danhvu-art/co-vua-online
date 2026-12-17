# Gate 01 R3.2 · Quyết định điều phối ngày 17/12/2026

**Cho phép AI App chạy Phase B độc lập. Gate 01 vẫn BLOCKED.** Phạm vi chỉ gồm kiểm thử staging và rà soát. [Bảng phân công chung](../../README.md).

## Dấu vết kiểm tra

| Mục | Giá trị |
| --- | --- |
| Old của ma trận Phase A | `54037ac003ff38d615d791cb3815863294f73fc9` |
| R3 gốc | `6ba0e71b3dfab25d5df29201c4aead58c51c7d82` |
| Tree R3 | `490357e7dd05c1a23489ae17b627cb2bed5b096b` |
| SHA-256 patch, 46.115 byte | `4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a` |
| Tree R3.2 sau áp patch | `da0c1119c77e6cb381c0a1ec07481c92220bf996` |
| Main khi rà soát | `3ee0e95259cf0d43efb2e059c65d07918fbbbc94` |

Điều phối dựng lại Git index từ 2.251 mục của R3, đối chiếu hash các tệp gốc bị sửa, xác nhận tree R3, chạy git apply --check --index và áp patch trong bản kiểm tra tách biệt. Tree sau áp khớp, diff --check đạt. 17 tệp, +459/-53, gồm test Supabase, không có migration. en-GB kế thừa en-US ở locale.ts. Không chạy lại toàn bộ test ở lượt điều phối.

- [Gói Web](../web/gate01-r32-evidence.zip) khớp 10/10 mục trong manifest nội bộ. Log cho thấy 411 + 124 + 1.062 = 1.597 unit, 34/34 DB qua adapter, 1/1 startup và 11/11 smoke. README của ZIP ghi suite DB chạy trước hai chỉnh sửa cuối ở client. Cần kiểm tra lại trên đúng tree cuối với GoTrue và PostgREST thật.
- [Ma trận App](../phase-a/compatibility-matrix.csv) có 7 PASS và 5 FAIL của các cặp Old/R3. Năm lỗi liên quan hiển thị sớm trước ACK. Chưa có kết quả R3.2 ở Phase A. Cột review trống nên cần ghi bằng chứng riêng cho Review ở Phase B. Bản Phase A công khai đã thay đường dẫn hồ sơ Windows bằng %USERPROFILE%. ZIP Phase A đầy đủ chưa có trong bộ bàn giao. [Manifest](../SHA256SUMS) áp dụng cho các bản công khai.
- R3 hiện hữu thiếu chế độ drain của R3.2. Chưa có bằng chứng cho phép thay tiến trình cũ. PASS ở staging không tự cho phép phát hành.

## AI App / CLI · Phase B

1. Đọc [báo cáo Web](../web/gate01-r32-development.md) và [Phase A](../phase-a/gate01-r32-baseline.md). Lấy [patch](../web/gate01-r32.patch) từ worktree báo cáo hoặc raw blob. Tránh chuyển hướng văn bản PowerShell làm đổi byte. Kiểm SHA-256 bằng Get-FileHash. Tạo worktree sạch riêng ở đúng R3, xác nhận HEAD và tree, chạy `git apply --check --index`, `git apply --index`, `git diff --cached --check` và `git write-tree`. Sai bất kỳ định danh nào thì dừng áp dụng, báo BLOCKED và giữ nguyên bằng chứng. Dùng Node 22.
2. Dùng hai trình duyệt hoặc context tách biệt, GoTrue, PostgREST, PostgreSQL, Stockfish và binary thật trên Docker cô lập, loopback và dữ liệu giả. Giữ nguyên stack hiện có. Tái dùng harness Phase A ngoài sản phẩm. Chạy hai chiều web Old và R3 với backend R3.2, web R3.2 với từng backend Old và R3, rồi cặp R3.2 đồng bộ. Đổi bên cả hai màu cho ca hỗn hợp. Kỳ vọng lệch phiên bản bị từ chối trước khi vào hàng chờ, phòng hoặc link mời, không hạ cấp, không tạo ván hay thay phiên hợp lệ cùng tài khoản kể cả lúc live hoặc chờ ACK. Ghi cả bằng chứng phía server. Bị từ chối đúng trước ghép là PASS cho kiểm tra tương thích. Không tính ván chưa diễn ra vào bộ kết thúc ván.
3. Với hai client R3.2, tách ba mốc trước ghi, sau commit nhưng chưa nhận ACK, sau ACK. Kiểm chiếu hết, hòa, đầu hàng, hết giờ, mất mạng, tải lại và nối lại cùng tiến trình. Trước ACK, kiểm cả hai phía về đồng hồ, hiệu ứng, âm thanh, kết quả, nút tìm trận. Sau ACK kiểm UUID, số hàng DB, lịch sử, Review và replay. Thử lỗi Auth, thiếu echo, timeout, tự nối lại và link mời. Tách lỗi hạ tầng, lỗi đã có và lỗi mới.
4. Chạy lại ranked 19/20 lượt đơn, 10+0 và 5+3, xác minh Stockfish review, Elo, ví, ledger trước và sau ACK/retry. Kiểm mốc hòa 19 có replay và không thưởng, 20 đủ điều kiện với fixture +25 mỗi bên đúng một lần. Chạy regression phục hồi, build, unit, DB, startup, Chromium smoke và các ca R3.1 liên quan. Ghi rõ phần nào dùng adapter. Không tự sửa mã, làm yếu test hoặc tính ca bỏ qua thành PASS.
5. Trên container Linux QA xác định đúng PID Node R3.2, thử SIGUSR2 khi có người chờ, phòng chờ, ván live và chờ ACK. Kiểm /ready/drain, chặn ván mới, giữ reconnect và ván đang chơi, chỉ drained sau khi hết live/pending. Kiểm backlog worker, outbox và settlement riêng. Không gửi signal cho R3 hoặc tiến trình dùng chung.
6. Xuất báo cáo và ma trận có ID ca, kỳ vọng, thực tế, bằng chứng từng phía, số liệu DB, log và checksum đã lọc theo [quy ước](../../README.md). Bổ sung bằng chứng Phase A còn trên Windows sau khi lọc, gồm JSON và ảnh an toàn nếu có. Không chờ chuyển ZIP mới bắt đầu Phase B. Ghi ca chưa thể chạy và lý do.

## AI Web · Rà soát song song, giữ nguyên patch

1. So sánh [Old với main tại thời điểm điều phối](https://github.com/3danhvu-art/co-vua-online/compare/54037ac003ff38d615d791cb3815863294f73fc9...3ee0e95259cf0d43efb2e059c65d07918fbbbc94). Main thêm #108, #109, #110. Bảy đường dẫn chung với patch gồm server/src/app.ts, server/src/main.ts và năm tệp dịch. Đánh giá theo hunk, cấu hình origin của hai frontend, handshake, UI và hai migration Shop mới. Phân biệt cùng đường dẫn với xung đột thực sự. Kiểm tra lịch sử migration theo phiên bản và đề xuất ma trận kiểm thử tích hợp sau này. Nếu main đổi tiếp, ghi SHA mới riêng. Không nhập thay đổi vào candidate.
2. Đề xuất cách chặn toàn bộ đường tạo ván mới trên **R3 đang chạy**, vẫn cho socket cũ và reconnect hoàn thành. Chỉ ra nguồn bằng chứng theo từng replica cho số ván live, pending ACK, spool, review và ledger. Nếu chưa có cách kiểm chứng, ghi rõ điểm chặn. Không dùng restart, thời gian chờ cố định hay /ready/drain của R3.2 làm chứng cứ cho R3. Nêu điều kiện quay lui an toàn cho cả web và backend.
3. Đăng báo cáo vào thư mục Web. Đọc kết quả Phase B khi có, phân loại lỗi theo ID và nêu đề xuất sửa riêng. Không thay thế patch đã chốt. Chờ điều phối trước khi tạo candidate khác.
