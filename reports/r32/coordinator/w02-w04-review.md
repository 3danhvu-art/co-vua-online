# Gate 01 · Quyết định W02/W04 · 17/12/2026

**BLOCKED. Dừng tích hợp và phát hành.** Ưu tiên xử lý giao dịch thưởng bị hủy do deadlock và kiểm chứng khả năng phục hồi. Chưa chuyển W05, chưa duyệt thay tiến trình. Giữ R3.2 nguyên trạng, PR2 tạm dừng và dừng trước P04.

## Bằng chứng và giới hạn

Đầu vào [W04 tại 655ed21](../phase-b/20261217T121628Z-app-cli-w04/report.md) là con trực tiếp của [W02 tại 2813b3f](../web/20261217T121631Z-web-w02/report.md). Điều phối kiểm Git blob, checksum, CSV, JSON, JSONL, SQL và worker. Không chạy lại browser, DB hoặc production trong lượt này.

- W02 có 4 ca Chromium chạy hai thứ tự origin, 8/8 lượt đạt. Transport 32/32 và namespace 8/8 đạt kỳ vọng. Bộ transport dùng Auth fixture từ chối. Main nhận WEB_ORIGINS, R3.2 chỉ đọc WEB_ORIGIN. Cặp chéo bị chặn trước admission. Không dùng kết quả này để xác nhận R3.2 hỗ trợ hai origin cùng lúc. Giữ việc đưa cấu hình #108 vào bản tích hợp và kiểm lại cả hai origin cho giai đoạn sau.
- [Manifest Web](../web/20261217T121631Z-web-w02/SHA256SUMS) khớp trực tiếp 16/18. Hai CSV namespace-matrix và transport-matrix trên GitHub dùng LF. Chuyển riêng LF sang CRLF trong bộ nhớ cho đúng cả hai SHA-256 gốc. [Manifest bổ sung cho 18 blob đã đăng](w02-published.sha256) dùng từ thư mục W02 bằng lệnh `sha256sum -c ../../coordinator/w02-published.sha256` với bản sao đúng byte Git. Giữ nguyên bằng chứng gốc. Các lượt sau băm lại từ blob định đăng.
- W04 khớp 11/11 mục. [Ma trận 20 dòng](../phase-b/20261217T121628Z-app-cli-w04/matrix.csv) có 16 PASS, 3 FAIL, 1 NOT RUN. Sáu cặp Shop được quan sát đúng kỳ vọng. R3.2 mua được với DB27, bị từ chối trên 28/29. Web main thiếu get_shop trên 27, mua được trong ca thử 28/29. Mốc 28 chỉ chẩn đoán. [ACL](../phase-b/20261217T121628Z-app-cli-w04/acl-summary.json) đạt cả ba mốc với sáu RPC và kiểm quyền ghi bảng/cột. Không cần đo lại ACL trên cùng schema.

| Ưu tiên | Ca | Kết luận |
| --- | --- | --- |
| 1 | [concurrent-wallet](../phase-b/20261217T121628Z-app-cli-w04/wallet-concurrency.json) | DB29 mua thành công một lần 60.000 → 28.000. Giao dịch chốt thưởng trả HTTP 500, SQLSTATE 40P01. Review và settlement pending, Elo chưa đổi, chưa có hai khoản +25. Đây là lỗi thật với tổ hợp SQL thử nghiệm. Chưa có bằng chứng mất thưởng vĩnh viễn hoặc lỗi trên đích. |
| 1 | concurrent-wallet-recovery | NOT RUN. W04 gọi PostgREST với kết quả chấm giả. Môi trường cũ đã dọn. Mọi kiểm chứng tiếp theo phải là lượt mới và theo cùng ván từ lỗi đến kết quả cuối. |
| 2 | [chest-lost-response-ui](../phase-b/20261217T121628Z-app-cli-w04/chest-result-final.jsonl) | A2 trừ 5.000, hoàn 1.750, ví thật 51.750, UI vẫn 55.000 và báo lỗi. Phát lại cùng ID bị từ chối P0005, không ghi thêm. A3 là chủ ý mở mới. Chưa thử mất phản hồi khi nhận món mới. |
| 2 | [stale-quote-ui](../phase-b/20261217T121628Z-app-cli-w04/shop-stale-price.json) | Hộp xác nhận 32.000 trong khi giá sau đổi ownership là 28.800. Trừ đúng 28.800. Chưa thấy trừ thừa. Cần xác nhận lại khi giá hoặc phần vật phẩm thay đổi. |

## Điểm cần xác minh ở DB

