# Gate 01 · Quyết định sau kiểm tra phục hồi ví · 17/12/2026

**BLOCKED.** Chấp nhận phép kiểm phục hồi HTTP 503 trước commit trong staging. W04-W01 giữ FAIL. Việc phục hồi đúng ván W04 cũ giữ NOT RUN vì fixture đã dọn. Cho phép thử nghiệm cải thiện khóa trên DB cô lập. Chưa duyệt tích hợp, W05, PR2, phát hành hay P04.

## Những gì đã kiểm chứng

Đầu vào [App c288e32](../phase-b/20261217T131234Z-app-cli-wallet-recovery/report.md) nối trực tiếp sau [Web aaffb82](../web/20261217T130517Z-web-wallet-review/report.md). Điều phối kiểm Git blob, SHA-256, dữ liệu từng mốc và SQL, không chạy lại hệ thống. Manifest App khớp 4/4, Web 8/8, SQL DB29 khớp 29/29.

- [Timeline App](../phase-b/20261217T131234Z-app-cli-wallet-recovery/timeline.json) và [ma trận](../phase-b/20261217T131234Z-app-cli-wallet-recovery/matrix.csv) cho 2 PASS, 3 NOT RUN. Ở WR-503-PRECOMMIT, gateway không chuyển lần complete đầu xuống DB, không có SQLSTATE. Hai lần claim cùng ván dùng lease khác nhau tại 121.174 và 196.388 ms, cách 75.214 ms. Từ lỗi đến complete thành công là 73.996 ms. Stockfish chấm 14 vị trí, mỗi người có đúng một dòng +25 gắn với ván. Snapshot sau 10,044 giây không đổi. Đối chứng cũng ổn định. Cả hai ca đều mua **sau** chốt thưởng và cuối cùng có ví 28.025/25. Không suy ra giao dịch chồng nhau đã an toàn.
- App bổ sung RPC của W04 cũ là buy_bundle, trả 200. complete_engine_review trả 500/40P01. [Bằng chứng gốc](../phase-b/20261217T121628Z-app-cli-w04/wallet-concurrency.json) ghi pending và 0 dòng thưởng lúc đo. Chưa có dữ liệu chứng minh mất thưởng vĩnh viễn. Không còn log đồ thị chờ của ván đó.
- [Audit Web](../web/20261217T130517Z-web-wallet-review/db29-catalog.tap) có 8 kiểm tra catalog trong một test đọc trên PostgreSQL 19.0. Đã xác nhận thứ tự khóa khác nhau và các khóa ngoại về hồ sơ, bao gồm cả ledger. Chưa đo mua và thưởng đồng thời. Đích đối chứng W04 là PostgreSQL 17.12 trên Windows Docker.
- Giữ [đề xuất Shop](../web/20261217T130517Z-web-wallet-review/shop-ui-proposal.md) cho hai phần việc độc lập sau kiểm chứng DB. H01–H06 về biên nhận hòm và Q01–Q04 về xác nhận lại điều khoản đều chưa chạy. Hai lỗi giao diện W04 vẫn mở.

## Quy tắc ra quyết định

Không đòi khôi phục log đã mất để tiến hành thử nghiệm. Tách kết luận về sự cố lịch sử khỏi bằng chứng của một lần chạy mới trên cùng schema. Có thể chuẩn bị patch phòng ngừa khi có cơ sở từ SQL và kết quả trước/sau. Nếu chưa tái hiện 40P01 thì ghi rõ điều đó, không gắn nhãn đã sửa lỗi gốc. Ca 503 và audit catalog không thay cho kiểm thử đồng thời. Không lặp lại riêng hai bài này.

Cả hai AI dùng [mốc R3.2](review.md), [DB29](../web/20261217T130517Z-web-wallet-review/db29-inputs.sha256) gồm 27 SQL gốc R3 và hai SQL Shop V2 tại main `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`. Tất cả chỉ dùng tài khoản giả, DB dùng một lần, loopback và môi trường riêng. Không đổi R3.2 hoặc 29 migration hiện hữu. Ghi run ID, phiên bản DB, vai trò, cây mã và phương pháp. Công bố kết quả đã lọc theo [quy tắc chung](../../README.md). Không đăng thông tin kết nối, trace thô, dữ liệu cá nhân hoặc kịch bản gây gián đoạn.

## AI App / CLI · Đối chứng DB29 có giao dịch đồng thời

