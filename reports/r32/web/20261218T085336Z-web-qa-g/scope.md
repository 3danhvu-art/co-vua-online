# WeirdChess · Phạm vi QA G · AI Web

[Phân công QA G](https://github.com/3danhvu-art/co-vua-online/blob/f228489893d4347bb18f5c1e326cbb208cf3cde1/reports/public-progress.md#qa-18-12-2026-g). WEB-G1/WEB-G2 chỉ làm trên bản sao độc lập, từ nền Web `9488e6029a32b4801474292bf529146c6e0e7b11`, áp bốn patch F đúng thứ tự rồi kiểm cây `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`. Đề xuất mới của Web chỉ đổi test; App kiểm độc lập trên cây F1a nguyên trạng, không áp đề xuất này.

Không chạy lại Chat, không tự nhập/xóa/gán lại dữ liệu cũ, không sửa mã chạy, SQL, migration hay quyền. Không đổi candidate/nhánh sản phẩm/Render, không tạo DB35, merge, deploy hoặc chạm production. W05/W06/PR2/P04 tạm dừng. Không thay điểm, không tự duyệt Gate. Các FAIL/NOT RUN trước đây giữ nguyên trên nhánh báo cáo.
