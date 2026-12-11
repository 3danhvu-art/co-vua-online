# Báo cáo nhanh: Coach Threat Radar, Opening Principles & Post-Game Report (Part 8)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Nâng cấp `web/src/coach/*` và nối vào `web/src/bot/BotGame.tsx`.

## 1. Các file mới & cập nhật
- `web/src/coach/radar.ts`: `detectThreats(fen, playerColor)` — cảnh báo ngay khi Vua bị chiếu hoặc có quân giá trị (`VALUE >= 3`: Mã, Tượng, Xe, Hậu) bị treo / lỗ đổi quân tĩnh (`seeLoss >= 2`).
- `web/src/coach/principles.ts`: `checkOpeningPrinciples(moves, playerColor)` — nhắc nguyên tắc khai cuộc trong 20 nửa nước đầu (đưa Hậu ra sớm, đi lại cùng quân nhẹ nhiều lần, qua nước thứ 8 chưa nhập thành).
- `web/src/coach/report.ts`: `buildCoachReport(moves, reviewed, playerColor)` — tính độ chính xác tổng thể và 3 giai đoạn (Khai cuộc 1–10, Trung cuộc 11–25, Tàn cuộc 26+), đếm blunder/mistake/miss, và gợi ý link điều hướng trực tiếp sang `/courses` hoặc `/puzzles`.
- `web/src/coach/CoachBox.tsx`, `CoachReport.tsx`, `coach.css`: hiển thị cảnh báo Radar (`threat`), gợi ý nguyên tắc (`principleTip`), và thẻ Báo cáo Huấn luyện viên cuối ván (`CoachReport`).
- `web/src/coach/radar.test.ts`: 8 unit tests cho `detectThreats`, `checkOpeningPrinciples`, và `buildCoachReport`.
- `web/src/bot/BotGame.tsx`: tích hợp `threat`, `principleTip` (ở `coachMode === 'full'`), và `<CoachReport />` khi ván kết thúc (`coachMode !== 'off'`).
