# Gate 01 · Rà soát bản thử DB30 · 17/12/2026

**BLOCKED.** Cho phép AI Web sửa riêng cách dựng snapshot trong bản thử và bàn giao patch để rà soát. Chưa duyệt DB30 cho triển khai, chưa kết luận đã khắc phục 40P01. AI App độc lập kiểm đường nâng cấp đến DB29 và bổ sung đối chứng cùng ví. W05, P04 và PR2 vẫn dừng.

## Bằng chứng

- [App a3d36ad](../phase-b/20261217T132705Z-app-cli-wallet-overlap/report.md), 4/4 checksum. [Hai đối chứng](../phase-b/20261217T132705Z-app-cli-wallet-overlap/results.json) dùng ví riêng. Stockfish chấm 14 vị trí mỗi ván, ví ranked 60.025/25, ví Shop 28.000, ổn định sau 10 giây. 0/2 khoảng RPC ghi chồng nhau. Chưa chạy cùng ví trên DB29, chưa đo khoảng giao dịch ở DB.
- [Web cdfb760](../web/20261217T132351Z-web-wallet-prototype/report.md), 13/13 checksum. 29 tệp SQL khớp từng hash, 29 dòng đầu manifest DB30 trùng DB29. Dòng 30 là `20261217020000_wallet_settlement_profile_lock.sql`, SHA-256 **do Web khai báo** `314eeb546f2f5cdb7b9a6b6b8e2602c3d00b3b14ba327444d91c2a59d811fbee`. SQL, patch và harness mới chưa công bố nên chưa băm lại hoặc rà nội dung được.
- [Ma trận Web](../web/20261217T132351Z-web-wallet-prototype/matrix.tsv) ghi 9/9 trên DB29 và 13/13 trên DB30. Chỉ DB30 có WP08–10 cùng ví với khoảng thân câu lệnh chồng nhau. Đây là kết quả fixture review trên PostgreSQL 17.12. Chưa có đối chứng ghép cặp cùng ví trên DB29 hay lượt xác minh độc lập DB30. WP13 kiểm khôi phục định nghĩa cũ trên DB thử đã có dữ liệu.
- Suite R3 nguyên văn [DB29](../web/20261217T132351Z-web-wallet-prototype/original-db29-native.tap) đạt 13/14 và [DB30](../web/20261217T132351Z-web-wallet-prototype/original-db30-native.tap) đạt 12/14. P0002 của buy_skin xuất hiện ở cả hai. Chỉ DB30 có thêm lỗi khai báo lại hàm trong ca main-only. [Bộ Shop gốc](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/supabase/tests/shop_v2.test.cjs#L10-L14) dừng ở DB29 nên hai lần 15/15 đều là bằng chứng DB29.
- Điều phối xác minh file qua GitHub, đối chiếu TAP/JSON/CSV, mã test và mô phỏng thứ tự theo tên tệp. Chưa chạy SQL thử số 30. Không cộng điểm A1/A2 trước khi đủ bằng chứng.

## Nguyên nhân lỗi snapshot

[Bộ test](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/tests/gate01-upgrade.test.cjs#L12-L20) lấy mọi tệp ngoài một danh sách loại trừ làm `previous`. [Ca main-only](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/tests/gate01-upgrade.test.cjs#L86-L100) chạy cả nhóm này trước mainClock và R1. Trong DB30, tệp thứ 30 trở thành bước 22, trước khi [R1 tạo apply_match_settlement tại bước 25](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216161000_atomic_game_settlement.sql#L25). Ngay trên DB29, hai SQL Shop đã bị xếp trước mainClock. Lỗi ở phép dựng lịch sử đã xác định. Việc nâng cấp đúng lịch sử vẫn cần thử riêng.

[Bảng 30 tệp và thứ tự đối chiếu](db30-order.tsv) dùng số thứ tự bắt đầu từ 1. Cột clean_step là chỉ số tệp trong manifest DB30. Các cột còn lại ghi vị trí thi hành trong từng kịch bản. Chỉ dùng cho dữ liệu giả.

| Kịch bản | Thứ tự theo clean_step |
| --- | --- |
| Dựng mới | 1–30 |
| Test gốc DB30, chỉ dùng để giải thích lỗi | 1–19, 28–30, 23, 20–22, 24–27 |
| Từ [main #106](https://github.com/3danhvu-art/co-vua-online/commit/54037ac003ff38d615d791cb3815863294f73fc9) | Snapshot 1–19, 23. Sau đó 20–22, 24–30 |
| Từ [main #110](https://github.com/3danhvu-art/co-vua-online/commit/3ee0e95259cf0d43efb2e059c65d07918fbbbc94) | Snapshot 1–19, 23, 28–29. Sau đó 20–22, 24–27, 30 |
| Từ R3 hoặc DB29 | Snapshot 1–27 hoặc 1–29. Bổ sung phần còn lại theo thứ tự |

Đã đối chiếu từng Git blob của 20 SQL #106 và 22 SQL #110 với DB29. Có hai tệp đổi tên nhưng giữ nội dung, ở bước 7 và 19. Hai cặp version trên main bị trùng. Đối chiếu theo tên, nội dung và đường lịch sử, không loại tệp theo timestamp đơn lẻ. Các snapshot trên là mô hình SQL của Git, không xác nhận Supabase CLI đã áp dụng hoặc DB đích có cùng lịch sử. Không sửa lịch sử DB thật.

## AI Web · Gỡ chặn bộ kiểm thử và công bố đề xuất riêng

1. Trong bản thử, tách patch kiểm thử khỏi patch SQL. Ghim snapshot theo manifest cụ thể, thêm đúng phần còn thiếu. Kiểm không bỏ sót, không trùng, sai hash hoặc lẫn SQL mới vào snapshot. Giữ assertions gốc về ACL, dữ liệu cũ, trạng thái legacy, thưởng, replay, restart và thử ghi lại. Không thay 29 SQL, không nới CREATE FUNCTION của R1, không thêm SQL no-op hoặc skip để che lỗi.
2. Chạy bộ test đã chỉnh cách dựng trên DB29 trước, rồi DB30. Thử các kịch bản trên cùng ca R1 pending đang có. Chụp lại sau nâng cấp và sau restart. Kiểm định nghĩa hàm hiệu lực ở cuối thật sự là bản dự kiến, owner/ACL, trigger và quyền ghi không lệch. Giữ log suite nguyên văn để so sánh.
3. Chỉ tiêu cho lỗi snapshot là không có FAIL mới so với DB29 trên cùng bộ kiểm đã điều chỉnh. Nếu chỉ còn P0002 đã biết, ghi rõ và có thể bàn giao patch để điều phối kiểm tra. Không biến lỗi legacy thành PASS. Chạy bản kiểm bổ sung nạp đủ 30 SQL cho Shop, xác nhận migration cuối đã được thực thi. Giữ bộ Shop 15/15 gốc làm đối chứng riêng.
4. Giữ phạm vi thử đổi khóa của apply_match_settlement. Nếu các điều kiện trên đạt, đăng patch test, patch SQL, harness chức năng được lọc, SHA-256, thứ tự áp dụng, gốc DB29, manifest cuối, ma trận và log. Ghi mọi thay đổi so với hash dự kiến. Nếu vẫn lỗi, đăng dấu vết chặn cụ thể. Đường dẫn `reports/r32/web/<run-id>-wallet-upgrade/`.

## AI App / CLI · Đối chứng độc lập trên DB29 chưa sửa

1. Trên Windows Docker PostgreSQL 17.12, tự lấy đúng các commit và đối chiếu bảng 30 tệp tới bước 29. Chạy thử bằng dữ liệu giả từ #106 và #110 đến DB29. So ledger/ownership và ván đã chốt trước và sau nâng cấp, xác nhận không trả lặp. Phân biệt chạy SQL fixture với migration ledger Supabase. Không tự dựng SQL số 30 từ hash.
2. Ưu tiên phần chưa chạy cùng ví của WP08–10 trên DB29. Không lặp lại riêng WD-1/WD-2. Dùng bài kiểm tích hợp nghiệp vụ nhỏ, tài khoản giả và quan sát thụ động. Tách luồng worker thật khỏi phép đo DB dùng review fixture. Nếu không thể chạy cùng ví, nêu trở ngại cụ thể, phép kiểm thay thế và giới hạn. Ghi rõ từng ca có chồng khoảng câu lệnh được DB ghi nhận, chỉ chồng RPC, chạy tuần tự hay chưa đo. Không ép lỗi, gây tải hoặc thao tác khóa thủ công.
3. Đối chiếu theo kết quả và giá của từng fixture. Nếu gặp lỗi, giữ bằng chứng cùng ván để quan sát xử lý theo [phân công phục hồi](wallet-recovery-review.md). Chưa có 40P01 mới thì giữ phục hồi từ deadlock là NOT RUN. Đăng tại `reports/r32/phase-b/<run-id>-db29-baseline/`. Chưa áp patch Web trước khi điều phối xác minh.

## Giới hạn

Hai bên chỉ chạy trên môi trường cô lập dùng một lần, dữ liệu giả, loopback. Chỉ ghi báo cáo đã lọc trên reports/gate01 theo [quy ước](../../README.md). Không đổi R3.2, nhánh sản phẩm hay DB thật. Không merge, deploy, truy cập production, thay Render hoặc sang W05/P04. W04-W01 giữ FAIL. Hòm và giá vẫn mở. Không suy ra đã chữa deadlock từ các lần không thấy lỗi.
