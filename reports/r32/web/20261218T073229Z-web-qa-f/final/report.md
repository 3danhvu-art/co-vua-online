# WeirdChess · QA F · AI Web

**WEB-F1 và WEB-F2 đã bàn giao để App kiểm độc lập. D2 chưa đạt, Gate 01 BLOCKED, 70/100 không đổi.** [Phạm vi](scope.md) · [SHA256SUMS](SHA256SUMS).

## WEB-F1 · Tách tiến độ theo tài khoản

[Bàn giao sớm, hai patch và checksum](https://github.com/3danhvu-art/co-vua-online/blob/2201e19822d93e898b38d4948f24fb75004bfb71/reports/r32/web/20261218T073229Z-web-qa-f/early/report.md) trên nền `9488e6029a32b4801474292bf529146c6e0e7b11`. Mã thuần `4a9ec815a360bd0750d8b13fd950c8de05a514ac`, mã + test `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`. Build đạt và 29/29 test tập trung.

Kho được tách theo môi trường và tài khoản; khách có kho riêng, phiên chưa rõ không hiển thị dữ liệu của chủ trước. Cả các màn hình học/câu đố và tóm tắt sảnh/Học/Sự kiện đều đọc theo phạm vi. Đăng nhập chỉ đọc tiến độ của đúng chủ, không tự lưu đám mây. Giữ nguyên dữ liệu cũ chưa rõ chủ; không tự nhập, xóa, chuyển hoặc sửa hàng DB. Lịch lưu cũ bị vô hiệu hóa khi đổi phiên, kết quả trả trễ không được áp; không tuyên bố thu hồi request đã đến máy chủ.

[Lượt kiểm độc lập của cây đã bàn giao sớm](f2-early/checkpoint.md): Chromium với dịch vụ giả lập 3/4; ca còn lại vướng màn hướng dẫn khi mở giao diện và đạt khi kiểm riêng sau khi đóng hướng dẫn bình thường. Giữ nguyên lượt đầu và lượt bổ sung tách biệt. Đã quan sát đổi tài khoản, tải lại, hai tab, cache đúng chủ khi API tiến độ mất kết nối, và một lần lưu hợp lệ đúng chủ. Request cũ bị hủy; không coi đó là quan sát gói HTTP cũ trả đủ dữ liệu. Đối chứng bỏ phản hồi trễ đã kiểm riêng qua Web DOM. Bộ Web đầy đủ **1.124/1.127, exit 1**: form đăng ký mất trường trước khi gửi, cộng hai test cũ Sảnh/Sự kiện mong đọc dữ liệu chưa rõ chủ.

## WEB-F1a · Sửa hồi quy form đăng ký, không nới phân tách

[Hai patch bổ sung](f1a-auth-shell/report.md) áp sau **cả hai patch sớm** trên cây `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`, mã `443e17b410d0d22b09763f71a4798e402f466b44`, mã + test `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`. Kiểm áp lại trên chỉ mục sạch. Bản này giữ form đang thao tác khi phiên khách khởi tạo nhưng thay kho tiến độ đúng thời điểm; không đọc lại dữ liệu chưa rõ chủ. Build và **88/88** test tập trung đạt, gồm toàn bộ **58/58** ca App gốc. Chromium riêng **2/2** qua Auth/REST giả lập: form đăng ký chỉ gửi một yêu cầu và lượt chuyển tài khoản/tải lại vẫn tách.

[Bộ Web độc lập trên cây cuối](f2-auth-final/checkpoint.md) **1.126/1.128, exit 1**: hai test gốc ở Sảnh và Sự kiện vẫn kỳ vọng dữ liệu kho cũ chưa rõ chủ được hiển thị. Không phục hồi việc đọc kho cũ, không sửa hoặc nới kỳ vọng hai test này. [Bằng chứng cây nháp riêng](f2-auth-final/draft-summary.tsv) giữ lỗi bộ chọn của ca mới và một FAIL Shop B3 tạm dừng; Shop gốc trên cây cuối 47/47, chưa xác định nguyên nhân lỗi Shop của nháp.

## Handoff còn mở

[App QA F độc lập](https://github.com/3danhvu-art/co-vua-online/blob/a89477ef43d9b97e703a638a562f3f013d1b4f9a/reports/r32/phase-b/20261218T073227Z-app-cli-qa-f/report.md) ghi **APP-F1 NOT RUN** vì chưa thấy package ở các mốc kiểm. Giữ nguyên kết quả đó. Khi được giao tiếp, ưu tiên cây `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, đối chiếu checksum cả hai đợt rồi kiểm Chrome/GoTrue/PostgREST/DB34 thật; không cần lặp cây nền đã biết lỗi. Không có bằng chứng QA F Web xác nhận ghi/lưu trên DB thật; không dùng mock để duyệt D2.

APP-F2 báo 9/9 lượt bổ sung trên dịch vụ thật, APP-F3 báo 8 PASS / 1 NOT RUN (DOM ngay sau giao dịch chưa kiểm). Đây là các cây độc lập, không xác minh patch tách tiến độ. Giữ mọi FAIL/NOT RUN lịch sử; chỉ thêm báo cáo vào nhánh báo cáo. Không đổi nhánh sản phẩm, candidate, schema/quyền, môi trường production hoặc trạng thái Gate.
