# Kiểm tra và mở phần thưởng sự kiện WeirdChess

PR này chuẩn bị trang sự kiện và cơ chế thưởng. Bốn sự kiện trong migration khởi tạo ở trạng thái **xem thử**. Không có lịch chính thức, giá đổi, tỉ lệ quay, điểm hay vật phẩm thật được kích hoạt. Xem thử và chơi thử không thay đổi túi đồ sự kiện.

## Phần thưởng hoạt động thế nào

- **Có thời hạn:** máy chủ chốt lịch theo UTC. Khi đến hạn kiếm thưởng, dừng đăng nhập nhận quà và cộng điểm; xu/vé đã có dùng thêm đúng 24 giờ. Khi đóng, số dư đó không thể sử dụng và trang hiển thị bằng 0. Quà đã cấp còn nguyên; lịch sử kế toán vẫn lưu để đối soát.
- **Lặp lại:** quà đăng nhập xét theo ngày UTC; điểm và mốc hoạt động xét theo tuần UTC bắt đầu thứ Hai. Tiến độ tuần thay đổi nhưng không mất số dư hay vật phẩm.
- **Vĩnh viễn:** không có ngày hết hạn hoặc reset. Số lần nhận quà đăng nhập do cấu hình đã duyệt giới hạn; mỗi bậc chơi chỉ tính điểm một lần, không phụ thuộc ngày tài khoản bắt đầu chơi.
- Mốc đủ điểm được cấp tự động. UUID của thao tác và khóa theo tài khoản/sự kiện chặn cấp hoặc chi hai lần khi gửi lại yêu cầu. Số dư tách hoàn toàn khỏi Wpoint; vật phẩm trong túi sự kiện không tự cấp skin, quyền trang bị hoặc quyền mua/bán.
- Đáp án chơi một mình được so với chuỗi cố định phía máy chủ. Đây **không phải bằng chứng tự giải**. Không dùng cho thưởng xếp hạng, vật phẩm quy đổi giá trị thật hoặc đồ khan hiếm. Chưa có xác minh thưởng online trên máy chủ: đối thủ giả lập không thể cấp điểm, và trình duyệt không có API báo thắng để tự cộng điểm.

## Trước khi mở thật

1. Chốt lịch và giới hạn cho từng sự kiện, điểm từng thử thách, quà chắc chắn, danh mục đổi, bảng tỉ lệ và quy tắc đổi đồ trùng. Không bổ sung tiền, Wpoint, vé mua được hoặc trả thưởng quy đổi giá trị thật. Trọng số quay phải cộng đúng 10.000 điểm cơ sở; quà mốc không nằm trong gacha.
2. Làm xác minh kết quả online dựa trên máy chủ trận đấu, thử nghiệm hai đường offline/online có thể đạt quà chính. Nếu phần thưởng cần trang bị trong hồ sơ/skin, làm phần tích hợp kho tương ứng trước khi công bố.
3. Đưa cấu hình đã duyệt vào một migration riêng. Trong giao dịch thay đổi cấu hình hãy khóa bản ghi sự kiện trước khi sửa quy tắc, kiểm tra rồi mới đặt `enabled=true`. Không mở giao diện ghi trực tiếp các bảng riêng tư. Không tái sử dụng ID của sự kiện cũ cho đợt mới.
4. Chạy migration và thử trước trên cơ sở dữ liệu staging, gồm quyền truy cập, hai phiên ghi đồng thời, ranh giới UTC, mở/đóng, sai đáp án, quà trùng và reset tuần. Không chạy test bật tạm các sự kiện trên production.

## Chạy bộ kiểm thử SQL cục bộ

Bộ kiểm thử dùng Postgres nhúng (PGlite), không truy cập Supabase hay ghi vào dữ liệu thật. Từ thư mục gốc repo:

```sh
test_dir=$(mktemp -d)
npm install --prefix "$test_dir" --cache "$test_dir/npm-cache" --no-audit --no-fund @electric-sql/pglite
EVENT_TEST_PGLITE_PATH="$test_dir/node_modules/@electric-sql/pglite" \
  node --test supabase/tests/event_reward_engine.test.cjs
```

PGlite không kiểm tra được hai kết nối ghi song song hoặc cấu hình PostgREST của dự án; kiểm tra hai mục đó trên staging.

### Kiểm tra hai kết nối đồng thời (PostgreSQL chạy cục bộ)

Một DB PostgreSQL mới trên loopback được khởi tạo và dọn sau mỗi lần chạy. Bài kiểm tra không nhận URL kết nối hoặc khóa Supabase; không thể chạy nhầm vào staging hay production.

```sh
test_dir=$(mktemp -d)
npm install --prefix "$test_dir" --no-audit --no-fund embedded-postgres@19.0.0-beta.20
EVENT_TEST_POSTGRES_DEPS="$test_dir" node --test supabase/tests/event_reward_concurrency.test.cjs
```

Kịch bản: hai phiên gửi cùng mã nhận mốc, rồi hai mã khác nhau tranh cùng một vé; kiểm tra cùng tài khoản, tài khoản khác và quyền truy cập bảng. Mã SQL này **không** kiểm tra lớp Supabase/PostgREST staging, không nối 40 câu Nhật Nguyệt vào kho thưởng, và không xác minh trận đấu. Ví dụ, `sun1` của bộ chơi thử có lời giải `f3h3`, không phải `e1e8` của registry cũ. Không nối hai bộ theo ID hiện tại.
