# D2 · Quyền dữ liệu trên DB34

**Đúng phạm vi native fixture; không nghiệm thu App/Realtime trong lượt Web này.** [Phân công tại 9c6e43a](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/public-progress.md#qa-18-12-2026-b). Cây SQL thử `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, **34/34 migration, 8/8 patch DB31–34** đúng byte; không áp patch Web vào SQL. Node 22.24.0, PostgreSQL **17.12** (170012) native, namespace chỉ loopback. Chỉ fixture role/claim PostgreSQL; không phải token/GoTrue, PostgREST, Chrome hay cấu hình hosted.

[Ma trận theo quyền](matrix.tsv) · [Kết quả đã lọc](native-results.json) · [Nguồn](source-scope.md) · [Mã thoát](exits.txt).

## Kết quả chính

- **Hồ sơ cộng đồng, không phải hồ sơ riêng.** Khách `anon` bị ACL chặn. Người đăng nhập A, B liên quan và C không liên quan đều đọc được hồ sơ A theo chính sách hiện tại. Native catalog cấp đọc **13 cột**, gồm ID, tên hiển thị, Elo, trang bị và ngày tạo/đổi tên. Không có cột email Auth trong bảng này; không suy ra quyền đọc email ở nguồn khác.
- **Dữ liệu ví, sổ, kho chỉ theo chủ.** B có quan hệ vẫn không được xem số dư, sổ, skin và món đã mua của A. Hồ sơ có thể công khai trang bị nhưng không mở quyền vào kho. **Lịch sử ván khác:** chỉ hai người thuộc ván; cùng vai B đọc được replay vì B là đối thủ, C không có dòng. Ma trận tách thành `ACL_DENY` và `NO_ROW`: không đánh đồng thiếu quyền bảng với RLS lọc dòng.
- **Dữ liệu xã hội theo đúng quan hệ từng chức năng.** A/B cùng cặp xem trạng thái bạn, tin của họ và lời mời của cặp; C không có dòng. Chỉ người chặn thấy bản ghi chặn; người bị chặn không thấy. Chỉ tài khoản nhận sự kiện đọc ping, không phải tài khoản hành động. RPC danh sách lời mời chỉ đưa lời mời vào đang chờ còn hạn cho **người nhận**, hẹp hơn đọc lịch sử bảng của hai bên. RPC tìm tên có 4 cột và lọc cặp chặn hai chiều, không đồng nghĩa bảng hồ sơ chung áp cùng bộ lọc. RPC hòm thư trả số đếm của chính tài khoản gọi.
- **Quyền bảng/cột và RPC là hai lớp riêng.** Native catalog 11 bảng bật RLS, anon/Auth không có INSERT/UPDATE/DELETE/TRUNCATE trực tiếp và không có quyền ghi từng cột trong phạm vi. Kiểm 12 chữ ký RPC và ba helper nội bộ; quyền execute của RPC ghi chỉ được rà catalog, không gọi từ vai client. `service_role` có quyền UPDATE bảng hồ sơ trong fixture; đây không phải quyền cấp cho trình duyệt. Không suy cấu hình grant thực tế của Supabase hosted.

## Điểm cần quyết định, không phải lỗi khai thác đã chứng minh

1. **P2 · Hạn chế cột đọc.** Bảng hồ sơ cho authenticated đọc cả ngày tạo/đổi tên. Với game, native catalog cho người tham gia đọc 26 cột sau lọc dòng; [truy vấn lịch sử](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/history/games.ts#L58-L73) lấy toàn bộ hàng game rồi UI chỉ hiển thị phần cần thiết. Metadata điều phối review thuộc phạm vi grant rộng nhưng không cần thiết để xem replay. Nên thống nhất danh sách cột hồ sơ cộng đồng và hình chiếu cho lịch sử/replay; giữ diễn biến được quyền xem, chỉ giới hạn metadata không phục vụ người chơi. Không đọc/publish giá trị lease, không dựng request khai thác hoặc kết luận lộ trên API đích.
2. **Câu hỏi sản phẩm · Chặn là quy tắc chức năng hay ẩn toàn bộ danh tính?** Search/roster lọc chặn, nhưng hồ sơ cộng đồng và RLS tin cũ đều có phạm vi khác. Bộ đọc tin là theo hai người tham gia, không phụ thuộc kết bạn hiện tại trên mã SQL. Không suy từ việc ẩn trong UI rằng DB xóa tin cũ hoặc ẩn hồ sơ ở mọi nơi. Chốt chính sách trước khi đề xuất đổi quyền.
3. **Chưa chạy:** xác thực thực, API ra payload, replay/room qua Socket.IO, và Realtime. Fixture không có publication `supabase_realtime`; chỉ rà source khai báo phát `social_events` khi publication tồn tại và filter theo tài khoản ở client. **NOT RUN**, kể cả deliver sai client, unsubscribe/reconnect, hoặc thay đổi hàng / sự kiện DELETE. D1/D3 và Gate không tự đổi.

## Nhật ký kiểm

Lượt đầu **3/4, exit 1**: bảng, RLS phân vai và các RPC đọc đều đạt; kiểm ACL cuối chạy tới xác minh tên helper nội bộ và test dùng thiếu tham số thứ tư của chữ ký đã ghim. Lượt bổ sung **1/1 ACL hội tụ, exit 0**, chỉ sửa chữ ký trong runner và chạy đúng ca catalog; không chạy lại ba ca đã đạt hoặc thay sản phẩm. Giữ cả [TAP đầu](d2-first.tap) và [TAP bổ sung](d2-acl-targeted.tap). Kết quả WEB-01 trước đó kiểm các bảng kinh tế/quyền khác trên DB34, giữ riêng, không cộng số lượng vào D2.

## Tái lập

Dựng đúng cây DB34 theo [WEB-01 đã công bố](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/r32/web/20261218T015347Z-overnight-web/web-01/checkpoint.md) rồi dùng manifest đi kèm. Đặt đường dẫn tuyệt đối vào `DB34_QA_DIR`; prefix riêng có `embedded-postgres@17.12.0-beta.19` và `@embedded-postgres/linux-x64@17.12.0-beta.19` vào `EVENT_TEST_POSTGRES_DEPS`. Trên Linux: `unshare --user --map-root-user --net python3 loopback-only.py node --test verify-d2-read.qa.cjs`. Fixture đã ghim ghi seed do chủ DB thử tạo, không ghi từ client, mọi test app role là đọc. Không đổi SQL/ứng dụng, sản phẩm, GitHub hoặc Gate.
