# Kế hoạch cải tiến Anti-cheat và vận hành

Ngày: 2026-12-10

## 1. Mục tiêu

Bản kế hoạch này tập trung vào phần an toàn, Elo, chống spam và phát hiện gian lận engine sau khi đã hoàn thành P0, P1 Elo, P1 spam và khung P2 engine review.

Mục tiêu:

- Giảm khả năng sửa client thao túng nước đi, kết quả, đồng hồ hoặc Elo.
- Phát hiện Elo boosting và bỏ trận có tổ chức.
- Phát hiện hành vi bot scan, spam và reconnect bất thường.
- Có dữ liệu engine review để xem xét nhiều trận thay vì ban bằng một ván.
- Không làm sai luật cờ cơ bản hoặc tự động phạt người chơi dựa dữ liệu không đủ bằng chứng.
- Chuẩn bị cho triển khai production và quy mô người dùng tăng dần.

## 2. Trạng thái hiện tại

### Đã có

- `chess.js` xác nhận nước đi hợp lệ ở server.
- Server kiểm tra lượt đi, người chơi trong ván và gameId.
- Có test cho dữ liệu Socket sai dạng, sai lượt và người ngoài ván.
- P0 đã có validation payload, giới hạn Socket cơ bản và audit.
- P1 Elo có EloGuard phát hiện cặp lặp và chuỗi bỏ cuộc.
- P1 spam có fixed-window rate limit và window counter.
- P2 có khung `reviewGame()` phân tích SAN sau trận.
- Có migration thêm `rated`, `integrity_reason`, engine review và RPC Elo mới.

### Chưa hoàn chỉnh

- EloGuard và spam guard vẫn nằm trong bộ nhớ tiến trình Node.
- Server restart hoặc chạy nhiều instance làm mất guard hoặc tạo dữ liệu không nhất quán.
- Audit chỉ ghi console, chưa lưu database hoặc hệ thống log.
- Stockfish hiện chạy ở web Worker, chưa có engine adapter trên server.
- Migration P1/P2 chưa được xác nhận đã deploy production.
- Test/build toàn workspace chưa được xác nhận sau các commit mới.
- Chưa có review queue hoặc dashboard moderation.
- Chưa có phát hiện nhiều tài khoản, IP, thiết bị hoặc mạng Elo boosting.
- Chưa có tải thử multi-instance/multi-socket.

## 3. Nguyên tắc chung

1. Server luôn là nguồn chân lý.
2. Không tin Elo, kết quả, SAN, clock hoặc position gửi từ client.
3. Elo chỉ thay đổi trong transaction/database idempotent theo gameId.
4. Không ban tài khoản tự động vì một tín hiệu P1/P2.
5. P1/P2 tạo tín hiệu; human review hoặc model nhiều tín hiệu mới kết luận.
6. Không thay đổi luật cờ, 8 mức Elo bot hoặc lịch sử SAN để đáp ứng anti-cheat.
7. Engine review không chạy đồng bộ trong luồng realtime của người chơi.
8. Mọi migration và guard cần test rollback, retry và repeat call.

## 4. Hướng 1 — Ưu tiên

### Tóm tắt

Hoàn thiện production theo cách thực dụng, ít thay đổi kiến trúc, ưu tiên xác nhận migration, test, persistence cơ bản và adapter engine đơn giản.

### Tiêu chí lựa chọn

- Người dùng đang ít hoặc vừa.
- Vẫn chạy một server Node hoặc tài nguyên Render hạn chế.
- Cần triển khai trong 1–2 tuần.
- Chấp nhận độ phức tạp vận hành trung bình.
- Chưa cần Redis, queue hoặc distributed state ngay.

### Ước tính

- Chi phí: thấp đến trung bình.
- Rủi ro: trung bình.
- Thời gian: khoảng 7–12 ngày làm việc.
- Khối lượng thay đổi: tập trung server, migration, test và observability.

## 4.1 Giai đoạn A: Xác nhận nền tảng

Thời lượng: 1–2 ngày.

### Công việc

1. Kiểm tra trạng thái migration Supabase.
2. Deploy theo thứ tự:
   - Migration Elo integrity.
   - Migration engine review.
   - RPC record_game mới.
3. Chạy test toàn workspace:
   - `npm test --workspaces`
   - `npm run build --workspaces`
4. Chạy riêng server test:
   - `npm test -w server`
   - `npm run build -w server`
5. Kiểm tra các file P0/P1/P2 không có type mismatch.
6. Bổ sung test chuỗi SAN hợp lệ cho engine review.

### Acceptance criteria

- Không có migration SQL lệch RPC signature.
- RPC gọi lại cùng gameId không cộng Elo hai lần.
- Ván non-rated có Elo_before = Elo_after.
- Engine review không làm crash hoặc chặn lưu Elo.
- Build pass ở toàn bộ workspace.

