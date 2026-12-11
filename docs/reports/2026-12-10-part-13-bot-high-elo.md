# Báo cáo nhanh cho AI #1 (UI): Mở rộng Bot lên 12 mức Elo (400 → 3600) — Part 13

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Mở rộng hệ thống Đấu với máy từ 8 lên **12 mức Elo** (thêm 4 mức Siêu Kiện tướng & Engine: `elo2500`, `elo2800`, `elo3200`, `elo3600`) và gom nhóm giao diện Setup tương thích Mobile `360px`.

## 1. Cấu trúc 12 mức trong `web/src/bot/engine.ts`
- **Nhóm 1 — Nhập môn & Phong trào:** `elo400` (`Tập sự`), `elo600` (`Nhập môn`), `elo800` (`Sơ cấp`), `elo1000` (`Nghiệp dư`).
- **Nhóm 2 — Câu lạc bộ & Kiện tướng:** `elo1200` (`Phong trào`), `elo1500` (`Câu lạc bộ`), `elo1800` (`Kiện tướng trẻ`), `elo2200` (`Đại kiện tướng`).
- **Nhóm 3 — Siêu Kiện tướng & Engine:**
  - `elo2500` (`Kiện tướng · 2500`): `limitStrength: true`, `uciElo: 2500`, `go movetime 900`, `bookPlies: 8`, `thinkMs: 320`.
  - `elo2800` (`Đại kiện tướng · 2800`): `limitStrength: true`, `uciElo: 2800`, `go movetime 1200`, `bookPlies: 10`, `thinkMs: 280`.
  - `elo3200` (`Siêu máy tính · 3200`): `limitStrength: false` (tắt `UCI_LimitStrength`, giải phóng Stockfish gốc), `go movetime 1500`, `bookPlies: 10`, `thinkMs: 240`.
  - `elo3600` (`Tối thượng · 3600`): `limitStrength: false`, `go movetime 2200`, `bookPlies: 12`, `thinkMs: 200`.
- **`createEngine(...).bestMove`**: khi `limitStrength === true` tự giới hạn trần `UCI_Elo` ở `2850` (`Math.min(level.uciElo ?? level.elo, 2850)`), và vẫn ưu tiên `goOverride ?? level.go` để tương thích đồng hồ Part 12 (`capBotGoCommand`).
- **`web/src/bot/bookMove.ts`**: dùng `level.bookPlies ?? 6` cho độ sâu sách khai cuộc các mức cao.

## 2. Đồng bộ UI & CSS cho AI #1
- **`web/src/bot/BotGame.tsx`**: component `Setup` chia 12 mức thành 3 nhóm `ELO_GROUPS`, hiển thị nhãn `${LEVELS[key].label} · ${LEVELS[key].elo}`, giữ nguyên `type="button"` và `aria-pressed`, đồng thời hiện chú thích `"Chế độ Engine toàn lực: Stockfish sẽ tính sâu tối đa trong giới hạn an toàn của trình duyệt."` khi chọn `elo3200` hoặc `elo3600`.
- **`web/src/ui/classic-match.css`**: bổ sung class `.wcc-elo-groups`, `.wcc-elo-group`, `.wcc-elo-group-title`, `.wcc-full-engine-note` (dùng `--text-2` và `--edge`), lưới 2 cột `.wcc-elo-group .wcc-options { grid-template-columns: repeat(2, minmax(0, 1fr)) }` và co nút ở `<= 480px` để `/bot` không tràn ngang trên Mobile `360px`.
