# WeirdChess · QA S · App/CLI độc lập

**19/12/2026 (UTC+7) · Gate 01 BLOCKED · 72/100.** SS bổ sung có bằng chứng tốt trên nền đã ghim, chưa duyệt phát hành trên main mới. RP/F1/F1a không đủ điều kiện phát hành. Không merge, deploy, production, thay Auth, schema, quyền hoặc hạ tầng.

## Phạm vi và nguồn

[Phân công QA S](https://github.com/3danhvu-art/co-vua-online/blob/f54b54a8f84d81db2ea46145e681c9db8c88b9bf/reports/r32/coordinator/qa-s-main-handoff.md). Dựng riêng hai chuỗi từ `fc43ee2e955e5f53f9833c9bbf2b18e75b444c4d`. Khớp 10/10 blob, SHA-256 và mã cây từng bước qua Git native và tái dựng độc lập: SS `f28455a4eddc4bcd9808c8177f3fe1d60ff0d6d7`, RP `4adaf39ad2b54f58a6305fa570eee49dabcfd360`. [Xác minh cây](verified-trees.json). Chrome Windows 159.0.8154.60; RP dùng DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, 34 migration, PostgreSQL 17.12, GoTrue 2.199.0, PostgREST 16.7 thật trên loopback/mạng Docker riêng, chỉ dữ liệu giả. Không đưa kết quả Web vào PASS.

`main` lúc đầu và lúc chốt là `22be9c4199450b433cc1b6978557ddaa4d450776`, đi trước nền ghim 43 commit, có thay đổi engine, UI/CSS Weird và VFX. Không ghép code hoặc chạy lại bản trên main đó. `reports/gate01` bắt đầu `f54b54a8`, tới `745710d` là cập nhật Web S, bàn giao SS độc lập tại `a5ee9d006c1cebd6e8f1d96aa3826d62b9a08e83`. Không ghi đè bằng chứng trước.

## SS · Bàn giao riêng đã xác minh

[Bàn giao sớm bất biến](https://github.com/3danhvu-art/co-vua-online/blob/a5ee9d006c1cebd6e8f1d96aa3826d62b9a08e83/reports/r32/phase-b/20261219T095140Z-app-cli-qa-s/ss-early.md) · [Ma trận](motion.tsv). Trên SS, bốn click chuột được Chrome ghi trusted và nằm trong 180 ms: 375 px qua Nhật ký `112,9 / 79,7 ms`, 1280 px `94,4 / 91,4 ms`; mỗi mẫu một nước và một lần bắt đầu trượt, không khởi động lại. Gốc và SLIDE bước 1 cùng ghi hai lần bắt đầu sau xoay. Ca mở Nhật ký kiểm được Xoay/Đi lại ở 375 px; thế cờ, hoàn tác, tải lại/đi kế, giảm chuyển động và mẫu Horrorfic/Minimalist đạt trong phạm vi ghi. Giữ hai FAIL của SS (spec gốc không tìm được Đi lại ở 375 px và quan sát hướng sớm khi xoay liên tiếp tại 1280 px). Đối chứng sau khi giao diện ổn định đạt, không thay lượt đầu. 375 px là viewport, không phải thiết bị vật lý hay đo FPS. **Đề xuất xét riêng SS; dựng lại và chạy Chrome 1280/375, hồi quy Weird/VFX và CI trên nền hiện hành trước xin duyệt merge.** Không đề nghị SLIDE bước 1.

## RP · BLOCKED

[Ma trận](learning-db.tsv): **31 PASS, 6 FAIL, 7 NOT RUN, 1 BLOCKED** trên 45 dòng, có các đối chứng và bước đo lặp. Kết quả nguồn độc lập: [probe mô phỏng](rp-probe.json), [Chrome/DB34 thật](rp-native.json).

### Mô phỏng: 2 lỗi đã xác nhận

- Chạy nguyên 7 ca điều phối (SHA-256 `716485ca86d5dea7932846a487d08218fc9f5bbf6d07b2942af801b66cfdbf46`): **5/7 đạt**. Khi giữ lần đầu **trước ghi**, gửi lần lượt 1 rồi 2 bài nhưng dịch vụ giả ghi 2 rồi 1; kết quả cuối chỉ có 1 trong khi UI vẫn `saved/2`. Đây không phải ACK về muộn **sau** commit và chưa xác nhận thứ tự đảo trên DB34 thật. Không gửi lại yêu cầu hay ép thứ tự ở dịch vụ QA.
- 1.000 ID từ máy chủ + 1 ID mới: UI `saved/1001` mặc dù gửi 1.000, thiếu một ID đã biết. 1.001 ID chỉ ở máy là tình huống khác: giữ cục bộ, không gửi và `unknown`. Mở rộng sang danh sách bài hoàn thành và câu đố thất bại đạt 8/10; hai ca 1+1.000 cũng tái hiện cắt bớt nhưng báo đã lưu. Không gửi quá giới hạn vào DB thật. Catalog QA có ba ràng buộc từng danh sách ≤1.000 `NOT VALID`: có giới hạn khai báo, không chứng minh mọi hàng lịch sử đã được kiểm.

### Chrome và DB34 thật: đối chứng ghi tuần tự, không suy rộng

- **Hai lưu thông thường cùng chủ, không lặp:** HTTP 201 khi tạo và 200 khi cập nhật, cùng một hàng có lần lượt 1 rồi 2 bài, các chủ khác không đổi. Giữ ca đo ban đầu đánh FAIL vì đòi 201 cả khi update; bổ sung đối chiếu HTTP 200, không chạy lại lệnh. Nhánh **sau commit**: đọc SQL thấy 2 bài tại 16.515 ms, giữ ACK tới 16.972 ms, chênh **457 ms**, tab/profile đọc độc lập thấy đúng 2. Đây không phải native đảo thứ tự hay kiểm phản hồi đến sau đổi chủ. Giữ trước gửi và giữ trước commit là hai giai đoạn khác, không gắn PASS DB34 từ probe mô phỏng.
- A → khách → B → A đọc đúng chủ. Hai thứ tự mở tab cũ/RP chỉ đọc cùng chủ: RP→cũ thấy bài đúng cả hai; cũ→RP tại mốc 450 ms từ overview hiển thị chưa thấy bài, chưa có GET thành công ở tab cũ dù hai GET đã chuyển đi, trong khi RP thấy 1. Giữ FAIL quan sát có giới hạn thời gian, không phải chứng minh mất dữ liệu, timeout phía dịch vụ hay ghi nhầm chủ. Không có ghi chuyển tiếp.
- Ca offline quan sát “Saved on this device; pending sync.” với 0 ghi HTTP và DB không đổi. Ca quota mô phỏng ba lỗi lưu cục bộ, có thông báo chỉ còn bản trong tab, DB không đổi. Bộ dò chữ ban đầu ghi NOT RUN; giữ nguyên và ghi trạng thái quan sát riêng, không coi là kiểm hoàn chỉnh về reload/khôi phục. Không tái hiện ghi sai chủ, yêu cầu tồn từ phiên cũ bị phát lại hoặc đường ghi cũ. Chưa xác nhận nguồn yêu cầu QA Q.

## Đề xuất và dọn tài nguyên

[Phương án dịch vụ](service-proposal.md) để duyệt riêng: đóng đường ghi cũ, chỉ nhận ghi đã xác thực theo chủ/môi trường và revision, biên nhận chống lặp cùng transaction, không cắt dữ liệu khi quá giới hạn, giữ phần chờ theo chủ khi quay lui. Chưa di chuyển quyền/schema, chưa thử cơ chế dịch vụ mới. **Giữ RP BLOCKED** tới khi xử lý cả hai FAIL và chứng minh chặn ghi, nhận diện thao tác, đối soát và rollback trên DB dùng một lần được duyệt.

[Dọn QA](cleanup.json): đã xóa 4 container và 1 mạng riêng, dừng bridge, không còn listener/tài nguyên đã tạo; không đụng stack dùng thường. [Checksum](SHA256SUMS) bao gồm cả bộ bàn giao sớm; không sửa bất kỳ tệp nào trong lượt sớm. Không mở APP-N2 thật, W05/W06, PR2 #107 hoặc P04.
