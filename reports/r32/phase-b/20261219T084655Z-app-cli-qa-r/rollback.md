# F1/F1a · Điều kiện phát hành và quay lui (đề xuất, chưa áp dụng)

**BLOCKED.** [Catalog DB34 chỉ đọc](db-contract.json) cho thấy quyền đọc/thêm/cập nhật và RLS theo chủ hàng trong QA. Đây không phải biện pháp tách phiên bản client. Chưa có bằng chứng dịch vụ chặn client cũ. Yêu cầu duy nhất ở Q bị bộ kiểm chặn trước dịch vụ, không có HTTP native hay thay đổi DB; thiếu liên kết yêu cầu với tab, bundle và thời điểm phát. R chỉ quan sát luồng đọc sạch bản cũ/mới và các lưu hợp lệ cùng chủ, không xác định lại nguồn của Q.

## Phạm vi tối thiểu cần xét duyệt riêng
- Dùng đường ghi tiến độ do dịch vụ kiểm soát (RPC/route riêng). Lấy chủ từ phiên đã xác thực và ràng buộc môi trường tại dịch vụ. Đề nghị mã thao tác chống lặp, revision mong đợi và biên nhận theo chủ/môi trường cho kết quả chưa rõ. Không dùng banner tải lại hay phiên bản do client tự báo làm cơ chế duy nhất.
- Giữ quyền đọc và RLS. Xét duyệt riêng thay đổi hạn chế ghi trực tiếp cũ và mở đúng đường ghi mới với quyền tối thiểu, dữ liệu/tuổi lưu biên nhận, quyền vận hành và quy trình triển khai/quay lui. Không đưa khóa đặc quyền ra trình duyệt, không thay Auth hay áp schema hoặc quyền trong QA R.
- Tạm ngừng nhận ghi mới ở ranh giới chuyển bản, đối soát các yêu cầu đã chấp nhận, chưa rõ kết quả và ACK đã nhận. Hủy ở trình duyệt không chứng minh DB chưa commit. Không gửi lại tự động; đọc biên nhận theo chủ trước. Nếu chưa xác định được, giữ chế độ chỉ đọc và chuyển người phụ trách.
- Bản rollback dùng lại lớp lưu theo chủ/môi trường và giữ biện pháp chặn ghi ở dịch vụ. Không mở lại đường ghi cũ, không nhập/gán/xóa kho chưa rõ chủ. UI phải tách chỉ còn trong RAM, đã lưu trên thiết bị nhưng còn chờ, đang gửi, chưa biết kết quả và đã được dịch vụ xác nhận. Cảnh báo RAM không làm dữ liệu còn sau reload.

## Nghiệm thu sau khi có duyệt riêng
1. DB dùng một lần: thao tác lưu bình thường của client cũ vào chính tài khoản phải nhận phản hồi từ chối rõ ràng từ dịch vụ và DB không đổi; việc đọc bình thường vẫn dùng được. Client tương thích được xác nhận ghi đúng một lần vào đúng chủ. Tách HTTP native khỏi bộ đo chặn/giữ yêu cầu.
2. Kiểm ranh giới tạm dừng, hàng chờ, ACK muộn/chưa rõ, đối soát biên nhận, gián đoạn và kết nối lại; ghi thời gian gửi/chấp nhận/commit/ACK và hàng trước/sau theo chủ giả. Không áp cùng kết quả sang tài khoản/môi trường khác, không gửi lại mù.
3. Quay lui an toàn rồi khôi phục, reload và đổi tài khoản bằng dữ liệu giả; xác nhận phần đang chờ còn đúng chủ/môi trường, có thông báo khi lưu thiết bị thất bại và cổng dịch vụ không mở lại. Chỉ khi đủ bằng chứng mới trình F riêng.
