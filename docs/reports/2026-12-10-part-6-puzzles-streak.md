# Báo cáo nhanh: Mở rộng kho Puzzle 18 bài, Lọc độ khó & Puzzle Streak (Part 6)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Mở rộng `web/src/puzzles/*` (hoàn tất chuỗi Phần 1 → Phần 6 mảng Cờ Vua Cơ Bản).

## 1. Các file đã cập nhật
- `web/src/puzzles/data.ts`:
  - Nâng kho bài tập từ 8 lên **18 bài** (`pz-01` → `pz-18`, trải dài **450–1700 Elo**, bao gồm cả các bài **Cầm Đen** như `pz-10`, `pz-11`, `pz-13`).
  - Bổ sung 4 chủ đề mới (`doubleAttack`, `discovered`, `deflection`, `sacrifice`) và hàm lọc 3 dải độ khó `matchesTier` (`beginner < 900`, `intermediate 900–1399`, `advanced 1400+`).
  - *Sửa lỗi dữ liệu `pz-18` (Đòn chiếu hết Opera):* FEN gốc `4kr2/3npppp/...` có tốt `e7` chắn mất đường bảo vệ của Tượng `g5` tới `d8` (nên sau `1. Qb8+ Nxb8 2. Rd8` Vua Đen ăn được `Kxd8`!). Đã bỏ tốt `e7` (`4kr2/3n1ppp/8/6B1/8/8/5PPP/1Q1R2K1 w - - 0 1`) để `1. Qb8+ Nxb8 2. Rd8#` là chiếu hết chuẩn xác.
- `web/src/puzzles/PuzzleGame.tsx` & `web/src/puzzles/puzzles.css`:
  - Thêm chế độ **Chuỗi bất bại (Puzzle Streak)** chạy theo độ khó tăng dần; sai 1 bài kết thúc chuỗi và lưu `bestStreak`.
  - Thêm bộ lọc **Độ khó** kết hợp bộ lọc **Chủ đề** (kèm thông báo khi tổ hợp lọc ra 0 bài), bảo vệ `createEngine()` trong `try/catch` khi môi trường không có Web Worker.
- `web/src/puzzles/solver.test.ts`: kiểm chứng toàn bộ 18 bài có ID duy nhất, FEN + lời giải hợp lệ FIDE, các bài `mateIn1`/`mateIn2` kết thúc bằng `checkmate`, và unit test `matchesTier`.