## 4.2 Giai đoạn B: Lưu guard ngoài tiến trình

Thời lượng: 2–3 ngày.

### Lựa chọn mức chi phí

Ưu tiên Redis nếu hạ tầng hỗ trợ Redis. Nếu chưa có Redis, dùng bảng Supabase cho dữ liệu cần lâu dài nhưng không chọn Redis cho mọi signal đơn giản.

### Bảng dữ liệu đề xuất

- `security_events`:
  - id.
  - user_id.
  - game_id nullable.
  - event_type.
  - occurred_at.
  - count.
  - metadata JSON không nhạy cảm.
- `elo_integrity_events`:
  - pair key.
  - loser user.
  - occurred_at.
- `session_replacements`:
  - user_id.
  - socket_id.
  - occurred_at.
- `player_restrictions`:
  - user_id.
  - restriction.
  - starts_at.
  - ends_at.
  - review_status.

### Công việc

1. EloGuard đọc/ghi cặp đấu trong cửa sổ 30 phút.
2. EloGuard đọc/ghi chuỗi bỏ cuộc trong cửa sổ 10 phút.
3. Spam/reconnect guard có TTL hoặc cleanup bền vững.
4. Giữ lại dữ liệu 24–72 giờ để review.
5. Không lưu token, payload, IP nguyên bản hoặc metadata nhạy cảm khi không cần.

### Acceptance criteria

- Server restart không mất lịch sử phát hiện.
- Hai process guard cùng một người dùng không tạo ngưỡng sai lệch.
- Reconnect scan không bị reset không chủ ý.
- Elo repeated pair và forfeit streak trả cùng kết quả sau retry.

## 4.3 Giai đoạn C: Cứng P0 và audit

Thời lượng: 1–2 ngày.

### Công việc

1. Thêm structured JSON log:
   - `security`, `at`, `event`, `socketId`, `userId`, `gameId`, `category`, `count`.
2. Không ghi body socket hoặc auth token.
3. Thêm server-wide rate limit theo IP proxy hoặc Cloudflare.
4. Giới hạn:
   - Số socket/user.
   - Số queue join/leave/phút.
   - Số payload sai/phút.
   - Số draw offer/10 giây.
5. Xác minh lại token theo refresh/reconnect nếu nền tảng hỗ trợ.
6. Cấu hình CORS duy nhất theo environment.

### Acceptance criteria

- Một tài khoản chỉ có số socket hợp lý tại một thời điểm.
- Log có thể truy trace theo gameId/userId.
- Không xuất secret hoặc Authorization header.
- Flood queue không làm CPU/server latch.

## 4.4 Giai đoạn D: Engine adapter MVP

Thời lượng: 2–4 ngày.

### Kiến trúc

Server nhận `AnalyzePosition` như adapter. Engine Worker/Process nhận chuỗi SAN hoặc UCI, trả:

- `bestLan`.
- `actualLan`.
- `bestCp`/mate.
- `actualCp`/mate.

Không chạy engine trong client để quyết định kết quả server.

### Công việc

1. Chọn native Stockfish hoặc Stockfish binary tương thích Node.
2. Replay SAN bằng `chess.js` trước mỗi vị trí.
3. Chuyển SAN sang LAN/UCI trước khi phân tích.
4. Phân tích sau trận, không đồng bộ với client response.
5. Giới hạn timeout một ván.
6. Giới hạn depth/movetime.
7. Hủy engine subprocess khi quá thời gian.
8. Lưu trạng thái:
   - pending.
   - reviewed.
   - insufficient.
   - failed.
   - not_configured.

### Ngưỡng ban đầu

- Tối thiểu 12 vị trí.
- Top move match >=72%.
- Avg cp loss <=25.
- Không ban chỉ dựa một ván.

### Nên thêm sau MVP

- Move time.
- Elo của người chơi.
- Opening/middlegame/endgame.
- Mate distance.
- Độ phức tạp vị trí.
- MultiPV hoặc độ tin cậy engine.

### Acceptance criteria

- Engine failure không làm mất Elo hoặc game recording.
- Engine timeout không block Lobby finish.
- SAN invalid không làm crash process.
- Một ván có kết quả engine review được lưu idempotent theo gameId.

## 4.5 Giai đoạn E: Manual review MVP

Thời lượng: 1–2 ngày.

### Công việc

1. Tạo query/admin view cho:
   - `engine_suspicious=true`.
   - repeated pair.
   - forfeit streak.
   - spam frequent.
2. Gom nhiều tín hiệu theo tài khoản.
3. Không hiển thị kết luận bot cheat làm kết luận cuối trong UI người chơi.
4. Ban/tạm khóa Elo thủ công chỉ sau review.
5. Ghi quyết định của admin để audit.

