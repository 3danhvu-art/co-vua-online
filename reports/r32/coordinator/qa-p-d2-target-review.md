# QA P · Xác nhận cấu trúc Supabase đích cho D2

**19/12/2026 · Đủ căn cứ trình phát hành riêng D2 trên Cloudflare qua PR.** Đã xác nhận cấu trúc còn thiếu trong [kết luận QA P](qa-p-release-decision.md). Đây là đối chiếu chỉ đọc được chủ dự án cho phép. Biên bản không cấp quyền merge hay deploy. Giữ F1/F1a ở QA. Gate 01 BLOCKED, tiến độ 72/100.

## Đối chiếu bản web và môi trường

- Nền [main #120](https://github.com/3danhvu-art/co-vua-online/commit/4213100d46a2c91ea1e4d76e1318ee072ba91161) tại `4213100d46a2c91ea1e4d76e1318ee072ba91161`. [Quy trình phát hành Cloudflare](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/.github/workflows/deploy-web.yml#L53-L65) đưa cấu hình vào lúc build. [Hồ sơ triển khai](https://github.com/3danhvu-art/co-vua-online/actions/runs/50365232509) ghi thành công.
- URL dự án Supabase đích khớp [cấu hình công khai của kho mã](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/web/src/lib/onlineConfig.ts) và [tài liệu triển khai](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/docs/trien-khai.md), khác dự án staging. Vì Cloudflare dùng biến build riêng, đã dựng lại #120 với cấu hình công khai trên Node 22.24.0 và cùng lockfile. 6/6 tên tệp JS gồm mã băm khớp bản GitHub Actions triển khai, trong đó có `app-CMrAE9ro.js`. Đây là đối chiếu với bản phát hành đã ghi nhận. Chưa kiểm trực tiếp tab cũ, mạng người chơi hoặc xác nhận triển khai Cloud Run.
- Kiểm metadata lúc **03:04:39 ngày 19/12/2026 (UTC+7)**. PostgreSQL 17.12, lịch sử đích có 22 migration, mới nhất `20261217093333`. Có các migration tạo ván, bổ sung trạng thái tính điểm và thời gian. Đã so từng trường thực tế, không suy từ số migration hay từ DB34 QA.

## Kết quả D2

| Nội dung | Kết quả đối chiếu |
| --- | --- |
| 13 cột trong bản build D2 | Khớp 13/13. `id`, `white_id` là UUID, `moves` là mảng text, `winner`, `reason`, `integrity_reason`, `time_control` là text, `white_before`, `white_after`, `black_before`, `black_after` là số nguyên, `finished_at` là timestamptz, `rated` là boolean. |
| Tên hai bên | Cả `games_white_id_fkey` và `games_black_id_fkey` đã xác thực, trỏ tới khóa chính `profiles.id`. Có `profiles.display_name`. `black_id` vẫn dùng cho quan hệ và kiểm quyền nhưng không cần trả riêng cho UI. |
| Quyền đọc | RLS bật trên cả hai bảng. Vai trò đăng nhập đọc được các cột yêu cầu. Chính sách games giới hạn theo thành viên Trắng hoặc Đen, hồ sơ cho phép người đăng nhập đọc tên. Vai trò khách không có SELECT trên hai bảng. |
| PostgREST | Hai biểu thức liên kết hồ sơ trong bản D2 giống hệt [truy vấn #120](https://github.com/3danhvu-art/co-vua-online/blob/4213100d46a2c91ea1e4d76e1318ee072ba91161/web/src/history/games.ts#L57-L65). Đối chiếu thống kê thực thi tổng hợp của vai trò đăng nhập cho thấy PostgREST từng xử lý truy vấn lịch sử với cả hai quan hệ, hai tên và sắp xếp theo thời gian. |
| Giới hạn | Kiểm tra tổng hợp nhật ký gần nhất không có tín hiệu riêng xác nhận trạng thái cache ngay lúc kiểm. Bằng chứng nhận diện quan hệ dựa trên cấu trúc và thống kê đã thực thi. Không gửi truy vấn D2 mới tới dữ liệu người chơi. Chưa xác nhận HTTP của bản mới trên production. |

Lượt này chỉ nhận metadata, chính sách, thông tin phiên bản và các cờ tổng hợp. Không lấy hàng dữ liệu người chơi, nội dung câu SQL của người dùng, khóa hay phiên. Không đổi Auth, DB, quyền hoặc làm mới cache.

## Gói đưa vào PR

1. Ghim đúng nền trên. Áp [patch Lịch sử](https://github.com/3danhvu-art/co-vua-online/blob/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/web/20261218T054414Z-web-qa-c/d2-projection/d2-history-projection-web.patch) rồi [patch kiểm thử](https://github.com/3danhvu-art/co-vua-online/blob/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/web/20261218T054414Z-web-qa-c/d2-projection/d2-history-projection-test-only.patch). Đối chiếu [SHA-256 và Git blob](../phase-b/20261218T193600Z-app-cli-qa-p/trees-and-patches.json) trong mục `D`. Cây sau khi áp cả hai phải bằng `1881ddb9010ba55fa9bc083e08b589602a8de653`.
2. Chỉ thay `web/src/history/games.ts` và thêm `web/src/history/History.projection.test.tsx`. Dựng lại thành công. Bản build cục bộ có truy vấn D2 và đã bỏ truy vấn cũ lấy toàn bộ cột. Kiểm lại 11/11 ca Lịch sử đạt. Xem [kiểm thử toàn Web](qa-p-main-candidates-review.md), [Web QA P](../web/20261218T193346Z-web-qa-p/report.md) và [App QA P](../phase-b/20261218T193600Z-app-cli-qa-p/report.md).
3. Nếu nền thay đổi, dừng dùng mã cây cũ để duyệt. Đối chiếu thay đổi, dựng và kiểm lại trên nền mới. Không ghép F1/F1a, sửa hiệu ứng, Shop, Auth, Online, worker, thay đổi cơ sở dữ liệu, cấu hình hay hạ tầng.
4. Chỉ merge khi chủ dự án đã duyệt phạm vi phát hành, kiểm tra bắt buộc trên đúng phiên bản PR đạt và có phương án quay lui. Merge thay đổi Web tự kích hoạt Cloudflare. Theo dõi tới kết quả cuối cùng và kiểm bản vừa phục vụ. Không coi việc mở form đăng nhập là nghiệm thu Lịch sử. Nếu không có phiên kiểm thử được phép, ghi rõ phần đăng nhập chưa chạy. Không yêu cầu mật khẩu hoặc token qua chat.
5. Khi có hồi quy xác nhận do D2, chuẩn bị PR hoàn tác riêng thay đổi D2 và báo chủ dự án trước khi phát hành lại. Không hạ schema hay khôi phục toàn bộ nhánh. Sau khi D2 lên, ghim lại nền F1/F1a và kiểm lại điều kiện chặn ghi từ tab cũ, đồng bộ đang chờ và quay lui.
