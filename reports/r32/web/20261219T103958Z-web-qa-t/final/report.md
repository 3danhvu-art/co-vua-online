# WeirdChess · QA T · Kết quả AI Web

**SS đã bàn giao riêng** tại [báo cáo sớm](../ss/ss-early.md), giữ nguyên FAIL và toàn bộ byte/checksum của đợt đó. **SF2 chưa đủ để phát hành. Gate 01 BLOCKED, 72/100.**

## Kiểm trên đúng cây

| Bộ kiểm | RP #128 | SF2 #128 | SF2 + mẫu UI tách riêng |
|---|---:|---:|---:|
| 7 ca nguyên mẫu R, trước sửa | 5/7 (2 FAIL) | 7 passed (7) | 7 passed (7) |
| 4 ca S đổi A → B → A | 3/4 (1 FAIL) | 4 passed (4) | 4 passed (4) |
| Toàn Vitest Web | Không chạy cho RP; giữ đối chứng đã ghim | 1168 passed (1168) | 1187 passed (1187) |
| Build Web | PASS | PASS | PASS |

Nền `f34b017eda8ad651703d5a5a2c2df3ad43c02df0` (`a2fcfc84062c98353e0669508ad8ef332b2de164`), RP `43d15d732af2e8c15a27e5f73536a380b3319ee6`, SF2 `2617572c930af7e7a622c15b8ea9504aaf37f62b`; 13 đầu vào và cây đã xác minh ở [phần sớm](../ss/evidence/inputs.tsv). Hai probe được chép nguyên byte, chạy độc lập rồi gỡ trước khi đo toàn bộ. [SS sớm đã đọc lại trên GitHub](https://github.com/3danhvu-art/co-vua-online/blob/8606746deafd328c355729d97aee9d7b2a939aa9/reports/r32/web/20261219T103958Z-web-qa-t/ss/ss-early.md). Trên #129 (main lúc đầu `2a7cff7d09b60d00bad03ed77c11b30c0ffb2dca`), mười patch F áp độc lập, cây `02536837cb742b0561f93834b59a6eb803d2aabb`. Build PASS, R 7 passed (7), S 4 passed (4); không phải bộ kiểm Web đầy đủ #129. Đầu/cuối main và reports, thông tin môi trường và hash bundle: [run.json](evidence/run.json).

**Vì sao 4/4 chưa phải phục hồi.** Khi đổi sang B, không lộ bài hoặc gửi ghi cho B trong 4 ca JSDOM. Quay về A sau ACK trễ: SF2 đọc thấy 1 nhưng giữ `unknown/1`; làm thêm bài thành `unknown/2`, đúng 1 POST, không tự gửi lại. RP cũ FAIL phép giữ này, báo `saved/2`. SF2 cũng giữ 7/7 R: thứ tự ghi trong phiên được tuần tự hóa và khi vượt 1.000 ID không POST bản cắt ngắn. Các kiểm tập hợp đủ 999/1.000/1.001 ở cả 3 danh sách nằm trong bộ test SF2; mock-browser tách tình huống vượt ngưỡng đồng thời hết ổ lưu.

## Nhiều tab, hai hồ sơ và đóng hẳn trình duyệt

Bằng chứng Chromium dùng **dịch vụ giả cùng chủ**, không phải hàng DB thật, không mô phỏng ghi trái chủ. Hai hồ sơ độc lập ở đây là hai context tách partition trên một Chromium; hai ca restart bên dưới dùng chương trình Chromium thực sự đóng/mở lại.

| Tình huống | Quan sát |
|---|---|
| Một tab, giữ trước commit hoặc chỉ giữ ACK sau commit | [SORDER](evidence/learning-observations.json) ghi lần gửi, lần ghi, ACK, reload và đọc sạch. Không để ACK về sau được tính là commit ngược. |
| Hai tab mới, cùng origin có Web Locks | POST 2; mock commit [1, 2]; đọc hồ sơ sạch 2; UI cuối saved |
| Tắt Web Locks trong hai tab cùng origin | POST 1; mock commit [1]; đọc hồ sơ sạch 1; UI cuối unknown. Dấu chưa rõ tránh gửi tiếp nhưng bài thứ hai chỉ còn cục bộ; FAIL mục tiêu đồng bộ đủ, không phải mất bài trên ổ. |
| Hai hồ sơ độc lập, giữ lần đầu **trước ghi** | POST 2; mock commit [1, 1]; đọc hồ sơ sạch 1; UI cuối saved. Mỗi hồ sơ chỉ thấy khóa riêng; dữ liệu của lệnh trước ghi đè sau cùng. Bản hiện ở hồ sơ còn lại có thể báo đã lưu mặc dù đọc sạch chỉ thấy 1. |
| Hai hồ sơ độc lập, cùng chủ nhưng chỉ giữ **phản hồi sau khi đã ghi** | POST 2; mock commit [1, 2]; đọc hồ sơ sạch 2; UI cuối saved. Lần sau có thể đọc lần đầu để hợp nhất. Không chứng minh ca ghi đảo an toàn. |
| Thoát hẳn chương trình trước/sau commit, mở lại **cùng thư mục QA** rồi đăng nhập bằng fixture mới | 2 passed. Gặp unknown ở cả 2 mốc; làm thêm bài giữ 2 trên máy, hồ sơ sạch thấy 1, chỉ 1 POST. Phản hồi trả từ bộ chặn sau khi tab đã đóng **không phải ACK tại UI**. [Bằng chứng](evidence/persistent-reopen.json). |

Giữ phép mở hai tab đầu bị timeout vì không thấy danh sách trong lần dựng phiên fixture; đó **không** phải chứng cứ khóa hỏng. Đối chứng bổ sung sử dụng việc chia phiên tự nhiên của tab vừa mở thay vì đăng nhập lại vào cùng ổ. Không tăng timeout, không bỏ FAIL. Hai ca đóng tab/khôi phục context của bộ đầu chỉ là mô phỏng lưu trạng thái; không dùng để thay thế phép đóng/mở chương trình. Ngoại tuyến, hết chỗ, RAM-only, chờ, ACK thường/mất và đọc cloud bị tách trong [ma trận Web](learning-ui.tsv). Không tuyên bố khôi phục dữ liệu RAM nếu chương trình bị hủy.

## Mẫu đối soát (chỉ QA)

[Bản vá riêng trên SF2](receipt-mock-only.patch), SHA-256 `7445dca2451da06794a859cc4b3ecc1fa75cc570c288f157508b195be5e3effc`, cây sau vá `86db165169577bf7abd2b726e3856f29e7f6e7c2`. **Không thay writer/endpoint của sản phẩm**: cửa sổ riêng, không import bởi app, chỉ bật qua lệnh build mẫu. Đối chiếu 1123 tệp xuất ra của build Web với SF2: 0 tệp khác byte; tài sản của mẫu chỉ thêm khi build đích danh. [Bằng chứng](evidence/asset-equivalence.json).

- Dữ liệu nghi ngờ được giữ theo dự án/chủ, cả operation ID, revision gốc và toàn bộ snapshot tại lúc gửi. Có bản dịch vụ giả ràng buộc phiên mô phỏng, cấp revision và receipt cùng mutation. Giao diện đối soát chỉ đọc theo mã cũ: đối chiếu phạm vi, mã, revision, toàn bộ danh sách/điểm/thời gian và bản head. GET có nội dung giống, kết nối lại, thời gian qua hay đổi tài khoản không mở chặn.
- Khi A chuyển sang B rồi lại về A làm thêm bài, receipt hợp lệ của lần cũ chỉ xác nhận nội dung cũ, phần mới vẫn chờ. Phải chọn **Gửi thay đổi mới** để mô phỏng một thao tác khác; không tự gửi lại thao tác cũ. Nếu không có receipt, chưa biết kết quả. Nếu revision hoặc nội dung lệch, giữ xung đột. Nếu không thể ghi nhật ký thao tác trước khi gửi, chỉ giữ trong RAM và không ghi dịch vụ giả. Các trạng thái được kiểm cả lúc chờ, đổi chủ và callback trễ; bộ riêng đối chứng scope/op/revision/điểm/ID/updatedAt/head.
- Giao diện Chromium nguyên mẫu qua bốn trạng thái: PASS (1 passed); PASS build lab. Dịch vụ lab **chỉ trong bộ nhớ**: reload chính trang mẫu làm mất bảng receipt giả. Cùng phiên authority có thể đối soát sau đổi màn hình; thiếu receipt phải tiếp tục giữ unknown. Bằng chứng sau đóng hẳn trình duyệt trên SF2 ở trên dùng bộ dịch vụ giả **bên ngoài** tiến trình trình duyệt, không thêm receipt vào SF2.
- Không giả tạo biên nhận cho dấu SF2 cũ thiếu payload/revision hoặc thiếu liên kết dịch vụ. Không sửa dữ liệu cũ không rõ chủ. Chưa chứng minh được server chặn ghi cũ, bảo vệ đa thiết bị, hay đối soát thật sau mất ACK. Giữ [các điều kiện dịch vụ và quay lui](service-questions.md); chỉ điều phối/chủ dự án quyết định bước sau.

[Ma trận](learning-ui.tsv) · [Cách tái lập](reproduce.md) · [SHA256SUMS](SHA256SUMS). Phần App/CLI độc lập; không lấy kết quả của App điền PASS cho Web. Không sản xuất, PR, merge, deploy, đổi Auth/DB/quyền/hạ tầng hoặc mở W05/W06/PR2/P04. REC-09 FAIL, APP-N2 thật BLOCKED, D1 0/2 và W04-W01 còn mở.

Đối chứng riêng của UI mẫu: 19 passed (19). Không thử gửi POST của A khi B đang hoạt động. Các probe chỉ giữ callback mô phỏng sau lần ghi đúng chủ hoặc đổi UI trong lúc chờ. Không có thử nghiệm truy cập hoặc ghi ngoài quyền.
