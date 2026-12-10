# Báo cáo nhanh: Board Editor (/editor) & Bật/Tắt Tự động Phân tích (Part 11)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Thêm công cụ Xếp bàn cờ tự do (`/editor`), truyền `?fen=` sang `/analysis` và `/bot`, và nâng cấp công tắc Tự động Phân tích trên `AnalysisBoard`.

## 1. Các file mới & cập nhật
- `web/src/editor/`:
  - `validateFen.ts` & `validateFen.test.ts`: `sanitizeAndValidateFen`, `placementToFen`, `fenToPlacement` (kiểm tra đủ 2 Vua, không để Tốt ở hàng 1/8, không để đối phương bị chiếu sẵn khi chưa đến lượt, tự tước quyền nhập thành nếu Vua/Xe không ở ô gốc; reset `ep` khi đảo lượt kiểm tra chiếu để không báo lỗi nhầm với FEN có ô bắt qua đường).
  - `BoardEditor.tsx` & `board-editor.css`: khay xếp 12 quân + kéo-thả + xóa quân, chọn lượt đi, 4 cờ nhập thành, nạp/sửa chuỗi FEN, preset Bàn cờ chuẩn / Giữ 2 Vua, và nút `"Mở trong Bàn phân tích"` / `"Đấu tiếp với Bot"`. Đã bổ sung responsive `<= 480px` đảm bảo không tràn ở `360px`.
- `web/src/analysis/AnalysisBoard.tsx`:
  - Nhận `initialFen` (từ `?fen=`), bổ sung công tắc `role="switch"` `"Tự động phân tích"` (debounce 240ms + `reqIdRef`, lưu `co-vua:auto-analyze`), giữ nguyên `ClassicMatch`, `playLine` SAN, `toWhite`, `.wca-fen-out code` và `.wca-pv-item`.
- `web/src/bot/storage.ts` & `web/src/bot/BotGame.tsx`:
  - Hỗ trợ `fen?: string` trong `BotMatch` và `initialFen` (truyền từ `BotRoute` trong `App.tsx` để không làm gãy unit test render `<BotGame />` ngoài Router).
  - Khi đấu từ thế cờ tự xếp (`fen`), truyền `fen` xuyên suốt `getStatus`, `playMove`, `replay`, `bestMove`, `GameBoard`, `detectThreats`; tắt `useAnalysis`/`pickBookMove`/`checkOpeningPrinciples` vốn giả định `startpos`.
- `web/src/App.tsx`, `web/src/ui/pages.tsx`, `web/src/ui/pages.test.tsx`: thêm route `/editor` và link `"Xếp bàn cờ"` trong Menu.
- `web/e2e/basic-chess.spec.ts`: bổ sung kiểm tra `/editor` tại Mobile `360x740` và kịch bản #7 xếp bàn cờ → `/analysis?fen=...`.
