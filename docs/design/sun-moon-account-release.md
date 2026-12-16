# Nhật Nguyệt Thần Điện | Cổng phát hành

## Có gì trong bản ứng viên

- Cùng hai tuyến và 40 thế cờ từ bản QA. Lời giải chương trình giữ nguyên;
  khách có thể luyện, còn API chỉ nhận nước của người chơi ở những lượt lẻ,
  so với bộ ID `sm-v1-{sun,moon}-{01…20}` bất biến. Không nạp/chuyển tiến độ cũ
  hoặc đồng bộ ví dùng thử. Đây là kiểm tra lời giải, không phải bằng chứng
  chống dùng engine hay đọc đáp án công khai. Giới hạn thưởng theo tài khoản;
  quà không chuyển nhượng hoặc đổi tiền thật.
- Tách hai ví Ấn/Sao, bộ đếm quay riêng, vé chỉ kiếm trong game. Đăng nhập,
  giải đố và trận đủ chuẩn có thể cấp Ấn/Sao theo cấu hình được duyệt.
  Quà mốc tự cấp bằng điểm hoạt động và đạt được bằng một trong hai đường.
  Khung quà được trang bị tại Cài đặt → Tài khoản → Chỉnh hồ sơ; kiểm tra
  quyền trang bị bằng DB. Hai giải lớn độc lập: Nhật Điện chỉ mở giao diện
  Ngày, Nguyệt Điện chỉ mở giao diện Đêm; dùng lại bản vẽ gốc. Skin Shop
  `sun-moon-goddess` ghép hai chế độ giữ nguyên giá và quyền sở hữu.
- Online dùng **ván Basic xếp hạng đã lưu** qua máy chủ trận đấu, không có API
  tự báo thắng. Chỉ lấy ván kết thúc hợp lệ, đủ nước, ở trong mùa và trong cùng
  ngày (ICT), không ván giao lưu/bỏ cuộc/đang kiểm tra gian lận. Một đối thủ
  mỗi ngày và một lần nhận trên mỗi tài khoản/ván; không tính kết quả thử bot
  hoặc Weird online chưa tồn tại. Chơi đơn không cần ghép trận.
- Ở giờ đóng kiếm thưởng, không cấp thêm điểm danh, điểm/Ấn từ đố/trận hay
  Sao miễn phí. Chỉ tiêu số dư sẵn có trong đúng 24 giờ; đổi Ấn đã có ra Sao
  vẫn là tiêu. Hòm chưa mở hết hạn; quà đã nhận vẫn tồn tại. Giờ tính từ DB
  (mốc ngày theo Việt Nam); không lấy đồng hồ trình duyệt để quyết định.
- Không API thanh toán, không Wpoint, không ví thử lọt vào tài khoản.
  `/qa/nhat-nguyet/` vẫn là bản mô phỏng riêng, không có API thưởng.

## Quyết định chủ dự án cần duyệt trước khi mở

1. Giờ mở theo ICT; mặc định đề xuất 15 ngày kiếm + 24 giờ tiêu. Chốt số mốc và
   lượng nhận, và chính sách áp dụng với người vào sau.
2. Chốt khung quà chính, số điểm và lộ trình thực tế cả hai hướng; bảng quà
   của từng banner, các tỷ lệ, khoản hoàn đồ trùng, đổi và hòm. Giá và hòm
   trong SQL fixture là **dữ liệu thử**, không phải phê duyệt. Không mở quy
   đổi Wpoint hay mua lượt.
3. Xác nhận Supabase staging/nhánh DB và hai tài khoản thử riêng. Kiểm tra
   bảng migration của môi trường: repo hiện có hai file cũ trùng tiền tố
   `20261216090000`; các test cục bộ chạy cả hai theo tên tệp. Không tự
   đổi tên migration đã áp dụng hoặc truy cập lịch sử production khi chưa
   xác nhận, và không áp mù bằng CLI.

## Kiểm tra trước khi mở

