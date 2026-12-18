# WeirdChess · Phát hành riêng D2: Lịch sử và xem lại ván

- Phê duyệt: chủ dự án, 19/12/2026 (UTC+7), chỉ D2. [Biên bản xác nhận schema đích](https://github.com/3danhvu-art/co-vua-online/blob/4eb6f932db29603656ae7427975837c070e5ac42/reports/r32/coordinator/qa-p-d2-target-review.md); App QA P đã chạy với DB34 và dữ liệu giả trên cùng cây D2.
- Nhánh nền `4213100d46a2c91ea1e4d76e1318ee072ba91161`; [PR #121](https://github.com/3danhvu-art/co-vua-online/pull/121), đầu PR `cc93242b43b545d8f5abbef2800889992c4e2095`, cây `1881ddb9010ba55fa9bc083e08b589602a8de653`. Đối chiếu 2/2 SHA-256 và 2/2 Git blob theo hồ sơ; áp runtime trước test. Diff chỉ `web/src/history/games.ts` và `web/src/history/History.projection.test.tsx`.
- Không sửa F1/F1a, Auth, Shop, Online, Wpoint, worker, hiệu ứng, Supabase, schema/RLS, quyền, biến môi trường, workflow hoặc hạ tầng. Không khôi phục Beta. Gate 01 giữ BLOCKED, 72/100.

## Trước phát hành

- Node 22.24.0, bản độc lập: build Web và TypeScript đạt; Vitest Lịch sử 11/11; toàn Web 1.092/1.092 (112 tệp). Hai agent độc lập đối chiếu cùng tree và chuẩn bị quay lui.
- Bản đóng gói cục bộ: 5/5 Chromium bộ gốc (4 ca popup #120, simple/full ở hai kích thước, và sảnh khách/đường dẫn yêu cầu đăng nhập). Một ca bổ sung qua đường chọn chế độ hiện tại đi e2–e4 và tải lại giữ quân ở e4. Không sửa file test hồi quy trong PR.
- Giữ kết quả công cụ: một số lượt Chromium từ dev server có lỗi tài nguyên/ngữ cảnh; bản đóng gói xác nhận các ca bắt buộc ở trên. Ca F5 cũ bên ngoài bộ bắt buộc thất bại ở cùng dòng trên cả #120 nền lẫn D2 vì test đòi số nước ngay ở trang chọn chế độ /local; ca bổ sung đi đúng đường hiện hành đạt. Không coi đây là hồi quy của D2.
- [CI PR](https://github.com/3danhvu-art/co-vua-online/actions/runs/50379686223) thành công: build, các bộ Vitest và Chromium smoke theo workflow hiện hành. Phép đảo hai thay đổi trong sandbox khôi phục đúng mã cây nền `3b5ef698d9e07f53ffaebe1e836989c1bb64c928`.

## Sau phát hành

- Squash `39aa31c14bb445b597893ef1000af10f1da7c463` (cha duy nhất `4213100d46a2c91ea1e4d76e1318ee072ba91161`). Git tree sau merge bằng đúng cây đã phê duyệt. Dùng chỉ thị riêng cho Render để không kích hoạt triển khai Render theo commit; không sửa cấu hình dịch vụ.
- [Cloudflare Actions 50380383511](https://github.com/3danhvu-art/co-vua-online/actions/runs/50380383511) thành công cho đúng commit. Worker Version ID `f3639c8d-8acb-4614-84b5-cef42e7ea2e2`. HTML web thật tải đúng `/assets/app-CBpy1O8W.js` như log phát hành; bundle có đúng phép chiếu D2 và không còn truy vấn lịch sử lấy toàn bộ cột.
- [Cloudflare web chính](https://co-vua-online.3danhvu.workers.dev/): Chromium hồ sơ sạch kiểm 5/5 màn hình **trang chủ, sảnh khách, Bot, cờ chung máy, Hướng dẫn**. Thử e2–e4 trên cờ chung máy. Popup #120 mở được, Escape đóng, tiêu điểm trả đúng nút. Link Beta cũ về trang chủ. Không phát hiện lỗi JavaScript hoặc yêu cầu ghi trong lượt này. Lượt kiểm đầu chọn sai bộ lọc theo chữ cho nút Hướng dẫn; kiểm lại bằng thuộc tính nút đang hiển thị, xác nhận đủ mở/đóng/focus.
- **Lịch sử và replay trên production đã đăng nhập: NOT RUN.** Không có phiên QA được phép; không dùng tài khoản người chơi, không gửi dữ liệu thật hoặc lệnh ghi. Kết quả replay trên DB34 QA không thay cho kiểm production. Không nghiệm thu Cloud Run hay thiết bị vật lý trong đợt này.

## Hoàn tác

Nếu xác nhận hồi quy do D2, dừng đợt mở rộng, chuẩn bị PR riêng dùng `git revert 39aa31c14bb445b597893ef1000af10f1da7c463` trên main hiện hành, kiểm diff chỉ đảo hai tệp D2 và giữ các thay đổi khác. Gửi chủ dự án trước khi merge/triển khai; sau phê duyệt, kiểm lại Cloudflare theo cùng phương pháp. Không rollback schema, ghi đè nhánh hoặc hoàn tác #120. Chưa thực hiện rollback.
