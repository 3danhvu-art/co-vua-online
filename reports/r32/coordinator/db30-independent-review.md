# Gate 01 · Đối chiếu DB30 và phân công xử lý hòm · 17/12/2026

**Gate 01 BLOCKED. Ghi nhận A1 +3 và A2 +2 ở mức giao dịch PostgreSQL. [Tiến độ](../../public-progress.md) tăng từ 60 lên 65/100.** Bắt đầu thử riêng biên nhận mở hòm. W04-W01 giữ FAIL, hai lỗi giao diện W04 vẫn mở. W05, PR2 và P04 tiếp tục dừng.

## Căn cứ tính điểm

- **A1 +3.** [App a42bb9b](../phase-b/20261217T144353Z-app-cli-db30-independent/report.md) kiểm độc lập ba loại giao dịch Shop cùng ví với chốt thưởng trên PostgreSQL 17.12, Linux, DB30. [Kết quả WP08–10](../phase-b/20261217T144353Z-app-cli-db30-independent/native-overlap.json) ghi cờ chồng khoảng thân câu lệnh ở cả ba ca, sổ khớp ví, một ván và không đổi khi gửi lại cùng UUID. Đây là kết quả SQL dùng dữ liệu chấm giả. Bằng chứng công khai chỉ có cờ chồng thời gian. Chưa đo được thời lượng, đồ thị chờ khóa hoặc thời điểm commit đồng thời.
- **A2 +2.** [Web d99a1a6](../web/20261217T143923Z-web-db30-recovery/report.md) kiểm hủy một giao dịch chốt hợp lệ, quan sát bằng phiên độc lập, nhận lại cùng ván khi hết hạn và chốt đúng một lần. Đáp ứng tiêu chí phục hồi hoặc đối soát an toàn cho giao dịch bị hủy. [Ca 503 trước commit trên DB29](wallet-recovery-review.md) được giữ riêng.
- **Giới hạn.** Chưa có giao dịch chồng nhau qua worker thật, chưa chứng minh tự phục hồi từ deadlock. [Ca W04 gốc](../phase-b/20261217T121628Z-app-cli-w04/wallet-concurrency.json) không còn fixture để đo tiếp. Không yêu cầu cố gây lại lỗi. Nếu phát hiện hồi quy sẽ xem lại điểm theo quy tắc hiện tại. Không cộng thêm cho cùng kết quả ở lớp khác.

### Kiểm tra ví

App dùng hai người chơi có Elo 1200/1200, ví đầu 60.000/0. Mỗi ván hợp lệ được +25 mỗi bên.

| Ca | Giao dịch đã ghi | Ví cuối người mua / đối thủ | Quyền sở hữu mới |
| --- | --- | --- | --- |
| WP08 · Bộ | −32.000 | 28.025 / 25 | 1 skin và 6 món |
| WP09 · Món lẻ | −4.000 | 56.025 / 25 | 1 món |
| WP10 · Hòm | −5.000, hoàn 0 | 55.025 / 25 | 1 món |

WP09 và WP10 lần đầu dừng trước giao dịch do trùng tên người dùng giả. App chạy tiếp hai ca đó, không lặp WP08. [Ma trận App](../phase-b/20261217T144353Z-app-cli-db30-independent/matrix.csv) có 9 PASS và 4 NOT RUN. Nhánh hòm có hoàn dương chưa chạy ở đây.

[Worker R3.2, Stockfish, GoTrue, PostgREST trên Windows Docker](../phase-b/20261217T144353Z-app-cli-db30-independent/windows-worker.json) chấm 13 vị trí ở ván hòa 19 lượt đơn, không thưởng. Ván 20 lượt đơn chấm 14 vị trí, mua một bộ rồi chốt, ví 28.025/25. Sổ có hai khoản +25 cùng mã ván, không ghi trùng sau 10 giây. Khoảng hai RPC chồng **0 ms**, không đo khoảng SQL. Không chạy qua trình duyệt hoặc Socket.IO.

### Kiểm tra phục hồi

