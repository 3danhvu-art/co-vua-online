# QA H · WEB-H2 · Quyền tiến độ học trên DB34 sạch

**Catalog PostgreSQL bản sao QA: 8/8, exit 0.** Khớp [migration tạo bảng/chính sách chính chủ](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261210120000_create_learning_progress.sql#L13-L39) và [migration thu hẹp ACL](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216090001_tighten_learning_grants_drop_old_record_game.sql#L1-L4). Đúng cây DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, đủ 34 migration và PostgreSQL native **17.12**. **Gate 01 BLOCKED, 70/100; D2 chưa có quyết định cộng điểm.**

| Phạm vi | Kết quả catalog trên bản sao |
| --- | --- |
| `PUBLIC` | Không thấy mục cấp quyền trực tiếp trên bảng. Không có ACL riêng theo cột. |
| `anon` | Không có quyền hiệu lực trên bảng, cũng không có quyền đọc bất cứ cột nào. |
| `authenticated` | Chỉ `SELECT`, `INSERT`, `UPDATE`, không có quyền cấp lại. Không `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER` hoặc `MAINTAIN`. Đọc được các cột của **hàng được phép**; không phải quyền đọc mọi hàng. |
| RLS | Bật, không ép với owner. Đúng ba chính sách cho `authenticated`: `SELECT` kiểm hàng đang đọc, `INSERT` kiểm hàng mới, `UPDATE` kiểm cả hàng cũ và mới. Cả ba dùng `auth.uid() = user_id`; không có chính sách rộng khác. |
| Vai trò vận hành | Fixture tạo `service_role` có cờ quản trị và quyền mặc định riêng. Không suy ra quyền thực tế của dịch vụ đích hoặc dùng vai trò này làm đối chứng khách/tài khoản. |

[Đầu vào và cây trung gian](provenance.txt) · [34 checksum migration](migrations.sha256) · [Ma trận](matrix.tsv) · [Catalog đã lọc](catalog-evidence.json) · [Trạng thái tiến trình](verification.txt).

**Phạm vi.** Tạo cluster dùng một lần với role/schema Supabase tối thiểu và mẫu quyền mặc định trên bảng được mô tả trong migration; sau đó áp nguyên 34 migration. Kiểm bằng giao dịch `READ ONLY` chỉ đọc metadata, không login, không tạo dòng học, không thử truy cập chéo, không thay quyền sau khi áp migration. Đây là bằng chứng catalog của bản sao, không phải chạy GoTrue, JWT/RLS qua API, gateway, Chrome hoặc đối chiếu DB đang triển khai.

**Liên hệ D2.** Bằng chứng này nối lớp DB riêng cho tiến độ học; [App G trên F1a](https://github.com/3danhvu-art/co-vua-online/blob/b6bf3ab3dca19cce4507671d5aba1bbb31f8e8c2/reports/r32/phase-b/20261218T085332Z-app-cli-qa-g/app-g1-filtered.json) là bằng chứng lớp giao diện/kho, không thay bằng chứng quyền. APP-H2 kiểm vai trò thực qua dịch vụ riêng. Giữ độc lập giới hạn lịch sử về **cột DB chưa thu hẹp**, và liên lạc sau chặn về **tin cũ chỉ đọc không đồng nghĩa đã xác nhận mọi thao tác liên lạc mới bị từ chối**. Không đổi mã, candidate, quyền, migration, Render, production, DB35 hoặc W05/W06/P04.