[Settlement](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216181000_record_time_control_with_atomic_settlement.sql#L54-L66) khóa hồ sơ rồi mới [khóa ví để thưởng](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261211000000_create_wpoint_shop.sql#L171-L194). [Shop](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/supabase/migrations/20261217010000_shop_v2_prices_chests.sql#L255-L284) khóa ví trước khi ghi ledger và ownership có khóa ngoại đến hồ sơ. Đây là giả thuyết về thứ tự khóa cần kiểm bằng log PostgreSQL đã lọc. JSON công bố chưa có đồ thị chờ khóa. Chưa kết luận đường gọi mua chỉ từ tên vật phẩm hoặc lần thử harness ban đầu.

[Claim](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261211020000_engine_review_queue.sql#L14-L35) dùng lease 75 giây và tăng attempts. [Worker](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/server/src/engineReviewWorker.ts#L64-L149) có gia hạn, giới hạn lượt và poll lại. Sau lỗi complete, phải theo dõi ready_at thực, lease và kết quả claim tiếp theo. Không suy từ việc hết 75 giây rằng thưởng đã chốt. Cần phân biệt pending, review cần xử lý và confirmed.

## Phân công song song

Giữ [R3.2 đã ghim](review.md) và [chuỗi DB29](../web/20261217T113302Z-web/migration-provenance.txt) gồm 27 SQL R3 và đúng hai SQL Shop từ main `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`. Mọi thử nghiệm dùng DB mới, dữ liệu giả và loopback. Không dùng máy đích, volume có sẵn, biến môi trường thật hoặc quyền thật. Chỉ đăng báo cáo và bằng chứng đã lọc lên reports/gate01. Giữ kín log thô, định danh, khóa và công thức gây gián đoạn.

### AI App / CLI · Phục hồi trên bản gốc

1. Ưu tiên tìm dấu vết cục bộ W04 còn lưu để xác nhận RPC mua thực tế, giao dịch bị hủy và quan hệ chờ khóa. Nếu thiếu thì ghi thiếu. Giữ NOT RUN của fixture cũ. Không dựng lại dữ liệu cũ bằng cách ghi vào DB đang dùng.
2. Tạo lượt độc lập trên DB29 chưa sửa, có đối chứng mua và thưởng tuần tự. Thử luồng Shop cùng chốt thưởng bằng dữ liệu giả. Dùng worker R3.2 và Stockfish thật, GoTrue/PostgREST trên Docker cho đường phục hồi. Theo dõi cùng UUID ẩn danh qua sự cố và sau lease. Nếu không tái hiện 40P01 trong giới hạn QA đã công bố, ghi chưa tái hiện. Có thể kiểm riêng tình huống mất lần complete trước commit bằng fixture QA. Không gộp lỗi mô phỏng với deadlock thật.
3. Giữ fixture tới lúc có kết luận hoặc hết cửa sổ quan sát đã ghi trước, đủ theo dõi qua hạn lease cuối và lượt chấm kế tiếp. Lưu timeline claim/renew/complete, attempts, SQLSTATE, review, settlement, Elo, ví, ledger, ownership và UI. Không sửa ready_at, ép trạng thái, bù điểm, gọi hoàn tất thủ công hoặc restart để tính tự phục hồi. Nếu không có worker thật, báo giới hạn. Theo dõi riêng trường hợp giao dịch Shop bị hủy.
4. Với fixture 60.000/0, một mua 32.000 và hòa hợp lệ +25 mỗi bên, kết quả đúng là 28.025/25, 1 ván, 1 lần mua, 2 dòng thưởng đúng người và không nhân đôi khi kiểm lại. Điều chỉnh kỳ vọng theo fixture đã ghi trước nếu giá khác. Nếu tự phục hồi đạt, vẫn giữ lỗi deadlock riêng.
5. Đăng báo cáo, ma trận và checksum vào `reports/r32/phase-b/<run-id>-wallet-recovery/`. Chưa áp bản vá của AI Web cho tới khi điều phối xác nhận định danh.

### AI Web · Xác định nguyên nhân và chuẩn bị bản sửa thử riêng

1. Rà soát các đường ghi có liên quan, gồm khóa ngoại, trigger, thứ tự khóa hai hồ sơ và ví, mua bộ/món/hòm. Đối chiếu quan hệ chờ khóa của DB thử và bằng chứng App nếu đã có. Tách nguyên nhân đã chứng minh khỏi giả thuyết. Không sửa nhánh hoặc artifact gốc.
2. Nếu đã xác định nguyên nhân, chuẩn bị bản sửa tối thiểu dưới dạng **tệp patch đề xuất tách riêng** và test hồi quy trên PostgreSQL dùng một lần. Ưu tiên nhất quán thứ tự khóa, giữ tính nguyên tử, quyền RPC/RLS và chống ghi lặp. Nếu cần thay SQL, chỉ đề xuất migration nối tiếp trong bản thử, giữ nguyên 29 tệp. Không đổi chính sách Elo, thưởng, giới hạn review hay dùng retry vô hạn. Nếu chưa đủ bằng chứng, báo điểm thiếu và thiết kế phép kiểm tiếp theo, không đoán bản sửa.
3. So sánh trước/sau với cùng điều kiện. Bao gồm mua đồng thời thưởng, nhiều giao dịch khác ví, quyền sở hữu, lượt ghi lại cùng ván, rollback và trường hợp không đủ số dư. Tách bài kiểm fixture SQL và worker thật. Ghi đầu vào, SHA từng tệp, cây hoặc manifest dự kiến, cách tái lập an toàn và giới hạn. Đưa lên `reports/r32/web/<run-id>-wallet-review/` để điều phối kiểm trước khi App xác minh độc lập.
4. Trong báo cáo riêng, đề xuất xử lý hai lỗi UI trên main. Mất phản hồi cần trạng thái đang đối soát, làm mới ví, lịch sử và vật phẩm, tránh tự mở thêm. Giá hoặc nội dung đổi cần xác nhận lại trước khi trừ, kể cả thay đổi lúc gửi. Ghi rõ phần nào cần hỗ trợ từ RPC. Chưa trộn UI vào patch DB, chưa sửa giao diện hoặc tích hợp main.

## Điều kiện tiếp theo

Điều phối sẽ xét bằng chứng phục hồi và bản sửa riêng trước khi giao kiểm thử độc lập. Còn phải xử lý hai lỗi UI, khác biệt origin và Shop, phiên bản đích, lịch sử migration thực, ngừng nhận ván mới an toàn từng replica, spool, worker, ledger và rollback. Không tự phê duyệt Gate, push vào nhánh sản phẩm, merge, deploy, thay gói Render, chạm production hoặc sang P04. Xem [bảng chung](../../README.md).
