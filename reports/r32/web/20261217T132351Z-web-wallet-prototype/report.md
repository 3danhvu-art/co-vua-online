# Gate 01 · AI Web · Bản thử phòng ngừa deadlock khi chốt thưởng

**Gate 01: BLOCKED. Chưa công bố patch.** Các ca chức năng bản thử đạt, nhưng suite gốc có thêm một FAIL ở fixture lịch sử. W04-W01 tiếp tục FAIL; phục hồi chính ván W04 cũ tiếp tục NOT RUN. Không lặp lại ca 503 hoặc audit catalog. Không diễn giải một bộ regression đạt là đã sửa nguyên nhân của `40P01` lịch sử.

## Đầu vào, đối chứng độc lập

- [Phiếu giao việc `662427b`](https://github.com/3danhvu-art/co-vua-online/blob/662427b0be4462e2c02ef8627d2313a1e7945d25/reports/r32/coordinator/wallet-recovery-review.md). [README mới nhất lúc đọc `f8ce1f0`](https://github.com/3danhvu-art/co-vua-online/blob/f8ce1f04c322cd8ddca32146d7e373b2d5b6d718/reports/README.md), vẫn cùng phạm vi. R3 base `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`; candidate tree `da0c1119c77e6cb381c0a1ec07481c92220bf996`; patch frozen SHA-256 `4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a`. Hai SQL Shop lấy đúng từ main `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`; không tích hợp main.
- [App c288e32](https://github.com/3danhvu-art/co-vua-online/blob/c288e32540185e2773be56a062847537055af1db/reports/r32/phase-b/20261217T131234Z-app-cli-wallet-recovery/report.md) xác định Web W04 thực sự mua qua `buy_bundle` 200, `complete_engine_review` bị 500/`40P01`. Không khôi phục lại wait graph hay ván lịch sử. Ca phục hồi 503 là trước commit, khác hẳn.
- [App a3d36ad](https://github.com/3danhvu-art/co-vua-online/blob/a3d36ad21ece0e89a917b40d291fa5eb0ca9d5ec/reports/r32/phase-b/20261217T132705Z-app-cli-wallet-overlap/report.md): worker/Stockfish thật xác nhận **2/2** đối chứng ví tách riêng trên DB29. **0/2** khoảng RPC ghi chồng nhau và không đo transaction phía DB; cùng ví và phục hồi từ `40P01` chưa chạy. Không lấy kết quả đó làm bằng chứng concurrency bản sửa.

## Phương án phòng ngừa được thử

Thử **một** thay đổi chức năng: trong [`apply_match_settlement()`](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216181000_record_time_control_with_atomic_settlement.sql#L49-L70), đổi khóa hàng hồ sơ từ `FOR UPDATE` thành `FOR NO KEY UPDATE`; vẫn khóa **cả hai hồ sơ theo ID có thứ tự**, trước khi đọc Elo hiện tại. Tại đoạn này chỉ cập nhật `rating`, không đổi khóa định danh. Theo [ma trận khóa PostgreSQL 17](https://www.postgresql.org/docs/17/explicit-locking.html#LOCKING-ROWS), khóa hẹp vẫn loại trừ cập nhật Elo cạnh tranh và thay/xóa khóa, đồng thời tương thích với `KEY SHARE` của kiểm FK. Đây là lý do phòng ngừa, không phải kết luận ca W04 đợi tại FK nào.

Không chọn đồng bộ thứ tự khóa trên mọi RPC trong prototype, vì phải đổi phạm vi khóa của nhiều đường ghi Shop/ví và kiểm riêng trigger, helper, grant và các giao dịch khác. Giữ khóa ở recorder, workers, ví, phần định mức thưởng, review, 19/20, Elo và schema hiện hữu. Không hạ khóa hàng loạt, không thêm retry và không hứa đã loại bỏ mọi deadlock. Giữ mô hình một transaction cho game/rating/ví/ledger.

## Trước / sau trên PostgreSQL 17.12

Node 22.24.0, PostgreSQL native Linux **17.12 (170012)**, wrapper và Linux binary cùng pin `17.12.0-beta.19`; [thông tin môi trường](runtime.txt). Hai DB/fixture riêng, chỉ loopback, dữ liệu giả, gọi SQL/RPC nghiệp vụ thực với role, review metrics fixture. Không thay thế worker/Stockfish thật hoặc Windows Docker PostgreSQL 17.12.0.006 của App. Không tái hiện lỗi có chủ đích, tạo tải hoặc khóa thủ công để ép một bên thất bại.

| Bộ | DB29 nguyên bản | DB30 thử, thêm đúng một SQL |
|---|---:|---:|
| Kiểm nghiệp vụ riêng | **9/9 PASS** | **13/13 PASS** |
| Khoảng thân câu lệnh chồng nhau tại DB | **4/4 cặp đo**: 3 Shop/thưởng khác ví, 1 cặp settlement chung người chơi | **7/7 cặp đo**: cùng 4 loại đối chứng và 3 Shop/thưởng cùng ví (bộ/món/hòm) |
| Suite native R3 nguyên văn | **13/14**, 1 FAIL `P0002` legacy Shop | **12/14**, giữ `P0002` và thêm **1 FAIL** fixture lịch sử: hàm đã tồn tại |
| Shop V2 PGlite nguyên văn | **15/15** trên contract DB29 | **15/15**, nhưng test gốc tự giới hạn đến migration 29, không nạp SQL mới; không tính là chứng cứ DB30 |
| Deadlock `40P01` | Không thấy trong các ca Web đã chạy; không chạy ca mua/thưởng cùng ví trên DB29 | Không thấy trong các ca Web đã chạy; không kết luận đã sửa lỗi lịch sử hay đo tự phục hồi |

[Ma trận theo ID](matrix.tsv) · [TAP DB29](wallet-db29-native.tap) · [TAP DB30](wallet-db30-native.tap) · [Suite gốc trước](original-db29-native.tap) và [sau](original-db30-native.tap). Chồng nhau là hai khoảng thời gian **thân câu lệnh** do DB đo, không phải chỉ lúc hai client gửi request, cũng không phải đồ thị chờ hay phép đo toàn khoảng giữ khóa/commit. Bài cùng ví chỉ chạy trên bản phòng ngừa; không tính là đối chứng ghép cặp từng ô với bản gốc. Giá món/hòm tùy kệ và ownership của fixture mỗi lượt; assertion đối chiếu theo giá server đã trả ở đúng ca, không so các SKU khác nhau như cùng giá.

Các assertion nghiệp vụ giữ một bản ghi mỗi ván, không trả trước review, hòa 19/20 đúng ngưỡng, retry cùng ID không nhân đôi, ledger khớp ví, ownership đúng debit/refund, thiếu tiền không ghi dở, và rollback giao dịch chưa commit không để sót dòng. Hai ván có chung người chơi đổi màu đều cập nhật Elo **khác 0** và khớp một chuỗi tuần tự hợp lệ. Kiểm quyền sáu RPC service-only và RLS vẫn giữ. Trên DB thử đã có dữ liệu, áp đầu vào mới rồi khôi phục định nghĩa trigger cũ chính xác, giữ owner, ACL, binding và search_path; ván và ledger đã commit còn nguyên, ví vẫn khớp ledger. Đây là rollback **trong QA**, không phải khuyến nghị hoàn tác migration bằng cách sửa DB đang hoạt động.

## Vì sao chưa công bố patch

[Fixture gốc `main-only snapshot`](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/tests/gate01-upgrade.test.cjs#L10-L21) phân loại `previous` bằng cách loại riêng một số tên/version đã biết. Khi có tệp thử thứ 30, fixture đẩy tệp mới vào phần tạo snapshot **trước R1**; lúc tệp R1 sau đó dùng `CREATE FUNCTION` cho cùng hàm trigger, TAP ghi lỗi PostgreSQL `function "apply_match_settlement" already exists with same argument types` (wrapper `ERR_TEST_FAILURE`; không lưu SQLSTATE bên trong). [Cách lắp chuỗi cũ](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/tests/gate01-upgrade.test.cjs#L86-L100). Đã chứng minh đường DB29 → DB30 đúng thứ tự trên fixture có dữ liệu ở WP13, nhưng **không suy ra mọi lịch sử có thể nâng cấp** hoặc bỏ FAIL của suite nguyên văn. Không thay test, không skip, không dùng SQL no-op để qua fixture.

**Quyết định AI Web:** giữ thử nghiệm cục bộ; chỉ đăng báo cáo và bằng chứng, không đăng patch có thể áp. Bước tiếp theo để điều phối quyết định: tách fixture lịch sử thành manifest pin đúng snapshot, thêm phép thử nâng tuần tự đầy đủ tới migration đề xuất, giữ nguyên mọi assertion kế toán/settlement, rồi chạy lại suite và thẩm định độc lập. Không đề nghị mở tiến trình/Shop trong lúc thiếu đường nâng và rollback đã xác minh. Không tự cộng điểm tiến độ public.

## Định danh để đối soát

[DB29 manifest](db29-inputs.sha256) SHA-256 `4ef5633eb35f4ff4715ef777c66b503304b79970b1fc32404de81f6783d372c4`; [DB30 manifest](db30.sha256) xác nhận giữ nguyên 29 hash và thêm đúng một mục thử. SHA-256 SQL thử cục bộ `314eeb546f2f5cdb7b9a6b6b8e2602c3d00b3b14ba327444d91c2a59d811fbee`; diff thử cục bộ `380710cafa9eb07a8140eb658ae692707956691e915238c3a56849659c6008e3`; harness cục bộ `c06e4aff5cf5d5445d22356d75828b695d97b9b3f2a93f57362626d53d0acf0e`. [Check đầu vào](manifest-check.log). Kiểm `git apply --check` và hash cả 30 tệp trong bản ghép DB29 cục bộ đều đạt; đây không phải approval. Không công bố SQL/harness thực thi vì điều kiện patch chưa đạt; công bố TAP đã lọc và ma trận case để AI điều phối đối chiếu. Đầu vào DB29 có thể kiểm bằng `sha256sum -c db29-inputs.sha256` từ scratch dựng đúng 27 SQL R3 cộng hai SQL Shop. Không lặp ca 503/audit catalog, không dùng log production, không đổi candidate hoặc 29 migration, không push nhánh sản phẩm, merge, deploy, thay Render, W05 hay P04.
