# Gate 01 R3.2 · Phase B · App / CLI

**Gate 01: BLOCKED. Không phát hành, không sang P04.** Đã chạy xong phạm vi Phase B của App/CLI. Kết luận chạy thử không phải duyệt Gate hoặc chứng nhận triển khai.

## Phạm vi và danh tính

Phase B chạy trên staging cô lập cho đúng candidate da0c1119c77e6cb381c0a1ec07481c92220bf996 (patch 46.115 byte, SHA-256 4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a). Cả Windows và lượt kiểm tra Linux độc lập đều áp bản vá đúng từ 6ba0e71b3dfab25d5df29201c4aead58c51c7d82; kiểm index, tree và diff trước chạy. Đọc bàn giao tại d11fa5cd731ae7515b4e1e4a097662ac9a938824. [Môi trường và provenance](provenance.md). Không sửa mã/bài test sản phẩm, không commit lên nhánh sản phẩm, không merge, deploy, mở P04 hay chạm production.

## Kết quả Windows: app thật + Chrome + GoTrue/PostgREST thật

- **8/8 ván thật đạt** ở lượt serial: chiếu hết, hòa, đầu hàng, hết giờ, mất kết nối/reload cùng tiến trình, mất receipt sau commit và 19/20 lượt đơn xếp hạng. Kiểm cả hai phía: không bật kết quả, hiệu ứng, âm thanh hay nút tìm ván trước receipt; đồng hồ đóng băng. Lượt lost-ACK thử lại **cùng UUID**, một hàng DB. Review mở được và quay lại; History qua PostgREST 200, đúng một ván. Hòa 19 giữ replay, không thưởng; hòa 20 qua Stockfish, Elo bằng nhau như fixture và đúng hai khoản +25 Wpoint, hai UI nhận thưởng. [Chi tiết ván và DB](windows-accepted.json).
- **4/4 hướng ghép sai binary bị chặn đúng**, hai context cho mỗi hướng: Old/R3 → R3.2, R3.2 → Old/R3. Không echo dương, không gửi hành động lobby, không tạo room/game hoặc ghi kết quả; History thật rỗng. R3.2 hiển thị lời nhắc cập nhật; các nút trang trí của web cũ có thể vẫn trông bật, nhưng thao tác submit thật bị vô hiệu hóa. **2/2 link mời ghép mixed** giữ phòng/phiên đúng của host R3.2 ở cả hai màu và không ghép người không tương thích.
- **12/12 kịch bản Chromium tương thích và lỗi kết nối đạt** (2 kết quả hợp lệ lượt đầu + 10 lượt sửa bộ đo; không phải 12 ván). Bao gồm hai thử thay phiên cùng tài khoản khi ván đang chơi hoặc khi DB đã commit mà chưa ACK: không thay được phiên đúng, ván đối chứng hoàn thành. Link mời hợp lệ là một ván 5+3 riêng, Review và History đạt. Đăng nhập sai bị GoTrue từ chối. Bỏ echo hợp lệ chủ đích: không fallback. Khởi đầu kẹt: UI hiện Thử lại; đo 6,242 giây từ lúc thiết lập fixture trước đăng nhập, không suy thành benchmark server. Sau ngắt kết nối: đúng 4 lần tự thử, UI Thử lại sau 14,126 giây; bấm thử lại khôi phục khi bỏ lỗi. [Chi tiết các ca và lịch sử lần chạy](windows-compatibility.json).
- **Hai ca xếp hạng bổ sung sau ma trận:** hòa 19 ở 10+0 đạt (lưu đúng ván và không thưởng). Hòa 20 ở 5+3 chủ động mất receipt sau commit: một hàng DB, retry đúng UUID, vẫn im khi giữ receipt, settlement confirmed, đúng hai khoản +25 Wpoint, cả hai UI hiện thưởng, History HTTP 200. **Giữ nguyên nhãn FAIL của assertion tổng hợp** vì phép đo tức thời `/ready/engine` bắt đúng lúc `503 checking`, dù engine sau đó làm xong và lượt đo lại trả `200 ready`. Không tính ca tổng hợp này vào PASS, cũng không quy thành mất tiền hoặc thưởng trùng. [Raw facts đã lọc](windows-ranked-supplement.json).
- **Drain 5/5:** signal SIGUSR2 gửi đúng PID Node R3.2 trong container QA. Hàng chờ/phòng đóng, queue/room/code mời bị từ chối, ván đang chơi nối lại và đi tiếp; ván pending nối lại cùng UUID với đồng hồ đóng băng. Khi ván cuối đã commit nhưng còn giữ ACK, readiness vẫn draining; chỉ drained sau receipt và cả hai nhận kết quả. [Dữ liệu drain](windows-drain.json).
- **Backlog kiểm riêng, không suy từ drained:** ngay sau ACK vẫn còn 1 settlement pending và 2 review pending. Sau worker hoàn tất, ván xếp hạng 20 lượt đơn 10+0 confirmed, đúng 2 khoản +25 Wpoint; spool không có trong fixture Windows. Khả năng đọc spool v0/v1 và rollback/khôi phục thử trên PostgreSQL disposable thuộc bằng chứng cloud, không phải production.


