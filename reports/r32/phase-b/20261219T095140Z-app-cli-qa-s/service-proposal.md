# QA S · Đề xuất dịch vụ lưu tiến độ v2 (chưa áp dụng)

**Quyết định cần duyệt:** cho phép thiết kế rồi chứng minh trên một DB dùng một lần; chưa duyệt thay schema, quyền, đường ghi hay triển khai. F1/F1a và RP vẫn BLOCKED. Phạm vi là tiến độ Khóa học/Câu đố của tài khoản đã đăng nhập. Không thay GoTrue, phiên đăng nhập, game, ví, lịch sử, Shop, schema/quyền khi chạy QA S. Môi trường/dự án là ranh giới dịch vụ, không phải tham số do tab quyết định.

## Hợp đồng tối thiểu

| Phần | Đề xuất |
| --- | --- |
| Điểm vào | Một RPC/route riêng chỉ cho ghi tiến độ v2. Dịch vụ lấy chủ từ danh tính đã xác thực, lấy dự án/môi trường từ cấu hình, kiểm loại thao tác và kích thước. Giữ đọc theo RLS. Tuyệt đối không đưa khóa đặc quyền vào web. |
| Chặn ghi cũ | Sau khi duyệt, bỏ quyền sửa trực tiếp của vai ứng dụng lên tiến độ cũ (thêm/cập nhật và mọi đường ghi tương đương trong phạm vi đã rà). Tách quyền ghi nội bộ của RPC khỏi quyền của trình duyệt; kiểm quyền tối thiểu, vai thực thi, chính sách sở hữu và thu hồi quyền mặc định trước cutover. Không dựa vào banner, header tự khai phiên bản hay RLS một mình. Giao diện cũ vẫn đọc được nhưng lưu phải nhận phản hồi từ chối rõ ràng của dịch vụ, không có thay đổi DB. |
| Không ghi đè | Mỗi chủ có revision do dịch vụ cấp, tăng trong một transaction. Thao tác mang `expected_revision`; nếu lệch, trả xung đột và không ghi. Hai tab cùng revision chỉ một ghi thành công. Trạng thái hiện tại, kiểm giới hạn và xác nhận phù hợp với cùng snapshot trong transaction. Không lấy thời gian client hoặc thứ tự ACK làm thứ tự ghi. |
| Nhận diện thao tác | Một `operation_id` bền trong hàng chờ cục bộ, duy nhất theo chủ/môi trường. Lưu biên nhận gồm revision, kết quả và dấu vết nội dung đã chấp nhận, cùng transaction với tiến độ. Cùng mã đúng nội dung trả cùng kết quả, không ghi lại; cùng mã khác nội dung bị từ chối. Chỉ báo đồng bộ toàn bộ nếu revision/nội dung đã xác nhận khớp với snapshot hiện tại của đúng chủ/môi trường và không còn thay đổi cục bộ chưa xác nhận. Biên nhận lịch sử chỉ chứng minh thao tác đó từng được chấp nhận, không chứng minh bản hiện tại đã đồng bộ. |
| Kết quả không rõ | Sau timeout/reload, đọc biên nhận của chính chủ trước; lưu hoặc hiển thị "Chưa rõ kết quả" nếu không đủ thông tin. Không tự gửi lại POST hay tạo mã mới cho thao tác chưa đối soát. Khi xung đột, tải revision mới và bảo toàn phần chờ; chỉ gửi lại một thay đổi đã được xác định rõ sau khi xử lý xung đột. |
| Giới hạn | Giữ 1.000 ID cho từng danh sách. Chuẩn hóa và loại trùng trước kiểm, xác nhận trọn vẹn hoặc từ chối toàn bộ khi quá mức sau hợp nhất. Không cắt im lặng, không xóa ID cũ để làm chỗ, không tăng giới hạn trong đề xuất này. Ghi rõ dữ liệu nào còn trên máy; không gắn nhãn “Đã đồng bộ” cho 1.001 nếu chỉ xác nhận được 1.000. |

## Triển khai và quay lui cần phê duyệt riêng

