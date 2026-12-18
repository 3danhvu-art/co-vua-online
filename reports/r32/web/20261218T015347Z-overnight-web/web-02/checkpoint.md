# WEB-02 · Phục hồi giao dịch DB34 trên fixture PostgreSQL

Đầu nhánh `841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a`, cây SQL nguyên trạng `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. [WEB-01](../web-01/checkpoint.md) đã chốt nguồn, 34 migration và 8/8 patch. Lượt này tiếp theo WEB-01, không thay SQL hay tạo DB35. Gate 01 BLOCKED, W04-W01 lịch sử vẫn FAIL.

**Bộ native ban đầu 2/5, exit 1.** CANCEL và FUNDS đã đạt. Ba ca còn lại gặp lỗi test đọc tên thuộc tính `checkouts` thay vì `checkout` của snapshot, không phải thông báo lỗi DB; giữ [TAP đầu](web02-first.tap). Chỉ sửa tên thuộc tính trong test rồi chạy **đích danh ba ca đó: 3/3, exit 0**. Hai ca đã đạt không chạy lại. Giữ [TAP sau](web02-targeted.tap) riêng. Năm trường hợp có kết quả hợp lệ, **không gọi lượt đầu 5/5**. [Kế hoạch cố định](fixed-plan.tsv) đặt trước lượt đầu, không tìm chồng lấn có lợi.

| Ca | Đối chiếu từ phiên khác | Ví cuối A/B |
| --- | --- | --- |
| Rollback QA | Mua v2 và hoàn tất ván staged trong **cùng giao dịch**, phiên độc lập vẫn thấy ví/sổ/kho/biên nhận cũ và ván pending. ROLLBACK trở lại đúng snapshot. Mua lại với cùng UUID và dùng tiếp lease còn hiệu lực qua các giao dịch bình thường chỉ ghi mỗi việc một lần. | 56.025 / 25 |
| Mã đã hủy | Chủ đã xác nhận hủy, phiên mới đọc dấu. Gọi bình thường lại đúng mã nhận `cancelled`, 0 khoản mua và 0 cấp. Thưởng hợp lệ cùng ví vẫn +25. | 60.025 / 25 |
| Điều khoản thay đổi | Báo giá 32.000 trả `quote_changed` và không có hiệu ứng tiền. Chỉ sau resolve chủ động, mã mới và báo giá mới thì trừ 28.800 và cấp 5 món, thưởng +25. | 31.225 / 25 |
| Thiếu tiền | Báo giá đã cấp 4.000, trước mua ví 0. SQL `P0001`, phiên khác không thấy tiền/vật phẩm/biên nhận/dấu hủy từng phần; không tự coi từ chối là hủy mã. Ván sau chốt +25 mỗi bên. | 25 / 25 |
| Hòm trùng | Tạo quyền sở hữu trước cho các skin đủ điều kiện của hòm trong fixture; luật quay không đổi. Trừ 5.000 và hoàn 1.750, cấp 0 món. Sau thưởng, ví hiện tại 56.775; đọc và gửi lại mã trả đúng biên nhận lịch sử 56.750. | 56.775 / 25 |

Mỗi ca dùng một ván hòa 20 SAN, 5+3, Elo 1200/1200 và kết quả Review giả có lease hợp lệ. Kiểm một ván confirmed, +25 cho đúng từng chủ, sổ cộng khớp từng số dư, biên nhận owner-only, lặp đúng mã không phát sinh quyền hay dòng sổ. Native PostgreSQL 17.12, Node 22.24.0, chỉ loopback, fsync/synchronous_commit/full_page_writes bật. Không GoTrue/PostgREST/Chrome, không Stockfish thật. Không gây tải, giữ khóa nhân tạo, hạ timeout hay làm hai writer tranh chấp có chủ ý; chỉ đọc độc lập trong QA rollback. Không có đo overlap hoặc đồ thị khóa.

## Rà tĩnh thứ tự khóa và phục hồi

- [SQL DB34](https://github.com/3danhvu-art/co-vua-online/blob/841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a/reports/r32/web/20261217T172546Z-web-shop-compatibility/sql/db34-shop-admission-sql.patch) lấy policy `FOR SHARE` trước; sau xác thực/chốt quyền nhận, thân v2 lấy ví `FOR UPDATE`, rồi dùng khóa bảng danh mục và tài sản để kiểm và thực thi cùng điều khoản. Resolve DB33 chỉ lấy khóa ví rồi quyết định biên nhận hay dấu hủy, không đi qua khóa policy/catalog. Khóa rộng của Shop vẫn là giới hạn; không đổi thứ tự trong lượt này.
- `complete_engine_review` chỉ ghi khi ván pending và lease đúng còn hạn; trigger [DB30](https://github.com/3danhvu-art/co-vua-online/blob/841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a/reports/r32/web/20261217T140800Z-web-wallet-upgrade/wallet-lock-proposal.patch) lấy khóa hai profiles theo UUID bằng `FOR NO KEY UPDATE` trước khi ghi rating, rồi trả ví Trắng và Đen. Không mặc định ví cũng sắp UUID hay các thao tác ngoài hai đường này an toàn. [Tương thích hai kiểu khóa hàng](https://www.postgresql.org/docs/17/explicit-locking.html#LOCKING-ROWS) là đặc tính nguồn PostgreSQL, không phải đo trên lượt này.
- [Worker gốc R3](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/server/src/engineReviewWorker.ts#L91-L149) truyền đúng lease, có đường defer khi engine không sẵn sàng và tiếp tục poll khi xử lý queue bị lỗi. DB có thể nhận lại việc pending khi lease hết theo mã; không xác nhận tự phục hồi thực tế: bài trên chỉ thử tiếp **lease gốc còn hợp lệ** sau rollback QA. Không thấy `40P01`; phục hồi sau lỗi lịch sử vẫn **NOT RUN**. Không suy từ lượt này thành worker thật chạy chồng, cắt tiến trình, gateway retry hoặc khả năng triển khai.

## Tái lập

Dùng cây và môi trường độc lập trong WEB-01. Đặt `DB34_QA_DIR` tới cây thử và `EVENT_TEST_POSTGRES_DEPS` tới prefix PG17 ghim, đường dẫn tuyệt đối; trên Linux namespace chạy `unshare --user --map-root-user --net python3 loopback-only.py node --test verify-web02.qa.cjs`. Bản runner kèm đây đã sửa đúng tên thuộc tính; thêm `--test-name-pattern='W02-(RB|PRICE|REFUND)'` tái lập lượt xác minh có mục tiêu. Các phép kiểm phát sinh dữ liệu giả duy nhất trong fixture; không sửa repository hay làm lệnh bên ngoài.
