# Gate 01 R3.2 · Kiểm độc lập biên nhận hòm trên DB31

**Gate 01 vẫn BLOCKED.** Ma trận: **17 PASS, 2 FAIL, 7 NOT RUN**. Hai dòng FAIL là timeout H05 lần đầu (chưa xác định nguyên nhân) và lỗi API mua skin cũ. Đây là bằng chứng QA App/CLI trên staging cô lập, không phải phê duyệt phát hành. Quyết định đầu vào: [4182b85](https://github.com/3danhvu-art/co-vua-online/blob/4182b854a8b02edf5a08a9ab9ccc5fb2adca776e/reports/r32/coordinator/chest-receipt-review.md). Hai bản vá lấy nguyên byte từ [gói Web tại 2be694b](https://github.com/3danhvu-art/co-vua-online/tree/2be694bf4eadf382ac6880a1be16e091bccc6929/reports/r32/web/20261217T152619Z-web-chest-receipt). Không áp đề xuất giá Q01–Q04, sửa candidate R3.2, 30 migration trước đó hay nhánh sản phẩm. Không merge, deploy, thay Render, truy cập production hoặc chuyển W05/PR2/P04.

## Chrome thật: hai ca mất phản hồi sau khi giao dịch đã ghi

Trong mỗi ca có **1 xác nhận, 1 lần gửi ở lớp ứng dụng, 1 ID**; gateway thấy 2 phản hồi upstream thành công cùng ID và giữ cả hai khỏi trình duyệt. Không suy ra 2 giao dịch. Trước phục hồi, Chrome hiển thị đang kiểm tra, ví còn 60.000 tạm thời, không báo thất bại sai và không cho mở tiếp.

| Ca | Kết quả đối chiếu DB và Chrome |
| --- | --- |
| H01, ACK bình thường | Hòm 5.000, món trùng hoàn 1.750, ví 56.750; lịch sử và kho khớp. |
| H02, trùng | Một lần trừ 5.000, một lần hoàn 1.750, không thêm món, ví 56.750. [Trạng thái chờ](H02-pending.png) → [Check again đọc đúng biên nhận](H02-manual-receipt.png). Kiểm tra và reload mỗi thao tác chỉ đọc một lần, không ghi. |
| H03, món mới | Một lần trừ 5.000, không hoàn, đúng một khung Pet Board, ví 55.000. [Reload đọc được kết quả](H03-reload-receipt.png) với 1 lượt đọc, 0 lần gửi lệnh mua. Màn chờ H03 giống ảnh H02 từng byte, không đăng ảnh trùng. |
| H02-fast, đối chứng riêng | Chỉ giữ phản hồi đầu; lượt truyền lại cùng ID nhận biên nhận ngay. 0 lượt đọc biên nhận, hạch toán vẫn chỉ một lần, ví 56.750. Không dùng ca này để tính che phủ reload. |
| H04, chưa tới DB và đọc lỗi/chưa có biên nhận | Không thay đổi hạch toán, ví 60.000, vẫn khóa mở hòm. Đây là không tự mua lại; **người dùng chưa có lối thoát rõ** khi không có kết quả xác định. |
| H06, khoản cộng đến sau | Biên nhận cũ ghi 56.750, cộng thử 321 thành 57.071. Reload giữ đúng 57.071. Chỉ xác nhận mới tạo ID mới; sau trừ/hoàn đúng còn 53.821. |

Chrome 159.0.8154.60 trên Windows; GoTrue 2.199.0, PostgREST 16.7 và PostgreSQL 17.12 thật. Xem [lượt chính](chrome-db31.json) và [lượt bổ sung](chrome-db31-supplement.json). Đối chiếu lịch sử, ví, kho và biên nhận bằng tài khoản giả; không thay tỷ lệ quay. Ảnh chỉ cắt vùng trạng thái, không chứa thông tin tài khoản.

## DB30 có dữ liệu → DB31

[5 kiểm tra SQL độc lập đạt](sql-upgrade.json). Sau khi áp đúng migration số 31 trên **cùng DB thử**, dấu vân tay các hàng ví, sổ, `user_items` và `user_skins` không đổi. Không sinh hàng biên nhận cho giao dịch cũ. Chính chủ đọc dữ liệu cũ dạng `legacy`: trừ 5.000, hoàn 1.750, không đoán món trúng. Một lượt mở mới qua GoTrue/PostgREST trả `committed`, ví 55.000, đúng một lượt trừ và một món; đọc lại và gửi lại cùng ID giữ nguyên kết quả/số dư/kho.

Kiểm catalog: schema và bảng tư không có quyền hiệu lực cho các role ứng dụng; RLS bật, không policy mở; các RPC tư không cấp EXECUTE, ba RPC công khai chỉ cấp cho authenticated trong các role được kiểm. Tra cứu biên nhận và sổ đều lọc theo `auth.uid()` ở mã đã áp. Đây là kiểm cấu hình, mã và luồng chính chủ; không có thử truy cập trái quyền qua runtime. Lỗi khởi tạo tài khoản giả và lỗi quoting của harness Windows được tách khỏi kết quả sản phẩm, xem JSON.

## H05: tách lần lỗi và phạm vi kiểm lại

Lượt chính thoát mã 1: H05 gặp `TimeoutError`, log giữ nguyên và không đủ để xác định nguyên nhân. Không thay thành PASS. Lượt bổ sung thoát 0: hai tab dùng chung hồ sơ và phiên đăng nhập; chỉ tab A xác nhận, tab B đọc biên nhận một lần từ sự kiện thay đổi lưu trữ, không ghi. Đăng xuất rồi đăng nhập tài khoản B trên cùng hồ sơ không hiện biên nhận A, không gửi truy vấn biên nhận, ví B còn 60.000; khi quay lại A, Chrome đọc và hiện lại đúng kết quả, không mua. Chưa chạy hai lần xác nhận đồng thời, đổi kệ, dùng lại cùng ID với loại hòm khác, hoặc giao diện cho giao dịch cũ chỉ còn trong sổ. Mã SQL có ràng buộc loại hòm cho biên nhận đã ghi, nhưng đây không phải kết quả thử ở runtime.

## B3: tương thích và quay lui

[Bằng chứng và mã thoát từng lượt](b3-compatibility.json).

| Kết hợp | Kết quả |
| --- | --- |
| #112 nguyên bản + DB31 | Mở hòm qua RPC cũ thành công; một lần trừ 5.000 và hoàn 1.750, ví 56.750, không cấp thêm. Bản cũ không phục hồi bảng kết quả sau reload; biên nhận DB31 vẫn đọc được bởi chính chủ. |
| #112 có patch + DB30 | **PASS về không ghi sai, không tương thích để mở hòm.** Một lần xác nhận trả HTTP 404/PGRST202 vì thiếu RPC mới. Kiểm tra và reload cũng không tìm thấy RPC đọc. Không chuyển sang RPC cũ; không thay đổi ví 60.000, sổ hoặc kho. Chrome vẫn ở trạng thái chờ. |
| #112 có patch + DB31 | Một lần mở hợp lệ, ví 55.000, đúng một khung Pet Board, không hoàn. Reload giữ được bảng kết quả. Chuyển Chrome về frontend #112 nguyên bản, để DB ở 31: ví/biên nhận giữ nguyên, không mua thêm; frontend cũ không có bảng biên nhận. Đây là quay lui frontend, **không** hạ DB31 xuống DB30. |
| R3.2 + DB31 | **FAIL tương thích tại RPC, chưa chạy UI R3.2:** Shop niêm yết Horrorfic 40.000 nhưng `buy_skin` cũ trả HTTP 500/P0002; ví 60.000, sổ và kho không đổi. DB31 không khắc phục lỗi đường mua cũ. |

## Đầu vào, cách chạy lại và giới hạn

- [Chứng cứ provenance](provenance.json): đối chiếu byte Git qua GitHub và trên Windows với manifest đã đính chính. Cây DB30 `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca` → DB31 `a80884fcc54f50c2f287c798fd8a094976ca805b`, 31/31 checksum SQL khớp. Web gốc #112 `19967977a38fafa9b2faffea4bf867ac34eb0462` → cây `79b36a6d4847283786434a05d2cd00b4de270fe9`, cây con web `e4e757baaea2552c65643cf2f3687754ab32252b`.
- Dựng lại hai bản sao QA, chạy `git apply --check --index` trước khi áp patch; dùng PostgreSQL, GoTrue, PostgREST thật và Chrome với tài khoản giả, Docker network nội bộ và kênh truy cập trình duyệt chỉ bind loopback. Không publish cổng Docker. Chạy DB30 có dữ liệu trước khi áp SQL31, rồi so sánh sổ/ví/kho và đọc chính chủ. Không đổi tỷ lệ quay, chỉ chuẩn bị quyền sở hữu trên tài khoản giả để phân biệt kết quả.
- Trong QA transport, đối chiếu việc **DB đã ghi** với việc **Chrome đã nhận**; đếm riêng xác nhận, gửi ở lớp ứng dụng, lượt gateway, ID và hàng sổ. Thử checkpoint chưa thông báo, rồi Check again/reload, không bỏ qua đường ghi thật. Sau đó kiểm chuyển frontend mà giữ DB31. Không lưu trace gốc, khóa, token hay ID tài khoản lên nhánh công khai.
- [Ma trận và trạng thái từng ca](matrix.csv). W04-W01 lịch sử vẫn FAIL; không thử lại deadlock hoặc can thiệp khóa, không có kết luận cho W04. Chưa có chính sách vòng đời biên nhận, không tự xóa ID chờ. Chỉ bàn giao chứng cứ; chưa đóng B1/B2/B3.

Cả ba lượt đều đã dọn container/network riêng. Các cổng loopback do hai lượt Chrome mở đều đã đóng; staging sẵn có vẫn healthy. Nhánh báo cáo lúc bắt đầu: `4182b854a8b02edf5a08a9ab9ccc5fb2adca776e`. Các giao dịch QA, ảnh cắt và báo cáo không sử dụng dữ liệu người chơi thật. Kiểm byte từng tệp với [SHA256SUMS](SHA256SUMS).

**Bàn giao điều phối:** dùng H02/H03 làm bằng chứng phục hồi sau mất phản hồi; giữ H04 (chờ vô hạn khi không có biên nhận) và `buy_skin` cũ làm mục còn mở. Khi đánh giá tương thích, DB31 là điều kiện của web đã vá; thử nghiệm chỉ chứng minh quay lui frontend mà vẫn giữ DB31.
