# Chặng 2a: Server ván đấu (chưa cần Supabase) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Server ghép trận và điều khiển ván online, kiểm thử được mà chưa cần Supabase.

**Architecture:** Logic thuần nhận `now` làm tham số (`Match`, `Matchmaker`, `Lobby`); Socket.IO chỉ là lớp vỏ. Xác thực là một hàm truyền vào, chặng 2b cắm Supabase.

**Tech Stack:** TypeScript, Socket.IO, chess.js, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-08-co-vua-online-design.md`

## Global Constraints

- 10 phút mỗi bên, không cộng giây, server giữ giờ.
- Hết giờ là thua; đối thủ không đủ quân chiếu hết thì hoà.
- Ghép trong ±100 điểm, mỗi 10 giây chờ nới thêm 100. Màu ngẫu nhiên.
- Mỗi tài khoản một ván; kết nối mới thay kết nối cũ.
- Mất kết nối quá 60 giây thì thua. Không đi nước đầu trong 30 giây thì huỷ ván.
- Không có file chạy server với đăng nhập giả (tránh lỡ đưa lên mạng).

## Quy tắc bổ sung (spec chưa nói, Claude chọn)

- Đồng hồ chỉ chạy sau khi cả hai đã đi nước đầu.
- Đầu hàng hoặc mất kết nối trước thời điểm đó: huỷ ván, không tính điểm.
- "Không đủ quân" khi hết giờ: đối thủ chỉ còn vua, hoặc vua và một mã/tượng.
- Đi một nước là từ chối lời xin hoà của đối thủ.

## Review Focus

- Dữ liệu client gửi sai dạng: bị bỏ qua, server không sập.
- Nước đi đến sau khi đã hết giờ: bị từ chối.
- Người ngoài ván hoặc sai lượt gửi lệnh: không đổi gì.
- Kết nối cũ ngắt sau khi đã bị thay: không tính là mất kết nối.
- Bấm "Tìm trận" hai lần hoặc khi đang có ván: không tự ghép với mình, không có ván thứ hai.

## Tasks

1. **Dùng chung:** chuyển `web/src/game/game.ts` (và test) sang `shared/src/rules.ts`; thêm `shared/src/protocol.ts` (`PlayerInfo`, `Result`, `GameSnapshot`, `ClientEvents`, `ServerEvents`). Test cũ vẫn đạt.
2. **`server/src/match.ts`:** `Match(id, white, black, now)` với `move`, `resign`, `offerDraw`, `declineDraw`, `disconnect`, `reconnect`, `tick`, `snapshot`, `colorOf`, `result`.
3. **`server/src/matchmaker.ts`:** `join(player, now)`, `leave(userId)`, `has(userId)`, `pair(now)`.
4. **`server/src/lobby.ts`, `server/src/app.ts`:** quản lý kết nối và ván; `createGameServer({ authenticate, now?, random?, onFinished?, tickMs?, corsOrigin? })`.

Mỗi task: viết test, thấy fail, viết code, thấy pass, commit.
