# Báo cáo nhanh: Khóa học 5 Chặng & Tích hợp openings.json (Part 5)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Nâng cấp `web/src/courses/` lên 5 chặng (16 bài học), tách riêng Khai cuộc (Cầm Trắng) và Phòng thủ (Cầm Đen), tích hợp tra cứu `openings.json` qua `loadBook()`.

## 1. Các file đã cập nhật
- `web/src/courses/data.ts`:
  - `COURSE_STAGES`: 5 chặng (`fide`, `tactics`, `openings`, `defenses`, `endgames`).
  - `LESSONS`: 16 bài học — bổ sung Ruy Lopez (`C60`), Scotch (`C44`), London System (`D02`), 5 hệ thống Phòng thủ cầm Đen (Sicilian `B20`, French `C00`, Caro-Kann `B10`, QGD `D30`, King's Indian `E60`), và bài Đối Vua (`end-opposition`).
  - Gắn `eco` và `openingBook: true` cho toàn bộ các bài Khai cuộc & Phòng thủ.
- `web/src/courses/CoursePage.tsx`:
  - Tích hợp `loadBook` từ `web/src/analysis/openings.ts`: tự tải `openings.json` một lần cho các bài `openingBook`, hiển thị tên khai cuộc & mã ECO hiện tại, và nhận diện thông báo rõ tên biến khi người học đi sang biến phụ hợp lệ khác trong sách.
  - Tự động xoay bàn cờ đúng màu quân của bài học (`Cầm Trắng` / `Cầm Đen`) và giữ khóa bàn cờ trong 380ms chờ máy đáp.
- `web/src/courses/courses.test.ts`: kiểm chứng toàn bộ 5 chặng, 16 bài học (mọi bài `defenses` đều xuất phát từ lượt Đen `'b'`, mọi FEN/solution hợp lệ, mọi bài `acceptAnyMate` kết thúc bằng `checkmate`).
- `web/src/ui/pages.tsx`: cập nhật mô tả card Khóa học cơ bản sang `"5 chặng..."`.
