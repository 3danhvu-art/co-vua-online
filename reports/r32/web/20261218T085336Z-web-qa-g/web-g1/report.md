# QA G · WEB-G1 · Cấp fixture tiến độ đúng chủ cho Sảnh và Sự kiện

**Kết quả tập trung: 15/15, exit 0.** Giữ nguyên hai FAIL của [full WEB-F1a đã công bố](https://github.com/3danhvu-art/co-vua-online/blob/f228489893d4347bb18f5c1e326cbb208cf3cde1/reports/r32/web/20261218T073229Z-web-qa-f/final/f2-auth-final/full-web-summary.tsv). Full suite khi đó đạt 1.126/1.128; hai test kỳ vọng hiển thị fixture legacy chưa rõ chủ. Kết quả này là đề xuất test mới trên bản phòng vệ, không sửa hành vi runtime và không thay kết quả cũ. **Gate 01 BLOCKED. Không cộng điểm.**

## Thay đổi test

- Giữ thao tác bấm ảnh thứ ba ở Sảnh và toàn bộ ba kỳ vọng: **3 câu đố, chuỗi 7, 2 bài**. Giữ thao tác đi từ Sảnh qua popup tới trang Sự kiện và toàn bộ ba kỳ vọng: **3/10, 4/5, 2/5**. Chỉ chuyển fixture cho hai test đó sang kho đúng chủ qua provider và adapter của ứng dụng, không chép định dạng khóa scope vào test.
- Thêm 6 ca cho hai màn hình với fixture giả có tiến độ riêng cho tài khoản ban đầu, khách, tài khoản đối chứng và kho legacy. Phiên chưa rõ không hiện tiến độ; khách và tài khoản đối chứng chỉ hiện số của mình. Với cả 6 ca, toàn bộ giá trị kho học (gồm kho legacy và các kho theo chủ) bằng nhau trước và sau khi xem; không gọi bảng tiến độ. Việc đánh dấu thông báo đã đọc ngoài kho học không bị thay.
- Fixture dùng SDK ngoại tuyến giả, React DOM/jsdom và router thật của hai màn hình. Không đổi mã chạy, không tạo API mới, không mở DB hoặc quyền. Không thực hiện luồng dữ liệu chéo dễ tổn thương và không kiểm trên production.

## Đối chiếu

Cây gốc F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4` được dựng lại bằng 4 patch có SHA-256, đối chiếu từng cây trung gian từ `9488e6029a32b4801474292bf529146c6e0e7b11`. Cây G1 chỉ thay test: `2d1e5a15b63229421242e3bd6b7c9a7b44bffed8`. [Chuỗi đầu vào](input-chain.tsv), [vết áp độc lập](apply-check.txt), [ma trận](matrix.tsv), [kết quả](verification.txt).

Áp patch G1 sau đầy đủ 4 patch trên đúng cây, không áp cho nhánh sản phẩm hoặc bản App. Phản hồi trễ giữa các phiên, build và full suite do G2 kiểm riêng trên cây test chung; không lấy kết quả này thay cho xác minh Chrome, Auth, PostgREST hoặc DB34 thật. Không push, merge, deploy, migration, DB35, W05, W06, PR2 hoặc P04.
