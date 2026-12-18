# WeirdChess Gate 01 · QA D · App/CLI

**Gate 01 vẫn BLOCKED.** Kết quả theo [phân công QA D đã ghim](https://github.com/3danhvu-art/co-vua-online/blob/54fef24bcf173fa02bab236599884f5af7e8fbb1/reports/public-progress.md#qa-18-12-2026-d). APP-D1 và APP-D2 dùng hai bản dựng độc lập trên Windows Chrome và DB34 cô lập với GoTrue/PostgREST thật. Không ghép mã giữa hai bản.

| Phần | Kết quả kiểm độc lập | Giới hạn |
| --- | --- | --- |
| [APP-D1 Shop](app-d1/verification.md) | **5 PASS, 1 NOT RUN** theo 6 ca đã định. VI và DE giữ điều khoản đang mở, tiêu điểm và khóa thao tác mua khi kiểm lại cùng phiên. Escape và Để sau trả tiêu điểm. Hết hạn, tạm dừng/mở lại, đổi A→B→A không tái dùng báo giá cũ, không đổi ví hoặc quyền sở hữu. | Đổi giá trong cùng phiên chưa chạy; fixture không hỗ trợ kiểm riêng. Lượt DE đầu **FAIL phép đo** vì lấy nhầm yêu cầu khởi động, vẫn đính kèm nguyên trạng cùng lượt bổ sung. Đây là viewport mô phỏng. |
| [APP-D2 Lịch sử](app-d2/verification.md) | **17 PASS** ở lượt có đủ thao tác: API thật trả 13 trường ván và 2 trường hồ sơ, mỗi hồ sơ chỉ có tên. A/B xem 8 lượt replay trước/sau chặn, với đủ hai màu trên hai ván cũ/mới. C nhận mảng rỗng; khách về đăng nhập, không có truy vấn ván. | Giảm dữ liệu ở truy vấn Web không phải sửa quyền theo cột. Giữ lượt đầu **9 PASS / 8 NOT RUN** và hai lỗi thiết lập fixture. Không kiểm patch tin nhắn WEB-D1, phân tích Stockfish hoặc chốt ván. |

[Ma trận từng lượt](matrix.csv) · [SHA-256](SHA256SUMS)

Không cập nhật điểm, không tự duyệt Gate. Mọi FAIL/NOT RUN lịch sử giữ nguyên, gồm W04-W01 và hai FAIL bộ Web từ QA C; chúng không được giải quyết bởi báo cáo này. Hai nhóm đã dọn tài nguyên QA của mình và kiểm tra PostgreSQL staging đang khỏe. Không cập nhật candidate, nhánh sản phẩm, schema/quyền DB, không tạo DB35, merge, deploy hay đổi Render. W05/W06/PR2/P04 tiếp tục dừng. Không có patch mới từ App.
