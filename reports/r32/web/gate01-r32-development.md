# WeirdChess · Gate 01 R3.2 · Development handoff

**Candidate local cho kiểm thử độc lập. Gate 01: BLOCKED. Không phát hành, không sang P04.**

## Baseline và tính toàn vẹn

- Repo: `3danhvu-art/co-vua-online`. HEAD từ GitHub của `security/hardening` trước khi làm: `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, tree `490357e7dd05c1a23489ae17b627cb2bed5b096b`. Worktree candidate tách khỏi nhánh. Không push, mở PR, merge hay sửa main. Các release độc lập trên main không được đưa vào patch.
- Đã đọc biên bản R1/R2/R3. Frontend cũ được tham chiếu tại `54037ac003ff38d615d791cb3815863294f73fc9`. Báo cáo R3.1 do điều phối cung cấp là bằng chứng **của baseline**, không phải kết quả kiểm thử candidate. Chỉ đọc hợp đồng cũ để thiết kế tương thích, không chạy lại hành vi báo mate sớm của bản cũ.
- Patch: `gate01-r32.patch` (46.115 bytes), SHA-256 `4962eadfd17e96aaab315862a6cb269061c15ae26fd5363f70b97214f9bea44a`. Tree dự kiến sau apply/index: `da0c1119c77e6cb381c0a1ec07481c92220bf996`. `git diff --cached --check` và `git apply --check --index` đều đạt; kiểm tra apply thực hiện tại worktree sạch thứ hai đúng commit/tree R3. Không tạo commit hay ref remote.
- Không chạm production, không đổi cấu hình/Gói Render, không sửa migration, SEC-020, SEC-021 hay 11 lỗi UI ngoài phạm vi. Không dùng quyền phiên bản để chấp nhận tài khoản, kết quả hoặc điểm.

## Protocol và hành vi

1. Client mới gửi Socket.IO namespace auth duy nhất dạng `{online:{capability:"durable-result-v1",token:<JWT>}}`. Không gửi `auth.token` ở cấp gốc, kể cả khi lỗi hoặc nối lại. Backend cũ đang xét chỉ đọc `auth.token`: client mới không đi qua bước đăng nhập của nó và không chen vào/vô hiệu hóa phiên live cũ. Không tự động hạ cấp.
2. Backend mới kiểm tra cấu trúc và literal trước khi gọi Auth/Lobby. Thiếu hoặc sai capability, sai kiểu hoặc cấu trúc không hợp lệ: namespace từ chối với mã `ONLINE_CAPABILITY_REQUIRED`; client cũ không cần hiểu một event mới để an toàn. Khả năng tương thích không thay thế xác thực JWT; `ONLINE_AUTH_REQUIRED` và `ONLINE_UNAVAILABLE` là lỗi riêng. Tất cả thao tác lobby/game được gắn với phiên hợp lệ đang giữ kết nối hiện tại.
3. Sau Auth, backend gửi `session:ready(hasGame, "durable-result-v1", acceptingMatches)`. Client chỉ mở quyền gửi gameplay/lobby khi có đủ ba trường đúng kiểu trên transport hiện tại. Queue, auto-requeue, phòng riêng và link mời còn cần `acceptingMatches=true`. Link còn nguyên nếu chưa gửi được yêu cầu. Transport mới phải bắt tay lại. Chỉ sau Auth và capability hợp lệ mới cho thay phiên hợp lệ cùng tài khoản.
4. Transport/Auth treo quá 5 giây: ngắt và cho thử lại bằng tay; callback token đến muộn của attempt cũ bị bỏ qua. Kết nối xong nhưng thiếu/khác echo: ngắt, hiển thị thông báo cập nhật, không tự tải lại, không gửi legacy auth. Lỗi mạng do transport có thể tự thử tối đa bốn lần; kết luận không tương thích dừng mọi tự thử. Thông báo có vi/en-US/de/zh-CN/zh-TW.
5. `online:draining` được gửi cho phiên đã hỗ trợ. Đóng hàng chờ/phòng đang chờ, từ chối bắt đầu ván mới, nhưng cho phiên phù hợp reconnect, đi tiếp và đợi ACK. Không biến không tương thích thành xử thua/kết quả. Với game có SAN cuối, trong lúc `savingResult:true` server vẫn không có `result`; UI R3.2 chỉ hiển thị kết quả/hiệu ứng mate khi server xác nhận. Các trạng thái/logic Elo/Wpoint ở R3 không thay đổi.
6. Triển khai một literal thay vì cơ chế version migration/capability list. Đây là hợp đồng giữa frontend/backend do dự án phát hành, không chứng minh nội dung hay độ tin cậy của API client tùy chỉnh. Auth, quyền hành động và DB độc lập; `record_game_durable`, đúng UUID, review/settlement atomic, 19/20 ply, 10+0/5+3 và legacy outbox v0/v1 không đổi.

## Tương thích

| Client | Server | Kỳ vọng và giới hạn |
|---|---|---|
| R3.2 | R3.2 | Auth độc lập + echo dương: online nếu đang nhận; hỗ trợ ván/reconnect đang chạy khi drain. |
| Cũ, gồm R3 chưa có marker | R3.2 | Từ chối trước Auth/Lobby; không vào queue/phòng, không thay phiên; tab cũ có thể chỉ báo lỗi kết nối chung. Tải frontend phù hợp theo hướng dẫn bảo trì. |
| Có marker khác hoặc sai dạng | R3.2 | Từ chối trước Auth/Lobby; không tạo queue/phòng. |
| R3.2 | Backend cũ | Auth tách biệt, không fallback; từ chối kiểu cũ hoặc echo thiếu marker dẫn đến offline và hướng dẫn cập nhật. Contract test dùng peer stub; chưa chứng nhận ma trận binary cũ thật trên candidate. |
| Cũ | Cũ | Ngoài phạm vi patch: không được coi là an toàn hoặc giữ hoạt động trong rollout. Không chạy lại hành vi cũ đã được điều phối ghi nhận. |
| Hai phía khác thế hệ | R3.2 | Thiết bị không hỗ trợ không vào lobby hoặc thay phiên; phiên phù hợp vẫn chơi với thiết bị phù hợp khác. |

## 12 kiểm tra yêu cầu

| # | Bằng chứng local |
|---|---|
| 1 | Socket.IO thật: thiếu marker/legacy auth bị từ chối trước Auth, không chen phiên. |
| 2 | Socket.IO thật: khác literal bị từ chối; client chỉ chấp nhận echo đúng. |
| 3 | Queue/game thật và room hợp lệ với cùng capability, Auth hợp lệ vẫn bắt buộc. |
| 4 | Payload sai kiểu/cấu trúc token hoặc capability bị từ chối; lỗi/vắng echo không mở action. |
| 5 | Socket.IO queue/phòng/code mời + hook web gating emit và auto-requeue; drain phòng thật và không nhận ván mới. |
| 6 | Socket.IO reconnect ván đang chạy: tiếp tục UUID, SAN và time control, replacement hợp lệ. |
| 7 | Socket.IO reconnect khi chờ ACK, vẫn cùng snapshot không kết quả/không ghi đồng thời; drain còn kẹt đến ACK. |
| 8 | Socket.IO + cluster PostgreSQL loopback: chậm/ngắt trước commit giữ trạng thái chờ. OnlineGame/GameBoard có regression cho nước cuối/hoà trước và sau kết quả chính thức. |
| 9 | Commit thực tại PostgreSQL, fixture HTTP ngắt ACK đầu, retry cùng UUID và chỉ một game; không gửi terminal trước receipt. |
| 10 | Hook với stub hợp đồng cũ: payload không có token legacy, connect_error cũ/echo thiếu marker fail closed. Kiểm thử thêm namespace/token treo và trễ; không chạy lại hành vi dễ lỗi của binary cũ. |
| 11 | Socket.IO nhiều user: phiên không phù hợp không ghép cặp, không chiếm phiên tương thích cùng tài khoản; user tương thích vẫn ghép khi đối thủ hợp lệ xuất hiện. |
| 12 | PostgreSQL thật, ứng dụng Socket.IO, Stockfish 19 lite WASM phân tích; 19/20 ply, không thưởng trước review, cùng UUID qua gián đoạn, Elo/ví/ledger/replay đúng một lần. Migration sạch/nâng cấp giả lập, RLS/ACL DB và legacy v0/v1 được kiểm. HTTP Auth/PostgREST trong suite này là adapter cục bộ; không phải full stack chính thức. |

## Tái lập độc lập

Trong repo chỉ đọc, đã sẵn có R3 commit. Chọn tên thư mục mới, không dùng file cấu hình hay URL backend đang phục vụ người chơi:

```sh
git worktree add --detach ../weirdchess-r32-review 6ba0e71b3dfab25d5df29201c4aead58c51c7d82
cd ../weirdchess-r32-review
git rev-parse HEAD HEAD^{tree}
sha256sum /duong-dan/gate01-r32.patch
git apply --check --index /duong-dan/gate01-r32.patch
git apply --index /duong-dan/gate01-r32.patch
git write-tree
git diff --cached --check
# Node v22.24.0, npm 11.21.3
npm ci
npm run build
npm test --workspaces -- --maxWorkers=2
npm test -w server -- src/app.test.ts
npm test -w web -- src/online/useOnline.test.tsx
node --test scripts/gate01-r3-frontend-smoke.cjs
# Dùng 2 dependency fixture trong một thư mục scratch riêng:
# embedded-postgres@19.0.0-beta.20 @electric-sql/pglite@0.6.3
EVENT_TEST_POSTGRES_DEPS=/scratch/pg-fixture \
EVENT_TEST_PGLITE_PATH=/scratch/pg-fixture/node_modules/@electric-sql/pglite \
node --test supabase/tests/*.test.cjs
# Chromium cài cục bộ; script đã được chạy với binary 158.0.8127.0:
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/duong-dan/chromium \
npm run test:e2e -w web -- --grep @pr-smoke --workers=2 --forbid-only
```

CI browser smoke không thay cho kiểm thử online có Auth/REST chính thức. Machine độc lập có Docker chạy thêm Supabase Local + GoTrue/PostgREST/Stockfish/Chromium bằng dữ liệu giả, dự án và cổng loopback riêng theo `docs/reports/gate01-r3-handoff.md`; không link vào project thật, không dùng credentials thật. Cần chứng minh cả hai client R3.2 không báo kết quả/hiệu ứng trước ACK, hàng chờ/phòng/mời bị chặn ở phiên không tương thích, reconnect/drain vẫn đúng và lịch sử/settlement ổn định. Không chỉ kiểm tra nhìn thấy thông báo.

## Rollout sau khi được điều phối chấp thuận riêng

- Đồng bộ tài liệu artifact frontend/backend, kiểm chứng client hiện tại bằng handshake smoke trên sandbox, giữ hai artifact/đường quay lui đã kiểm. Không xem việc ghi riêng một cache key như biện pháp bảo vệ active game.
- **Lần chuyển R3 → R3.2:** tiến trình R3 đang chạy không có mode drain R3.2. Cần điều hành bảo trì đã được phê duyệt để chặn chính xác mọi đường mở ván mới nhưng không cắt socket đang chơi hoặc ngăn reconnect phục vụ ván hiện tại. Giữ R3 chạy cho đến khi có bằng chứng độc lập rằng mọi replica không còn ván live/chờ receipt và legacy spool đã xử lý hoặc được giữ nguyên an toàn; kiểm chứng tình trạng engine/review/ledger riêng. Nếu không làm được các điều kiện này an toàn, không thay tiến trình, không giả sử chờ một khoảng thời gian là đủ. Không dùng deploy/restart để “bật” drain.
- Với **R3.2 đã chạy**, POSIX signal `SIGUSR2` trên từng tiến trình đã xác minh là cơ chế local một chiều cho drain (không HTTP write API). `GET /ready/drain` chỉ có `accepting|draining|drained`: `drained` nghĩa là tiến trình không còn ván active/pending ACK trong bộ nhớ, không chứng minh backlog worker, DB settlement, hay queue/outbox cũ. Cần kiểm tra từng replica và kiểm chứng các trạng thái đó riêng. Windows không dùng signal này. Không hứa khôi phục live sessions.
- Sau khi drain đúng: thay backend có guard, xác minh client cũ bị từ chối an toàn; phát frontend phù hợp, kiểm tra bundle id/cache và bắt tay. Những tab cũ được yêu cầu tải bản mới; một số chỉ thấy lỗi kết nối chung. Không mở online lại cho cặp phiên bản chưa có guard; chỉ mở mới sau khi kiểm tra phiên phù hợp + xếp hạng/room/replay. Chỉ thay replica khi không còn thuộc tính RAM phải giữ.

## Rollback sau khi được điều phối chấp thuận riêng

Tiếp tục khóa mở ván, ưu tiên drain và kiểm chứng từng replica. Quay lui cả hai artifact thành cặp **vẫn bảo vệ tính tương thích**, hoặc giữ online tắt. Không bật lại writer cũ và giữ online chỉ vì UI mới/cũ còn tải được. Giữ DB là nguồn sự thật; đối soát game đã commit, replay, Elo/ví/ledger và legacy spool trước thay đổi, không rewind DB hay xóa spool. Ván chưa commit có thể không phục hồi sau mất tiến trình. Không có migration R3.2 cần đảo; không tự chạy migration baseline. Khi không thể xác minh active/pending an toàn thì dừng phát hành/quay lui.

## File thay đổi (17)

- `shared/src/protocol.ts`
- `server/src/app.ts`, `server/src/app.test.ts`, `server/src/lobby.ts`, `server/src/main.ts`
- `supabase/tests/gate01-app-flow.test.cjs` (fixture/test, không migration)
- `web/src/app/SignedIn.tsx`; `web/src/online/state.ts`, `web/src/online/useOnline.ts`, `web/src/online/useOnline.test.tsx`
- `web/src/ui/LobbyParts.tsx`, `web/src/ui/pages.tsx`
- `web/src/i18n/messages/de.ts`, `en-US.ts`, `vi.ts`, `zh-CN.ts`, `zh-TW.ts` (cùng thư mục)

## Kết quả, giới hạn

- Node 22.24.0/npm 11.21.3: build **PASS**, startup `npm start` trên `PORT` và SPA/deep-link/404/header **1/1**.
- Toàn bộ unit/workspace: **1.597/1.597**, 156 tệp (shared 411, server 124, web 1.062). Riêng server Socket.IO 31/31 và hook tương thích 6/6.
- DB/TAP: **34/34**, không skip. Hai bằng chứng thực tế trong log: Stockfish 19 lite WASM depth 18 chấm 14 vị trí để chốt một ván và hai dòng ledger; test mất ACK sau commit rồi ghi lại cùng UUID. Test backend/DB đã chạy với đúng mã backend cuối; hai bài test watchdog cuối chỉ thêm client.
- Chromium 158.0.8127.0: **11/11 @pr-smoke**, không bỏ qua, không flaky trong run này. Có cảnh báo ResizeObserver trong browser log, nhưng không có test fail. Đây là snapshot chạy Vite từ candidate, không phải test end-to-end browser qua GoTrue/PostgREST chính thức.
- `gate01-r32-evidence.zip` có build, workspace, server, hook, DB TAP, browser list/JSON, startup, runtime, provenance; đã bỏ đường dẫn nội bộ và không đính kèm token, traces hay ảnh.

Không kiểm thử candidate với cặp binary cũ thật, full Docker stack, hạ tầng thật, mất điện hay khôi phục phiên RAM; không chạy toàn bộ browser matrix hoặc sửa 11 lỗi UI ngoài phạm vi. Kết luận phát hành thuộc điều phối sau kiểm thử độc lập.

