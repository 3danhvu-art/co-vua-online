# Cổng phát hành: tương thích bản lưu offline hai người

Chỉ dùng dữ liệu tự tạo. Không dùng tài khoản, DB hoặc lịch sử người chơi. Không sửa app, main, hay phát hành. Đây là ca có chủ đích, không phải số liệu tần suất lỗi ngoài thực tế.

| Commit | Vai trò | Ba bản Ice v3 không có decks/cardRules | Chín checkpoint đối chứng |
|---|---|---|---|
| 3ee0e95259cf0d43efb2e059c65d07918fbbbc94 | sinh bản lưu theo luật cũ | mở 3/3 | khớp 9/9 |
| 6079986e564e3c475c0de917c79f7b83322b1673 | main so sánh | mở 3/3, đủ hash kết quả cũ | khớp 9/9 |
| e66b78f0d23d53f467aae757c75359d6de4a8f9e | runtime trước C12/C13 | từ chối 3/3 | khớp 9/9 |
| 7033b55d910241110c26567e7fc1e34aa8a5b473 | ứng viên C12/C13 | từ chối 3/3 ở cùng nước | khớp 9/9 |

*Ice*: môi trường gốc tái hiện trong ice-inputs.json (có seed, bộ đồ, toàn bộ chuỗi). Seed 7: nước thứ 19 f4→f5; seed 8: 23 a4→a5; seed 9: 29 a3→a4. Đây là lỗi tương thích **đã biết**, không phải lỗi mới của C12/C13. Bổ sung lần này: đối chiếu trạng thái và rollback trên main chính xác.

*Force Castle*: bản v2 không thời tiết. b1c3 h7h6 d2d3 h6h5 c1e3 h5h4 d1d2 g7g6; tiếp e1c1 via forceCastle: Trắng đi tiếp và có tùy chọn bỏ; d1d1 bỏ: Đen và không còn tùy chọn bỏ. Ba checkpoint có board/turn/extra/quyền nhập thành/EP/trạng thái khác và sự kiện khớp trên cả bốn commit. Đây là đối chứng ở thế không có chiếu hết.

*Thẻ bài*: bản v3 seed 1 có bộ bài, thử độc lập cardRules 2 và 3 tại ba thời điểm (chưa đi; đánh Sương Mù; e7e5 e2e4 sau khi đánh). Hash trạng thái đánh giá gồm bàn, quyền, bên đi, weather, toàn bộ cards (gồm tay/chồng bài), events và notation. Không phải chứng nhận toàn bộ thẻ/seed.

*Giao diện*: 10/10 test React WeirdLocal thật trên jsdom. Cùng raw: main → QA → main, không thao tác trên màn cảnh báo, không archive; ba seed lỗi khôi phục nguyên 64 nhãn ô/lượt ban đầu sau rollback. Cảnh báo hiện đổ lỗi luật thẻ bài dù bản không có bài. Bấm bỏ nước phụ trên QA rồi tải lại chính QA và về main vẫn Đen, không còn nút bỏ, đúng payload; 6/6 checkpoint Sương Mù khớp trạng thái hiển thị gồm tay của phe đang đi. Không kết luận về rollback sau khi người chơi thay record hoặc tạo ván mới; không chứng nhận triển khai web chính/visual E2E.

**Chặn phát hành rộng phần thay đổi luật ảnh hưởng save Ice v3.** Khuyến nghị giữ engine/ruleset cũ theo version để replay (hoặc migration bảo toàn kết quả được kiểm chứng); phân biệt lý do không tương thích thay vì báo bừa do bài; giữ đường xuất bản sao an toàn. Điều kiện gỡ riêng cổng này: cùng các chuỗi cũ từ main mở lại, không rơi về setup; so trọn bàn, lượt, weather, trạng thái quân, quyền, lịch sử và dữ liệu bài nếu có; hướng ngược, tải lại, kiểm UI trình duyệt. Ca Force Castle/cards xanh bên trên không xóa cổng Ice.

Tái chạy: tạo thư mục làm việc, đặt từng checkout/archive chuẩn (shared/src và web/src) trong thư mục tên SHA ngắn như bảng. Cài deps theo lockfile dự án ở thư mục làm việc rồi copy native.cjs, ice-inputs.json, rollback.test.tsx, vite.config.mts vào đó. Dùng Node với `node native.cjs`; sau đó `./node_modules/.bin/vitest run --config vite.config.mts --reporter verbose`. native.json ghi từng fixture/observed. Không thay code game.

**Chromium thực**: 10/10 luồng tương ứng đã được xác nhận bằng Playwright với Chromium headless 138.0.7204.0 trên hai bản bundle của WeirdLocal. Riêng ba Ice: bấm “Tải bản sao dữ liệu cũ”, đọc file do trình duyệt tải, đối chiếu `records[0]` với đúng chuỗi bản lưu từng byte; 3/3 đạt. Sau khi xuất và chuyển về main trên cùng browser storage, đủ 64 nhãn ô + lượt, không mất/đổi dữ liệu. Cũng xác minh thao tác bỏ nước phụ và 6 checkpoint Sương Mù; không có lỗi JavaScript chưa bắt trên 10 luồng. Dùng origin nội bộ kiểm soát, asset/CSS hiển thị không trong phạm vi, không kiểm route production. Tái chạy sau native: `node browser-build.cjs`, sau đó `CHROMIUM=/path/to/chromium node chromium-probe.cjs` (require esbuild, playwright). `chromium.json` chứa kết quả từng luồng; 10 test pass là đúng hành vi quan sát mong đợi **bao gồm tái hiện ba lỗi đã biết**, không có nghĩa là các bản lưu Ice đọc được trên QA.