- [Ma trận có ID, kỳ vọng và kết quả](matrix.csv): **33 PASS, 1 FAIL của assertion tổng hợp, 1 NOT RUN** (production ngoài phạm vi). Đây là số dòng ma trận gồm kịch bản và nhóm regression, không phải số ván. Các lần thử harness trước khi chốt được giữ riêng.
- Ba mốc khác nhau: trước INSERT (không có hàng), PostgreSQL đã commit nhưng app chưa nhận receipt, sau receipt. Không nhầm receipt lưu kết quả với ACK từng nước đi. [Ảnh của ca R3.2/R3.2](images/README.md) và JSON theo dõi hai phía là hai loại bằng chứng riêng.
- Một ca kết nối bị từ chối đúng là PASS cho **tương thích**; nó không phải ván đã chơi xong. Nguồn kết quả phân biệt browser thật, lỗi chủ động mô phỏng và Socket.IO protocol trên đúng tiến trình Linux.
- Bổ sung [bằng chứng Phase A đã lọc](../../phase-a/20261217T105630Z-app-cli-supplement/README.md): JSON 12 ca và bốn ảnh trước/sau ACK; giữ nguyên ma trận Phase A gốc.

## Regression chạy độc lập trên Linux

| Nhóm | Kết quả | Môi trường |
| --- | --- | --- |
| Install/build | PASS | Candidate đúng tree, Node 22 |
| Unit | 411 Shared + 124 Server + 1.062 Web = 1.597 đạt | Lượt Server đầu 123/124 vì umask 077 làm fixture 0755 thành 0700; giữ kết quả đầu. Chạy lại toàn Server với umask 022, không sửa test |
| Startup | 1/1 | Root entrypoint, SPA reload, 404, QA header |
| Chromium smoke | 11/11 | Chromium thật + fixture Auth; không phải matrix online |
| PostgreSQL/recovery | 34/34, 0 skip | DB/Socket.IO/Stockfish thật; Auth/REST adapter riêng |
| Kết quả R3.1 / handshake R3.2 | 32/32 | Tập con kiểm thử tập trung, không cộng vào tổng unit |
| POSIX SIGUSR2 | 1/1 | App entrypoint child thật + PostgreSQL; HTTP Auth/REST adapter, ngoài lượt Windows |

[Log cloud, checksum và giới hạn](cloud/report.md).

## Bàn giao

1. Kết quả Phases A và B là hai mốc riêng. Windows chụp lại proof baseline có chọn lọc; không đăng ZIP thô, JWT, cookie, .env, đường dẫn cá nhân, dữ liệu tài khoản hoặc DB dump.
2. Không dùng trạng thái drain R3.2 để suy rằng tiến trình R3 hiện tại có drain. Không dùng drained thay cho đối soát review, spool, pending settlement hoặc ledger. Điều phối cần quyết định riêng với bằng chứng trên đích đã được phép; chưa có bằng chứng rollout, failover, rollback production hoặc restore ván sống qua process restart.
3. Đã dọn bảy container QA và mạng QA riêng sau test; Supabase Local hiện có healthy và worktree R3 sản phẩm vẫn 0 thay đổi. Giữ PR2 #107 tạm dừng. Chỉ bàn giao report/evidence sang điều phối; chưa duyệt thay backend/web hoặc migration production.
