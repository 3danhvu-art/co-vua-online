# Gate 01 R3.2 · Kiểm chuyển web cũ và đối soát Shop DB34

**Gate 01 vẫn BLOCKED.** [Ma trận cuối](matrix.csv): **16 PASS, 0 FAIL, 6 NOT RUN**. Đây là kiểm App/CLI, không phải phê duyệt phát hành. [Phân công điều phối tại 46460d4](https://github.com/3danhvu-art/co-vua-online/blob/46460d42f9280e3cb5c497abc96f62cf12f7a9d7/reports/r32/coordinator/db34-independent-review.md) là đầu nhánh đã đọc trước khi bắt đầu. Dùng lại [bằng chứng DB34 vòng trước](https://github.com/3danhvu-art/co-vua-online/blob/e03d3ce66580206155f1d52415dd73186126080c/reports/r32/phase-b/20261217T174940Z-app-cli-db34-compatibility-independent/report.md) cho các tổ hợp hòm và mode đã kiểm; không tính lại. Không áp patch câu chữ của Web, không tạo DB35, không tự đổi điểm B3.

Kiểm [8/8 patch nguyên byte Git](provenance.json) theo thứ tự DB31–DB34, xác minh trên Windows và qua raw bytes GitHub. SQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, 34 SQL; web #112 tại `19967977a38fafa9b2faffea4bf867ac34eb0462` và các cây đã ghim; web DB34 `9488e6029a32b4801474292bf529146c6e0e7b11` (riêng `web/` `cf21953e0362ae4738cceab60f3cff101ff19fdd`). Windows Docker private, Chrome qua loopback, GoTrue/PostgREST/PostgreSQL thật, tài khoản giả. Chỉ DB dùng một lần; các lần chạy lỗi được giữ tách khỏi kết quả sản phẩm.

## Tám ca bộ/món cũ: không ghi tiền, UI vẫn báo lỗi chung

Trên DB34 và Chrome thật, cả `#112` nguyên bản và web DB31 đều được thử đủ 2 loại mua × 2 chế độ. Từng ca: tài khoản giả có 60.000 Wpoint, chưa sở hữu món, nút Buy có thể bấm. Xác nhận một lần, thực gửi đúng một RPC cũ không có UUID cho đường mua này. PostgREST thật trả **HTTP 500/P0B30** cả lúc `paused` lẫn `quoted_only`. Không thấy xin báo giá, gọi v2, tự chuyển đường mua, hoặc thêm hàng sổ/quyền sở hữu. Số dư vẫn 60.000, hàng sổ nạp fixture giữ nguyên. Từng trường hợp được đối chiếu lại từ phiên độc lập. Đây là **PASS chặn ghi**, không phải môi trường mua được. Cả hai bản chỉ hiện lỗi chung.

Đọc mã [Shop #112 gốc](https://github.com/3danhvu-art/co-vua-online/blob/19967977a38fafa9b2faffea4bf867ac34eb0462/web/src/shop/shopV2.ts) cũng tách rõ: `buy_bundle` gửi mã bộ, `buy_shop_item` gửi mã món; chỉ hòm gọi `open_chest` với UUID mới. “Có UUID trong request hòm” không tương đương “có mã lưu qua cập nhật”.

[Log tám ca Chrome](legacy-bundle-item.json) và [kiểm dọn môi trường](legacy-cleanup.json). Trong ca được đo, bộ Minimalist giá 32.000; món lẻ là avatar Pet Board giá 800. Thông báo “That didn't work. Try again later.” không nói nên cập nhật; thử lại ở client cũ không phải cách phục hồi được chứng minh.

## Cùng phiên cập nhật từ mã đang chờ

[DB31](db34-handoff.json), [DB32 và DB33](db34-handoff-retry.json): đủ **3/3** trên cùng DB34, Chrome và GoTrue/PostgREST thật. Ca DB31 bắt đầu `paused`: hòm qua `open_chest_with_receipt` nhận `shop_paused`. Ca DB32 và DB33 bắt đầu `quoted_only`: hòm qua `checkout_shop_quote` v1 nhận `shop_update_required`, sau đó chuyển `paused` trước khi cập nhật web. Mỗi ca gửi đúng một lệnh ban đầu và **tự ứng dụng cũ** lưu mã hòm. Chuyển bản phục vụ web trên cùng origin, cùng hồ sơ và cùng tài khoản, không chèn, thay hoặc xóa ID trong bộ nhớ.

1. Reload với web DB34 thực hiện đúng **1 lần đọc theo mã cũ**, 0 mua, 0 resolver, 0 xin báo giá; vẫn chưa có giao dịch.
2. Mở hộp **Kết thúc chờ** chưa tạo dấu hủy. Chỉ sau lần **xác nhận riêng** trong `paused`, phiên SQL độc lập mới thấy đúng **một** dấu hủy theo mã cũ. [Chrome hiện không bị trừ Wpoint](db34-handoff-paused-cancel.png). Reload tiếp chỉ 1 lượt đọc, không gửi mua hoặc resolver.
3. Sau khi phiên khác xác nhận mở lại, lần gửi muộn **tuần tự bằng đúng yêu cầu cũ đã quan sát**, chính chủ, cùng ID, nhận HTTP 200 `cancelled` với đúng mã. Dấu hủy vẫn một, ví 60.000, sổ và kho nguyên trạng ở cả ba ca. Đây là gửi lại hợp lệ trong QA sau hủy, không chứng minh hai lệnh xử lý chồng nhau.

Giữ lượt chính thoát 1: DB31 đã đạt, hai dòng DB32/DB33 ban đầu chưa xác nhận được ID do bộ kiểm nhìn sai vùng lưu (hòm dùng vùng hòm kể cả khi gọi v1). Sửa **chỉ phép đọc của harness**, không đổi sản phẩm hoặc bộ nhớ trình duyệt. Lượt chạy lại hai ca thoát 0; ghi rõ kiểm hòm, không suy sang mã chờ của mọi bộ/món.

## Cập nhật cùng phiên khi đã ghi tiền, hoặc bản cũ không giữ mã

Các ca chuyển đúng web phục vụ trên **cùng origin, tài khoản và hồ sơ Chrome**; không chèn hoặc xóa mã lưu. Phân biệt hai mức đối soát:

| Bản cũ và tình huống | Sau cập nhật sang web DB34 |
| --- | --- |
| DB31 đã thực sự mua hòm trên DB33 | Một khoản trừ 5.000, một món, ví 55.000; web DB31 lưu đúng ID gốc. Nâng DB dùng một lần khi đã yên rồi thêm khoản thử riêng +321. Reload cùng phiên đọc đúng biên nhận theo ID một lần, không mua hoặc gửi resolver. Ví hiện tại **55.321**, hiển thị 3 dòng lịch sử và một món đã có. |
| #112 nguyên bản đã thực sự mua hòm | UUID có trong lệnh gốc nhưng quan sát không thấy được lưu trong local/sessionStorage. Cùng phiên cập nhật đọc được ví 55.000, lịch sử 2 dòng và một món trong kho. Không tự tạo truy vấn biên nhận theo mã hoặc suy diễn nút hủy. |
| R3.2 gọi `buy_skin` | Lệnh cũ không có UUID và trả P0002, không trừ; sau cập nhật ví 60.000, lịch sử nạp fixture còn một dòng và mở được kho. Không đoán biên nhận; không mở lại RPC mua cũ. |

Người dùng phiên bản không còn mã có thể cập nhật đúng site rồi xem ví, lịch sử và kho **trước khi cân nhắc mua lại**. Số tiền trên sổ không đủ để suy ra chính xác món trúng hoặc dùng quyền hủy bằng UUID. Ngoại lệ này không phải một ca khôi phục biên nhận thành công.

[Bằng chứng 3/3 cùng phiên: giao dịch đã trả tiền, #112 và R3.2](paid-handoff.json).

## Hộp báo giá mở suốt khi dừng và mở lại

[Chrome thật, không tải lại](chrome-db34-primary-B3-no-reload-focus.json) giữ cùng hộp thoại và báo giá cũ còn hạn. Phiên độc lập xác nhận `paused` revision 2 rồi `quoted_only` revision 3. Chrome thấy lần đọc chế độ sau khoảng 17 giây ở mỗi bước; nút xác nhận cũ **khóa ở cả hai bước**, không gửi checkout phụ. Sau lấy báo giá mới và xác nhận riêng, v2 trừ 5.000 đúng một lần, cấp một món, ví 55.000. Tổng: 4 lần đọc chế độ, 2 lần xin báo giá, 1 checkout. Lần thử chuyển tab không ghi nhận sự kiện `focus` hay `visibilitychange`; kết quả phù hợp với cơ chế kiểm tra định kỳ, **không chứng minh** lần đọc do focus gây ra.

## Tái lập, giới hạn và bàn giao

- Dựng web/SQL từ đúng cây ghim trên các bản sao cô lập. Dùng tài khoản giả đủ tiền, chưa có món cho tám ca; so sánh RPC và ảnh chụp trạng thái nghiệp vụ từ ví/sổ/kho trước/sau trên phiên độc lập.
- Khi kiểm cập nhật giữ origin/profile/tài khoản và chỉ thay web phục vụ. Không đặt ID giả. Đối chiếu sau reload, rồi kiểm bước mở hộp riêng với xác nhận resolver trong pause, dấu hủy sau commit và gửi lại lệnh gốc khi đã mở. Nhánh đã ghi tiền kiểm cả ví hiện tại sau khoản cộng riêng.
- Không suy ra hàng chờ môi trường đích đã rỗng, DB33 còn ghi trong lúc chuyển schema, DB34 có hai giao dịch chồng nhau hoặc Worker ranked thật đã qua. W04 lịch sử không đổi. R3.2 vẫn **FAIL** khả năng mua Horrorfic từ lượt trước, không biến phép kiểm cập nhật/tra cứu thành PASS mua hàng.
- [Hướng dẫn chuyển client do AI Web bàn giao](https://github.com/3danhvu-art/co-vua-online/blob/7b5315fad07b1830e68e3f5344a899764c63d94c/reports/r32/web/20261217T181920Z-web-db34-copy-handoff/report.md) tách riêng. Không áp patch câu chữ. Đã dọn runtime QA riêng, staging sẵn có vẫn khỏe. [SHA256SUMS](SHA256SUMS) băm bằng chứng đã lọc. Không merge, deploy, đổi Render, hạ DB hay chạm production. W05/PR2/P04 dừng; bàn giao điều phối, không tự đóng B3.
