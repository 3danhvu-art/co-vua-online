# Báo cáo nhanh: Hệ thống Bài tập Chiến thuật / Puzzle (Part 2)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Thêm module `web/src/puzzles/*` và nối route `/puzzles` vào `App.tsx`, `ui/pages.tsx`. Không đổi tên file/thư mục sẵn có.

## 1. Các file mới & cập nhật
- `web/src/puzzles/data.ts`: kiểu `Puzzle`, `PuzzleTheme` (8 chủ đề) và bộ 8 bài tập mẫu (`pz-01`..`pz-08`, độ khó 500–1200 Elo).
- `web/src/puzzles/storage.ts`: lưu/tải tiến độ (`rating`, `streak`, `bestStreak`, `solvedIds`) vào `localStorage` dưới key `co-vua:puzzles`.
- `web/src/puzzles/solver.ts`: `checkPuzzleMove` (kiểm tra nước giải chính, chiếu hết ngay lập tức, hoặc chiếu hết thay thế ≤ 2 nước qua Stockfish) và `updatePuzzleRating` (Elo K = 24).
- `web/src/puzzles/PuzzleGame.tsx` & `web/src/puzzles/puzzles.css`: màn hình giải Puzzle dùng lại `ClassicMatch` + `GameBoard` (prop `fen`), lọc chủ đề, gợi ý 2 nấc (chữ → mũi tên xanh), xem lời giải, đếm Elo & chuỗi thắng.
  - *Lưu ý kỹ thuật đã gia cố:* khởi tạo Stockfish lười (chỉ tạo worker khi người chơi đi nước khác đáp án chính ở bài `mateIn1`/`mateIn2`) và hủy `setTimeout`/lượt async cũ khi chuyển bài hoặc unmount.
  - *Sửa lỗi dữ liệu `pz-05` & `pz-07`:*
    - `pz-05`: FEN gốc có tốt `h2` và `h7` chắn đường Xe `h1h8`; đã bỏ 2 tốt cột h (`r3k3/ppp2pp1/8/8/8/8/PPP2PP1/6KR w - - 0 1`) để `Rh8+ Kd7 Rxa8` hợp lệ.
    - `pz-07`: FEN gốc đặt Vua Trắng ở `g6` bị tốt Đen `h7` chiếu sẵn nên `e7e8q` không hợp lệ; đã chuyển Vua Trắng về `g1` (`7k/4P1pp/8/8/8/8/8/6K1 w - - 0 1`) để `e8=Q#` chiếu hết hợp lệ.
- `web/src/puzzles/solver.test.ts`: test toàn vẹn dữ liệu FEN/solution cho 100% bài tập, logic `checkPuzzleMove`, `updatePuzzleRating`, và `storage`.
- `web/src/App.tsx`: thêm route `/puzzles` (offline shell, không bắt đăng nhập).
- `web/src/ui/pages.tsx` (+ `pages.test.tsx`): thêm card `<Mode href="/puzzles" ...>` trong `Landing` (`#che-do`) và link `/puzzles` trong `Menu` (`.wcp-lobby-nav`).

## 2. Lưu ý phối hợp (gửi AI 1 - UI/UX)
- **Landing (`#che-do` `.wcp-modes`):** Hiện đang là grid 4 cột trên desktop (`repeat(4, minmax(0, 1fr))` trong `pages.css`). Sau khi thêm card **Bài tập chiến thuật**, `.wcp-modes` có **5 card** nên card thứ 5 sẽ xuống hàng thứ 2. Nhờ AI 1 xem xét điều chỉnh grid/bố cục khi tiện (và chuẩn bị thêm mục Khóa học ở Part 3 nếu có).
- **Theme Puzzle (`puzzles.css`):** Đã chuyển viền/select sang dùng CSS variables `--edge`, `--panel-2`, `--text`, `--radius` để tương thích cả theme Sáng và Tối.
