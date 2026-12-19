# PR2 · Xác nhận nước đi Basic Online

Base triển khai ban đầu: `4f47a2563b26337e532ed013ef84a40eabbc9aad` (PR1). Bản nháp đã ghép và kiểm tra riêng với `728124359f5964e057a328e8ce895d83472b7683` (#103/#104). Không thay luật cờ, cách tính giờ, xếp hạng, Wpoint, database hoặc Weird.

## Người chơi thấy gì?

- Sau một nước đi, giao diện hiện **Đang gửi nước đi**. Máy chủ xác nhận hoặc từ chối; bàn cờ chính thức không bị lùi khi phản hồi cũ đến trễ.
- Nếu không có xác nhận trong 2,5 giây, web hỏi lại trạng thái ván thay vì tự gửi lại nước. Nếu đồng bộ không trả lời trong 3 giây, nút **Thử đồng bộ lại** chỉ xin lại bàn cờ. Người chơi không thể đi thêm nước khi chưa có trạng thái chính thức.
- Sau khi mất ACK và cả thông báo kết thúc, tải lại cùng tab có thể mở đúng ván vừa kết thúc. ID ván đang chơi được lưu cho đúng tài khoản trong tab, không lưu nước đi, token hoặc dữ liệu đối thủ.
- Kết quả tạm giữ trong cùng tiến trình server tối đa 5 phút, và có thể bị rời bộ nhớ sớm khi đã có 128 ván kết thúc mới hơn. Âm bản “máy chủ không còn trạng thái ván này” không suy diễn thắng, thua hay đã ghi điểm.

## Giao thức và phát hành

- Backend mới tiếp tục nhận nguyên dạng `game:move` của web cũ. Web mới thấy `revision` trong snapshot sẽ dùng `game:action` hỏi ACK và `game:sync` lấy trạng thái. Nếu thiếu revision, web gửi dạng cũ; khi hết hạn sẽ nối lại chỉ để đọc, không gửi lại nước.
- Biên nhận được tách theo ván và người chơi xác thực. Cùng ID và cùng payload đã xử lý trả biên nhận cũ, kể cả sau khi revision đã tiến; cùng ID khác payload bị từ chối. Lệnh bị giới hạn tần suất hay sai dạng chưa được nhận xử lý. Bản ghi trong bộ nhớ có giới hạn, không loại biên nhận cũ trong một ván để nhận lại ID đó.
- Revision tăng khi trạng thái chơi đổi, kể cả đề nghị hoà hoặc kết quả mà không có nước đi mới. Đồng hồ tự trôi không làm đổi revision. Đề nghị hoà đổi revision hiển thị nhưng không làm một nước đang gửi bị từ chối nếu bàn cờ vẫn nguyên; nước dựa trên một thế cờ đã qua thì bị từ chối. Snapshot cùng revision không đặt lại mốc đồng hồ phía web.
- Triển khai backend tương thích **trước** frontend và chạy lại hai cửa vào trên staging. PR2 không bảo đảm khôi phục nếu tiến trình restart hoặc kết nối đi vào instance khác. ACK không xác nhận rằng cơ sở dữ liệu đã lưu kết quả hay ghi Elo/Wpoint.
- Nhánh Security Gate riêng có thay đổi ở `server/src/app.ts`, `server/src/lobby.ts` và kiểm thử Socket.IO liên quan. Khi ghép, phải cho cache/reconnect/sync/ACK cuối cùng đi cùng mốc **công bố kết quả** của Gate, không công bố từ `Match.result` trong khi bộ ghi còn chờ. Cần giữ `p_time_control` của #104 khi ráp recorder sau này. Không đưa SQL hoặc logic settlement của Gate vào nhánh này.

## Kiểm thử cục bộ

```sh
npm ci
npm run build
npm test --workspaces -- --maxWorkers=2
npm exec -w web -- playwright install chromium
npm run test:e2e -w web -- --grep @pr-smoke --workers=2 --forbid-only
npm run test:e2e -w web -- --config playwright.online.config.ts --forbid-only
```

Gate PR1 chạy thêm suite Online trong cùng check `Build and regression tests`. Suite Online mở trình duyệt thật, chạy web và server Socket.IO trên localhost với tài khoản giả. Nó bỏ ACK và gói đồng bộ đầu để xác nhận nút thử lại không phát lệnh đi lần hai; đồng thời bỏ cả ACK và thông báo chiếu hết rồi tải lại tab để xác nhận kết quả vẫn đúng; khi bộ nhớ hết hạn, lần tải lại mới hiện thông báo rõ ràng. Các test socket khác kiểm tra client cũ, biên nhận, scope, lỗi và đồng hồ. Không dùng production, migration, tài khoản thật hoặc cơ sở dữ liệu.