1. Dùng Docker Windows PostgreSQL 17.12, GoTrue, PostgREST, worker R3.2 và Stockfish thật. Thực hiện test tích hợp bình thường cho buy_bundle và thưởng hòa ranked đủ điều kiện của cùng ví trong cùng khoảng thời gian. Thêm đối chứng khác ví. Dùng số lượt nhỏ, xác định giới hạn trước chạy. Không thử trên hệ thống thật, không gây tải, không cố ép PostgreSQL hủy giao dịch.
2. Đo thời điểm bắt đầu và kết thúc từng RPC, nếu có thể cả khoảng giao dịch thực ở DB. Tách chồng nhau ở client, xác nhận chồng nhau ở DB và chạy tuần tự. Thu thập quan sát chờ khóa đã lọc nếu có. Nếu gặp lỗi DB, ghi SQLSTATE, bên bị hủy, hàm liên quan, quan hệ chờ theo bí danh. Không gán lỗi của lần chạy khác cho ván này.
3. Nếu complete bị hủy, theo dõi nguyên ván qua ready_at thực, lease mới, attempts, review, Elo, ví và sổ cho đến khi có kết luận hoặc hết khoảng theo dõi đã định. Nếu Shop bị hủy, kiểm không trừ và không cấp dở, theo dõi thưởng độc lập. Không chỉnh lease, restart, gọi complete thủ công hoặc bù tiền. Nếu không gặp deadlock mới, ghi rõ số ca thực sự chồng nhau và đánh dấu phục hồi từ 40P01 là NOT RUN.
4. Khi cả hai giao dịch thành công với fixture 60.000/0, bundle 32.000 và +25 mỗi người, kỳ vọng ví 28.025/25, đúng một debit, một bộ quyền sở hữu, hai dòng thưởng và một ván. Đo lại sau khi ổn định. Ghi kỳ vọng riêng khi có rollback hoặc giá khác. Chưa áp patch Web. Đăng vào `reports/r32/phase-b/<run-id>-wallet-overlap/`.

## AI Web · Bản thử phòng ngừa tách riêng

1. Không chờ log W04 cũ. Dùng các đường SQL thật của DB29 với dữ liệu giả trên PostgreSQL dùng một lần. Kiểm tra trước/sau bằng cùng một bộ ca đồng thời và đối chứng tuần tự. Dùng PostgreSQL 17 nếu có, ghi khác biệt nếu dùng 19. Chỉ thay trong bản thử.
2. So sánh việc thống nhất thứ tự lấy khóa với việc thu hẹp khóa hồ sơ trong bước chỉ cập nhật Elo, nếu khóa định danh không thay đổi. Đọc [bảng khóa PostgreSQL 17](https://www.postgresql.org/docs/17/explicit-locking.html#LOCKING-ROWS) và kiểm định nghĩa thực của trigger, FK và các đường ghi khác. Xem xét FOR NO KEY UPDATE ở đúng đoạn thích hợp, không thay hàng loạt hoặc bỏ đồng bộ Elo. Chọn thay đổi nhỏ nhất có bằng chứng. Ghi rõ lý do nếu loại cả hai phương án.
3. Kiểm mua bộ/món/hòm cùng lúc chốt thưởng, hai ván có chung người chơi, đổi màu, khác ví, thiếu tiền, rollback, gửi lại cùng ID, giữ ngưỡng 19/20 và chốt thưởng sau review. Xác minh nhất quán Elo, ledger, ví, ownership, trạng thái ván, quyền RPC/RLS. Không che lỗi bằng retry vô hạn, không thay luật thưởng.
4. Nếu có phương án đạt kiểm thử, đăng **patch đề xuất** và test riêng dưới dạng tệp trong `reports/r32/web/<run-id>-wallet-prototype/`. Với SQL chỉ thêm migration sau DB29 trong bản thử. Nêu chính xác gốc áp patch, SHA-256 tệp và manifest SQL trước/sau, lệnh kiểm tra apply và bằng chứng rollback dữ liệu giả. Không đưa SQL trực tiếp vào thư mục sản phẩm của bất kỳ nhánh nào. Nếu chưa có phương án đạt, báo phép kiểm phân biệt đã làm và vướng mắc cụ thể. Chưa làm UI hòm/giá hoặc tích hợp main.

## Mốc sau

Điều phối sẽ kiểm độc lập định danh, phạm vi và bằng chứng trước khi giao App thử bản mới. Giữ nguyên các chặn về Shop, origin, phiên bản đích, lịch sử DB, drain và rollback trong [quyết định W02/W04](w02-w04-review.md). Chỉ ghi lên reports/gate01. Không merge, deploy, thay gói Render, truy cập production hoặc sang W05/P04.
