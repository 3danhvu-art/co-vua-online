# Báo cáo nhanh: Luyện Tàn cuộc Thực chiến & Bàn cờ Phân tích Tự do (Part 9)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Thêm 6 bài thực chiến tàn cuộc đấu trực tiếp với Stockfish (2200 Elo) trong Khóa học (`web/src/courses/`) và Bàn cờ Phân tích Tự do tại `/analysis` (`web/src/analysis/AnalysisBoard.tsx`).

## 1. Các file mới & cập nhật
- **Tàn cuộc Thực chiến (`web/src/courses/`):**
  - `endgameDrills.ts`: 6 thế tàn cuộc kinh điển (`drill-kq-vs-k`, `drill-kr-vs-k`, `drill-kp-vs-k`, `drill-lucena`, `drill-philidor` cầm Đen thủ hòa, `drill-kbb-vs-k`).
  - `EndgameDrill.tsx`: đánh tự do trực tiếp với Stockfish (`LEVELS.elo2200`), đếm số nước, cảnh báo Stalemate và ghi nhận đạt mục tiêu thắng/hòa.
  - `endgameDrills.test.ts`: kiểm chứng toàn bộ 6 thế tàn cuộc có ID duy nhất, FEN hợp lệ FIDE và chưa kết thúc sẵn.
  - `CoursePage.tsx`: gắn mục `06 · Tàn cuộc Thực chiến (Đấu với Stockfish)` ngay dưới 5 chặng lý thuyết.
- **Bàn cờ Phân tích Tự do (`web/src/analysis/`):**
  - `AnalysisBoard.tsx` & `analysis-board.css`: hỗ trợ nạp FEN hoặc PGN (bao gồm PGN có header `[FEN]`), đi quân tự do hai chiều, lùi/tiến từng nước, xoay bàn, chạy Stockfish `MultiPV = 3` (`Depth 14`) vẽ 3 mũi tên phân tầng màu và tra cứu `openings.json`. Đã bọc `try/catch` quanh `createEngine()` để tránh crash khi không có Web Worker.
- **Nối route & Menu:**
  - `web/src/App.tsx`: thêm route `/analysis` (offline shell).
  - `web/src/ui/pages.tsx` & `web/src/ui/pages.test.tsx`: thêm link `"Bàn phân tích"` vào Menu (`.wcp-lobby-nav`).