### Acceptance criteria

- Admin có thể xem SAN và tín hiệu của ván.
- Ban không xóa lịch sử hoặc Elo audit.
- Kết quả admin được lưu riêng và không ghi đè Elo transaction.

## 4.6 Giai đoạn F: Ory observability và deploy

Thời lượng: 1–2 ngày.

### Công việc

1. Health check có:
   - Database reachable.
   - Queue ready.
   - Engine configured.
   - Server uptime.
2. Metric cơ bản:
   - active matches.
   - connected sockets.
   - rejected payload count.
   - queue join count.
   - Elo save failure.
   - engine review latency.
3. Alert:
   - Elo save retry vượt ngưỡng.
   - Engine review failure cao.
   - nhiều repeated pair/forfeit streak.
   - server restart/redeploy.
4. Graceful shutdown không huỷ Elo transaction đang chạy.

### Acceptance criteria

- Admin nhận cảnh báo trong <=5 phút.
- Log có thể tìm theo gameId.
- Health không báo 200 khi DB/Elo recorder không dùng được.

## 5. Hướng 2 — Kém ưu tiên

### Tóm tắt

Mở rộng thành kiến trúc distributed, engine batch và review workflow nhiều lớp. Hướng này chỉ nên làm sau khi hướng 1 hoạt động ổn định hoặc số người dùng tạo nhu cầu scale.

### Tiêu chí lựa chọn

- Chạy nhiều instance server.
- Nhu cầu multi-region.
- Lượng ván/engine review tăng mạnh.
- Cần giảm false positive bằng scoring nhiều nguồn.
- Muốn chống organization Elo boosting lâu dài.

### Ước tính

- Chi phí: cao.
- Rủi ro: trung bình đến cao.
- Thời gian: khoảng 3–6 tuần.
- Khối lượng: Redis, worker queue, observability, moderation, load test.

## 5.1 Giai đoạn A: Distributed realtime state

Thời lượng: 3–5 ngày.

### Công việc

1. Redis lưu queue, match map và socket ownership.
2. Distributed lock theo gameId.
3. Atomic finish để tránh một ván kết thúc hai lần.
4. TTL và cleanup active match.
5. Kết nối socket owner với instance server.
6. Pub/sub hoặc Redis stream đồng bộ snapshot.

### Kịch bản cần test

- Hai instance cùng nhận move cuối.
- Một server chết trong khi server khác giữ match.
- Cùng socket reconnect sang instance khác.
- Elo được tính một lần dù finish gọi nhiều lần.

### Acceptance criteria

- Không tạo hai match cho một user.
- Không mất match khi server restart.
- Không cộng Elo trùng nếu replay finish.

## 5.2 Giai đoạn B: Engine worker queue

Thời lượng: 4–7 ngày.

### Công việc

1. Khi ván kết thúc, đẩy job `game_review` vào queue.
2. Worker không chặn Lobby hoặc Socket response.
3. Worker đọc SAN và game metadata.
4. Worker chạy engine ở depth/movetime cố định.
5. Retry job với backoff.
6. Dead-letter queue cho job thất bại.
7. Job timeout và cancellation.
8. Engine worker scale riêng khỏi server realtime.

### Tránh

- Chạy engine trong HTTP handler.
- Chạy engine trong browser để quyết định kết quả.
- Chạy lại toàn bộ tất cả ván mỗi lần deploy.

### Acceptance criteria

- Lobby trả kết quả trong thời gian ngắn dù engine chưa xong.
- Engine backlog có metric.
- Job retry không thay đổi Elo/engine result cũ.

## 5.3 Giai đoạn C: Multi-signal cheat model

Thời lượng: 5–8 ngày.

### Tín hiệu

1. Top move match rate.
2. Average/median cp loss.
3. Move-time correlation.
4. Engine match theo rating.
5. Opening/middlegame/endgame riêng.
6. Mate position accuracy.
7. Consistency across many games.
8. Elo gain abnormal.
9. Repeated pair.
10. Forfeit pattern.
11. Session replacement.
12. IP/device/account graph.

### Quy tắc

- Một tín hiệu không kết luận gian lận.
- Tín hiệu mạnh không ban nếu mẫu ít.
- Duy trì review score thay verdict nhị phân.
- Có ngưỡng theo Elo và độ dài ván.
- Không thu thập dữ liệu cá nhân ngoài mục đích anti-abuse.

### Output đề xuất

- `review_score` 0–100.
- `review_reasons[]`.
- `review_status` pending/manual_review/cleared/confirmed.
- `reviewed_game_count`.
- `evidence[]`.

### Acceptance criteria

- False positive được đo bằng tập dữ liệu tham chiếu.
- Không ban tự động ở dưới ngưỡng xác nhận.
- Mỗi quyết định có lý do và evidence reproducible.

