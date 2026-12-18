# D2 · Hướng thu hẹp quyền DB, chỉ đề xuất

**Không đưa SQL, view, grant/revoke hay migration vào bản vá này.** Phía Web chỉ thu gọn request đã dùng. RLS lịch sử vẫn lọc theo hai người chơi; ACL đọc bằng vai Auth trên DB34 vẫn rộng trong mỗi dòng ván được phép đọc. Giữ nghiệm thu App và Realtime là việc riêng.

## Trình tự để xét sau

1. **Chốt hợp đồng cho lịch sử.** Danh sách 13 cột và hai tên hiển thị trong [field-inventory.tsv](field-inventory.tsv) đủ cho frontend hiện tại. Với API mới, ưu tiên trả bên người xem, tên và Elo tại ván của đối thủ, kết quả, SAN, giờ, đồng hồ, Elo chính người xem và một phân loại ranked/casual/unrated. Mục tiêu là không trả lý do kiểm tra nội bộ thô, UUID đối thủ không cần thiết hay metadata điều phối worker. Giữ null của hàng cũ và tên thay thế khi đối thủ đã xóa. Chủ dự án duyệt hợp đồng/cột trước.
2. **Chọn một đường đọc riêng.** Ưu tiên một phạm vi chỉ cho phiên xác thực và người tham gia ván, không nhận ID người xem làm căn cứ cấp quyền. Với view, kiểm quyền trên bảng nguồn và khả năng giữ RLS theo vai caller; với RPC, đánh giá riêng việc xác thực người gọi, trường trả về và quyền mặc định. Nếu dùng quyền theo cột trực tiếp, kiểm phép nối tên, chính sách membership, màn hình cũ và worker trước khi thu quyền. Không suy grant của Supabase hosted.
3. **Chuyển phiên trước khi thu quyền.** Web cũ yêu cầu toàn bộ cột có thể hỏng khi thay ACL. Đưa đường đọc mới qua sandbox độc lập trước và kiểm khách, hai người tham gia, người ngoài, hai màu, hàng cũ/mới và quyền worker. Không dùng lỗi API để tự mở rộng hoặc dùng wildcard thay thế.
4. **Kiểm độc lập và giữ rollback an toàn.** Trên Auth/PostgREST dùng một lần, xem đúng payload thật, row scope và metadata worker không đi ra ngoài nguồn được phép; kiểm phiên hết hạn, reload tab, đọc cũ sau block và frontend cũ. Không khôi phục quyền rộng chỉ vì rollback frontend. Chưa xác nhận những phần này trong lượt Web, chưa làm migration.

## Quy tắc chặn người chơi đã duyệt ở QA C

- [Nguồn DB xã hội](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216090000_friends_chat_inbox.sql#L341-L366): khi chặn, xử lý quan hệ bạn và lời mời đang chờ. Các quy tắc nhắn/mời mới và tìm tên có chốt quan hệ/chặn. Source giữ hàng tin nhắn cũ cho các bên theo RLS người tham gia và không xóa ván đã chơi. Chưa kiểm cùng cặp qua API hay UI.
- [FriendsPage](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/social/FriendsPage.tsx#L95-L104) tìm ChatPanel theo roster. Xác nhận chặn đóng khung chat và roster loại cặp đó. **Khoảng trống UI:** lưu tin cũ ở DB không bảo đảm người chơi còn đường mở lại tin. Cần đường hội thoại lịch sử chỉ đọc cho người đã tham gia, không gửi tin hay mời mới; kiểm cùng cặp ở lane App. Không sửa Social trong patch này.
- Replay vẫn hiển thị tên và Elo ở thời điểm ván, không cần đọc ví, kho hay thông tin Auth của người kia. APP cùng-cặp, Realtime và cấu hình đích **NOT RUN** trong phần Web này.
