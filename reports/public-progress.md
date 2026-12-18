# WeirdChess · Tiến độ tới khi mở công khai

**Ước lượng toàn lộ trình 70/100 · Gate 01 BLOCKED · Chưa duyệt phát hành**

Cập nhật ngày 18/12/2026 theo [mốc báo cáo 4864a2d](https://github.com/3danhvu-art/co-vua-online/commit/4864a2d88a607352e2562aa5c5193c049fbb3ed8). [Đối chiếu lượt B và phân công QA C](#qa-18-12-2026-c) · [Quyết định SEC-020](#sec-020) · [Lịch sử bàn giao](README.md).

| Thước đo | Mốc ban đầu | Cách sử dụng |
| --- | --- | --- |
| Đưa bản nâng cấp lên web chính | Ước lượng 70–75% | Theo dõi riêng tình trạng tích hợp, kiểm thử và chuyển phiên bản |
| Toàn lộ trình mở công khai | Ước lượng 55–65% | Lấy trung điểm 60 làm mốc kế hoạch để theo dõi thay đổi |
| Nhắc tiến độ | 90% và 95% | Mỗi ngưỡng thông báo một lần. Nếu vượt cả hai trong cùng lượt thì gộp một tin. Nêu cả các mục còn thiếu và trạng thái Gate. |

Điểm là ước lượng quản lý dự án. Số lượng test đạt, số commit, thời gian trôi qua và việc hoàn thành một Gate riêng lẻ không quyết định tỷ lệ này. Đạt ngưỡng không cho phép tự merge, deploy, đổi hạ tầng hay mở public.

## SEC-020

**Ngày 18/12/2026, chủ dự án xác nhận quy tắc tính lượt thưởng Wpoint cho từng người chơi.** Đây là quyết định thiết kế. [DB34](r32/web/20261218T044707Z-web-qa-followup/sec020/report.md) vẫn tính theo ngày bắt đầu giao dịch thưởng. Chưa áp dụng quy tắc mới, chưa chạy bảy ca và chưa cộng điểm C3.

Dùng **ngày kết thúc ván theo giờ máy chủ**, múi giờ Việt Nam (`Asia/Ho_Chi_Minh`). Tách giờ kết thúc, giờ giao dịch đầu tiên ghi ván thành công tại DB và giờ quyết toán. Ghi sổ theo thời điểm giao dịch thực tế. Giữ lịch sử, replay và thứ tự quyết toán Elo. Hết lượt Wpoint không làm mất quyền xét Elo.

| Ca trong [ma trận gốc](r32/web/20261218T044707Z-web-qa-followup/sec020/matrix.tsv) | Kết quả cần kiểm theo quyết định mới |
| --- | --- |
| SEC020-01 · Qua nửa đêm | Kết thúc 23:58 ngày 18, DB ghi 23:59, chốt 00:03 ngày 19. Nếu đủ điều kiện và còn lượt ngày 18, trả một lần theo hạn mức ngày 18. Không dùng lượt ngày 19. |
| SEC020-02 · Hết giờ | Lấy hạn thực của đồng hồ server. Hạn 23:59:59.900 thuộc ngày 18 dù máy chủ phát hiện sau nửa đêm. Hạn đúng 00:00:00 thuộc ngày 19. |
| SEC020-03 · Mất xác nhận sau khi DB đã ghi | Gửi lại cùng UUID và cùng nội dung phải giữ ngày gốc và mốc ghi lần đầu. Không tạo ván, trả thưởng hoặc tính lượt lần hai. |
| SEC020-04 · Ghi thành công muộn | Nếu lần ghi đầu thất bại, ván ngày 18 đến DB ngày 19 vẫn xét hạn mức ngày 18 khi xác minh được giờ kết thúc. Không tự loại ván chỉ vì đến trễ. |
| SEC020-05 · Hai ván chưa trả tranh lượt cuối | Một người đã nhận 19/20 lượt. A kết thúc 21:00, B kết thúc 21:05. Cả hai đủ điều kiện, cùng ngày và đều chưa trả. **A nhận lượt cuối** dù B đến DB hoặc được xử lý trước. Có thể chờ đối chiếu. B không nhận thêm Wpoint cho người đó. |
| SEC020-06 · Ngày gốc hết lượt | Người đã hết lượt nhận 0 Wpoint cho ván này và được báo đã đạt giới hạn của ngày kết thúc ván. Đối thủ vẫn được xét riêng. Không mượn lượt hôm sau. Nếu B đã được trả lượt cuối trước khi A đến, giữ nguyên B, không thu hồi hoặc trả vượt hạn mức cho A. |
| SEC020-07 · Thiếu giờ tin cậy | Tạm giữ Wpoint chưa trả để đối chiếu khi thiếu hoặc mâu thuẫn bằng chứng về giờ kết thúc, kể cả outbox cũ. Không suy ngày từ giờ máy khách, giờ ghi DB hay lúc nhận phản hồi. Không đảo khoản đã chốt. |

Con số 20 trong ví dụ là [giá trị cấu hình ban đầu](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261211000000_create_wpoint_shop.sql#L37-L45). Khi kiểm, dùng hạn mức đã xác minh trên DB thử. **Các chi tiết còn mở** gồm thời gian chờ đối chiếu trước khi chốt suất cuối, cách xử lý hai ván có giờ kết thúc bằng nhau và quy trình giải quyết khi thiếu giờ đáng tin. Chưa đặt thời hạn tự động mất thưởng.

**Bàn giao cho Web và App.** Giữ nguyên [ma trận bảy ca](r32/web/20261218T044707Z-web-qa-followup/sec020/matrix.tsv) để bảo toàn bằng chứng. Khi có bản được phép kiểm, đối chiếu riêng từng người, UUID, ba mốc giờ, số lượt của cả hai ngày, ví, sổ, Elo và replay. Với ca 05–06, phân biệt hai ván cùng chờ với một ván đã được trả. Xem [phân công QA C và D2](#qa-18-12-2026-c). Quyết định này không cho phép sửa sản phẩm, tạo DB35 hoặc triển khai.

## Bằng chứng hiện tại

- [Phase B](r32/coordinator/phase-b-review.md) và [Stockfish, W03](r32/coordinator/stockfish-w03-review.md) đã có bằng chứng staging cho ghi ván, tương thích và nâng cấp DB thử. [W02/W04](r32/coordinator/w02-w04-review.md) ghi nhận ba lỗi về giao dịch và giao diện Shop.
- [Phục hồi 503](r32/coordinator/wallet-recovery-review.md) đã đạt trên cùng ván. [Đối chứng 2/2 ví riêng](r32/phase-b/20261217T132705Z-app-cli-wallet-overlap/report.md) có 0/2 cặp RPC ghi chồng nhau. App chưa chạy cùng ví trên DB29. Giữ W04 mở và W05/P04 tạm dừng.
- [Đối chiếu DB30](r32/coordinator/wallet-db30-review.md) xác nhận hai patch khớp cây kiểm thử. Đã gỡ lỗi dựng lịch sử, DB29 và DB30 đều 15/16 trên suite đã chỉnh. Còn P0002 đã biết. [Shop DB30 chạy lại](r32/web/20261217T143923Z-web-db30-recovery/shop/shop-results.json) đạt 15/15, mã thoát 0. Mã thoát cũ chưa xác minh.
- [Quyết định A1 và A2](r32/coordinator/db30-independent-review.md) ghi nhận 5 điểm ở mức giao dịch PostgreSQL trên DB30 dùng một lần. [App](r32/phase-b/20261217T144353Z-app-cli-db30-independent/report.md) xác nhận ba ca Shop cùng ví với chốt thưởng có chồng thời gian SQL. [Web](r32/web/20261217T143923Z-web-db30-recovery/report.md) xác nhận rollback rồi nhận lại cùng ván và chốt một lần. Worker thật trong lượt đó có 0 ms chồng RPC.
- [App xác nhận worker thật tự phục hồi trên DB30](r32/phase-b/20261217T152614Z-app-cli-chest-baseline/worker-rollback.json) sau rollback QA, đúng ván và một lần thưởng. Củng cố A2 đã tính. W04-W01 giữ FAIL, chưa xác nhận phục hồi sau deadlock 40P01.
- [Đánh giá DB31](r32/coordinator/chest-receipt-review.md) ghi nhận giao diện #112 + DB30 báo sai ở cả hai nhánh mất phản hồi dù sổ đúng. Web đã kiểm SQL và Chromium với dịch vụ giả lập riêng. [App trên DB31 thật](r32/phase-b/20261217T161559Z-app-cli-db31-chest-independent/chrome-db31.json) sau đó đã khôi phục đúng biên nhận cả hai nhánh qua Chrome, GoTrue và PostgREST.
- [Quyết định B1 và bàn giao DB32](r32/coordinator/shop-quote-review.md) cộng 2 điểm cho H02 và H03. Ví còn 56.750 khi trùng và 55.000 khi nhận mới, không mua thêm khi kiểm tra hoặc tải lại.
- [Quyết định B2 và bàn giao DB33](r32/coordinator/shop-pending-review.md) cộng 2 điểm cho đường mua có báo giá. [App kiểm DB32](r32/phase-b/20261217T165447Z-app-cli-db32-quote-independent/report.md) đối chiếu đủ 7 tình huống đổi điều khoản trên Chrome và DB thật sau lượt bổ sung. Báo giá cũ không làm thay đổi ví, sổ hay kho. Ở mốc DB32, B3 còn mở vì R3.2 trả P0002 cả trên API và Chrome, các đường mua cũ khác vẫn thiếu kiểm báo giá.
- [H04 trên DB33](r32/phase-b/20261217T172544Z-app-cli-db33-pending-independent/report.md) đạt trong phạm vi thử độc lập. Lệnh đến muộn cùng chủ và mã sau hủy không ghi tiền. Giao dịch đã ghi trả đúng biên nhận. Giữ được hai biên nhận và một dấu hủy sau khởi động lại có kiểm soát. B2 đạt lại 8 tình huống. Web DB33 ghép DB32 vẫn thiếu API kết thúc chờ.
- [Bàn giao DB34](r32/coordinator/shop-compatibility-review.md) ghi nhận 11/11 ca SQL. [Web kiểm lại Chromium](r32/web/20261217T174943Z-web-db34-browser-recheck/report.md) đạt 12/12 với RPC giả lập, giữ các lần lỗi trước đó.
- [Lượt DB34 đầu](r32/coordinator/db34-independent-review.md) có [27 PASS, 1 FAIL và 7 NOT RUN](r32/phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/matrix.csv). Mười tổ hợp cũ giữ nguyên ví, sổ và kho trên các đường đã thử. Giữ FAIL mua Horrorfic ở R3.2.
- [Nghiệm thu B3](r32/coordinator/db34-handoff-review.md) cộng 1 điểm. [App](r32/phase-b/20261217T181921Z-app-cli-db34-legacy-handoff/matrix.csv) đạt 16 PASS, 0 FAIL và 6 NOT RUN. Tám ca mua bộ và món cũ đều chặn ghi. Ba hòm chờ giữ đúng mã khi cập nhật. Biên nhận cũ không ghi đè số dư mới 55.321. Khi thiếu mã, người chơi tra được ví, lịch sử và kho.
- [Bản chỉ đổi thông báo](r32/web/20261217T181920Z-web-db34-copy-handoff/copy/copy-verification.txt) giữ kết quả 45/47. [Bản thử kèm sửa một dòng kỳ vọng](r32/web/20261217T183943Z-web-db34-copy-test-wallet/web/verification.txt) đạt 47/47 ca Shop, 1.119/1.119 ca Web và build. Hai thay đổi chưa được tích hợp vào bản phát hành.
- [Đối chứng PostgreSQL DB34](r32/web/20261217T183943Z-web-db34-copy-test-wallet/sql/wp34-matrix.tsv) đạt 6/6 ca mua v2 và chốt thưởng cùng ví. Ba ca song song có khoảng thực thi SQL chồng nhau với kết quả chấm giả lập. Chưa đo thời gian giữ khóa.
- [Worker R3.2 và Stockfish thật trên DB34](r32/phase-b/20261217T183940Z-app-cli-db34-v2-worker/report.md) chốt đúng một lần ở cả bốn ca, mỗi bên nhận đúng 25 Wpoint. Không ghi thêm khi gửi lại cùng mã. [Hai ca chuyển bộ đang chờ từ DB32/33](r32/phase-b/20261217T183940Z-app-cli-db34-v2-worker/db34-bundle-handoff.json) giữ đúng mã và không trừ sau hủy. Đây là bằng chứng bổ sung cho A và B đã tính.
- **W04 còn mở.** Trong cả bốn ca worker, RPC mua và RPC chốt không chồng thời gian. [Ma trận App](r32/phase-b/20261217T183940Z-app-cli-db34-v2-worker/matrix.csv) chưa xác minh hai giao dịch SQL chồng nhau với worker thật hoặc khả năng tự phục hồi từ `40P01`. Giữ FAIL lịch sử W04-W01 và trạng thái Gate 01 BLOCKED.

## QA 18-12-2026

**Đối chiếu sau lượt chạy đêm · Gate 01 BLOCKED · W04 còn mở.** So với [lần trước](https://github.com/3danhvu-art/co-vua-online/blob/841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a/reports/public-progress.md), giữ 60 điểm ban đầu, A 5/5 và B 5/5. Chưa đủ căn cứ cộng C–H hoặc trừ điểm do hồi quy. Đã kiểm lại [67/67 checksum Web](r32/web/20261218T015347Z-overnight-web/SHA256SUMS) và [37/37 App](r32/phase-b/20261218T015412Z-overnight-app/SHA256SUMS). Lượt điều phối này đối chiếu bằng chứng, không chạy lại sản phẩm.

### Quyết định SEC-020 ngày 18/12/2026

Chủ dự án đã chọn **ngày kết thúc ván do server xác định theo giờ Việt Nam** (`Asia/Ho_Chi_Minh`) để tính hạn mức Wpoint. Ván kết thúc lúc 23:58 ngày 18, DB ghi lần đầu lúc 23:59 và bắt đầu chốt thưởng lúc 00:03 ngày 19 vẫn tính vào ngày 18. [WEB-06](r32/web/20261218T015347Z-overnight-web/web-06/checkpoint.md) mô tả DB34 hiện dùng ngày bắt đầu giao dịch thưởng. Quyết định mới thay phần đề xuất giữ ngày thưởng trong báo cáo đó.

- Tách ba mốc gồm giờ kết thúc trên server, giờ giao dịch đầu tiên ghi ván thành công tại DB và giờ quyết toán. Với ván hết giờ, dùng hạn thực của đồng hồ. Giữ replay, Elo theo thứ tự quyết toán và không tự đảo khoản đã chốt.
- **Mốc lịch sử của lượt A.** Các câu hỏi về ván đến muộn và ngày hết lượt đã được cập nhật trong [quyết định SEC-020](#sec-020). Chưa áp dụng vào sản phẩm.

### Bằng chứng và giới hạn

- [Web ddf4e62](r32/web/20261218T015347Z-overnight-web/report.md) đối chiếu đủ 34 migration, dựng sạch và nâng DB27/29/30/33 bằng dữ liệu mẫu. Năm ca phục hồi SQL chạy tuần tự. [Bảng migration](r32/web/20261218T015347Z-overnight-web/web-04/migration-inventory.tsv) cho thấy main `6079986` còn hai cặp trùng phiên bản. Chưa xác minh lịch sử ở đích hoặc dựng bản tích hợp.
- [App ab25a76](r32/phase-b/20261218T015412Z-overnight-app/report.md) có [27 PASS và 9 NOT RUN](r32/phase-b/20261218T015412Z-overnight-app/matrix.csv). [Ba ván thật](r32/phase-b/20261218T015412Z-overnight-app/logs/app01-native-final.json) xác nhận hòa 19 lượt đơn không thưởng và hai ván 20 lượt ở 10+0, 5+3 đều +25 mỗi bên đúng một lần. [Hai lượt mua](r32/phase-b/20261218T015412Z-overnight-app/logs/app01-checkpoint.json) hoàn tất trước ghép. Kệ thiếu hòm ở ca thứ ba. [Sau restart](r32/phase-b/20261218T015412Z-overnight-app/logs/app02-post.json), worker tự nhận và chốt một ván [chưa có worker nhận trước khi khởi động lại](r32/phase-b/20261218T015412Z-overnight-app/logs/app02-pre.json). Chưa chứng minh phục hồi khi quyền xử lý còn hiệu lực, chồng giao dịch SQL với worker thật hoặc phục hồi từ `40P01`. Giữ FAIL lịch sử W04-W01.
- [Hai hòm độc lập](r32/phase-b/20261218T015412Z-overnight-app/logs/app05-chest.json) đều có biên nhận đúng qua API sau tải lại, không mua thêm. Cả hai ghi `receiptUiAfterReload=false`. Chi tiết hiển thị còn NOT RUN. [A → B → A](r32/phase-b/20261218T015412Z-overnight-app/logs/app03-targeted-recheck.json) kiểm mua bộ riêng. Chưa có căn cứ rút điểm B1.
- [Shop trên Chromium](r32/web/20261218T015347Z-overnight-web/web-03/matrix.tsv) đạt 26/28 với RPC giả lập. Escape đóng hộp mà không mua nhưng có lúc tiêu điểm rơi về trang. [Tài khoản qua GoTrue và Mailpit cục bộ](r32/phase-b/20261218T015412Z-overnight-app/logs/app04-checkpoint.md) đã kiểm đăng ký, xác nhận và đăng nhập. Thiếu khôi phục mật khẩu trên web và kiểm chứng gửi thư ngoài môi trường thử. Hai bản web tách riêng, [chín mẫu vận hành](r32/phase-b/20261218T015412Z-overnight-app/logs/app06-ranked-samples.json) chưa xác định sức tải.

### Phân công lượt A đã bàn giao

| Bên | Phạm vi và bằng chứng cần trả |
| --- | --- |
| AI Web | Trên cây Web `15af7511d2db3d0926220da6e632bd6c5240b0d0`, tái hiện lỗi mất tiêu điểm khi đóng hộp mua bộ và món bằng bàn phím. Đề xuất bản vá chỉ sửa tiêu điểm cùng tệp kiểm thử riêng. Kiểm Escape, Not now và trường hợp nút mở không còn. Chạy lại 28 ca, bộ Web và build, giữ log gốc. |
| AI Web | Lập ma trận SEC-020 cho qua nửa đêm, hết giờ, gửi lại cùng UUID, hai ván đến đảo thứ tự, ngày cũ đã dùng hết hạn mức và dữ liệu cũ thiếu giờ. Phân biệt kết quả đã chốt với câu hỏi còn mở. Chỉ lập tài liệu, không viết migration. Tách đề xuất khôi phục mật khẩu qua Mailpit thành kế hoạch kiểm riêng. |
| AI App / CLI | Giữ web `9488e6029a32b4801474292bf529146c6e0e7b11` và [đầu vào DB34](r32/phase-b/20261218T015412Z-overnight-app/logs/provenance.json). Trên Chrome, GoTrue và PostgREST thật trong QA, kiểm cả hai trường hợp nhận mới và hoàn do trùng sau khi mất phản hồi rồi tải lại. Ghi riêng vùng biên nhận, giá, món hoặc hoàn, số dư hiện tại và số lệnh ghi. Giữ kết quả phép đo cũ, đối chiếu ảnh và cây trợ năng trước khi phân loại. |
| AI App / CLI | Kiểm một ván có quyền xử lý đang hiệu lực trên DB thử riêng. Ghi thời điểm cấp quyền và để quyền hết hạn tự nhiên. Kiểm worker R3.2 với Stockfish thật có tự nhận lại cùng UUID và chốt đúng một lần hay không. Đối chiếu Elo, ví, sổ và đọc lại sau 10 giây. Tách rõ trường hợp dùng dữ liệu mô phỏng. Không ép khóa, sửa thời hạn hoặc gây deadlock. Nếu thiếu điều kiện thì ghi NOT RUN. |

Hai bên dùng dữ liệu giả trong môi trường cô lập. Mỗi bên lưu báo cáo, ma trận, log đã lọc và checksum trong thư mục lượt mới của mình trên `reports/gate01`. Giữ nguyên candidate và nhánh sản phẩm. Không tạo DB35, không merge, deploy, chạm production hay đổi Render. W05, W06, PR2 và P04 tiếp tục tạm dừng.

## QA 18-12-2026 B

**Gate 01 BLOCKED · W04 còn mở · 70/100, thay đổi 0 điểm.** Đối chiếu từ [7357331](https://github.com/3danhvu-art/co-vua-online/blob/73573318e7031da912698d596f1208331e3caf1d/reports/public-progress.md#qa-18-12-2026) đến [86ed234](https://github.com/3danhvu-art/co-vua-online/commit/86ed23488f94ebf20342f144fa6ab7460ceaf341). Đã kiểm [11/11 checksum App](r32/phase-b/20261218T044703Z-app-cli-receipt-lease/SHA256SUMS) và [19/19 Web](r32/web/20261218T044707Z-web-qa-followup/SHA256SUMS). Điều phối kiểm log, ảnh và cây Git, không chạy lại ứng dụng.

### Kết quả đối chiếu

- [App trên Linux](r32/phase-b/20261218T044703Z-app-cli-receipt-lease/matrix.csv) có 3 PASS, 3 NOT RUN. [Hai biên nhận trên Chrome](r32/phase-b/20261218T044703Z-app-cli-receipt-lease/logs/chest.json) khớp ảnh [nhận mới](r32/phase-b/20261218T044703Z-app-cli-receipt-lease/images/new-receipt.png) và [trùng](r32/phase-b/20261218T044703Z-app-cli-receipt-lease/images/duplicate-receipt.png), cây trợ năng và API thật. Mỗi hòm trừ 5.000 một lần, ví còn 55.000 hoặc 56.750 khi hoàn 1.750. Tải lại chỉ tra cứu một lần. Đã xác minh ở chế độ `quoted_only`. [Lượt Windows](r32/phase-b/20261218T015412Z-overnight-app/logs/app05-chest.json) dùng `paused` và thêm 321 Wpoint nên vẫn thiếu bằng chứng hiển thị đúng trong tình huống đó.
- [Worker R3.2](r32/phase-b/20261218T044703Z-app-cli-receipt-lease/logs/lease.json) khởi động lại khi quyền xử lý còn hiệu lực, nhận lại cùng ván sau khi quyền cũ hết hạn tự nhiên và chấm 14 vị trí. Một ván được chốt, Elo giữ nguyên, mỗi bên có một khoản +25. Ván mẫu qua recorder, dùng DB tách khỏi Shop. [App báo đã đọc lại sau 10 giây](r32/phase-b/20261218T044703Z-app-cli-receipt-lease/report.md). JSON chỉ có một mốc quan sát đã chốt, chưa đối chiếu độc lập được khoảng 10 giây. Chưa có chồng thời gian SQL với worker thật hoặc phục hồi từ `40P01`. Giữ FAIL lịch sử W04-W01. Không cộng lại A2 hay B1.
- [Web](r32/web/20261218T044707Z-web-qa-followup/report.md) đã tách [patch tiêu điểm](r32/web/20261218T044707Z-web-qa-followup/focus/shop-quote-focus-only.patch) và [patch test](r32/web/20261218T044707Z-web-qa-followup/focus/shop-quote-focus-tests-only.patch). Kiểm áp tuần tự trên chỉ mục Git tạm khớp [cả ba cây](r32/web/20261218T044707Z-web-qa-followup/focus/apply-check.txt) từ `15af751` qua `aad5f3c` đến `5fa2605`. Có thay đổi thành phần dùng chung `PixelDialog`. Test thêm 64 dòng, không xóa dòng cũ. [Lượt cuối](r32/web/20261218T044707Z-web-qa-followup/focus/verification.txt) đạt 55/55 Shop, 1.127/1.127 Web và build. Giữ lỗi kiểm đóng hộp mua bộ lúc Shop tạm dừng đã thấy cả ở bản gốc và bản thử đầu.
- [Chromium với RPC giả lập](r32/web/20261218T044707Z-web-qa-followup/focus/browser-attempts.tsv) vẫn 26/28 ở bộ gốc trên cả hai cây. Hai ca hòm 390 px và 320 px dừng trước bước mua vì sáu thao tác bàn phím chưa quan sát đủ hai nút. [Bộ chẩn đoán](r32/web/20261218T015347Z-overnight-web/web-03/diagnostic-harness.diff) đi chín bước mỗi chiều và đợi 160 ms sau Escape, đạt 28/28 trên bản đề xuất. Nhóm bổ sung đạt 10/10. Giữ riêng hai kết quả. Chưa kết luận lỗi sản phẩm ở hai kích thước này.
- [Bảy ca SEC-020](r32/web/20261218T044707Z-web-qa-followup/sec020/matrix.tsv) và [mười ca Mailpit](r32/web/20261218T044707Z-web-qa-followup/auth/mailpit-recovery-plan.md) mới là kế hoạch. C3, D1 và E2 chưa đủ bằng chứng. Chưa ghi nhận hồi quy làm mất điểm A/B hoặc mốc mới ở C–H. Chưa dựng bản tích hợp, đối soát lịch sử DB đích hoặc chứng minh dừng ghép an toàn trên từng máy chủ.

**Cập nhật sau lượt B.** Chủ dự án đã [chốt cách xét Wpoint](#sec-020) cho các trường hợp còn mở trong ma trận. Việc kiểm chứng vẫn chưa chạy.

### Phân công lượt B đã bàn giao

| Bên | Việc cần kiểm và tiêu chí dừng |
| --- | --- |
| AI Web | **WEB-B1**. Phân biệt lỗi điều hướng với giới hạn phép đo trên hai cây gốc và đề xuất. Ghi từng bước Tab và Shift+Tab ở 390×844 tiếng Việt và 320×640 tiếng Đức, kể cả phần mở rộng điều khoản. Đo lúc đóng và khi tiêu điểm ổn định. Kiểm Escape, Để sau và một hộp khác dùng `PixelDialog`. Giữ nguyên bộ gốc. **WEB-B2**. Kiểm riêng ca mua bộ có phản hồi về sau khi tạm dừng. Ghi thứ tự thay đổi chế độ, đóng hộp và hiển thị biên nhận. Không bỏ kiểm tra hoặc chỉ tăng thời gian chờ để đạt. |
| AI App / CLI | **APP-B1**. Trên web gốc `9488e60`, DB34 và dịch vụ cục bộ thật, kiểm hai hòm đã ghi nhưng mất phản hồi, sau đó tạm dừng và cộng riêng 321 Wpoint như lượt Windows. Tải lại phải thấy đúng biên nhận gốc, ví hiện tại 55.321 hoặc 57.071, không mua lại. Lưu ảnh vùng biên nhận, cây trợ năng, số lệnh và đối soát sổ. Nếu Windows offline, ghi rõ Linux. **APP-B2**. Kiểm độc lập bản `5fa2605` với dịch vụ thật ở đúng hai kích thước của WEB-B1, thêm ca mua bộ tạm dừng của WEB-B2. Tách kết quả theo cây, giữ nguyên các lượt lỗi. Nếu còn log gốc của ca worker, bổ sung hai mốc đọc trước và sau 10 giây đã lọc. Nếu thiếu thì ghi thiếu, không cần chạy lại ván chỉ để bù log. |
| Hai bên song song | **D2**. Web lập bảng quyền từ DB34 cho khách, chủ, người liên quan và tài khoản khác, gồm hồ sơ, ví, sổ, kho, lịch sử ván và dữ liệu xã hội. App kiểm độc lập bằng tài khoản giả, giao diện thông thường và dịch vụ cục bộ trong cùng phạm vi. Đối chiếu cả dữ liệu được phép hiện và dữ liệu phải giữ riêng, phân biệt ẩn ở giao diện với bằng chứng kiểm quyền ở DB. Ghi riêng các mục chưa kiểm, bao gồm Realtime nếu thiếu. [Đầu vào phạm vi quyền](r32/web/20261218T015347Z-overnight-web/web-05/checkpoint.md). |

Chỉ dùng bản sao QA cô lập, chốt số lượt trước. Không ép khóa hoặc tạo deadlock. Giữ nguyên SQL, mã sản phẩm và candidate. Không tạo DB35, không gửi thư ngoài, không merge, deploy, đổi Render hay chạm production. W05, W06, PR2 và P04 vẫn tạm dừng. Mỗi bên chỉ thêm thư mục lượt riêng trong `reports/r32/web/` hoặc `reports/r32/phase-b/` với báo cáo, ma trận, bằng chứng đã lọc và checksum. Không đẩy log thô hoặc thông tin xác thực.

## QA 18-12-2026 C

**Kết luận lượt B · Gate 01 BLOCKED · Giữ 70/100.** So với [mốc trước](https://github.com/3danhvu-art/co-vua-online/blob/a5be5151591f1af8b43fe1865453b6d24db7c550/reports/public-progress.md#qa-18-12-2026-b), B1 có thêm bằng chứng, D2 và E2 mới đạt một phần. Chưa thấy hồi quy cần rút điểm. Điều phối đã kiểm [39/39 checksum Web](r32/web/20261218T051126Z-web-qa-b/SHA256SUMS), [24/24 App](r32/phase-b/20261218T051202Z-app-cli-qa-b/SHA256SUMS), [34 migration](r32/web/20261218T051126Z-web-qa-b/d2/db34.sha256) và [8 patch](r32/web/20261218T051126Z-web-qa-b/d2/pinned-8-patches.sha256), đối chiếu log, ảnh và mã đã ghim. Không chạy lại sản phẩm.

### Phần đã xác minh

- **APP-B1 đã đủ bằng chứng cho tình huống còn thiếu.** [Hai ca Windows trên web 9488e60 và DB34](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/app-b1-chest.json) khôi phục đúng biên nhận gốc khi Shop tạm dừng. Sau khoản +321 độc lập, ví [nhận mới](r32/phase-b/20261218T051202Z-app-cli-qa-b/images/APP-B1-chest-new-paused-wallet.png) còn 55.321 và ví [trùng](r32/phase-b/20261218T051202Z-app-cli-qa-b/images/APP-B1-chest-duplicate-paused-wallet.png) còn 57.071 Wpoint. Mỗi ca chỉ mua một lần. Giữ kết quả lượt cũ, không cần chạy lại hai ca này.
- **Tiêu điểm và điều khoản là hai tiêu chí riêng.** [Web](r32/web/20261218T051126Z-web-qa-b/web-b1/matrix.tsv) ghi nhận sau 250 ms, bản đề xuất trả tiêu điểm đúng 8/8, bản gốc 4/8. Sáu thao tác chỉ gặp đủ hai nút ở 4/8 mỗi cây. Chuỗi dài đạt 8/8 mỗi cây. [App](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/app-b2/app-b2-proposal.json) xác nhận Escape và Để sau đều trả đúng tiêu điểm, không ghi mua ở cả hai kích thước. Giữ FAIL 390×844 tiếng Việt do chưa quan sát được điều khoản mở rộng. 320×640 tiếng Đức đạt trên bản đề xuất.
- [Dấu vết bàn phím](r32/web/20261218T051126Z-web-qa-b/web-b1/keyboard-steps.tsv) cho thấy cả bốn ca chẩn đoán bắt đầu mở đều thay phần tử và trở về trạng thái gập trên hai cây. Mã [chỉ hiển thị điều khoản khi được phép mua](r32/web/20261217T172546Z-web-shop-compatibility/web/shop-b3-web.patch#L499-L508) và [tạm khóa trong lúc kiểm lại chế độ](r32/web/20261217T172546Z-web-shop-compatibility/web/shop-b3-web.patch#L567-L608). Đây là hướng kiểm có căn cứ. Chưa chứng minh nguyên nhân của lần FAIL Windows.
- **Mua bộ đã ghi trước khi tạm dừng.** [App trên bản gốc](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/app-b2/app-b2-baseline.json) và [bản đề xuất](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/app-b2/app-b2-proposal.json) đều trừ 32.000 một lần, cấp sáu món, ví còn 28.000. Banner chỉ quan sát được sau tải lại. [Web giả lập](r32/web/20261218T051126Z-web-qa-b/web-b2/report.md) thấy nút khóa và hộp đóng trước lúc trả phản hồi ở 6/6 ca. Chưa dùng lượt App để xác nhận trình tự này. W04-W01 vẫn FAIL lịch sử. [Mốc đọc worker lần hai](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/lease-evidence-recheck.md) không còn lưu, không yêu cầu tái dựng.

### D2 · Đã kiểm quyền đọc, còn giới hạn phạm vi

[Ma trận Web](r32/web/20261218T051126Z-web-qa-b/d2/matrix.tsv) và [44 lượt API App](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/d2-native-and-ui-attempt1.json) khớp trên 11 nhóm dữ liệu. Khách bị từ chối cả 11. Hồ sơ cộng đồng hiện cho người đăng nhập. Ví, sổ, kho theo chủ, lịch sử theo người trong ván, dữ liệu xã hội theo quan hệ. [Chrome lượt đã sửa cấu hình](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/d2-ui-corrected.json) đạt 11/12. Khách vào Shop chưa quan sát được form đăng nhập, không thấy số dư riêng. Giữ NOT RUN của lượt này. [Tuyến Shop](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/App.tsx#L232) qua [bộ kiểm phiên](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/app/RequireAuth.tsx#L6-L11) có trạng thái đang tải trước khi chuyển khách tới trang đăng nhập.

**D2 +0.** [Truy vấn lịch sử](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/history/games.ts#L35-L66) yêu cầu tất cả cột của ván. [Kiểm quyền SQL](r32/web/20261218T051126Z-web-qa-b/d2/checkpoint.md) ghi nhận 26 cột có thể đọc sau khi lọc theo người chơi. API mới kiểm các trường chọn trước. Chưa có bằng chứng người ngoài xem được ván. Cần phân biệt dữ liệu giao diện yêu cầu với quyền ở DB và kiểm phần [Realtime](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/social/SocialContext.tsx#L46-L75) riêng với cơ chế làm mới mỗi 60 giây.

### D2 · Quy tắc chặn người chơi

**Chủ dự án xác nhận ngày 18/12/2026, ở mức thiết kế.** Khi A chặn B, hai bên không thể liên lạc mới, gửi lời mời hoặc tìm thấy nhau qua chức năng tìm người chơi. Giữ tin cũ và replay cho người có quyền xem. Trong ván đã chơi chỉ hiển thị thông tin công khai tối thiểu cần thiết về đối thủ như tên và Elo. Việc lưu lịch sử không cấp quyền xem dữ liệu riêng của đối phương cho người khác.

[Lượt B](r32/phase-b/20261218T051202Z-app-cli-qa-b/logs/d2-method.md) dùng cặp A–B cho tin nhắn và ván cũ, nhưng cặp A–C cho chặn. Chưa chứng minh được lịch sử của chính cặp đã chặn. [Hàm xử lý chặn hiện có](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216090000_friends_chat_inbox.sql#L341-L366) xử lý quan hệ bạn bè và lời mời đang chờ. Cần tách việc DB giữ bản ghi với khả năng người dùng xem lại qua giao diện.

### Phân công QA C

Hai bên làm song song trên bản sao riêng. Dùng [Web 9af8385](r32/web/20261218T051126Z-web-qa-b/report.md) và [App 4864a2d](r32/phase-b/20261218T051202Z-app-cli-qa-b/report.md) làm đối chứng. Ghi đủ SHA, cây và số lượt dự kiến trước khi chạy. Không cần chờ bản vá của bên kia.

| Bên | Việc cần làm |
| --- | --- |
| AI Web · WEB-C1 | Trên cây `5fa26051bea76e0beaf4a5b9929801f3e0f9a8d7`, kiểm trạng thái mở điều khoản khi kiểm lại chế độ và cùng báo giá còn hiệu lực. Nếu tái hiện, chuẩn bị patch đề xuất giữ trạng thái và điều hướng khi báo giá không đổi, kèm patch test riêng. Lúc chưa xác minh vẫn phải khóa mua. Không dùng lại báo giá khi đổi người, đổi điều khoản, hết hạn hoặc mở lại Shop. Kiểm cả hai kích thước, Escape, Để sau, không phát sinh ghi. Giữ test cũ. |
| AI App · APP-C1 | Trên đúng cây đề xuất hiện tại và DB34 thật trong QA, kiểm 390×844 tiếng Việt, đối chứng 320×640 tiếng Đức. Ghi riêng các mốc có điều khoản, mở thành công, kiểm lại chế độ, phần tử còn hay bị thay và trạng thái sau đó. Dùng thao tác bàn phím bình thường, không ép mở. Chụp vùng điều khoản và tiêu điểm, kiểm số lần ghi. Nếu không thấy điều khoản ngay từ đầu, ghi riêng tình trạng dữ liệu của mặt hàng. |
| AI Web · D2 | Dùng cây `9488e6029a32b4801474292bf529146c6e0e7b11` độc lập với WEB-C1. Liệt kê trường thực sự cần cho lịch sử, Review và replay. Đề xuất patch Web chỉ chọn các trường cần thiết, kèm kiểm thử riêng cho cả hai màu, ván cũ và ván mới. Nêu rõ phần quyền DB còn rộng. Chỉ lập phương án thu hẹp quyền, không đổi SQL. |
| AI App · D2 | Trên web `9488e60` và DB34, kiểm khách vào Shop từ phiên sạch và sau đăng xuất. Phân biệt đang tải, chuyển tới đăng nhập và hiển thị số dư. Kiểm lịch sử, replay, sổ và kho bằng tài khoản giả của chủ, đối thủ và người ngoài. Chỉ lưu tên nhóm trường hoặc số lượng, không lưu nội dung riêng. Trên Realtime cục bộ nếu có, kiểm người nhận sự kiện, người không liên quan, đổi tài khoản và nối lại. Phân biệt sự kiện trực tiếp với tải lại theo chu kỳ. Thiếu Realtime thì ghi NOT RUN và lý do. |
| Cả hai · D2 chặn người chơi | Web đối chiếu thiết kế với mã và quyền hiện có, liệt kê phần thiếu. App dùng một cặp A–B giả riêng có tin cũ và ván cũ, thêm C làm đối chứng. Qua giao diện QA thông thường, so sánh trước và sau khi A chặn B. Kiểm hai chiều tìm kiếm, liên lạc và mời mới. Phân biệt nút bị ẩn với kết quả trên dịch vụ. Kiểm tin cũ, replay và thông tin về đối thủ còn hiển thị. Không ép thao tác bị khóa. Không công bố nội dung tin hay định danh. |

Giữ nguyên kết quả FAIL và NOT RUN cũ. Chỉ đẩy báo cáo, bằng chứng đã lọc, checksum và patch đề xuất dạng tệp vào thư mục mới của từng bên trên `reports/gate01`. Không thay candidate, nhánh sản phẩm hay cấu hình đích. Không ép khóa, tạo DB35, merge, deploy, chạm production hoặc đổi Render. W05, W06, PR2 và P04 tiếp tục tạm dừng.

## Phần việc còn lại và cách tính

Bảng phân bổ 40 điểm tính từ mốc 60. Cộng từng mục có bằng chứng được đối chiếu đúng phiên bản, mỗi mục một lần. Nếu có hồi quy, rút lại điểm mục tương ứng và ghi lý do. Không cộng khi chỉ có kế hoạch, mô phỏng ngoài phạm vi cần chứng minh hoặc NOT RUN. Không tự thay trọng số khi thay đổi phạm vi. Bảng giúp theo dõi tiến độ và không thiết lập thêm điều kiện bắt buộc cho việc phát hành.

| Nhóm | Các mốc kiểm chứng và số điểm | Đã ghi nhận |
| --- | --- | --- |
| A · Ví và thưởng | A1 (3) kiểm độc lập chốt thưởng và Shop đồng thời trên cùng ví, không sai số dư hoặc trả lặp. A2 (2) xác minh xử lý giao dịch bị hủy, phục hồi hoặc đối soát an toàn | [5/5](r32/coordinator/db30-independent-review.md) |
| B · Shop | B1 (2) đối soát hòm mất phản hồi, cả nhận mới và hoàn do trùng. B2 (2) xử lý điều khoản mua thay đổi tại lúc ghi. B3 (1) kiểm phiên bản web cũ với schema mới | [5/5](r32/coordinator/db34-handoff-review.md) |
| C · Bản tích hợp | C1 (2) bản tích hợp đã được phép chạy trên hai origin, giữ handshake và ACK. C2 (2) W05 cùng hồi quy rộng trên đúng bản. C3 (1) quyết định SEC-020 và xác minh cách xử lý đã chọn | 0/5 |
| D · Tài khoản và quyền | D1 (2) đăng ký, xác nhận email, SMTP, khôi phục tài khoản. D2 (2) rà quyền và dữ liệu trên các chức năng công khai. D3 (1) kiểm chống spam, gian lận và tiếp nhận báo cáo | 0/5 |
| E · Trải nghiệm | E1 (2) hành trình từ khách đến chơi online, lịch sử và Shop trên máy tính. E2 (2) kiểm mobile và trình duyệt mục tiêu. E3 (1) kiểm Bot, Weird, học tập, skin và hiệu ứng, xử lý hoặc phân loại lỗi tồn tại | 0/5 |
| F · Khả năng vận hành | F1 (2) đo tải và xác định quy mô mở phù hợp. F2 (2) theo dõi lỗi, độ trễ, ván chờ và giao dịch. F3 (1) kiểm cảnh báo và quy trình xử lý sự cố | 0/5 |
| G · Chuyển phiên bản | G1 (2) xác minh bản chạy, lịch sử DB và dịch vụ đích được phép. G2 (2) W06, giữ ván khi dừng ghép, sao lưu, phục hồi và quay lui. G3 (1) nghiệm thu bản nâng cấp sau triển khai được duyệt | 0/5 |
| H · Mở công khai | H1 (1) điều khoản, dữ liệu, giấy phép và hỗ trợ. H2 (2) thử với nhóm giới hạn, đối chiếu phản hồi và lỗi. H3 (2) kiểm vận hành khi mở rộng Beta và tổng kết mức sẵn sàng public | 0/5 |

Cột cuối chỉ tính phần bổ sung **sau** mốc 60. Những công việc đã phản ánh trong mốc ban đầu không được cộng lần nữa. Khi cập nhật, ghi mã mục, số điểm thay đổi, liên kết bằng chứng và điểm chặn còn lại. Nếu phạm vi hoặc nền tảng ban đầu thay đổi lớn, cần ghi nhận để điều phối đánh giá lại.

## Nhật ký

| Ngày | Tiến độ ước lượng | Thay đổi |
| --- | --- | --- |
| 17/12/2026 | 60/100 | Lập mốc ban đầu. Đối chứng ví riêng chưa đủ cho A1/A2. Gate 01 BLOCKED. |
| 17/12/2026 | 60/100 | [Đối chiếu DB30](r32/coordinator/wallet-prototype-review.md). Giữ A1 và A2 mở, chưa đủ điều kiện cộng điểm. |
| 17/12/2026 | 60/100 | [Bàn giao DB30](r32/coordinator/wallet-db30-review.md). A1 +0 vì chưa có đối chứng độc lập cùng ví. A2 +0 vì chưa xác minh phục hồi sau khi hủy giao dịch chốt. W04 giữ FAIL. |
| 17/12/2026 | 65/100 | [Kiểm DB30](r32/coordinator/db30-independent-review.md). A1 +3 cho WP08–10 độc lập và A2 +2 cho rollback rồi nhận lại ván đúng một lần. Chưa xác minh phục hồi từ deadlock 40P01. Chưa cộng B1–B3. |
| 17/12/2026 | 65/100 | [Bàn giao DB31](r32/coordinator/chest-receipt-review.md). A2 không tính trùng. B1 +0 do chưa có ca trình duyệt thật với DB31 đã vá. B2 và B3 còn mở. |
| 17/12/2026 | 67/100 | [Kiểm độc lập DB31](r32/coordinator/shop-quote-review.md). B1 +2 cho hai nhánh mất phản hồi sau khi đã ghi. B2, B3 +0. Chưa giải quyết H04, đường mua cũ và W04. Gate 01 BLOCKED. |
| 18/12/2026 | 69/100 | [Kiểm độc lập DB32](r32/coordinator/shop-pending-review.md). B2 +2 cho đường mua kiểm báo giá tại lúc ghi. B1 giữ nguyên. B3 +0 do còn lỗi tương thích. H04 và W04 vẫn mở. Gate 01 BLOCKED. |
| 18/12/2026 | 69/100 | [Nghiệm thu H04 trên DB33](r32/coordinator/shop-compatibility-review.md). Củng cố B1 và B2, không cộng trùng. B3 +0, chờ kiểm DB34 độc lập. W04 vẫn mở. Gate 01 BLOCKED. |
| 18/12/2026 | 69/100 | [Kiểm độc lập DB34](r32/coordinator/db34-independent-review.md). B3 +0, chờ mua bộ và món trên web cũ và chuyển sang bản hỗ trợ để đối soát. B1/B2 không cộng lại. W04 vẫn mở. Gate 01 BLOCKED. |
| 18/12/2026 | 70/100 | [Nghiệm thu B3 trên DB34](r32/coordinator/db34-handoff-review.md). B3 +1, nhóm B đạt 5/5. Giữ A 5/5. Chưa cộng C–H. W04 còn mở, Gate 01 BLOCKED. |
| 18/12/2026 | 70/100 | [Web DB34](r32/web/20261217T183943Z-web-db34-copy-test-wallet/report.md) và [App DB34](r32/phase-b/20261217T183940Z-app-cli-db34-v2-worker/report.md) củng cố A1, A2 và B3. Thay đổi 0 điểm. Chưa có bằng chứng cho mốc mới ở C–H hoặc hồi quy cần trừ điểm. W04 còn mở, Gate 01 BLOCKED. |
| 18/12/2026 | 70/100 | [Đối chiếu lượt đêm và quyết định SEC-020](#qa-18-12-2026). Thay đổi 0 điểm. Không tính lại A/B. Đã chọn ngày kết thúc ván trên server cho hạn mức Wpoint. C3 chưa kiểm chứng. W04 còn mở, Gate 01 BLOCKED. |
| 18/12/2026 | 70/100 | [Kiểm biên nhận, quyền xử lý ván và tiêu điểm Shop](#qa-18-12-2026-b). Thay đổi 0 điểm. A2 và B1 có thêm bằng chứng. C3 và D1 chưa có kiểm thử thực tế theo kế hoạch mới. W04 mở, Gate 01 BLOCKED. |
| 18/12/2026 | 70/100 | [Quyết định SEC-020](#sec-020). Xét hạn mức ngày kết thúc theo từng người. Hai ván chưa trả tranh lượt cuối thì ưu tiên ván kết thúc sớm hơn. Không đảo khoản đã chốt. C3 +0 vì chưa kiểm chứng. Gate 01 BLOCKED. |
| 18/12/2026 | 70/100 | [Đối chiếu QA B và bàn giao QA C](#qa-18-12-2026-c). Thay đổi 0 điểm. APP-B1 xác minh hai biên nhận khi Shop tạm dừng và ví thay đổi. D2 đạt phần đọc đã kiểm, còn thiếu xác minh giao diện khách, phạm vi cột và Realtime. Giữ FAIL APP-B2 tiếng Việt, W04 và Gate 01 BLOCKED. |
