# Báo cáo nhanh: Bộ kiểm thử E2E Playwright & Sửa lỗi `solver.ts` (Part 7)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Thiết lập Playwright E2E trong `web/` và chạy kiểm thử thực tế trên trình duyệt Chromium với Stockfish WASM + `openings.json`.

## 1. Cấu hình & Kịch bản E2E mới
- `web/playwright.config.ts`: chạy Chromium (1280×800), tự khởi động `npm run dev` tại `http://localhost:5173`, lưu trace/screenshot khi có test lỗi.
- `web/vitest.config.ts`: kế thừa `vite.config.ts` và loại trừ thư mục `e2e/**` khỏi `vitest` (tránh `npm test -w web` chạy nhầm file Playwright `.spec.ts`).
- `web/package.json`: thêm script `"test:e2e": "playwright test"`.
- `.gitignore`: bỏ qua `playwright-report/` và `test-results/`.
- `web/e2e/basic-chess.spec.ts`: 4 kịch bản end-to-end thật trên trình duyệt:
  1. `/bot`: chọn mức `Tập sự · 400`, đi `e2e4`, chờ Stockfish WASM đáp nước.
  2. `/coach`: bật Huấn luyện viên, chờ Stockfish phân tích thế xuất phát, kiểm tra gợi ý 2 nấc (quân + ô → SAN + mũi tên xanh).
  3. `/puzzles`: giải `pz-09` (`Qg7#`), chuyển sang tab `🔥 Chuỗi bất bại`, cố tình đi sai `Kf1` để xác nhận kết thúc chuỗi (`0 bài`) và hiện nút `"Chơi lại chuỗi mới"`.
  4. `/courses`: kiểm tra 5 chặng, mở Khai cuộc Ý (`C50`), đi `e2e4` và chờ máy đáp `e5`.

## 2. Lỗi thật phát hiện qua E2E & Đã sửa
- **Lỗi trong `web/src/puzzles/solver.ts` (và `PuzzleGame.tsx`):**
  - Khi chạy test #3 trên trình duyệt thật ở bài `pz-09` (`mateIn1`), nước chờ `1. Kf1` (`g1f1`) tuy không phải chiếu hết ngay nhưng Stockfish chấm `score mate -2` (vì Đen không cản được `2. Qg7#`).
  - Điều kiện cũ (`Math.abs(analysis.score.mate) <= 2` cho cả `mateIn1` và `mateIn2`) đã nhận nhầm `1. Kf1` là "lời giải thay thế" cho bài `mateIn1`!
  - **Đã sửa:** Bài `mateIn1` chỉ chấp nhận chiếu hết ngay lập tức (qua `getStatus`); Stockfish fallback chỉ chạy ở nước đầu (`step === 0`) của bài `mateIn2` và chỉ công nhận khi `analysis.score.mate === -1` (đối thủ bị chiếu hết ở nước kế tiếp = tổng đúng 2 nước). Đã thêm 2 unit test hồi quy trong `web/src/puzzles/solver.test.ts`.
