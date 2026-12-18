# WEB-D1 · Chromium độc lập cho lối xem tin cũ

**4/4 ca UI đạt với RPC/Auth giả lập trên loopback, mã thoát 0. Lượt đầu 1/4, mã thoát 1, giữ nguyên.** Cây Web đầy đủ `16aca43de6ac58bdf75bf0ea5d27d7c4200df70f`, mã chạy `43a95ca58cf6bc826bfa2b5ca2edca27937689cb` trên nền `9488e6029a32b4801474292bf529146c6e0e7b11`. Theo [QA D đã ghim](https://github.com/3danhvu-art/co-vua-online/blob/54fef24bcf173fa02bab236599884f5af7e8fbb1/reports/public-progress.md#qa-18-12-2026-d); chưa tích hợp.

| Ca | Chromium quan sát |
| --- | --- |
| A và B, phiên riêng | Từ trang Bạn bè, từng người tìm tên người kia và nhận kết quả rỗng theo fixture. Sau đó dùng tab **Tin nhắn cũ** và nút mở hội thoại đã có. Hội thoại chỉ đọc, không có ô soạn hay nút gửi/kết bạn/mời. Không có câu chữ chỉ ra người chặn; trong archive cũng không có ô tìm người chơi. |
| Phân trang rồi tải lại, cả A và B | Lần đầu thấy đúng 50 tin mới nhất. **Tin cũ hơn** tải 11 dòng còn lại bằng cursor, hiển thị đủ 61 theo thứ tự và không lặp. Tải lại chính trang mở hội thoại đọc lại chỉ mục chứng minh người tham gia rồi mới đọc đúng 50 tin mới nhất. Fixture kiểm từng GET đúng loại projection và điều kiện phạm vi; phần chỉ mục không lấy nội dung hay trạng thái đã đọc. |
| C và khách | C vào tab bình thường, thấy archive trống, không tra tên đối phương hoặc tải hội thoại. Khách vào trang Bạn bè được chuyển đến đăng nhập, không gọi dữ liệu riêng trong fixture. |

**0 yêu cầu ghi của tính năng lưu trữ/mạng xã hội** trong bốn ca: không gửi tin, thêm bạn, mời hay tự đánh dấu đã đọc. Không kích hoạt và không ép các thao tác bị khóa. Các RPC đọc danh sách, tóm tắt và tìm kiếm có thể dùng HTTP POST theo Supabase; không tính chúng là lệnh ghi.

### Giữ kết quả lần đầu và tách đồng bộ ngoài phạm vi

Lượt đầu kiểm mọi request không đọc. Ba ca đăng nhập đã đến cuối kiểm giao diện nhưng FAIL ở bộ đếm vì có năm request chưa phân loại; ca khách PASS. Lượt sau, cùng cây/hành vi/kiểm UI và giới hạn thời gian, ghi nhận chính xác **POST `learning_progress`**: A và B mỗi người hai lần khi document khởi động/tải lại, C một lần, khách không. Mock trả 409 cả hai lượt, không chấp nhận ghi. Lệnh này thuộc shell đăng nhập: `App.tsx:73–80` gọi đồng bộ học tập; `supabaseProgress.ts:81–102,120–129` upsert khi dữ liệu học cloud chưa có hoặc khác. Không đổi assertion không có ghi xã hội (các POST khác ngoài danh sách đọc và đúng lệnh đồng bộ vừa phân loại vẫn bị bác và làm ca FAIL). Lượt sau còn kiểm lệnh học đầu tiên xuất hiện **trước** khi mở archive và không tăng khi xem trang 2. Không tuyên bố toàn ứng dụng không phát POST.

### Chạy lại và giới hạn

- TypeScript và Vite từ Git archive độc lập: exit 0. Dùng Node 22.24.0, Playwright 1.65.2, Chromium 158.0.8127.0. Build `web/` với `VITE_SUPABASE_URL` và `VITE_SERVER_URL` chỉ về `http://127.0.0.1:43962`, giá trị publishable giả. Không dùng cấu hình thật.
- Đặt `QA_WEB_DIST`, `QA_PLAYWRIGHT`, `QA_STATIC`, `QA_CHROMIUM`, `QA_TREE`, `QA_JSON`. Chạy `unshare --user --map-root-user --net python3 loopback-only.py node --test archive-chromium.qa.cjs`. Runner từ chối namespace có route IPv4, chỉ dùng hai origin loopback 43961/43962. Giữ bốn ca cố định. [Ma trận](matrix.tsv), [kết quả/mã thoát](exits.txt), [lượt đầu](first-browser.tap), [lượt phân loại lại](browser.tap), [diff chỉ harness](fixture-classification.diff) và [mã cây/hàm băm](provenance.txt).
- **NOT RUN trong lượt browser này:** thay chặn khi chat đang mở, đổi tài khoản trong cùng tab khi phản hồi về muộn, đối chứng form chat bạn bè, kiểm quyền/Realtime thật, thông báo thật, hành vi từ chối của dịch vụ khi gửi/mời. A/B là hai phiên riêng sau chặn giả lập. C và khách chỉ chứng minh route UI thông thường trong fixture; không chứng minh RLS. Không có ảnh hoặc văn bản tin thật trong gói. Đây là phần bổ sung Web độc lập, không thay kết quả component hoặc App.

Không sửa mã/test sản phẩm, quyền DB hay migration. Không tạo DB35, không merge/deploy hay chạm production. Gate 01 vẫn **BLOCKED**.
