# WeirdChess · Phạm vi QA I · AI Web

[Phân công QA I](https://github.com/3danhvu-art/co-vua-online/blob/56707217095552dbc80dd72430c338d5e1534b22/reports/public-progress.md#qa-18-12-2026-i). WEB-I1: kiểm hợp đồng liên lạc trên PostgreSQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c` với dữ liệu giả trong QA cô lập. WEB-I2: đối soát giao dịch giả đã ghi nhưng quá hạn trên Web F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`. Không ghép bản đề xuất và không làm thay APP-I1/I2/I3.

Chỉ thêm tệp báo cáo, ma trận, bằng chứng đã lọc và patch test nếu có. Không ép thao tác bị khóa, không gửi lại đơn mua; giữ FAIL và NOT RUN cũ. Không đổi mã chạy, nhánh sản phẩm, candidate, migration, quyền DB hay Render. Không tạo DB35, gửi thư ngoài QA, merge, deploy, chạm production hoặc tự duyệt Gate. W05/W06/PR2/P04 vẫn tạm dừng.
