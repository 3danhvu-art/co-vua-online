# Ba điểm sửa trước merge · WeirdChess và Basic

Bản local cộng dồn từ `main` tại [`1b1b0c8`](https://github.com/3danhvu-art/co-vua-online/commit/1b1b0c8de438003e5b76ee99da9b57c2c62fa41f). Trong lúc kiểm thử, main cập nhật thêm giao diện thẻ và màn hình chọn bộ bài; bản ba sửa được ghép thử lại không xung đột. Không merge, push hay deploy.

## 1. Hai xung đột bản dịch

Giữ nguyên từng chuỗi đang có trên `1b1b0c8`, kể cả chữ mới về sự kiện, rút thẻ và hỗ trợ Hoa phồn thể. Hai tệp xung đột là `en-US.ts` và `zh-TW.ts`; mỗi tệp locale chỉ thêm đúng 5 khóa Weird Review. Cả 6 ngôn ngữ đều có đủ chuỗi, không có khóa trùng; en-GB tiếp tục kế thừa en-US. Hai tệp giao diện Weird được ghép lại mà không ghi đè thay đổi hiệu ứng mới. Kiểm tra trực tiếp màn hình Review ở en-US và zh-TW, thấy cả thông báo vốn có và các nhãn mới.

## 2. Weird Review không làm mất nhãn đã xác nhận

Tách **chuỗi gợi ý sâu nhất tương thích** khỏi **kết quả chấm cuối đã xác nhận**. Nếu tua đi rồi tua lại và lần tìm lại kết thúc nông hơn, kết quả lưu tạm không còn ghi đè nhãn ở lần đã hoàn tất. Khi hai độ sâu khác nhau, UI ghi độ sâu của nhãn ngay bên cạnh nhãn; không ghép điểm hay lý do của hai vòng khác. Khi đang tính chưa có nhãn cuối. Giữ giới hạn khi thiếu thông tin hoặc có nhánh đặc biệt; không trộn Hint/Live với Review và không đổi ngưỡng d18 dùng cho nhãn theo điểm.

Hồi quy dùng thế thí Hậu đã tái hiện trước đó: d2 đang chờ, rời thế, quay lại nhận Thiên tài đã xác nhận ở d1, vẫn thấy kết quả và mở lại không cần Worker tính thêm. Kiểm tra luôn báo cáo cũ bị hủy, kết quả giới hạn và không gắn nhãn lúc đang tính.

## 3. Bot Basic giữ độ sâu theo Elo, tối đa d16

Cả lúc đối đầu trong ván Basic lẫn nước phòng thủ ở bài Tàn cuộc đều dùng độ sâu d14–16 đã cấu hình. Thế khó có thể được cấp thêm **thời gian**, nhưng không đổi thành lệnh d18/d20. Giữ logic sách khai cuộc, UCI_Elo, khởi động nhanh và ưu tiên đồng hồ khi sắp hết giờ; trần thời gian của lượt Bot Basic vẫn 8 giây. Bộ chấm Basic web mặc định d20 (tùy chọn 22/24), còn backend chấm ván đủ điều kiện d18, không đổi.

Dùng lại đúng thế chiếu đã khiến Bot chạy tới d20 trong lần rà soát: Stockfish 19 chọn được nước hợp lệ ở cả 13 mức, đạt đúng các trần d14/d15/d16. Bộ phân tích Web đạt d20 trên cùng thế; bộ chấm Server đạt d18 khi kiểm chứng trên ván mẫu riêng. Trong bài Lucena trên Chromium, Bot phòng thủ dùng d15 và đáp ...Ke8 hợp lệ. Chi tiết luồng kiểm tra trong `evidence/bot-depth-proof.json`. Đây là sửa cấu hình độ sâu **Basic**, không phải tuyên bố Weird đã lên d18–20.

## Kiểm chứng tích hợp

- Bản tích hợp ở mốc `c03f1b8` build 3 workspace; 328 test luật/engine Weird, 408 test Web chọn lọc, 13 test Server chọn lọc.
- 29 bài Chromium qua đường người dùng: Basic, Coach, Weird, sự kiện/ảnh, và có trường hợp Bot Basic thế khó. Thêm 2 ca UI riêng cho 2 locale xung đột. Kiểm tra hồi quy cache, ranh giới riêng tư và locale cũng chạy riêng.
- Mốc mới `1b1b0c8` cũng build đủ 3 workspace, qua 62 ca kiểm thử Web tập trung và 9 ca Chromium về Weird. So giữa hai mốc, main chỉ đổi 6 tệp giao diện/thẻ; không đổi mã Basic, cache Review, bản dịch hay luật. Ca kéo thẻ cũ khớp nhầm cả nút “Xem chi tiết” trên main mới. Bản thử cập nhật bộ chọn khớp đúng lá bài và mở xem trước bằng nút “Xem chi tiết” đang dùng trên main, thay thao tác bấm đôi đã bỏ. Giữ kiểm tra nội dung xem trước và không được dùng thẻ khi thả sai vùng; khi thả vào đích hợp lệ, kiểm tra hiệu ứng ngay sau bước chuyền máy (luồng hiện tại đánh thẻ trực tiếp, không cần bấm ô lần hai). Không sửa mã giao diện hay luật để làm test qua. Bản vá kiểm tra áp dụng được trên đúng SHA `1b1b0c8` và tái tạo đúng tree thử. Không sửa hay xóa báo cáo 9.000 ván trước đây. Không chạy lại 9.000 ván hoặc thử sau deploy trong đợt này.

Chỉ dùng bản vá cộng dồn của gói này trên nhánh riêng lấy đúng gốc nêu trên, không áp chồng bản vá cũ. Nếu `main` đổi, kiểm tra xung đột và chạy lại kiểm thử trước khi ghép; ghép vào `main` có thể kích hoạt deploy tự động.
