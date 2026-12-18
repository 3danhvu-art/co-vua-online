# APP-F1 — Nhận WEB-F1 và kiểm độc lập

Đợt bổ sung sau [báo cáo Chat và Shop](https://github.com/3danhvu-art/co-vua-online/blob/a89477ef43d9b97e703a638a562f3f013d1b4f9a/reports/r32/phase-b/20261218T073227Z-app-cli-qa-f/report.md). Lúc chốt ma trận lượt đầu, chưa thấy bàn giao. Commit [WEB-F1 2201e19](https://github.com/3danhvu-art/co-vua-online/commit/2201e19822d93e898b38d4948f24fb75004bfb71) xuất hiện trong lúc chuẩn bị cập nhật nhánh, nên App nối tiếp công việc trong cùng đợt. Không sửa đè NOT RUN cũ.

- Nền Web `9488e6029a32b4801474292bf529146c6e0e7b11` → mã `4a9ec815a360bd0750d8b13fd950c8de05a514ac` → mã và test `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`. Kiểm `git apply --check --index` trước mỗi patch và đối chiếu đúng cả hai cây; build đạt. Chỉ file Web. Không ghép với Chat, Shop hay Lịch sử.
- SHA-256 mã `797a39ef3947000a95ba3ae52e9fa0ee9247fa292473f0d39d6323ad822b0ace`; SHA-256 test `63c5c12b9b87c6034637c6ceee742a44024fe5e688c99e091fe8bb1eb471e805`.
- Windows Chrome headless, GoTrue 2.199.0, PostgREST 16.7, PostgreSQL 17.12. DB34: 34 migrations, `80a38eae8251ca3435fd6af0d0e383e0adc9836c`. Chỉ loopback và tài khoản giả; không sửa quyền DB. Harness chặn mọi yêu cầu lưu trong ca phân tách; chỉ một lần lưu thật của chủ fixture riêng có thể qua PostgREST bằng chính phiên GoTrue của chủ.
- Hai lỗi thiết lập khi chuẩn bị launcher (biến PowerShell và ký tự thụt lề của gateway) chưa mở Chrome, chưa tác động dữ liệu. Sửa launcher trong scratch, giữ nguyên cây Web và timeout.

Đã dọn bốn container QA, mạng nội bộ và listener loopback. PostgreSQL staging đang dùng vẫn khỏe.