- Bản build mặc định (kể cả workflow web chính) để `VITE_SUN_MOON_ACCOUNT_EVENT=false`: chỉ hiện bản thử, không gọi RPC mới, không đổi Shop đang dùng. Staging đặt `true` với đúng URL/key công khai của staging. Để mở thật, cần cả build bật **và** DB có danh mục sẵn sàng, mùa đã bật; một cờ không thể tự kích hoạt phần thưởng.

- Chạy cả hai test mới trên DB dùng một lần. PostgREST cục bộ là HTTP thật
  với JWT thử, không phải project Supabase staging của team.
- Test staging thêm bằng Supabase Auth thật và client web: hai tài khoản
  độc lập, một ca đi nhiều nước có nước đáp lại của máy, gửi lặp cùng ID,
  tranh vé cùng lúc, cấp khung thử và trang bị lại sau reload, quay đúng
  quyền Ngày/Đêm và không mua được skin quà qua Shop. Chạy một trận Basic
  xếp hạng qua môi trường server staging, chờ review nếu bật, đối chiếu
  ván với phần thưởng. Chạy hết hai mốc giờ và kiểm chứng lưu quà cũ.
- Trên staging mới dùng bảng thưởng trong `supabase/tests/fixtures/sun_moon_stage_seed.sql`. Không
  chạy fixture này nguyên văn trên môi trường dùng chung: chạy trong một
  giao dịch, bật `tester_gate` trước khi commit và chỉ cấp hàng áp dụng
  trong `sun_moon_private.testers` cho các hồ sơ thử được xác nhận. Người
  chưa đăng nhập hoặc ngoài danh sách không đọc được catalog staging hay
  cấp quà; không dùng chung tài khoản với production, không dùng khóa
  service role cho web. Trên production dùng cấu hình đã duyệt riêng. Mặc định migration chỉ
  tạo hạ tầng và giữ tắt; cập nhật catalog trong giao dịch có khoá row mùa,
  kiểm `require_ready`, set các SKU quà active và chỉ cuối cùng enable
  mùa. Với rollback hãy khóa earning/drain theo quyết định chủ dự án,
  không thu hồi quà, xóa lịch sử hoặc đổi country/payment. Không trộn với
  migration hay rollout server của tính năng khác.

```sh
# Cài dependencies ngoài repo; thực hiện trong môi trường phát triển
T=$(mktemp -d)
npm install --prefix "$T" --no-audit --no-fund @electric-sql/pglite embedded-postgres@19.0.0-beta.20
EVENT_TEST_PGLITE_PATH="$T/node_modules/@electric-sql/pglite" node --test supabase/tests/sun_moon_account_event.test.cjs
# PostgREST 16.8 binary: dùng bản phát hành chính thức và kiểm SHA-256 trước.
EVENT_TEST_POSTGRES_DEPS="$T" EVENT_TEST_POSTGREST=/path/to/postgrest node --test supabase/tests/sun_moon_postgrest.test.cjs
npm run test:e2e -w web -- sun-moon-dormant.spec.ts sun-moon-preview.spec.ts sun-moon-qa.spec.ts
VITE_SUN_MOON_ACCOUNT_EVENT=true npm run test:e2e -w web -- sun-moon-live.spec.ts
```

### Hồ sơ duyệt dành cho chủ dự án

[Bảng thưởng đề xuất và checklist thao tác trên staging](sun-moon-staging-catalog.md).
Bài test PostgREST còn tự ghép hai Socket.IO client với backend repo, phát 45
nửa nước hợp lệ đến chiếu hết, đọc một bản ghi xếp hạng qua PostgreSQL và
kiểm yêu cầu nhận thật của mỗi người. Một tài khoản ngoài ván bị từ chối.
Chỉ nền đăng nhập Supabase Auth được thay bằng danh tính QA có JWT trên
loopback; không coi đó là xác nhận của dịch vụ staging Supabase.

Đặt thêm `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium` khi chạy test
PostgREST để kiểm tiếp từ giao diện web thật ở độ rộng 390 px tới DB: giải
câu đầu, thấy 30 Ấn, tải lại trang rồi đối chiếu tiến độ của tài khoản thử.
Môi trường khởi tạo vòng lặp riêng, không chạm dữ liệu người chơi.
