# WeirdChess · QA S · AI Web

**Gate 01 BLOCKED, 72/100.** Hai lỗi lưu tiến độ đã được sửa trên bản sao RP trong phạm vi Web hợp tác. **Chưa đề nghị mở phát hành F1/F1a.** Với SLIDE, chỉ SS (hai bước) đủ **trình điều phối xét riêng**, không phải duyệt phát hành. Không ghép FLIP, D2 hay hai chuỗi ứng viên với nhau.

## F1/F1a: dữ liệu nào thật sự được xác nhận?

| Phép kiểm | RP đã ghim | Đề xuất Web cuối (SF2) |
|---|---|---|
| 7 ca nguyên byte của điều phối, JSDOM + dịch vụ giả | 5/7. Hai FAIL tái hiện **trước** khi sửa. | 7/7. Tách riêng khỏi tổng Vitest. |
| Cùng chủ, hai bài; giữ lần đầu trước khi dịch vụ ghi | Chromium: gửi [1,2], ghi [2,1]. Tab báo đã đồng bộ 2; tải lại cùng hồ sơ vẫn thấy 2 nhờ cache nhưng hồ sơ mới chỉ thấy 1. Tái hiện cả ở hai tab. | Chỉ một lần ghi đang bay. Lần hai chờ, sau đó ghi [1,2]. Dịch vụ giả, tải lại và hồ sơ sạch đều có đủ hai bài. Cùng kết quả với hai tab Chromium mới hợp tác qua Web Locks. |
| Chỉ giữ **phản hồi**, sau khi dịch vụ đã ghi lần đầu | Ghi [1,2], ACK [2,1]; không phải bằng chứng rằng ghi ngược thứ tự an toàn. | Khi chờ ACK, hàng đã có 1 bài nhưng giao diện không báo đủ 2. Chỉ sau xác nhận thứ hai mới báo đã lưu. Reload/đọc sạch báo bản đọc khớp, không giả làm biên nhận ghi. |
| Máy chủ có 1.000 ID và máy thêm 1 | Hợp nhất được 1.001 nhưng bộ chuyển đổi cắt còn 1.000; mất một ID cũ trong payload, vẫn báo saved/1001. | Đủ 1.001 ID trong phạm vi cục bộ, **0 POST**, hàng giả lập vẫn có đúng 1.000 ID cũ. Màn hình bài học báo chưa đồng bộ đủ. Nếu đồng thời hết chỗ: 1.001 trong RAM, 0 trên đĩa, cảnh báo không đóng tab. |
| Trình duyệt, 8 thứ tự mở tab/đám mây đã biết hay rỗng | 6 PASS / 2 FAIL theo tiêu chí không được phát lệnh ghi ngoài dự kiến. | Giữ 6 PASS / 2 FAIL. Tab **mới** phát 0 POST ngoài dự kiến; tab **gốc** phát 2 POST lúc mở dữ liệu rỗng trong hai thứ tự. Chặn trước dịch vụ, 0 chuyển tiếp, không phát lại. |
| Kiểm thử toàn bộ Web trên cây ghim | Build đạt; 1.112/1.114, hai test cũ yêu cầu báo đã đồng bộ ngay khi mở. | Tệp  118 passed (118); Ca  1135 passed (1135). [Ma trận](learning-ui.tsv). Giữ kiểm trước và sau lưu cho cả bài học và câu đố; chỉ sửa kỳ vọng khởi tạo đã được duyệt, kiểm thêm các trạng thái chờ và đang gửi bằng phản hồi điều khiển được. |

**Đổi màn hình thật.** Chromium đi theo liên kết Khóa học → Câu đố khi giữ trước commit và Câu đố → Khóa học khi giữ sau commit. Cả hai lần: thao tác mới ở trạng thái chờ, commit [1,2]; đọc từ hồ sơ sạch thấy đúng một bài học và bản câu đố khớp. [RUN metadata](evidence/run.json), [observations](evidence/learning-events.json), [coordinator payload summaries](evidence/probes.json), [asset hashes](evidence/bundles.tsv), [row counts](evidence/counts.json).

**Nguyên nhân và thay đổi.** RP bảo vệ callback nhưng không tuần tự hóa việc ghi của dịch vụ. Hợp nhất ID giữ đủ trên máy nhưng so sánh với dữ liệu đã qua phép giới hạn khi chuẩn bị lưu. Bản vá gắn bộ điều phối ghi với đúng chủ và dự án trong phiên, dùng Web Locks nếu có, kiểm lại tiến độ trước thao tác và không tự gửi lại lệnh chưa rõ kết quả. Không cắt hoặc tự xóa dữ liệu để vừa giới hạn. Quy tắc 1.000 **ID khác nhau cho mỗi danh sách** không đổi. Đã xét 999/1.000/1.001, ID trùng, 999+1 và 1.000+1 cho cả ba danh sách. Dữ liệu thật không bị dùng hay sửa.

