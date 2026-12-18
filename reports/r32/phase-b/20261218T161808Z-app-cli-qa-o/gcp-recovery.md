# GCP-APP-1 · Diễn tập chuyển, quay lui và phục hồi

**Thiết kế ngoại tuyến, NOT RUN.** Không đổi Render, DNS, production, schema, quyền, VM hay số điểm. [Phương án chuyển](https://github.com/3danhvu-art/co-vua-online/blob/8e8838745edb8c48ffc2317d66de0a0248aee29c/reports/public-progress.md#chuyển-đổi-và-quay-lui) · [Phục hồi gốc](https://github.com/3danhvu-art/co-vua-online/blob/8e8838745edb8c48ffc2317d66de0a0248aee29c/reports/public-progress.md#khả-năng-phục-hồi).

## Hai chiều dùng cùng một quy tắc

1. Ghim phiên bản và số tiến trình cả hai bên, hai web, schema/RPC, ACK, outbox và chính sách reconnect. Xác minh bản quay lại đọc được DB/schema/biên nhận hiện tại và dữ liệu đã commit sau chuyển, không phục hồi đè hoặc hạ schema. Bên đích mặc định không nhận ván kể cả khi restart. Nếu chưa có cách ngừng nhận ván đáng tin cậy tại nguồn, không chuyển.
2. Nguồn khóa tạo ván, ghép, mời và phòng mới, vẫn phục vụ nước đi, đồng hồ, reconnect và retry ghi kết quả đến DB ACK. Theo từng tiến trình và UUID duy nhất kiểm ván đang chơi, chờ ghi/ACK, RPC đang chạy, retry hẹn, hàng chờ và phòng có thể tạo ván đều về 0. Lấy mẫu mỗi 5 giây trong 60 giây và xác minh sát lúc chuyển. Không lấy mất kết nối hay một endpoint `/ready/drain` làm bằng chứng đủ; không cưỡng bức kết thúc ván.
3. Kiểm outbox và đối chiếu việc đã bền vững. Dừng nhận việc chấm mới ở bên cũ, xử lý hoặc bàn giao lease đang giữ; theo dõi riêng một chủ ghép và tối đa một worker nhận việc. Chứng minh bên cũ không thể nhận ván qua URL trực tiếp, tab cũ hoặc khi tự khởi động lại, rồi mới mở bên mới sau duyệt riêng. DNS không phải khóa. Đối chiếu TLS, hai origin, ACK, UUID, replay, Elo/Wpoint/ledger và backlog ngay khi mở QA.
4. Sai luật, sai đồng hồ, hai nguồn mở ghép, mất nhất quán hoặc ACK không đối soát: ngừng nhận ván mới ngay. Với ngưỡng vận hành vượt qua hai cửa sổ 5 phút theo phương án gốc, ngừng mở trận mới và xem xét quay lui. Nếu đích chưa nhận ván, chỉ mở nguồn sau khi chứng minh đích bị khóa; nếu đã nhận ván, drain theo chiều ngược. Nếu đích hỏng, cô lập, đọc DB, ghi phần chưa đối soát và chờ quyết định; không tự coi ván bằng 0, không gán kết quả hay bù thưởng.

| Ca QA độc lập | Bằng chứng và giới hạn |
|---|---|
| Mất mạng, tiến trình sống | Khôi phục đúng ván, phiên, quân và đồng hồ theo hạn server; không suy sang mất tiến trình. |
| Commit nhưng mất ACK | Đọc DB/replay theo UUID rồi retry cùng UUID/nội dung khi an toàn; đúng một bản ghi và bút toán; không giả định đã commit chỉ vì UI báo xong. |
| Đã commit, chưa chấm | Đối chiếu lease/retry, đúng một quyết toán; xác minh Elo, Wpoint, ledger. Không đóng W04 từ ca mô phỏng. |
| Có kết quả RAM, chưa xác nhận DB | Phân biệt commit muộn và chưa commit qua DB; không tự ghi kết quả nếu tiến trình mất. |
| Mất tiến trình đang chơi | Không hứa phục hồi ván RAM từ đĩa/snapshot. Chỉ báo bằng chứng còn lại và yêu cầu quyết định chủ dự án về phần không thể khôi phục. |
| Phục hồi đĩa VM và DB | Hai diễn tập QA độc lập; ghi thời gian khôi phục và khoảng mất dữ liệu quan sát. Không cam kết RTO/RPO khi chưa đo. |

Trước thử, cần giờ dừng UTC và người phụ trách đã xác nhận; xuất bằng chứng lọc trước hạn, có giới hạn VM làm lớp dự phòng. Cảnh báo ngân sách không thay thế dừng cứng. Sau thử đối chiếu danh mục in-scope: VM, đĩa, IP, snapshot, tài nguyên log theo phạm vi, máy phát tải và Supabase QA. Kiểm tài nguyên còn tồn có thể tiếp tục tính phí và ghi chứng cứ dọn riêng; không đụng tài nguyên ngoài lượt. [Giới hạn runtime](https://docs.cloud.google.com/compute/docs/instances/limit-vm-runtime) · [Budgets](https://docs.cloud.google.com/billing/docs/how-to/budgets).
