# QA F · WEB-F1a · Không đặt lại biểu mẫu khi Auth xác nhận khách

**Bản vá bổ sung độc lập từ cây WEB-F1 đã giao `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`.** Giữ nguyên báo cáo, test và patch đợt sớm. Kết quả tập trung của WEB-F1a: **88/88**, build đạt. **Gate 01 BLOCKED; không cộng điểm.**

## Lỗi quan sát và nguyên nhân

Ở full suite độc lập đợt sớm, ca Auth "ignores concurrent duplicate auth submits while a request is in flight" không tìm thấy ô **Tên hiển thị** sau khi chọn đăng ký. Đối chứng Auth duy nhất trên đúng cây đợt sớm tái xác nhận lỗi UI này, mã thoát 1. Lỗi xuất hiện **trước khi gửi biểu mẫu**; không có bằng chứng API nhận hai lần gửi. Đây là kiểm UI/Auth vô hại bằng dịch vụ giả, không chạy lại việc nhập nhằng dữ liệu học.

Đợt sớm gắn khóa biến đổi theo thế hệ Auth lên một thành phần bọc cả trang. Khi phiên chưa biết được xác nhận là khách, khung Login bị thay, mất chế độ đăng ký và tiến độ nhập. App phải giữ khung biểu mẫu, nhưng vẫn thay scope học ngay ở lần render mới.

## Sửa và kiểm

- Context thay giá trị scope trong render, không đổi nhận dạng toàn bộ Routes. Vẫn nhận diện theo client/môi trường/chủ/thế hệ, bỏ scope cũ và hủy trước khi chạy hiệu ứng mới. Chỉ khóa theo thế hệ hai màn có tương tác và bộ hẹn giờ học/câu đố. Trạng thái báo đang lưu cũng gắn với scope, không nháy trạng thái của chủ đã rời.
- Ca mới làm Auth bình thường với callback xác nhận khách có chủ ý đến lúc request đăng ký đang chờ: giữ cùng form, chế độ đăng ký, trường nhập và tiêu điểm; nút gửi vẫn khóa; chỉ một lời gọi; hiện xác nhận khi trả về. Ca gốc không bị chỉnh và đạt trên cây mới.
- Tám ca phân tách của WEB-F1 vẫn nguyên, gồm A/khách/B, reload offline, phản hồi trễ và hai phạm vi. Hai fixture Web gốc Events/Lobby ở full suite đợt sớm kỳ vọng đọc kho không rõ chủ; không phục hồi hành vi đó, không đổi test. Chưa dùng lượt tập trung để kết luận full suite.
- Vẫn giữ nguyên khóa legacy chưa rõ chủ, không import, chuyển, xóa hoặc ghi lại dữ liệu cũ. Không đổi quyền, database/migration, API backend hay candidate. Không thử production hoặc sử dụng tài khoản thật.

## Áp và giao tiếp nghiệm thu

Áp bản Web rồi test mới từ cây đợt sớm nêu trên. [Vết áp, cây cuối và SHA-256](apply-check.txt); [kết quả và cả hai lỗi fixture nháp của test mới](verification.txt). Đây không phải patch thay thế trực tiếp trên `9488e60`; phải giữ và đối chiếu hai patch đợt sớm trước. Dùng Scope kiểm nghiệm độc lập cho Chrome/full suite; Auth ở đây dùng SDK giả. Thu hồi đề xuất bằng bỏ riêng WEB-F1a trên bản sao; không chọn quay về ứng dụng trộn dữ liệu như kế hoạch production.
