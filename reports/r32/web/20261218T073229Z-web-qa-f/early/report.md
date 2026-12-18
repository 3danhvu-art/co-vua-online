# QA F · WEB-F1 và bằng chứng WEB-F2 đợt sớm

**Đề xuất Web độc lập:** build đạt, 29/29 test tập trung trên cây `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`. Đợt sớm để App kiểm. Không thay ứng dụng đang chạy. Chưa có bằng chứng Chromium/GoTrue/PostgREST/DB34 thật cho patch này. **Gate 01 BLOCKED, không cộng điểm.**

## Cách khắc phục

- Tạo kho mới cho **môi trường backend + UID**. Kho khách có nhánh riêng; lúc chưa biết phiên đọc mặc định rỗng và không ghi. Không lấy JWT, quyền hay API key làm tên kho. Backend không nhận diện chắc chắn dùng bộ nhớ chỉ trong phiên, không dùng kho backend khác. Cùng UID ở hai môi trường không dùng chung tiến độ.
- Bài học, câu đố, rating/chuỗi/thời điểm và phần tóm tắt ở Học, sảnh, chỉ mục sự kiện và popup/detail cùng đọc scope hiện tại ngay khi render. Không dùng dữ liệu chủ trước làm nội dung chờ. Tab chỉ nhận thông báo khóa thuộc đúng kho; việc một chủ chỉnh ở hai tab song song không được hứa hợp nhất nguyên tử.
- Giữ nguyên byte của ba khóa cũ không rõ chủ; không tự nhập, xóa, sửa hoặc gán chủ. Đăng nhập chỉ **đọc và hydrat hóa của chính chủ**, không tự upsert. Test hợp nhất guest gốc vẫn nguyên; nó là lời gọi generic có store được truyền rõ, không phải hành vi App lúc login. Không chuyển dữ liệu guest sang tài khoản, kể cả guest mới.
- Tác vụ trì hoãn và kết quả gắn với client, chủ và thế hệ Auth. Account change báo vô hiệu tác vụ cũ trước khi render mới; timer cũ hủy khi unmount, còn kết quả cũ không được áp. Truy vấn tiến độ dùng owner filter và bearer phiên hiện tại cố định cho request; vẫn dựa RLS cho quyền ở DB. Tín hiệu hủy là best-effort; không tuyên bố đảo RPC đã tới máy chủ. Tải riêng các cột tiến độ cần.
- Sau một thao tác học hợp lệ, lưu bản cục bộ của chủ đó. Ghi cloud đi qua kiểm phiên và đọc cloud của **cùng chủ** trước, tránh ghi đè tiến độ chưa tải sau offline. Nếu đọc thất bại giữ cục bộ; không tự xuất kho lúc lần đăng nhập sau. Một thao tác học hợp lệ tiếp theo có thể lưu tiến độ cục bộ của cùng chủ. Hỗ trợ re-sync nền hoặc khôi phục dữ liệu đã trộn trong DB không thuộc patch này.

## Áp bản độc lập

Nền Git tree `9488e6029a32b4801474292bf529146c6e0e7b11`, mã `4a9ec815a360bd0750d8b13fd950c8de05a514ac`, mã + test `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`. Xem [apply-check.txt](apply-check.txt), [ma trận](matrix.tsv) và [kết quả](verification.txt). Không ghép patch tin nhắn, Shop hoặc lịch sử.

- Dùng bản sao đúng nền, đối chiếu hai checksum; áp tệp Web trước, test sau. Hai bước đã được diễn lại trên chỉ mục sạch, khớp cây. Không sửa test gốc, lockfile, SQL/migration, quyền hoặc backend.
- Node 22.24.0; chạy build và focused theo verification. Đối chứng Web DOM chạy renderer App thật với SDK giả, bộ nhớ giả hoặc jsdom origin; không thay thế trình duyệt hay DB thật. Đối chứng hai tab mô phỏng hai view và một tín hiệu StorageEvent, không tuyên bố hai tab Chromium.
- APP-F1: dùng môi trường QA và gateway được phê duyệt, phiên A/B thật QA của đúng DB34, cùng hồ sơ và hồ sơ sạch. Đối chiếu ngay lúc render, các lượt đọc và ghi theo chủ, offline/reload, hai tab, tác vụ trễ. Không nhập/export nội dung và không bỏ hàng rào bảo vệ QA. Nếu thấy trộn, dừng. Không cần dựng lại trên baseline lỗi. Không hợp nhất/triển khai bản này.

Hai test Web gốc ở khu vực Events/Lobby có fixture cũ seed trực tiếp kho không rõ chủ và chờ UI hiển thị; đó không còn là hợp đồng an toàn. Chúng chưa được chạy trong đợt tập trung và không bị sửa. Full suite là bằng chứng riêng, giữ mọi FAIL. Dữ liệu cùng chủ đã ghi trên cloud nếu đã trộn không thể tự tách theo timestamp/union; không tự xử lý hàng cũ. Rollback chỉ bỏ đề xuất Web trên bản sao, không dùng checkout lại phiên bản trộn dữ liệu như kế hoạch production.
