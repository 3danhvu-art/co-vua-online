# Gate 01 · Sửa câu thông báo DB34 và hướng dẫn cập nhật Shop

**Gate 01 BLOCKED, B3 còn mở.** Đây là patch đề xuất dạng tệp, không phải tích hợp. Giữ nguyên tám patch DB31–DB34, candidate R3.2 và nhánh sản phẩm. Không tạo DB35, không thay hành vi hay SQL, không chuyển W05/PR2/P04.

[Đầu vào đã ghim](inputs.md) · [Hướng dẫn cập nhật](handoff/legacy-update-handoff.md) · [Bằng chứng](matrix.tsv) · [SHA-256](SHA256SUMS)

## Câu thông báo

Thay đúng một khóa `shopv2.modeUnknown` trong vi, en-US, de, zh-CN, zh-TW. Câu Việt: **“Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.”** Câu Anh: **“Purchase mode could not be verified. New purchases are unavailable for now.”** `en-GB` và đầu vào locale không hợp lệ dùng câu en-US theo cơ chế dự phòng. Không sửa câu “cần cập nhật”, câu “tạm dừng” hay nhãn nút nào.

Câu mới chỉ mô tả mua mới. Kiểm tra/tải lại vẫn chỉ đọc, đóng hộp không gửi lệnh, còn **Kết thúc chờ** do chính chủ xác nhận có thể ghi dấu hủy cho mã đang chờ. Không cấp món hoặc gửi lại lệnh mua.

## Kiểm thử

**Build, TypeScript và kiểm bổ sung đạt:** 8/8 ca kiểm tập trung trên bản đề xuất. Bộ Shop nguyên bản đạt **47/47** trên gốc DB34; trên bản chỉ đổi câu đạt **45/47**, hai assertion còn đòi đúng câu cũ. Đã giữ cả hai FAIL, không sửa hoặc bỏ test. Bản đề xuất chưa sẵn sàng tích hợp riêng nếu CI vẫn khóa hai câu cũ. [Patch và bằng chứng](copy/copy-report.md) · [Đối chiếu clean apply](root-apply-check.txt).

**Chromium thật với RPC giả lập:** 10/10, mã thoát 0. Năm bản dịch và en-GB dự phòng hiển thị câu đúng sau lỗi mạng; thiếu RPC và pause vẫn hiện thông báo riêng. Ở Việt/Anh, đóng hộp không gửi lệnh; xác nhận chỉ gửi đúng một lệnh kết thúc chờ theo mã của chính chủ. Không có lần xin báo giá/ghi mua/cấp vật phẩm; mỗi fixture giữ 60.000 Wpoint. [Kết quả và ảnh đã lọc](browser/copy-browser-report.md).

## Chuyển từ bản cũ

Cùng origin, trình duyệt/hồ sơ và tài khoản, cập nhật rồi tải lại; đừng xóa hoặc tự chèn mã. R3.2 và #112 không có mã mua lưu bền trong trình duyệt để đối soát tự động; UUID hòm #112 sinh khi gọi không đồng nghĩa lưu qua tải lại. Khi thiếu ID, xem ví, lịch sử sổ và kho; không suy ra món hoặc tự mua/hủy. DB31 giữ mã hòm; DB32–33 giữ mã theo loại. Nếu có biên nhận thì đọc đúng giao dịch; nếu chưa xác định, chỉ chọn kết thúc chờ qua xác nhận riêng trên web hỗ trợ. [Bảng chi tiết từng bản](handoff/legacy-version-matrix.tsv).

Lượt Web không kiểm nâng cấp cùng phiên qua Chrome–GoTrue–PostgREST–DB34 thật. Không dùng bằng chứng câu chữ để kết luận B3 hoặc W04. Sau bàn giao, chờ phân công tiếp theo.
