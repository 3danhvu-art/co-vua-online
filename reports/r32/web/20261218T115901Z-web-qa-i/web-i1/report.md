# QA I · WEB-I1 · Liên lạc mới sau chặn

**12/12 ca hợp đồng SQL, exit 0.** Sáu ca hai chiều sau chặn đều nhận lỗi nghiệp vụ; hai đối chứng chưa là bạn trả lý do khác; bốn thao tác hợp lệ trên cặp riêng thành công. Chạy Linux loopback, PostgreSQL **17.12**, cây DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, đủ 34 migration khớp checksum. **Gate 01 vẫn BLOCKED; chưa tự cộng D2.**

## Kết quả

- **Cả hai chiều sau chặn:** kết bạn, nhắn tin và mời đấu mới đều bị PostgreSQL từ chối với `P0001 / unavailable`. Sau từng ca, **0** quan hệ mới, **0** tin mới, **0** lời mời mới và **0** hàng sự kiện thông báo; trạng thái các hàng cũ không đổi. Đây là lỗi do dịch vụ trả về, không phải lệnh không đến hoặc chỉ do nút Web bị ẩn.
- **Phân biệt với thiếu quan hệ:** cặp riêng không chặn và chưa là bạn, dùng hợp đồng bình thường, nhận `P0001 / not_friends` khi nhắn tin hoặc mời đấu. Cùng cặp đó sau đó kết bạn đúng quy trình; gửi yêu cầu, chấp nhận, nhắn tin và mời đấu đều thành công, có số hàng/sự kiện dự kiến. Vì vậy không dùng đầu vào sai, phiên thiếu quyền hoặc trạng thái chưa là bạn để giải thích sáu từ chối. Không chỉnh fixture để tái tạo tình trạng “vẫn là bạn nhưng đã chặn”.
- **Dữ liệu trước chặn:** thao tác chặn theo thiết kế kết thúc lời mời cũ đang chờ và bỏ quan hệ; tác động này được chụp **trước** các ca từ chối. Hai phía sau đó mỗi bên vẫn đọc được **2 tin cũ**. Kiểm tra tổng hợp xác nhận nội dung, thứ tự và trạng thái chưa đọc không đổi; không lưu giá trị nội dung hoặc định danh.
- **Mã thực tế:** kiểm metadata của ba hàm công khai đang có hiệu lực cho thấy kiểm tra chặn chạy trước thao tác kết bạn hoặc trước kiểm tra bạn bè, khớp [kết bạn](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216090000_friends_chat_inbox.sql#L222-L245), [tin nhắn và lời mời](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216090000_friends_chat_inbox.sql#L435-L531). Lý do `unavailable` trong test xác nhận đúng nhánh trên fixture đã kiểm; không suy ra mọi trường hợp khác đều có cùng lý do.

## Phạm vi bằng chứng

Mỗi tài khoản giả có một login PostgreSQL không nâng quyền, gắn đúng một chủ trong môi trường thử. Xác nhận dùng vai trò ứng dụng qua quyền đã có; không đổi vai, giả mạo phiên ký, vượt qua Web, hoặc thử đường khác khi có lỗi. Bản dựng riêng có kết nối quan sát **chỉ đọc** để đối chiếu số lượng của cặp giả. Chỉ công bố số đếm/nhãn vai trò, không công bố chương trình test, danh tính, payload hoặc phiên. Không lấy kết quả này làm bằng chứng JWT, GoTrue, PostgREST, gateway, Socket.IO, Chrome hay giao thông Realtime; số thông báo ở đây là **hàng sự kiện đã lưu**, không phải số sự kiện mạng. APP-I1 kiểm qua dịch vụ thật riêng.

[Ma trận từng ca](matrix.tsv) · [Kết quả tổng hợp](native-results.json) · [Môi trường và mã thoát](verification.txt). Giữ các FAIL/NOT RUN lịch sử và không sửa SQL/quyền, ứng dụng chạy, nhánh sản phẩm, Render hoặc production. Không DB35, merge, deploy, tự duyệt Gate hay W05/W06/PR2/P04.
