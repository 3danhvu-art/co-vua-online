# QA E · Phạm vi AI Web

Mốc đã ghim và đầu nhánh lúc bắt đầu: `752229e200abb0f86fe38316bae14eeb75e5ed07`, tree `c8c9e81df629a42694a0ce6e6c7988034fe2e113`. [Phân công QA 18-12-2026 E](https://github.com/3danhvu-art/co-vua-online/blob/752229e200abb0f86fe38316bae14eeb75e5ed07/reports/public-progress.md#qa-18-12-2026-e).

- WEB-E1: cùng nền `9488e6029a32b4801474292bf529146c6e0e7b11`, so với cặp patch QA D `16aca43de6ac58bdf75bf0ea5d27d7c4200df70f`. Mọi đề xuất mới chỉ là tệp báo cáo độc lập, không ở bản đang giao App.
- WEB-E2: cây Web nền độc lập; phân biệt logic lưu cục bộ/đồng bộ, kết quả đối chứng Web và hành vi dịch vụ chưa kiểm. Không xóa, chuyển hay sửa dữ liệu học cũ.
- WEB-E3: cây DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, PostgreSQL dùng một lần và fixture giả. SQL không thay cho Chrome.
- Không lấy kết quả Web làm kết quả APP-E1/APP-E2. Không thay các FAIL và NOT RUN đã đăng, không đổi điểm hoặc tự duyệt Gate.
- Chỉ thêm báo cáo và bằng chứng đã lọc vào đúng thư mục mới. Không sửa candidate, nhánh sản phẩm, SQL/migration/quyền, không tạo DB35, merge, deploy, đổi Render hay tiếp xúc production. W05/W06/PR2/P04 tiếp tục tạm dừng.