**Tình huống còn chặn.** Dấu vết chưa rõ kết quả có thể ngăn cả lần sửa hợp lệ tiếp theo; đây là lựa chọn bảo thủ, không phải mất quyền sở hữu. Nếu đã đánh dấu trước khi lên mạng, có thể giữ cả thao tác chưa tới máy chủ. Nếu hết quota, dấu vết có thể chỉ nằm trong RAM và mất cùng tab. Tab cũ, thiết bị khác và lệnh đã qua biên dịch vụ không tuân theo khóa trình duyệt. Cần điều phối duyệt cơ chế chặn ghi cũ, phiên bản dữ liệu, mã thao tác/biên nhận và đường đối soát/quay lui đúng chủ. Không có kiểm chứng DB34/Auth/PostgREST trong báo cáo Web. Không suy ra người chơi thật đã mất dữ liệu. [Phân định và rollback](service-and-rollback.md).

## SLIDE: màn hình hẹp không thiếu nút Đi lại

- Chạy nguyên spec gốc trước ở 1280 và 375 px. Bản gốc phát 4 lần trượt cho 3 nước; SLIDE và SS qua spec desktop nhưng **đều FAIL** ở 375 vì spec tìm Đi lại trước khi mở **Các nước đã đi · Nhật ký trận**. Bản vá chỉ cho spec mở Nhật ký nếu cần. Không đổi UI, timeout, đường đi của quân hay bất kỳ assertion gốc nào. Trên SS, bản spec này đạt cả hai kích thước.
- Sự kiện chuột Chromium thật sau animationstart: SS **+61,6 ms** ở 1280 px và **+47,1 ms** ở 375 px, đều trước khi ngắt và dưới 180 ms. Mỗi ca có đúng 3 lần bắt đầu cho 3 nước, không khởi động lại sau xoay. Hai thao tác xoay liên tiếp cũng đạt (+7,7 / +70,2 ms cho lần bấm đầu). Lưu thời điểm, ô/quân, hướng và số ply trong [bằng chứng](evidence/motion-events.json).
- e2–e4, d7–d5, e4×d5: tải lại thấy Tốt trắng trên d5, không chạy lại hiệu ứng. Qua Nhật ký hoàn tác còn 2 ply/Tốt đen d5, ăn lại đúng một lần; luồng tải lại rồi h7–h6 đạt riêng. Minimalist kéo/hủy và vệt kéo, Horrorfic lớp bắt quân, các thao tác liên tiếp đều đạt hai chiều rộng.
- Tùy chọn **Giảm → Đầy đủ** thật trong Cài đặt: lần đầu 0 slide, sau bật lại 1 slide cho mỗi nước. Giữ hai FAIL thăm dò chỉ đổi tùy chọn hệ điều hành: ứng dụng ghim chỉ cung cấp hai giá trị trên và chuẩn hóa giá trị “system” về Đầy đủ. Đây không phải lỗi mới do SS; không đổi chính sách trợ năng trong spec. 375 px là mô phỏng cảm ứng, không phải điện thoại thật hoặc số FPS thật.
- App/CLI có phần nghiệm thu riêng bằng Chrome Windows và đúng luồng Nhật ký. Không dùng báo cáo App để điền kết quả Web; không tự tuyên bố phê duyệt cho web chung.

## Nền, tệp bàn giao và đề nghị

Đọc đủ 5 tài liệu tại `f54b54a8f84d81db2ea46145e681c9db8c88b9bf`, đúng một commit sau mốc trước S `767a815`. **10/10** blob, SHA-256, check-index và cây sau từng bước khớp. Nền ghim `fc43ee2`, RP `4adaf39`, SS `f28455a`. Không sửa các tệp đã công bố. Các mã cây trong [bảng](evidence/patches.tsv) là tree, không phải commit.

| Chuỗi | Bản vá đề xuất |
|---|---|
| RP → runtime → runtime + test | [Web runtime](learning-save-runtime.patch), sau đó [test-only](learning-save-tests.patch). Cây cuối `67daa64188b45aaf1be5a5d71a5fa3447f0c8d6d`. |
| SS → test-only | [Mở Nhật ký trong spec](slide-log-navigation-test-only.patch). Cây cuối `e3f651c72198890b67a580231efd8dd93593e57e`. Không thay byte runtime SS. |

Main lúc nhận **đã tiến 43 commit** tới `22be9c4199450b433cc1b6978557ddaa4d450776` (bao gồm #126, thay quy tắc Weird và Web). Đã giữ nguyên đối chứng ghim, dựng riêng từng chuỗi trên main mới trong bản sao; các tệp locale gốc thay đổi không cùng đường dẫn với từ điển learning. Cả hai chuỗi áp được. Build main nguyên bản và hai chuỗi, 7 phép thử F mô phỏng và spec điều hướng SS ở hai chiều rộng là đối chứng bổ sung, **không thay thế** toàn bộ QA tính năng mới hay nghiệm thu độc lập trên main mới. Xem [kiểm nền](evidence/current-main.tsv), [cây](evidence/patches.tsv) và [thông tin môi trường](evidence/run.json).

[Ma trận lưu](learning-ui.tsv) · [Ma trận chuyển động](motion.tsv) · [Hướng dẫn tái lập](reproduce.md) · [SHA-256](SHA256SUMS). Giữ mọi FAIL/BLOCKED/NOT RUN cũ. D1 0/2, REC-09 FAIL, APP-N2 thật BLOCKED, W04-W01 còn mở. Không PR, merge, deploy, đổi Auth/DB/quyền/hạ tầng hoặc chuyển W05/W06/PR2/P04.