## 5.4 Giai đoạn D: Moderation và governance

Thời lượng: 3–5 ngày.

### Công việc

1. Admin queue theo risk score.
2. Tách role admin, reviewer, service role.
3. Evidence bundle:
   - SAN/replay.
   - Engine metrics.
   - Move timing.
   - Elo changes.
   - Disconnect history.
   - Repeated pair history.
4. Workflow review:
   - clear.
   - monitor.
   - temporary restriction.
   - confirmed abuse.
   - appeal.
5. Audit quyết định admin.
6. Policy appeal nếu có ván bị phạt sai.

### Acceptance criteria

- Không có ban không kèm case.
- Mọi thay đổi Elo/moderation đều có audit log.
- Reviewer không truy cập secret hoặc auth credential.

## 5.5 Giai đoạn E: Observability và HA

Thời lượng: 3–5 ngày.

### Công việc

1. OpenTelemetry hoặc tracing tương đương.
2. Metrics và dashboard.
3. Trace từ socket event đến DB Elo transaction.
4. Redis health và queue backlog alert.
5. Engine worker health và timeout alert.
6. Incident runbook.
7. Backup database và config.
8. Load test trước release.

### Load test tối thiểu

- 100 socket.
- 500 socket.
- 1000 socket.
- 100 active game pairs.
- 500 active game pairs.
- Burst move event 20 nước/giây.
- Server restart trong trận.

### Acceptance criteria

- Hệ thống phục hồi trong SLA đã chọn.
- Không mất Elo hoặc kết quả game.
- Không tạo unbounded queue khi engine chậm.

## 5.6 Giai đoạn F: UX và tính năng dài hạn

Thời lượng: 2–4 tuần tùy phạm vi.

### Công việc

1. Android app.
2. Rematch.
3. Private room.
4. Ranking/table leaderboards.
5. Lịch sử engine review/cheat status cho admin.
6. Confirm email và SMTP riêng.
7. Privacy policy.
8. Terms of service.
9. GPLv3 license review cho Stockfish.
10. Abuse appeal workflow.

## 6. Thứ tự khuyến nghị

### Thực hiện trước

1. Deploy migration P1/P2.
2. Chạy test/build toàn workspace.
3. Bổ sung test P2 thực tế với SAN hợp lệ.
4. Cách ly engine adapter khỏi realtime loop.
5. Kết nối engine analyzer thực tế nếu cần P2 production.
6. Persist Elo/spam/reconnect/engine evidence.
7. Thêm audit và metric cơ bản.
8. Thêm manual review.

### Thực hiện sau

1. Redis distributed state.
2. Engine worker queue.
3. Multi-signal cheat model.
4. HA multi-instance.
5. Load test quy mô lớn.
6. Android và tính năng social.

## 7. KPIs

### Security

- Elo double-write: 0.
- Ván lưu retry thành công.
- Số payload sai không làm crash server.
- Tỷ lệ false positive engine review.
- Tỷ lệ case gian lận được xác nhận.
- Tỷ lệ appeal thành công.

### Reliability

- Active match loss sau restart.
- Elo save failure rate.
- Engine review failure rate.
- Health check availability.
- Socket reconnection success.

### Performance

- Endgame finish broadcast latency.
- Engine review latency.
- Queue backlog.
- Socket peak.
- CPU/memory server.

## 8. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Hạ tầng Redis chưa sẵn | MVP lưu Supabase trước, chuẩn bị adapter Redis sau |
| Engine false positive | Không ban tự động, tối thiểu nhiều ván và nhiều vị trí |
| Migration không khớp RPC | Test SQL + deploy staged environment |
| Rate limit gây chặn người hợp lệ | Ngưỡng mềm, log trước, escalate sau |
| Server restart làm mất state | Persist match/job hoặc tự abort/anounce rõ |
| Engine chậm làm backlog | Queue, timeout, worker scale |
| Dữ liệu audit quá nhạy cảm | Giảm fields, retention, role truy cập |
| Elo guard mất khi nhiều instance | Redis hoặc database lock |

## 9. Kết luận

Hướng 1 là lựa chọn hiện tại: nhanh, rẻ, rủi ro vừa và giải quyết phần lớn lỗ hổng production trong 1–2 tuần.

Hướng 2 chỉ nên bắt đầu khi đạt ít nhất một trong các điều kiện:

- Có nhiều server instance hoặc HA.
- Có lượng ván lớn tạo backlog engine.
- Elo/spam guard trong Redis được đưa vào vận hành.
- Dữ liệu nhiều ván cho thấy false positive cần model tốt hơn.

Ranh giới quan trọng: không dùng engine/top move làm bằng chứng duy nhất; không tự ban; không thay luật cờ hoặc Elo core nếu chưa có dữ liệu và test đầy đủ.