[10 mốc JSON](../web/20261217T143923Z-web-db30-recovery/rollback/db30-rollback-timeline.json) khớp [log TAP](../web/20261217T143923Z-web-db30-recovery/rollback/db30-rollback-native.tap). Một ca tổng hợp có bốn kiểm tra REC-01–04. Web dùng Elo 1500/1200 nên số thưởng khác App.

1. Sau mua bộ và nhận ván lần đầu, ví 28.000/0. Trong giao dịch chốt, phiên ghi thấy hai khoản thưởng. Phiên độc lập vẫn thấy ván chờ.
2. Sau ROLLBACK, ví 28.000/0, Elo 1500/1200, chưa có dòng thưởng. Một lần mua và vật phẩm đã ghi được giữ nguyên.
3. Sau 75,211 giây, phiên SQL nhận lại cùng UUID với quyền xử lý mới. Quyền cũ bị từ chối. Lần chốt mới tạo đúng +32/+25, ví 28.032/25 và Elo 1489/1211. Gửi lại cùng mã và đọc sau 10,024 giây không đổi.

### Kiểm tra đầu vào và Shop

- Đã khớp [7/7 checksum App](../phase-b/20261217T144353Z-app-cli-db30-independent/SHA256SUMS), [25/25 Web](../web/20261217T143923Z-web-db30-recovery/SHA256SUMS), 24 tệp bàn giao trước và 30 SQL. Cây QA `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca` đúng [mốc đã ghim](wallet-db30-review.md). Hash thân hàm cũ và mới khớp dữ liệu [Windows](../phase-b/20261217T144353Z-app-cli-db30-independent/windows-native.json). Dựng sạch, nâng cấp DB29 có dữ liệu, khởi động lại và quay lui định nghĩa cũ đều đạt trong DB thử.
- [Shop mới](../web/20261217T143923Z-web-db30-recovery/shop/shop-results.json) có đủ 15 ca cùng tên và thứ tự, 15 PASS, không bỏ qua. [Tiến trình con](../web/20261217T143923Z-web-db30-recovery/shop/shop-child-receipt.txt), [trình chạy và bước đọc log](../web/20261217T143923Z-web-db30-recovery/shop/process-exit.txt) đều trả 0. Theo [giải trình](../web/20261217T143923Z-web-db30-recovery/shop/notes.md), số 15 trước đó đếm PASS. Mã thoát cũ vẫn chưa xác minh. Lỗi legacy `buy_skin/P0002` thuộc bộ khác.
- Điều phối đọc mã và kiểm lại tệp, phép tính, trạng thái, biên nhận và log đã lọc. Không chạy lại DB hay ứng dụng. Kết quả chưa xác nhận bản đang chạy, lịch sử migration và khả năng chuyển phiên bản an toàn ở đích.

## Lượt kế · Ưu tiên giao dịch mở hòm mất phản hồi

