# WEB-E1 · Bản nháp chat và tìm kiếm khi đọc tin cũ

**Tái hiện trên cây QA D, bản đề xuất riêng đạt 5/5 ca Chromium. Gate 01 vẫn BLOCKED.** Làm theo [QA E tại 752229e](https://github.com/3danhvu-art/co-vua-online/blob/752229e200abb0f86fe38316bae14eeb75e5ed07/reports/public-progress.md#qa-18-12-2026-e). Đối chứng nền 9488e6029a32b4801474292bf529146c6e0e7b11, cây kho tin QA D 16aca43de6ac58bdf75bf0ea5d27d7c4200df70f. Không thay hai cây này. [Kế hoạch chốt trước](plan.tsv), [dữ liệu nguồn và build](provenance.txt).

| Hành vi | Nền 9488e60 | QA D 16aca43 | Đề xuất |
| --- | --- | --- | --- |
| Gõ bản nháp, làm mới danh sách, xác nhận vẫn là bạn | Cùng ô, focus và con trỏ 7. Nút Gửi còn hiện lúc chờ; không kích hoạt lúc đó. | **FAIL.** Ô bị tháo lúc chờ, nội dung hiện lại trên node mới, mất focus và con trỏ 7→19. | Cùng ô, con trỏ 7 và focus cả khi chờ lẫn sau khi trả lời; Gửi khóa lúc chờ. |
| Danh sách mới xác nhận không còn là bạn | Mất ô soạn; không có kho tin. | Mất ô soạn và chuyển sang chỉ đọc. | Giữ quyền hạn như QA D; không gửi trong khi chờ hoặc sau khi mất quan hệ. |
| Chuyển sang Tin nhắn cũ khi tìm kiếm chờ debounce | Không có kho tin | **FAIL.** Một yêu cầu phát sinh sau khi ẩn. | Không phát sinh yêu cầu. |
| Có một tìm kiếm đã gửi, chuyển kho và gặp lần làm mới định kỳ | Không có kho tin | **FAIL.** Một yêu cầu mới chạy khi đã ẩn. | Một yêu cầu đã gửi lúc hiện có thể trả về, không thêm yêu cầu khi ẩn. |
| Màn hình 390×844: người ở trang hội thoại sau, tin cũ và Danh sách | Nút quay về danh sách chat thường hoạt động; không có kho tin. | Tới người ở trang chỉ mục sau, 50→61, thứ tự đúng, không trùng. Quay về danh sách đã tải. | Kết quả giống QA D. |

Một lần gửi rõ ràng qua UI **sau khi trả lời vẫn là bạn** trong ca đối chứng dương của từng cây, chỉ chấp nhận vào mock. Các ca mất quan hệ hoặc đọc kho không gửi, không kết bạn/mời, không đánh dấu đã đọc; không ép kích hoạt nút đã khóa. Không có RPC ghi ngoài lần gửi đối chứng. Đồng bộ học tập do khởi động app được đếm riêng, mock từ chối và không ghi. [Ma trận](matrix.tsv), [vòng đời ô soạn](composer-timeline.tsv) và [đếm RPC](rpc-counters.tsv) không lưu nội dung tin, truy vấn, khóa hoặc phiên.

### Phạm vi đề xuất

[Patch Web](web-e1-revalidation-web.patch) chỉ giữ DOM cho ô đang focus hoặc có bản nháp khi làm mới danh sách. Ô rỗng không được dùng vẫn ẩn lúc chờ như trước. Nút Gửi khóa và trình xử lý gửi, kể cả submit từ bàn phím, vẫn buộc có quan hệ đã xác minh. Khi danh sách xác nhận mất quan hệ, giao diện bỏ ô soạn/nháp cũ. Không dựa vào nội dung bản nháp để cấp quyền. Tìm kiếm dừng bộ đếm khi sang kho, bỏ kết quả trả về muộn; không tuyên bố hủy yêu cầu mạng đã gửi trước khi chuyển tab. Không đổi thuật toán phân trang, quyền đọc ở DB hay SQL.

[Patch test riêng](web-e1-revalidation-tests.patch) thêm năm ca, không xóa assertion. [Kiểm áp](apply-check.txt) khớp cây runtime 88a090c1d836203eb53e77159cb30a995960e7a3 rồi cây có test 6e40a53171517a306feb5145cefc068e3c5f2768. Bản nháp đầu 30/31 vì làm sai yêu cầu cũ về ẩn ô trống khi có tín hiệu thay đổi; giữ FAIL. Bản cuối **32/32** nhóm Social và build đạt; giữ bằng chứng cũ [WEB-D1 Chromium 1/4 và lượt có phân loại](https://github.com/3danhvu-art/co-vua-online/blob/752229e200abb0f86fe38316bae14eeb75e5ed07/reports/r32/web/20261218T061013Z-web-qa-d/web-d1-chromium/matrix.tsv). [Mã thoát và kết quả bộ Web](verification.txt).

### Tái kiểm và giới hạn

Node 22.24.0, Chromium 158.0.8127.0, Playwright 1.65.2 và cùng lockfile. Dùng hai origin loopback web 43961, Auth/RPC giả 43962. Build qua prebuild Stockfish, TypeScript và Vite. [Harness](web-e1-chat.qa.cjs) chạy với QA_VARIANT là base, qa-d hoặc proposal cùng QA_WEB_DIST, QA_PLAYWRIGHT, QA_STATIC, QA_CHROMIUM và QA_OUTPUT qua loopback-only.py bên trong user/net namespace. Browser làm nhanh đồng hồ kiểm để ứng dụng tự kích hoạt đúng callback định kỳ 60 giây, không thay khoảng thời gian trong mã. Kiểm đường sự kiện quan hệ ở component test, không tuyên bố đã nối Realtime thật hoặc kiểm các quyền dịch vụ ngoài scope. Không push, merge, deploy, chạm production hay sửa nhánh sản phẩm.

Bộ Web đầy đủ trên cây đề xuất: **1.135/1.135, 112 tệp, exit 0**, một lượt, không sửa timeout hay chạy lại.
