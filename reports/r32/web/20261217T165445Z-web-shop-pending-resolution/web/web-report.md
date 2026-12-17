# Gate 01 · H04 · Chủ động kết thúc chờ giao dịch Shop

**Đề xuất tách riêng, chưa tích hợp. Gate 01 BLOCKED.** Đầu vào điều phối [df048e2](https://github.com/3danhvu-art/co-vua-online/blob/df048e2e2d7340387f98216b09642d3c0c72df36/reports/r32/coordinator/shop-quote-review.md). Chỉ làm trên bản sao thử riêng, không chạy lại lỗi hay truy cập production.

## Định danh

- Gốc Web DB32 chính xác `31dce51c085c834af462dfbcf3b3bcc23169a034` từ gói trước. [Patch Web](shop-pending-web.patch) SHA-256 `ff0ed5424d4e94081b6db8288327c601d7df5b420d136aeb51684b9ea9e58c6a`, tạo tree `8662ad67e54cbf1b47d6d451021e391722724014`. [Kiểm apply](apply-check.txt) dựng lại đúng cây; 10 tệp Web, không có SQL trong patch này.
- Hợp đồng SQL đối chiếu `20261217050000_shop_pending_resolution.sql`, SHA-256 `bc106aa65ef3d20c975562ec029d84b374d0aa10250682a92b482bffe967e570`, Git blob `9eca6b0355a3e04bcad102c2af2093acd9ad37da`. SQL/DB33 và bằng chứng giao dịch do lane riêng cung cấp.
- `resolve_shop_pending(p_request_id,p_expected_owner)` chỉ gọi sau nút **Kết thúc chờ** và lần xác nhận riêng. Dùng ID đã lưu. `get_chest_receipt` và `get_shop_checkout_receipt` không ghi khi tải lại, xem lại hoặc nhận thông báo từ tab khác.

## Quy tắc hiển thị

Chỉ mở lại mua sau biên nhận xác thực đã ghi (hòm có thể chỉ đọc được số tiền từ sổ cũ) hoặc trạng thái `cancelled` của **đúng** mã. Sau xác nhận hủy, nếu giao dịch thực ra đã ghi thì trả lại biên nhận và món thật; không báo “đã hủy” hay hoàn tiền. Không dùng số dư lịch sử để ghi đè ví hiện tại.

Nếu hết giờ, thiếu RPC, mất phản hồi hủy, đọc chưa thấy gì, sai mã hoặc không đọc được mã cũ thì tiếp tục chờ, không xóa ID. Lỗi nghiệp vụ/báo giá cũ chứng minh lần gọi đó không ghi, nhưng không ngăn lần gửi muộn cùng mã; không coi là quyết định cuối. UI có thể hiển thị báo giá mới để đọc. Muốn mua tiếp, người chơi đóng báo giá, đối soát/kết thúc chờ đúng mã cũ, rồi xác nhận giao dịch mới.

Một trong hai lần chờ (hòm hoặc bộ/món) khóa toàn bộ mua mới, nhưng cả hai còn nút đọc/giải quyết riêng. Web Locks và đối chiếu hai mã cũ trong kho trình duyệt chỉ điều phối các tab cùng origin/profile và tài khoản. Một tab nhận biên nhận báo tab kia đi **đọc**; không tin thông báo đó là kết quả. Không có Web Locks hoặc không còn lưu được trạng thái thì không tự giải phóng. Mã của tài khoản cũ không chạy trên tài khoản mới; xác nhận chủ tài khoản ở cả Web và RPC.

## Đối chứng và quay lui

[Ma trận](web-matrix.tsv) · [Log đã lọc](web-verification.txt). Web dùng dữ liệu giả và RPC mô phỏng, mạng chỉ loopback; SQL và Chromium độc lập ghi riêng. Không lấy kết quả Web mô phỏng để khẳng định thứ tự giao dịch, khóa hay auth/PostgREST thật.

DB33 chặn cùng UUID ở các đường được bảo vệ, nhưng client cũ có thể phát sinh ý định khác hoặc gọi mua bộ/món không mang UUID. Không thể suy một ID đã hủy đủ chặn mọi đường cũ hoặc mọi thiết bị. Khi đổi phiên bản, chỉ tiếp tục đọc/đối soát nếu chưa chặn đầy đủ các đường mua cũ. Khi quay lui Web, bảo toàn biên nhận, quyết định hủy, sổ và đường đọc chính chủ; không hạ DB bằng cách bỏ chốt chống gửi muộn. Cần chính sách lưu trữ được duyệt, không đặt TTL xóa trong đề xuất. Không duyệt B2/B3, merge, deploy, W05 hoặc P04.
