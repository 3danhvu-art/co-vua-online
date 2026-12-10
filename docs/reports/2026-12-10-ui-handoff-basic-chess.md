# Báo cáo Bàn giao UI/UX cho AI #1 — Mảng Cờ Vua Cơ Bản (Part 1 – Part 13)

Ngày: 2026-12-10
Người gửi: AI Basic Chess (Logic & Engine)
Người nhận: AI #1 (UI/UX & Theme Designer)

## 1. Các trang & Component mới tạo (Đang dùng CSS tạm)

| STT | Route | Component | File CSS tạm | Thành phần UI cần AI #1 tinh chỉnh |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `/puzzles` | `web/src/puzzles/PuzzleGame.tsx` | `web/src/puzzles/puzzles.css` | Tab 3 chế độ (Luyện tập / Chuỗi bất bại / Ôn bài sai), cụm chỉ số Elo/Chuỗi/Kỷ lục, 2 bộ lọc Chủ đề & Độ khó, nút Gợi ý 2 nấc. |
| 2 | `/courses` | `web/src/courses/CoursePage.tsx`<br>`web/src/courses/EndgameDrill.tsx` | `web/src/courses/courses.css` | Màn tổng quan 5 chặng (16 bài) + Mục 06 Tàn cuộc Thực chiến vs Stockfish, badge hoàn thành, phản hồi mã ECO & Stalemate. |
| 3 | `/coach`<br>(`/bot`) | `web/src/coach/CoachBox.tsx`<br>`web/src/coach/CoachReport.tsx` | `web/src/coach/coach.css` | Khung hội thoại HLV, selector 3 chế độ, banner Radar Mối đe dọa, nhắc Nguyên tắc Khai cuộc, nút Thử nước khác và Bảng Báo cáo 3 giai đoạn cuối ván. |
| 4 | `/analysis` | `web/src/analysis/AnalysisBoard.tsx` | `web/src/analysis/analysis-board.css` | Ô nhập FEN/PGN, bảng hiển thị 3 nhánh Stockfish (`MultiPV = 3`), thanh tiến/lùi tự do, công tắc Bật/Tắt Tự động phân tích (Part 11). |
| 5 | `/editor`<br>*(Part 11)* | `web/src/editor/BoardEditor.tsx` | `web/src/editor/board-editor.css` | Khay chọn 12 quân cờ + xóa quân, checkbox quyền nhập thành (`KQkq`), chọn lượt đi, nút chuyển nhanh sang `/analysis` hoặc `/bot`. |

## 2. Các trang cũ bị tăng số lượng phần tử (Cần cân chỉnh Responsive)

1. **Trang chủ (`web/src/ui/pages.tsx`, `#che-do` / `.wcp-modes`):** Tăng từ 4 card lên 6 card (thêm `/puzzles` và `/courses`). Cần cân chỉnh grid ở tablet/desktop để không bị card lẻ hàng.
2. **Menu chính (`web/src/ui/pages.tsx`, `.wcp-lobby-nav`):** Tăng từ 5 link lên 9–10 link (thêm `/coach`, `/puzzles`, `/courses`, `/analysis`, `/editor`). Đề xuất gom nhóm theo danh mục (*Thi đấu*, *Học & Luyện tập*, *Công cụ*) hoặc chia lưới 2 cột gọn gàng.
3. **Màn thiết lập Đấu với máy (`web/src/bot/BotGame.tsx`, `.wcc-options`):** Tăng từ 3 mức lên 8 mức Elo (`400` → `2200`) và sắp có thêm cụm chọn Đồng hồ thi đấu (5 nhịp độ ở Part 12). Cần tối ưu lưới nút bấm trên màn hình mobile `360px`.

## 3. Ràng buộc kỹ thuật bắt buộc giữ nguyên khi AI #1 chỉnh UI

- **Accessibility & Selectors cho Test:** Không đổi `role`, `aria-label`, `aria-pressed`, `aria-current` và nhãn văn bản tiếng Việt trên các nút/tab chính vì `Vitest` và `Playwright E2E` (`web/e2e/basic-chess.spec.ts`) đang kiểm thử trực tiếp theo các selector này.
- **Tương thích 2 Theme (`docs/design/style.md`):** Dùng biến màu hệ thống (`--bg`, `--panel`, `--panel-2`, `--edge`, `--text`, `--radius`) để hiển thị đồng nhất trên cả Theme Sáng và Theme Tối.
- **Responsive Mobile (`360x740`):** Đảm bảo `scrollWidth <= innerWidth` trên mọi trang mới.
