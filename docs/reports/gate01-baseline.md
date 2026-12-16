# Gate 01 · P01 · 16/12/2026

- Mốc kế hoạch: `21c32d4`; mốc kiểm thử trước sửa: `7a20aef11eb19e6deef02442a30b0ce3ead82fd6` trên nhánh riêng `security/hardening`. Không phát hành từ nhánh này.
- Debian 13, Node 24.24.0 (repo ghim 22, cần kiểm lại trước phát hành), npm 11.21.3. Không dùng tài khoản thật, URL database hay thông tin đăng nhập Supabase.
- PASS: `npm ci`, `npm test --workspaces` (411 shared, 87 server, 1046 web), `npm run build --workspaces`. 17 bài Event/Social cũ qua trên PGlite và PostgreSQL tạm.
- E2E: lần khởi động đầu BLOCKED vì thiếu binary Chromium của hệ thống. Kết quả chạy lại bằng trình duyệt độc lập được ghi ở biên bản bàn giao cuối giai đoạn.
- Bộ dựng DB đã chạy đủ 19 file SQL và bộ kiểm tra Wpoint/shop. Trước sửa, kiểm tra version FAIL ở hai mã trùng: 20261211000000 và 20261216090000. Sau sửa PASS cả kiểm tra version và dựng DB. Chỉ đổi tên file `harden_learning_progress` và `tighten_learning_grants_drop_old_record_game` thêm 1 giây; không viết lại SQL lịch sử.
- **Không tự đồng bộ lịch sử máy chủ**. Trước bất kỳ nâng cấp DB có sẵn, đối chiếu version, tên và nội dung SQL thực tế với từng cặp cũ. Nếu chưa xác định được tệp nào đã áp dụng, dừng. Cần kế hoạch đối soát riêng được duyệt; thử nghiệm này không phải chạy Supabase CLI trên máy chủ.

## Tái lập từ thư mục gốc, bằng tài khoản không phải root

```sh
npm ci
npm test --workspaces
npm run build --workspaces
# Chromium đã cài qua Playwright hoặc chỉ định PLAYWRIGHT_CHROMIUM_EXECUTABLE.
npm run test:e2e -w web
deps=$(mktemp -d)
npm install --prefix "$deps" --no-fund --no-audit embedded-postgres@19.0.0-beta.20 @electric-sql/pglite@0.6.3
export EVENT_TEST_POSTGRES_DEPS="$deps"
export EVENT_TEST_PGLITE_PATH="$deps/node_modules/@electric-sql/pglite"
GATE01_INVENTORY=1 node --test supabase/tests/*.test.cjs
```

Cụm PostgreSQL thật chỉ lắng nghe 127.0.0.1, cổng và mật khẩu ngẫu nhiên, xóa thư mục tạm riêng khi kết thúc. Hợp đồng Auth tối thiểu mô phỏng ba vai trò, auth.users và auth.uid(), không mô phỏng PostgREST, Realtime hoặc chính sách mặc định của Supabase. Fixture: A/B/C, Elo khác nhau, ví, skin, sự kiện tắt, quan hệ bạn bè, client anon. Test shop chạy trong giao dịch rollback. Không đặt khóa thật kể cả khi chạy trên máy cá nhân.

## Kiểm kê và phạm vi

Trước P02: 36 hàm, 24 bảng bật RLS, 15 policy, 17 cặp bảng/vai trò có quyền trực tiếp được liệt kê bởi fixture. Xem chi tiết khả năng EXECUTE, definer/invoker, RLS, policy và grant cấp bảng qua GATE01_INVENTORY. Đây không phải kiểm toán toàn bộ quyền của môi trường đã triển khai. Trong fixture, record_game (13 tham số), wp_apply, wp_award_game, claim_engine_review và complete_engine_review dành cho service_role trong ba vai trò kiểm tra. Server đọc SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY; STOCKFISH_PATH bật hàng đợi. Chỉ ghi tên biến, không xuất giá trị.

P02 cần kiểm tra hàng chờ/phòng, hòa thỏa thuận 19/20 lượt đơn, hòa theo luật, giao lưu, replay, ghi lặp. P03 cần kiểm tra hoàn tất sau chấm, chấm lỗi, không cộng trùng, khôi phục, trạng thái Elo/ví/sổ và tín hiệu chống gian lận còn hiệu lực khi khởi động lại. Không triển khai P04.
