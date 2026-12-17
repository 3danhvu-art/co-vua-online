# W02 · Trình duyệt: tương thích main ↔ R3.2 trên hai origin thử

**8/8 ô browser đạt (4 tổ hợp × 2 lượt đổi thứ tự origin). Gate 01 vẫn BLOCKED.** Đây là phép kiểm tương thích có mục tiêu, không phải phê duyệt tích hợp hay phát hành.

## Binary, môi trường, và giới hạn

- Đầu vào phối hợp: [phiếu W02](https://github.com/3danhvu-art/co-vua-online/blob/0fe26a1/reports/r32/coordinator/stockfish-w03-review.md). Main `3ee0e95259cf0d43efb2e059c65d07918fbbbc94`, tree `62b279aa40b6fd935a241f4a9651d9d085dcac45`. R3.2 tree `da0c1119c77e6cb381c0a1ec07481c92220bf996`, nền R3 `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, SHA-256 patch `4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a`. Hai tree ở hai thư mục tách biệt, dùng lockfile giống byte, build production hai web và kiểm TypeScript toàn workspace dưới Node 22.24.0. Backend chạy entrypoint nguyên trạng `server/src/main.ts` cho mỗi bản; không ghép hay sửa sản phẩm.
- Chromium `158.0.8127.0`; native PostgreSQL `19.0` từ bộ fixture R3; Auth/REST là adapter synthetic loopback, không phải GoTrue/PostgREST. Ván candidate ghi vào PostgreSQL thật qua RPC durable; gateway QA giữ phản hồi sau commit và giải phóng có kiểm soát. Không chạy lại bài Stockfish, không thử Shop/W03/W04, không dùng schema main ở backend main (đối chứng main chỉ ghép/đi/reconnect trước lúc kết thúc).
- Hai fake origin là hai cổng loopback riêng. Lượt gốc dùng main ở cổng 42881, R3.2 ở 42882. Lượt swapped đổi cổng trong một network namespace dùng một lần khác. Các biến frontend đều trỏ fixture loopback, tránh cấu hình dự phòng thật. Header test chỉ chọn file bundle của static server, không thay Auth/Socket.IO hay mã game. Kết hợp kernel namespace chỉ `lo`, 0 route IPv4; browser chặn mọi URL không thuộc allowlist chính xác; child backend nhận env tổng hợp tối thiểu. Không truy cập production/staging dùng chung. Browser kiểm transport mặc định, ghi nhận polling và WebSocket được mở, **không suy từ đó mọi event qua WS**. Lane CORS thường/forced-transport và kiểm cấu hình biến có báo cáo riêng, không cộng vào 8 ô.
- Không dùng bypass, không gây tình huống báo kết quả sớm ở main. Main không có cơ chế chờ ACK tương đương với R3.2: mixed main-active có kiểm chứng, main-pending là **N/A**. Tài khoản synthetic đã xem onboarding; lần chuẩn bị fixture còn dính scrim, chênh rank và thiếu endpoint phụ đã được nhận diện trước lượt chốt. Không sửa binary hay assertion nghiệp vụ.

## Ma trận browser · mỗi dòng PASS ở cả hai lượt

| ID | Web / Backend | Thực đo |
|---|---|---|
| W02-B01 | main / main | Ready cũ, xếp hàng và ghép dương, đi `e4`, reconnect cùng tài khoản/UUID/SAN, tiếp tục `e5`; 0 hàng DB vì chủ ý không kết thúc trận main. |
| W02-B02 | R3.2 / main | Tab cùng tài khoản khi main đang chơi: trả `unauthorized`; có thông báo cập nhật R3.2, không ready và không nhận game, khóa nút queue/tạo phòng/join, link mời không bị mất, không gửi event bắt đầu. Phiên main không bị thay; nối lại bằng tab main tiếp tục đúng ván. Không ghi DB. |
| W02-B03 | main / R3.2 | Tab cùng tài khoản thử kết nối khi incumbent live, lặp lại với incumbent đang chờ ACK: `ONLINE_CAPABILITY_REQUIRED` cả hai lần. Không queue/phòng/game/chiếm phiên; link mời giữ nguyên và nút bị khóa. Hàng DB hợp lệ đang đợi ACK giữ nguyên 1, không thêm hàng. Frontend main không phải hiểu mã mới mới bị chặn. |
| W02-B04 | R3.2 / R3.2 | Ready dương, thực sự tạo phòng casual và vào qua link mời, tiến hành hai nước hợp lệ. Reconnect live và pending giữ UUID/SAN. Cả hai tab hiển thị đang lưu và không có nút tìm trận mới khi SQL **đã commit một hàng** nhưng gateway chưa nhả ACK. Sau ACK cả hai hiện kết quả hòa đúng UUID; một lần gọi lưu, một hàng DB, 0 ledger vì unrated. |

## Hệ quả cho chuyển và quay lui

Cặp giống bản chỉ đạt với điều kiện như fixture. Hai phía lệch đều fail closed, do đó không mở online khi rollout tạo thời gian web/backend lệch nhau; không có ngoại lệ cho cache hoặc origin thứ hai. Đổi cấu hình CORS không tạo khả năng phiên, không thay xác thực và không quyết định kết quả.

Main và R3 không có bằng chứng hiện tại về admission freeze lúc đang chạy hoặc đếm authoritative live + pending theo từng replica. Cần kiểm đúng phiên bản đích, dừng mọi queue/phòng/mời/ghép tự động nhưng giữ socket và reconnect của ván đang chơi; có số liệu authoritative cho từng replica và đối soát spool/review/ledger riêng. Không gửi SIGUSR2 riêng của R3.2 lên phiên bản cũ; không dùng health hoặc thời gian chờ cố định thay drain. Nếu chưa có cách chứng minh, **không thay tiến trình, giữ online đóng ở cặp không tương thích**. Rollback cần cả web/backend có guard đã test với schema hiện tại hoặc tiếp tục khóa online/checkout, giữ DB/ledger làm nguồn sự thật; không hứa cứu ván RAM khi mất tiến trình. Không duyệt Gate hoặc P04.

## Tái lập lane browser

Dùng hai thư mục sạch: `main/` từ exact main và `app/` từ R3 kết hợp patch đã xác minh hash/tree. Dùng phiên bản Node trên, `npm ci` theo lockfile trước khi cô lập; build mỗi thư mục với ba biến Vite chỉ hướng fixture: `VITE_SUPABASE_URL=http://127.0.0.1:42883`, `VITE_SERVER_URL=http://127.0.0.1:42880`, `VITE_SUPABASE_PUBLISHABLE_KEY` là chuỗi giả bất kỳ không dùng bên ngoài test. Ghi đường dẫn Chromium local vào `chrome-path.txt`. Đặt `EVENT_TEST_POSTGRES_DEPS` đến thư mục cài `embedded-postgres@19.0.0-beta.20`. Đặt script được bàn giao cạnh hai thư mục; dùng root workspace đã cài Playwright từ lockfile. Chuẩn bị nguồn và binary trước khi mở namespace. Sau đó chạy:

```sh
mkdir -p evidence
unshare --user --map-root-user --net python3 loopback-only.py node --test w02-browser.test.cjs
W02_SWAP=1 unshare --user --map-root-user --net python3 loopback-only.py node --test w02-browser.test.cjs
```

Wrapper yêu cầu Linux hỗ trợ namespace, chỉ bind loopback, kiểm tra 0 route mạng trước khi gọi runner và chuyển về UID 1000 cho PostgreSQL. Không chạy harness với máy đích. TAP và JSON ở hai lượt cùng provenance/build log được lưu sau khi bỏ đường dẫn riêng và không chứa auth payload, screenshot hoặc trace. Không ghi nhánh sản phẩm, không push, không merge, không PR, không deploy.

