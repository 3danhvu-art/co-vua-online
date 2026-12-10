# Báo cáo hoàn tất: Đồng bộ tiến độ học tập & Puzzle lên Supabase (Part 14)

- **Ngày cập nhật:** 2026-12-10
- **Nhánh:** `main`
- **Phạm vi:** Tạo bảng `public.learning_progress` tách biệt với bảng PvP `profiles`, xây dựng engine hợp nhất localStorage ↔ cloud, debounced sync và gắn vào `App`, `PuzzleGame`, `CoursePage`.

## 1. Database & Bảo mật P0
- **Migration mới:** `supabase/migrations/20261210120000_create_learning_progress.sql`
  - Tạo bảng riêng `public.learning_progress` lưu `puzzle_rating` (check `100..3500`), `puzzle_streak`, `puzzle_best_streak`, `solved_puzzle_ids`, `failed_puzzle_ids`, `completed_lesson_ids`, `updated_at`.
  - Tách biệt hoàn toàn với `public.profiles.rating` của chế độ PvP Online nên không ảnh hưởng cơ chế chống tự sửa Elo xếp hạng (P0 Security).
  - Bật RLS chặt chẽ với 3 policy (`select`, `insert`, `update` theo `auth.uid() = user_id`), thu hồi quyền từ `anon`, chỉ cấp quyền cho `authenticated`, kèm trigger `touch_learning_progress_updated_at` có `set search_path = ''`.
  - **Lưu ý triển khai môi trường thật:** cần chạy `supabase db push` (hoặc chạy SQL migration này trong Supabase Dashboard) để tạo bảng trước khi đồng bộ trên production.

## 2. Logic & Tích hợp Frontend
- **`web/src/lib/progressSync.ts` & `progressSync.test.ts`:** `mergeLearningProgress` hợp nhất dạng union cho `solvedPuzzleIds` và `completedLessonIds`, tự động loại các bài đã giải đúng khỏi `failedPuzzleIds`, lấy `Math.max` cho `puzzleBestStreak`, chọn `puzzleRating` & `puzzleStreak` từ bản ghi có `updatedAt` mới hơn; cung cấp `createDebouncedSync` (mặc định 1500ms).
- **`web/src/lib/supabaseProgress.ts` & `supabaseProgress.test.ts`:**
  - `buildLocalSnapshot`, `applySnapshotToLocal`, `createSupabaseSyncClient`, `syncLearningProgressOnLogin`.
  - Dùng khóa riêng `co-vua:progress-updated-at` để thiết bị mới chưa từng chơi local (`epoch 0`) không ghi đè mất rating/streak trên đám mây, đồng thời giữ nguyên cấu trúc lưu cũ của `puzzles/storage.ts` & `courses/storage.ts`.
  - Khi chưa cấu hình Supabase (`supabase === null`) hoặc chưa đăng nhập (guest), hệ thống chạy hoàn toàn offline qua `localStorage` mà không gọi mạng.
- **`web/src/App.tsx`, `web/src/puzzles/PuzzleGame.tsx`, `web/src/courses/CoursePage.tsx`:**
  - Tự động chạy `syncLearningProgressOnLogin` khi phiên đăng nhập có `user.id`, đồng thời cập nhật lại UI nếu người dùng đang mở `/puzzles` hoặc `/courses`.
  - Khi đã đăng nhập, hiển thị badge nhỏ gọn `"Đang lưu…"` / `"Đã đồng bộ ✓"` / `"Lưu cục bộ (ngoại tuyến)"` và tự động debounce `upsertProgress` mỗi khi giải xong puzzle (đúng/sai) hoặc hoàn thành bài học.
