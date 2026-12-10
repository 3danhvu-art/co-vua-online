# Báo cáo nhanh: Khóa học Cờ Vua Cơ Bản (Part 3)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Thêm module `web/src/courses/*`, nối route `/courses` vào `App.tsx`, `ui/pages.tsx`, và báo cáo bàn giao cho AI #2 (`docs/reports/2026-12-10-basic-chess-handoff-anomalycs.md`).

## 1. Các file mới & cập nhật
- `web/src/courses/data.ts`: 4 chặng (`fide`, `tactics`, `openings`, `endgames`) và 9 bài học tương tác trực tiếp trên bàn cờ (`fide-castling`, `fide-en-passant`, `fide-promotion`, `tac-fork`, `tac-pin`, `open-italian`, `open-queens-gambit`, `end-queen-mate`, `end-rook-mate`).
- `web/src/courses/storage.ts`: lưu/đọc `completedIds` vào `localStorage` (`co-vua:courses`).
- `web/src/courses/CoursePage.tsx` & `web/src/courses/courses.css`: màn tổng quan 4 chặng + `LessonRunner` chạy trên `ClassicMatch` và `GameBoard` (`fen`), hỗ trợ gợi ý mũi tên, hoàn thành tự động, và **đã khóa bàn cờ trong 380ms chờ máy đáp** (`replying`) để tránh click nhầm nước quân đối phương.
- `web/src/courses/courses.test.ts`: kiểm chứng toàn bộ 9 bài học có FEN + solution hợp lệ (và `acceptAnyMate` kết thúc bằng `checkmate`), cùng test `storage`.
- `web/src/App.tsx`, `web/src/ui/pages.tsx`, `web/src/ui/pages.test.tsx`: thêm route `/courses`, card `<Mode href="/courses" ...>` ở Landing (`#che-do`), và link `/courses` ở Menu.

## 2. Lưu ý phối hợp (gửi AI 1 - UI/UX)
- **Landing (`#che-do` `.wcp-modes`):** Sau Part 2 (`/puzzles`) và Part 3 (`/courses`), `.wcp-modes` hiện có **6 card** trên lưới `repeat(4, minmax(0, 1fr))` desktop (4 card hàng 1 + 2 card hàng 2). Nếu muốn cân đối 3×2 trên desktop, AI 1 có thể chỉnh `grid-template-columns` trong `pages.css`.
- **Tổng hợp bàn giao AI #2 (AnomalyCs):** Xem chi tiết tại `docs/reports/2026-12-10-basic-chess-handoff-anomalycs.md`.