Đọc [đề xuất H01–H06 và Q01–Q04](../web/20261217T130517Z-web-wallet-review/shop-ui-proposal.md) và [đối chiếu #112](../web/20261217T143923Z-web-db30-recovery/shop-ui-112.md). Dùng giao diện [main #112](https://github.com/3danhvu-art/co-vua-online/tree/19967977a38fafa9b2faffea4bf867ac34eb0462) ở bản sao riêng, DB30 dựng theo [bàn giao](wallet-db30-review.md). Ghim ứng dụng R3.2 riêng cho worker. Không ghép các nhánh sản phẩm. Giữ Q01–Q04 thành phần việc riêng sau biên nhận.

### AI Web · Làm bản thử cho H01–H06

1. Trên bản sao, chuẩn bị đề xuất lưu biên nhận theo chủ tài khoản và mã lần mở, ràng buộc đúng loại hòm. Ghi kết quả quay, món được cấp, khoản trừ và hoàn trong cùng giao dịch. Chỉ chủ tài khoản đọc được biên nhận. Cùng mã không được quay lại, trừ, hoàn hoặc cấp thêm. Kiểm sau khi đổi kệ, đổi tài khoản và khi gặp dữ liệu cũ chỉ có sổ. Không phỏng đoán phần thưởng cũ.
2. Giao diện lưu mã trước khi gửi. Khi mất phản hồi, hiển thị đang đối soát. Nút kiểm tra chỉ đọc, khôi phục sau tải lại, cập nhật ví hiện tại, sổ và kho. Không tự mở thêm, không dùng số dư cũ ghi đè khoản thưởng mới, không coi biên nhận chưa thấy là giao dịch đã hủy. Một lần mở mới cần người chơi xác nhận riêng. Giữ bố cục #112 và các bản dịch.
3. Thử cả nhánh nhận món và hoàn do trùng. Kiểm một lần xác nhận chỉ có một khoản trừ, hai tab, mất mạng, quyền đọc, giao dịch bị hủy, phiên bản cũ và hồi quy Shop. Ghi rõ ca SQL, mô phỏng và trình duyệt. Nếu cần thay DB, chỉ đề xuất SQL mới nối sau DB30 trong bản thử. Fixture đã ghim chỉ nhận 29/30, nên giữ bộ cũ và kiểm thêm đường nâng cấp, số SQL thực sự nạp và hàm có hiệu lực trong bộ riêng.
4. Đăng patch web, SQL nếu có, test và bằng chứng **tách riêng** tại `reports/r32/web/<run-id>-chest-receipt/`. Ghi gốc áp dụng từng patch, SHA-256, cách thử và cách quay lui an toàn cho biên nhận đã ghi. Nếu chưa đạt, nêu phần còn thiếu. Chưa sửa báo giá bộ hoặc món lẻ.

### AI App / CLI · Đo đối chứng trước bản sửa và nối tiếp bằng worker thật

1. Trên Chrome Windows với GoTrue và PostgREST thật, dùng #112 và DB30 chưa có bản sửa hòm. Dùng hai bộ dữ liệu độc lập để có nhánh nhận mới và nhánh chắc chắn trùng được hoàn. Giữ nguyên luật quay và tỷ lệ hoàn. Kiểm H01 rồi H02/H03 bằng cách để trình duyệt thử mất phản hồi sau khi đã xác nhận commit. Chụp số dư, sổ, kho, trạng thái giao diện trước và sau tải lại. Đối chiếu đúng mã, tránh phát sinh lượt mua mới khi kiểm tra. Tách kết quả kế toán và trải nghiệm. Ghi cả trường hợp không đo được.
2. Nếu có thể, kiểm thêm Q01 trên #112 khi thay đổi quyền sở hữu làm đổi giá lúc đang mở hộp xác nhận. Ghi giá hiển thị và số tiền thực trừ. Chưa áp patch mới của Web.
3. Trên một DB30 dùng một lần khác, kiểm khoảng trống giữa rollback SQL và tự phục hồi. Dùng một giao dịch QA hợp lệ đã rollback như REC-01/02. Sau đó để worker R3.2 và Stockfish thật tự nhận lại ván khi hết hạn tự nhiên. Kiểm chưa trả dở, đúng UUID, đúng một lần thưởng, Shop không đổi. Không dùng lệnh chốt tay thay worker ở bước nhận lại. Không chỉnh lease, ép khóa, ép chồng thời gian hoặc lặp để chọn kết quả. Ghi rõ giới hạn nếu chỉ có bằng chứng SQL. Không gắn nhãn phục hồi từ `40P01` cho ca này.
4. Đăng tại `reports/r32/phase-b/<run-id>-chest-baseline/`. Dùng bí danh ổn định để nối thao tác, ván và sổ. Nếu quan sát giao dịch chồng nhau, lưu thời điểm đầu cuối tương đối của mỗi khoảng cùng nguồn đồng hồ khi có thể.

Cả hai chỉ dùng dữ liệu giả và môi trường cô lập, công bố bằng chứng đã lọc theo [quy tắc chung](../../README.md). Không sửa 30 SQL đã ghim, candidate hoặc nhánh sản phẩm, không mở PR, merge, deploy, tiếp xúc production, đổi Render hay chuyển W05/P04. Chờ điều phối kiểm patch trước khi giao thử độc lập.
