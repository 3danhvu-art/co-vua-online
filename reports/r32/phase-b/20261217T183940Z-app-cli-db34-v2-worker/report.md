# Gate 01 R3.2 · Shop v2 và worker Stockfish thật trên DB34

**Gate 01 vẫn BLOCKED; W04-W01 lịch sử vẫn FAIL.** [Ma trận lượt này](matrix.csv): **7 PASS, 0 FAIL, 5 NOT RUN**. [Quyết định điều phối ffad9e0](https://github.com/3danhvu-art/co-vua-online/blob/ffad9e0ea333c63c04ae8dfa49c8cd80aea2756d/reports/r32/coordinator/db34-handoff-review.md) là đầu nhánh đã đọc. B3 đã được điều phối nghiệm thu trong phạm vi tương thích; lượt này không cộng lại điểm A/B và không thay đổi trạng thái phát hành.

## Đầu vào

Đã đối chiếu [8 patch DB31–DB34, patch R3.2 và patch SQL DB30](provenance.json) theo byte Git thực và SHA-256 trên Windows. Native SQL DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, PostgreSQL 17.12 dùng một lần. Worker R3.2 trên gốc `6ba0e71b3dfab25d5df29201c4aead58c51c7d82`, cây `da0c1119c77e6cb381c0a1ec07481c92220bf996`. Cây web DB34 gốc `9488e6029a32b4801474292bf529146c6e0e7b11` được dùng riêng, không ghép logic app của R3.2 với web #112 và không áp patch câu chữ/test mới. Windows Docker cô lập, tài khoản giả, đường dịch vụ không ra production.

Kế hoạch chạy hữu hạn: một đối chứng tuần tự bộ, một ca bộ cùng ví khi worker đang chạy bình thường; có thể bổ sung đúng một ca món và một ca hòm với fixture độc lập. Không ép giao dịch trùng thời điểm, không tiêm lock, không đổi lease, không chạy tới khi đạt. Kết quả phải phân biệt HTTP/RPC với khoảng thực thi SQL.

## Đối chứng tuần tự: bộ Minimalist + ván ranked thật

[Runner tuần tự](db34-worker-seq-result.json) thoát 0. Shop dùng **API có đăng nhập GoTrue → PostgREST**, lấy báo giá và v2 thật; không dùng Chrome cho ca worker. Ván hòa hợp lệ 20 lượt đơn, 5+3, được nạp qua recorder gốc với SAN hợp lệ, không phải hai người chơi đánh live qua socket. Worker R3.2 gọi Stockfish 19 Lite Single thật, review **14 vị trí**, một lần nhận, một lần hoàn thành. Không chốt tay.

Từ **60.000 / 0**, đúng một khoản **−32.000**, sáu món Minimalist; rồi đúng **+25 / +25**, Elo vẫn 1200/1200, ví **28.025 / 25**. Lịch sử có đúng một ván ở trạng thái reviewed/confirmed. Gửi lại đúng ID checkout và ID ván giữ nguyên kết quả; chính chủ đọc được sổ/kho, đọc lại sau 10 giây vẫn ổn.

Đồng hồ đơn điệu của **cùng gateway QA**: checkout 5.570,536–5.650,034 ms; RPC chốt của worker 31.261,376–31.297,518 ms tính từ mốc gateway. **0 ms chồng RPC**. Snapshot PostgreSQL độc lập xác nhận kết quả đã commit; không đo khoảng thân lệnh SQL hay thời điểm khóa.

## Cùng ví khi worker đang chấm trong luồng bình thường

[Runner một ca bộ theo ngân sách đã chốt](worker-normal.json) thoát 0. [Lượt preflight](worker-normal-preflight.json) dừng trước khi tạo fixture vì bridge riêng chưa sẵn sàng; không phải một lần mua, một lần chấm hay lỗi sản phẩm. Ca thật là một ván hòa 20 lượt đơn 5+3, Elo 1200/1200; dùng API Shop xác thực, không Chrome hay ván socket live. Worker thực chấm 14 vị trí, chỉ một lần nhận/chốt. Từ 60.000 / 0, đúng một khoản trừ 32.000, sáu món, hai khoản +25; số dư cuối **28.025 / 25**, Elo 1200/1200. Một ván reviewed/confirmed, bằng chứng chính chủ, snapshot riêng và kiểm lại sau 10 giây không phát sinh gì khi gửi lại cùng ID.

Theo **cùng đồng hồ đơn điệu tại gateway**, worker nhận xong ở 13.844,898 ms. Quote 13.904,118–13.920,644 ms; checkout v2 14.314,187–14.337,406 ms. RPC chốt 31.284,844–31.298,323 ms. Như vậy mua **trong khoảng worker đã nhận và đang xử lý ván**, nhưng checkout xong trước khi RPC chốt bắt đầu, **0 ms chồng hai RPC ghi**. Không đo khoảng thực thi SQL; không tuyên bố đã qua trường hợp hai giao dịch thật chồng nhau. Các mốc gửi/nhận của caller Windows dùng gốc thời gian riêng, không trừ trực tiếp cho đồng hồ gateway.

## Bổ sung: món lẻ và hòm, mỗi loại một lượt mua

| Vật phẩm thực từ báo giá v2 | Thay đổi kinh tế và ví cuối A / B | RPC v2 và RPC chốt, cùng đồng hồ của từng ca |
| --- | --- | --- |
| [Avatar Sakura](db34-v2-item-chest.json) | **−1.400**, đúng một avatar, không hoàn; mỗi bên +25 → **58.625 / 25**. | Checkout 34–63 ms, hoàn thành worker 13.273–13.288 ms; 0 ms chồng. |
| [Hòm Common](db34-v2-chest.json) | **−5.000**, không hoàn, một khung Pet Board; mỗi bên +25 → **55.025 / 25**. | Checkout 26–53 ms, hoàn thành worker 13.162–13.179 ms; 0 ms chồng. |

Mỗi ca có cặp tài khoản/fixture khác, ván hòa ranked hợp lệ 20 lượt đơn, worker thật chấm 14 vị trí trong một lần thử. Chính chủ tra cứu và gửi lại nguyên mã checkout/mã ván không ghi thêm; đọc lại sau 10 giây không thay đổi. Món lẻ thực tế là 1.400, không dùng giá món 4.000 của fixture Web. Hòm dùng kệ có sẵn, không chỉnh tỷ lệ. Lượt đầu kệ fixture không có hòm nên **chưa gửi mua hay nạp ván cho ca hòm**; giữ dòng NOT RUN đó trong log ban đầu, tiến hành đúng một ca hòm trên tài khoản giả khác có mặt hàng. Không tạo thêm lần mua để chọn kết quả quay. Hai bản ghi này lấy mốc `Date.now` tương đối trong từng container, không gộp đồng hồ hay coi mốc quan sát đã commit là thời điểm commit nội bộ.

[Lỗi khởi tạo riêng](worker-extras-setup-first.json) do tên giả trùng trong GoTrue (23505), xảy ra trước khi gửi ván hoặc checkout. Sửa dữ liệu QA và giữ bản ghi đó; không phải lỗi thanh toán hay deadlock. Các lượt nghiệp vụ cuối thoát 0.

## Bổ sung độc lập: bộ v1 đang chờ khi cập nhật

[DB32 và DB33 → web DB34: 2/2 đạt](db34-bundle-handoff.json) trên Chrome thật. Cả hai ca dùng **bộ Minimalist** và vùng lưu **riêng cho bộ/món**, không lặp ca hòm. Web cũ gửi một v1 và nhận `shop_update_required`. Khi đổi web cùng origin, hồ sơ và tài khoản, web DB34 giữ ID cũ, chỉ đọc một lần; không xin báo giá, checkout hay tự hủy. Trong `paused`, mở hộp chưa ghi dấu hủy; xác nhận riêng tạo đúng một dấu. Reload chỉ đọc. Khi mở lại, lần thử tuần tự cùng chủ và mã nhận đúng `cancelled`. Cả hai ví vẫn 60.000, sổ/kho không đổi. Không suy ra ca *món lẻ đang chờ* đã chạy, cũng không cộng lại B3.

## Tái lập, giới hạn và bàn giao

1. Dùng nguồn đã ghim, dựng SQL DB34 đủ 34 migration và tiến trình worker R3.2 riêng. Dùng GoTrue và PostgREST thật; giữ Chrome riêng cho kiểm chuyển web. Chỉ mở `quoted_only` qua quản trị cục bộ của DB dùng một lần. Dùng cặp người chơi giả Elo 1200/1200, ví 60.000/0, ván hòa hợp lệ 20 lượt đơn. Với ca tuần tự, ghi nhận mua xong trước worker chốt; với ca bình thường enqueue qua recorder và để worker xử lý độc lập với thao tác mua. Không dùng đồng hồ của worker làm điều kiện kích hoạt mua, ép khóa hoặc thử lại trên DB29.
2. Lấy báo giá thuộc phiên hiện tại và ghi qua v2 một lần. Đếm riêng lượt RPC, ví/sổ/vật phẩm, xác nhận ván và biên nhận. Tách mốc người dùng nhận phản hồi khỏi snapshot thấy dữ liệu đã commit. Kiểm lại cùng ID và sau ổn định; không sửa lease, chốt tay hay điều chỉnh Elo để làm đúng kỳ vọng.
3. Bốn ca worker có các **RPC ghi quan sát được không chồng nhau**; dữ liệu không chứng minh chồng SQL/khóa trên worker thật. [Kết quả song song AI Web](https://github.com/3danhvu-art/co-vua-online/blob/285796b05c05e7415f686cb8cacd8a1bc0f195df/reports/r32/web/20261217T183943Z-web-db34-copy-test-wallet/report.md) đo SQL với kết quả chấm fixture, **không phải** worker Stockfish thật; không trộn hoặc cộng các ca đó vào App. Không quan sát `40P01` trong các ca DB34 này. Phục hồi từ `40P01` và nguyên nhân lần W04 lịch sử chưa được kiểm lại.
4. Đã dọn tài nguyên thử riêng, staging sẵn có khỏe. Log lỗi khởi tạo và dòng hàng không có trên kệ được giữ riêng; không có thông tin người chơi thật hay khóa. [SHA256SUMS](SHA256SUMS) dùng để đối chiếu báo cáo. Không sửa ứng dụng/candidate hay nhánh sản phẩm; không merge, deploy, chạm production hoặc Render. W05, PR2 và P04 vẫn dừng.
