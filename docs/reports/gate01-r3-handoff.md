# Gate 01 R3 · WeirdChess · Database-first

**Decision: BLOCKED. STOP BEFORE P04.** Trên nhánh Security độc lập từ R2 `60f9cecea5ba8ca9512459f5ec5740760174afb3`. Tích hợp đúng [main #106](https://github.com/3danhvu-art/co-vua-online/commit/54037ac003ff38d615d791cb3815863294f73fc9) bằng cherry-pick, không merge. Không triển khai, sửa main, nâng cấp gói, phát sinh chi phí, hay chạm vào database production.

## R3.1 · Môi trường local và tái lập

- Môi trường kiểm thử không có Docker hoặc daemon socket. Đã xác minh CLI Supabase chính thức v3.6.0 và thử Native Runtime local; bước bootstrap PostgreSQL không mở được Unix-domain socket (`EPERM`), nên **không đạt bộ Supabase Local chính thức**. Xem [tài liệu runtime chính thức](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes) và log giới hạn của lượt chạy.
- Có lớp kiểm chứng riêng bằng PostgreSQL thật, Socket.IO/app thật và Stockfish 19 lite WASM thực sự chấm game. Fixture HTTP dùng Auth/REST adapter cục bộ, chỉ dữ liệu giả và loopback. Không gộp bằng chứng này vào kết quả Supabase Local, Auth, PostgREST hoặc triển khai.
- Để chạy lại trên máy thử **được phép** có Docker hoặc Native Runtime chính thức hoạt động: chốt phiên bản CLI/engine và commit/tree; khởi tạo project local mới trong thư mục riêng với `supabase init`, dùng HOME/SUPABASE_HOME riêng, sao chép `supabase/migrations` từ đúng revision. Chọn cổng loopback riêng cho DB/Auth/PostgREST, kiểm tra các listener, chạy `supabase start` cho Docker hoặc native theo hướng dẫn phiên bản CLI. Không chạy `supabase link`, không dùng file `.env`, database URL, thông tin dự án hay khóa production.
- Khởi tạo hai người chơi giả bằng Auth local; cấp token anon/authenticated/service chỉ tại fixture. Kiểm tra RPC bằng cùng dữ liệu thông thường qua HTTP và kiểm tra role thực tế: anon/authenticated không ghi hay gọi helper; service ghi đúng UUID, trả receipt, worker và sổ chạy đúng một lần. Chạy lại migration sạch và hai ảnh nâng bản synthetic. Không ghi token vào log. Dừng stack scratch khi xong.
- Dùng `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` **local** và đường dẫn Stockfish POSIX để chạy backend với `BIND_HOST=127.0.0.1`, `PORT` riêng. Vite lấy `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SERVER_URL` lúc build; đặt URL loopback và khóa công khai giả trước build fixture. Chạy frontend trên cổng khác, sau reverse proxy/namespace loopback an toàn hoặc test guard. Root `npm start` có thiết kế bind Cloud Run `0.0.0.0`; bài smoke không công khai listener.
- Fixture khả dụng: Node 22, deps theo lockfile; như [baseline](gate01-baseline.md), cài `embedded-postgres@19.0.0-beta.20` và `@electric-sql/pglite@0.6.3` vào thư mục fixture scratch, đặt `EVENT_TEST_POSTGRES_DEPS` và `EVENT_TEST_PGLITE_PATH`; `node --test supabase/tests/*.test.cjs`. Build `npm run build`; thử root startup `node --test scripts/gate01-r3-frontend-smoke.cjs`; Chromium `npm run test:e2e -w web -- --grep @pr-smoke --workers=2 --forbid-only` là smoke Vite riêng, không đồng nhất với startup.

## R3.2 · Ranh giới xác nhận và khôi phục

- Khi ván có kết quả, giữ nguyên UUID và snapshot đã xác định. Hai client chỉ nhận trạng thái chờ (không `result`), đồng hồ/nước đi dừng; reconnect trong cùng tiến trình vẫn thấy chờ. Chỉ một yêu cầu ghi mỗi ván đang chạy. Khi lỗi, mất phản hồi hoặc receipt sai UUID, thử lại cùng payload sau một khoảng chờ, không gửi kết quả hoặc điểm sớm.
- Helper chỉ cho `service_role`: `record_game_durable` yêu cầu `fsync=on` và `full_page_writes=on`, đặt `synchronous_commit=on` cho transaction, sau đó gọi `record_game` R2 (không nới quyền ghi bảng). Server kiểm tra đúng UUID và kết quả RPC trước khi xác nhận ván. Đây là xác nhận transaction đã commit theo cơ chế lưu của PostgreSQL, không thử mất điện, failover hoặc bản sao lưu. Snapshot cuối, Elo và Wpoint được tách: ngưỡng 19/20 giữ nguyên, chưa thưởng trước engine review; settlement vẫn atomic.
- Ván bị hủy khi chưa bắt đầu vẫn là hủy, không phải ván đã lưu. Thiếu khóa backend thì từ chối nhận online thay vì giả thành công. Không xử lý timestamps SEC-020 và không thiết kế lại UI SEC-021; chỉ có nhãn chờ cần thiết để tránh báo sai đã lưu.
- Live writer không dùng filesystem làm điều kiện ACK và không tạo outbox mới. Nếu người vận hành còn giữ spool hợp lệ v0/v1, chỉ đọc và drain sau khi DB xác nhận đúng UUID. Không tạo thời gian giả cho v0, giữ riêng mục không hợp lệ/không rõ định dạng; lỗi storage cũ không trở thành ACK cho trận mới. Không coi ổ cục bộ trên Render Free là bền.
- Hủy tiến trình **trước** commit có thể làm mất ván chưa lưu, không hứa phục hồi. Hủy **sau** commit nhưng trước ACK: lịch sử/worker phục hồi từ DB, không phục hồi socket/live session từ RAM. Chỉ cung cấp replay cho kết quả đã ghi, không suy từ mất kết nối rằng ván đã kết thúc.

## R3.3 · Ma trận kiểm tra

Mã TT-R3-01…10 dưới đây là **ánh xạ đề xuất** theo tiêu chí người dùng. Chưa thấy bảng mã chính thức trong yêu cầu, tài liệu kế hoạch có sẵn và repo.

| ID | Kiểm tra | Phạm vi bằng chứng |
|---|---|---|
| TT-R3-01 | Tạo Supabase Local, migration sạch, Auth/REST và dữ liệu giả | Stack CLI/Docker đầy đủ BLOCKED trên môi trường này. PostgreSQL thật và chuỗi migration sạch/nâng bản có log riêng. |
| TT-R3-02 | Kiểm quyền dịch vụ/anon/authenticated qua PostgREST | Catalog PostgreSQL và vai trò fixture là bằng chứng phụ; chỉ ghi PASS HTTP nếu có log từ PostgREST thật, không dùng adapter thay thế. |
| TT-R3-03 | Kết quả chỉ sau receipt đúng UUID, giữ giờ, replay | Ứng dụng và Socket.IO thật qua adapter/PG, giữ ACK sau commit rồi thả, lịch sử cùng SAN/FEN. |
| TT-R3-04 | PostgreSQL gián đoạn trước ghi | Dừng cluster loopback, chờ/thử lại cùng ID, không kết quả sớm, phục hồi. |
| TT-R3-05 | Commit xong mất ACK | Adapter cắt response sau commit thật; cùng ID được ghi một lần và chỉ xác nhận live khi ACK hợp lệ. |
| TT-R3-06 | Mất tiến trình trước commit | Không có hàng DB hoặc spool mới, không hứa phục hồi. |
| TT-R3-07 | Mất tiến trình sau commit | DB restart giữ history, worker chốt đúng một lần, không phải tiếp tục socket bị mất. |
| TT-R3-08 | Tương thích outbox v0/v1 | Tệp fixture mode riêng, giữ byte trước ACK, hồi phục lịch sử với giờ mặc định null hoặc v1 như đã ghi. |
| TT-R3-09 | Hòa 19/20, không thưởng trước review, đồng thời chốt atomic | Socket/app/PG/Stockfish thật; SQL thử 2 client ghi/chấm cùng game, một chốt, Elo, ví, sổ và replay nhất quán. |
| TT-R3-10 | #106, build/unit/browser | 3 tệp nguồn giữ nguyên từ main pin; test root npm start + PORT, SPA deep-route, 404, giới thiệu/QA headers; xem raw logs cho từng suite. |

**Quay lui và phát hành:** không tự chạy migration hay bật lại writer R2 trong khi mong cơ chế xác nhận DB-first. Dừng nhận ván mới và lấy bằng chứng các ván chờ, đã ghi, spool, Elo, ví và ledger; chốt kế hoạch tương thích trước khi đổi phiên bản. Giữ DB lại là nguồn của kết quả đã commit, không ghi đè giao dịch mới bằng snapshot cũ và không hứa phục hồi các ván chưa được ghi. Lịch sử migration production, kiểm thử Auth/REST/worker trên đích được phép, và chính sách SEC-020 chưa được duyệt vẫn là điều kiện phát hành. Không P04.
