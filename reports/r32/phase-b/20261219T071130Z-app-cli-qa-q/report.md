# WeirdChess · QA Q · App/CLI độc lập

**19/12/2026 (UTC+7) · Gate 01 BLOCKED · 72/100.** Đề xuất xét duyệt riêng **FLIP**. Giữ **F1/F1a** và **SLIDE**. Không có phê duyệt phát hành trong báo cáo này.

## Nền kiểm và bàn giao

- [Phân công điều phối](https://github.com/3danhvu-art/co-vua-online/blob/8b9c65c14632fc9618f662df2ba77974f438f159/reports/r32/coordinator/qa-q-main-handoff.md). Nền `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`, đã có D2 và #122. Không áp lại D2. Windows kiểm nguyên byte, blob và SHA-256 của 8/8 patch, áp thực vào chỉ mục riêng và khớp cả tám cây trung gian; đã đối chiếu lại độc lập từ các blob GitHub/đúng hunk trong bộ nhớ. Cây nền `bfc0afbe08f16c5ec199ae52771c837c5600f862`; F `7b652216e29368468ef7864929f3128c4e92f6df`, FLIP `fc023e0c3bbee298163870bbbb131b17b33bd8a0`, SLIDE `042e35cf688f55b63cfc856e01318512f18b2316`. Bốn build Windows ngoại tuyến, không gộp ứng viên. [Cây, đầu vào](trees.json), [bản build](build-identities.json), [tái lập](reproduction.md).
- Windows Chrome 159.0.8154.60, Node 26.13.0, Docker 29.10.2. F dùng DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, PostgreSQL 17.12, GoTrue 2.199.0, PostgREST 16.7 thật, tài khoản giả/mạng riêng/loopback. FLIP và SLIDE là trình duyệt thật trên build đóng gói cục bộ, không xác nhận DB hay điện thoại vật lý. [Phiên bản](versions.json).
- Phạm vi nhánh: `reports/gate01` bắt đầu `8b9c65c`, lúc bàn giao `6299e53`: một commit thêm 13 tệp chỉ trong thư mục Web Q. Main không đổi, không dùng kết quả Web làm PASS. [Mốc bàn giao](handoff-refs.json). [Dọn QA](cleanup.json): dừng cầu nối, dọn 4 container cuối và 1 mạng nội bộ, không còn tài nguyên/listener QA; chỉ giữ bằng chứng lọc và script đóng gói. Không Auth, schema, quyền, hạ tầng, production, merge hay deploy.

## F1/F1a · BLOCKED cho phát hành và quay lui

[Ma trận QA](learning-db.tsv) có 37 PASS, 2 FAIL, 3 BLOCKED, 4 NOT RUN, gồm fixture và lượt kiểm bổ sung, không phải các tính năng độc lập. Trên F, A và B có dữ liệu học/câu đố riêng; luồng A → đăng xuất → B → tải lại → A và tab cùng bản không hiện nhầm dữ liệu hay tự gửi tiến độ lúc đổi chủ. Một thao tác lưu thông thường ghi đúng chủ. Đối chứng giữ trước khi gửi +714 ms: 0 chuyển tiếp và 0 hàng trong lúc chờ, sau đó HTTP 201, 1 hàng đúng chủ. Đối chứng ACK sau commit cùng một chủ: DB đã có đúng một hàng trước khi gửi xác nhận về trình duyệt, phản hồi bị giữ thêm khoảng 1,58 s. Không coi đây là phép kiểm phản hồi chủ cũ về sau khi đổi chủ.

- Tab cũ/mới dùng hai tài sản build thật trên cùng origin QA, chỉ đọc với một chủ. Mở cũ trước ghi nhận một FAIL ở điều kiện quan sát dữ liệu của tab F và một bước bộ đo BLOCKED; hai bản đã tải, không có ghi DB. Mở mới trước xác minh được hai bundle khác nhau và không ghi.
- Sửa bài khi offline giữ được bản cục bộ cùng chủ khi tải lại; DB vẫn 0, không phải đã đồng bộ. Trong luồng mở bản cũ ở chế độ đọc rồi quay về F cùng chủ, có **một yêu cầu ghi ngoài dự kiến** bị bộ kiểm thử chặn, **0 chuyển tiếp, DB 0→0**, bản cục bộ còn nguyên. Đây là FAIL của mục tiêu không phát sinh ghi; không phải dịch vụ từ chối hay dữ liệu bị ghi nhầm chủ. Dừng nhánh này, không gửi lại. Giữ mọi lượt lỗi và NOT RUN cũ; không thử ghi lẫn hay phiên cũ vượt điều kiện.
- **Điều kiện:** cần biện pháp chặn bản cũ ghi có thể kiểm chứng tại dịch vụ và phương án quay lui vẫn giữ tiến độ chờ theo chủ/môi trường; thông báo tải lại không phải biện pháp chặn. Đề xuất riêng để duyệt, không thực hiện thay đổi quyền/schema/Auth. Không nhập, gán lại hoặc xóa kho chưa rõ chủ. [Đề xuất quay lui](rollback.md).

## FLIP · đủ bằng chứng để trình riêng

[Ma trận trình duyệt](motion.tsv) giữ nguyên toàn bộ lượt đo, gồm 17 PASS, 33 FAIL và 10 NOT RUN (có đối chứng bản gốc, lỗi lấy trạng thái/quan sát và lượt ngoài cửa sổ). Với thao tác chuột tự động đáng tin cậy của Chrome ở 1280 và 375 px, nền bật lại Trắng sau click sớm +123/+141 ms. FLIP giữ Đen khi click +369/+289 ms và ghi đúng e4. Lượt độc lập ở 375 px +175 ms giữ hướng, e4/e5 đúng theo lượt, tải lại giữ hai nước; ca bấm muộn, liên tiếp và khóa hướng đạt ở các mốc đã đo. Ca desktop trình bày +692 ms không chứng minh click sớm; tách timer điều khiển hướng 450 ms khỏi phần hiển thị chuyển động. Không xóa kết quả đo đầu hoặc gắn PASS cho điện thoại thật. [Chuột](classic-corrected.tsv), [hướng sau hoạt ảnh/đi tiếp](classic-presentation.tsv).

**Đề xuất:** đưa FLIP lên xét duyệt độc lập trước, trên cây đã ghim. Nếu nền đổi, dựng lại và chạy đối chứng đúng phạm vi trước khi xin phê duyệt phát hành. Không kèm F hoặc SLIDE.

## SLIDE · giữ, còn lỗi khi ngắt hoạt ảnh

Spec Weird gốc giữ nguyên: nền ghi 4 lần bắt đầu trong hai nước thay vì 2; SLIDE đạt. Với bàn mặc định chuyển động đầy đủ, ở 1280 và 375 px, e2–e4, d7–d5, e4×d5 có 2/2/2 lần bắt đầu trên nền và 1/1/1 trên SLIDE. Giảm chuyển động 0/0/0 trên cả hai. Tải lại giữ thế cờ và ba nước, không phát lại nước cũ; đi tiếp h7–h6 ghi đúng nước và một trượt ở SLIDE full.

**Điều kiện không đạt:** trên Chrome, khi dùng click DOM theo lịch sau sự kiện hoạt ảnh thật +26 ms (nền +34 ms), SLIDE vẫn bắt đầu → hủy → bắt đầu lại trên **cùng quân ở e4**, chỉ có một nước e2–e4 đã ghi. Không phải hai nước, cũng không phải hai hoạt ảnh đều hoàn tất. Chuột tự động +374/+512 ms trượt cửa sổ 180 ms nên ca trong cửa sổ là NOT RUN, không phải PASS. Cần sửa lượt khởi động lại, kiểm bằng click trong cửa sổ và giữ đúng bàn/ply/hướng, bao gồm skin đặc thù nếu xét rộng hơn. Chưa kiểm tương tác cây FLIP+SLIDE, thiết bị vật lý hay production. [Mẫu ngắt](motion-scheduled-interrupt.json).

**Trạng thái:** báo cáo và bằng chứng của App/CLI, không thay điểm Gate, không mở W05/W06, PR2 #107 hoặc P04.
