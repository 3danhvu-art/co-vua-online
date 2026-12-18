# WeirdChess Gate 01 · QA E · App/CLI

**D2 chưa đạt. Gate 01 vẫn BLOCKED.** Đã kiểm trên Windows Chrome và các dịch vụ DB34 thật trong QA cô lập, theo [phân công QA E đã ghim](https://github.com/3danhvu-art/co-vua-online/blob/752229e200abb0f86fe38316bae14eeb75e5ed07/reports/public-progress.md#qa-18-12-2026-e). Hai phần dùng hai cây Web độc lập.

| Phần | Kết quả |
| --- | --- |
| [APP-E1 · Đọc tin cũ](app-e1/verification.md) | **11 PASS / 1 NOT RUN ở lượt chính.** Trên `16aca43`, hai bên vẫn đọc được 61 tin sau chặn, đúng thứ tự, không trùng, không có thao tác ghi xã hội khi xem lại. Đổi tài khoản không hiện hội thoại của tài khoản trước. Đã quan sát Realtime và lần làm mới định kỳ riêng. |
| [APP-E2 · Tách tiến độ học](app-e2/verification.md) | **7 PASS / 1 FAIL / 2 NOT RUN.** Trên nền `9488e60`, tài khoản B trong cùng Chrome thấy cả tiến độ của A, mặc dù API đọc của B chỉ trả đúng dữ liệu B. Hai yêu cầu lưu dữ liệu trộn bị gateway QA chặn trước PostgREST; DB cả hai không đổi. Chưa kiểm việc lưu qua đường ghi thật. Dừng context bị trộn nên không tải lại ca đó hoặc quay về A. |

**Ưu tiên sửa:** tách bộ nhớ học và câu đố theo từng tài khoản, giữ vùng khách riêng và không tự nhập dữ liệu cũ chưa rõ chủ. Không coi kết quả tốt của kho tin nhắn là bằng chứng cho phần tiến độ học.

[Ma trận](matrix.csv) · [SHA-256](SHA256SUMS)

Giữ nguyên mọi FAIL và NOT RUN trước đây, kể cả lỗi mở tin cũ của cây nền ở QA C và W04-W01. Không cộng điểm hay tự duyệt Gate. Không sửa candidate/nhánh sản phẩm, không tạo DB35, không merge, deploy, truy cập production hoặc đổi Render. W05/W06/PR2/P04 vẫn tạm dừng. Không có patch mới từ App.

Đã dọn tài nguyên QA của cả hai nhóm, xác nhận cổng loopback không còn lắng nghe và PostgreSQL staging hiện có vẫn khỏe. Đối chứng gửi tin bạn bè bình thường vẫn NOT RUN sau lượt bổ sung; [chi tiết phạm vi](app-e1/setup-and-scope.txt).
