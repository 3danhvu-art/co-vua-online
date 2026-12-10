# Báo cáo nhanh: Đồng hồ thi đấu & Hết giờ FIDE cho chế độ Đấu Bot (Part 12)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Bổ sung bộ tính giờ (`timeControl`), luật xử lý hết giờ FIDE Điều 6.9, rút ngắn thời gian nghĩ Stockfish khi sắp cạn giờ, và UI đồng hồ 2 bên cho `/bot` & `/coach`.

## 1. Các file mới & cập nhật
- `web/src/bot/timeControl.ts` & `web/src/bot/timeControl.test.ts`:
  - `TIME_CONTROLS`: `unlimited` (`∞`), `bullet-1` (`1+0`), `blitz-3-2` (`3+2`), `blitz-5` (`5+0`), `rapid-10` (`10+0`).
  - `createInitialClock`, `formatClockMs` (hiển thị `.t` phần mười giây khi `< 10s`), `hasMatingMaterial`, `resolveTimeout` (xử hòa nếu đối thủ thiếu quân chiếu hết theo FIDE Điều 6.9), và `capBotGoCommand` (giới hạn `movetime` khi quỹ giờ bot `<= 45s / 20s / 8s`).
- `web/src/bot/engine.ts`: thêm tham số tùy chọn `goOverride?: string` vào `bestMove(...)` để áp dụng `capBotGoCommand`.
- `web/src/bot/storage.ts`: lưu thêm `timeControl?: TimeControlId` và `clock?: ClockState | null` trong `BotMatch` (tương thích ngược với dữ liệu cũ không có đồng hồ).
- `web/src/bot/BotGame.tsx` & `web/src/ui/classic-match.css`:
  - Màn Setup thêm mục `"Nhịp độ (Đồng hồ)"` chọn 5 mức giờ.
  - Màn Playing hiển thị 2 thanh `.wcc-player` với `<strong role="timer">` qua prop `opponent` và `player` của `ClassicMatch`, cộng `incrementMs` sau mỗi nước đi, xử lý hết giờ và cảnh báo giờ thấp (`.wcc-clock-low`).
- `web/src/bot/BotGame.test.tsx` & `web/e2e/basic-chess.spec.ts`: bổ sung unit test và E2E kiểm tra chọn `"Siêu chớp · 1+0"` / `"Chớp · 3+2"` cùng 2 `role="timer"`.