1. Lập danh mục mọi đường ghi tiến độ hiện hành, vai, RPC, trigger, gateway, bản web đang phục vụ và số yêu cầu đang chờ. Chốt cách lưu revision/biên nhận, thời gian giữ tối thiểu bao trùm cửa sổ phục hồi/đối soát đã cam kết (quá hạn phải giữ trạng thái chưa rõ, không tự gửi lại), thu hồi quyền và phương án xử lý biên nhận quá hạn. Các thay đổi DB/RPC hoặc backend, quyền, bản web và kế hoạch rollout cần duyệt riêng; không áp migration trong QA S.
2. Bảo toàn snapshot và chuẩn bị bản web mới đã được QA, không mở ghi đồng thời qua hai giao thức. Tạm dừng tiếp nhận ghi mới có kiểm soát, đợi giao dịch đang chạy kết thúc và đối soát các kết quả chưa rõ. Xác nhận điểm chốt revision/hàng chờ; nếu không chứng minh đã an toàn thì giữ chỉ đọc. Abort phía tab không thay cho xác nhận trạng thái DB.
3. Chỉ bật đường mới khi đường cũ thật sự không còn ghi và kiểm readback/biên nhận dương tính. Nếu cần lui, giữ cửa cũ đóng; về bản web đã kiểm vẫn hiểu store v2 theo đúng chủ/môi trường hoặc tạm chỉ đọc, không quay lại bản ghi thẳng. Không xóa, tự nhập hay gán lại dữ liệu cũ chưa biết chủ. Không rollback DB bằng ghi đè snapshot vì có thể xóa các giao dịch đã được nhận.
4. UI tách chưa kiểm chứng, chỉ trong RAM, đã lưu trên thiết bị còn chờ, đang gửi, chưa rõ kết quả, máy chủ đã xác nhận đúng phiên bản hoặc xung đột. Phản hồi chỉ cập nhật phạm vi chủ/môi trường hiện hành; biên nhận vẫn có thể được đối soát đúng chủ sau lần đăng nhập tiếp theo.

## Ma trận nghiệm thu trước khi xét sản phẩm

- Bản cũ/đường cũ: lần lưu bình thường cho chính chủ nhận từ chối native, row/revision không đổi; đọc vẫn được. Bản mới: một ghi hợp lệ, một revision mới, một biên nhận; kiểm cả quyền của trình duyệt và vai RPC độc lập. Không dùng kết quả bị bộ đo chặn làm native PASS.
- Hai lần lưu cùng chủ và hai tab: tách chưa gửi, đã gửi chưa ghi/commit, đã commit chưa giao ACK; kiểm thứ tự chấp nhận, DB cuối, revision, số hàng/biên nhận và trạng thái UI. Không báo `saved` cho snapshot mới hơn nội dung biên nhận. Sau reload, đọc từ nguồn độc lập.
- ACK mất/đến muộn: đọc biên nhận trước quyết định; cùng mã cho cùng dữ liệu không tăng revision lần hai, trường hợp chưa có bằng chứng không tự gửi lại. Dừng dịch vụ có kiểm soát chỉ ở DB dùng một lần để đối chiếu phục hồi nếu được duyệt.
- Giới hạn 999/1.000/1.001, ID trùng, 1.000 trên máy chủ + một trên máy: không xóa ID cũ, không nhận một phần thành “đã đồng bộ”; giữ phần chờ hoặc từ chối rõ. Kiểm không có dữ liệu thật và không thay giới hạn gốc trong lượt này.
- Offline → reload → đăng nhập lại đúng chủ, nhiều tab, đổi tài khoản, lỗi quota và bản quay lui an toàn: kho chờ tách chủ/môi trường, phản hồi/màn hình không gán nhầm, phần chỉ trong RAM được báo đúng. Dịch vụ cũ không tái mở suốt quay lui; xác minh quyền và dữ liệu trước/sau rồi mới đề nghị mở lại ghi.

Đề xuất này không phải bằng chứng đã có cơ chế ở DB34 hay môi trường đích.
