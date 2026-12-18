# WeirdChess · QA 18-12-2026 J · App/CLI

Phân công: [QA J, d8f6ac1](https://github.com/3danhvu-art/co-vua-online/blob/d8f6ac116f62f7ea3e86fe48a226baaf68f82929/reports/public-progress.md#qa-18-12-2026-j). **72/100 · D2 đã được điều phối ghi nhận +2 · Gate 01 BLOCKED.** Giữ mọi FAIL và NOT RUN trước đây, bao gồm Web B3 gốc, W04-W01 (`40P01` thật trong lịch sử) và các giới hạn của I2. Không chạy lại D2 hoặc I3.

Hai stack QA Windows Docker nội bộ, dữ liệu giả. DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, đủ 34 migration. J1 chạy cây Web F1a `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`; J2 dùng worker R3.2 `da0c1119c77e6cb381c0a1ec07481c92220bf996`. Không ghép các đề xuất. Số liệu chỉ áp dụng cho các ca đã chạy.

## APP-J1 · Ví cập nhật trên cùng trang, không tải lại

Một giao dịch Shop thật trên Chrome Windows, dữ liệu giả mới. Trang nhận chế độ tạm dừng trước nhả phản hồi. Nút Mua đã khóa, banner hiện khi hộp còn mở (+4.447 ms), hộp đóng +4.463 ms, nhả phản hồi +4.734 ms, Chrome nhận HTTP 200 +4.743 ms.

| Sau khi bấm xác nhận | Quan sát |
| --- | --- |
| +4.747 ms | Biên nhận hiện; ví ở mẫu đầu vẫn 60.000 |
| +4.744 → +4.797 ms | Yêu cầu đọc ví trả HTTP 200, giá trị 28.000 |
| +4.803 ms | DOM hiện 28.000, **56 ms sau biên nhận** |
| +4.745 → +4.794 ms / +4.745 → +5.073 ms | Đọc skin: 1; đọc món: 6, đều HTTP 200 |
| +4.747 → +5.107 ms | Đọc sổ HTTP 200, đúng một khoản trừ trong hai dòng fixture |
| +5.175 ms | Đủ dấu sở hữu: bốn phần và hai phần bổ sung, **428 ms sau biên nhận** |

Giữ trang **8.129 ms sau biên nhận**: số dư cuối 28.000, quyền sở hữu đủ, không điều hướng, tra biên nhận hay mua lại. PostgreSQL độc lập xác nhận 1 checkout, 1 khoản −32.000, 6 món và 1 skin. Bộ chấm có **7 PASS, 1 NOT RUN**: kiểm gộp giữ NOT RUN vì cờ quan sát AbortSignal đã bật trong cửa sổ kéo dài, không lưu mốc cờ; Chrome đã nhận HTTP 200 và không ghi `requestfailed`. Không gọi đó là hủy giữa giao dịch. Quan sát DOM 8 giây và đối soát ví/kho vẫn có bằng chứng riêng. Đây là kết quả mới của J1, không thay NOT RUN của I2 hoặc FAIL B3 gốc.

[Bằng chứng Shop](app-j1-filtered.json) · [Đối soát SQL](app-j1-native-audit.txt) · [Dấu vết build](app-j1-build.txt).

## APP-J2 · Worker tự nhận lại ván sau một phản hồi lỗi giả lập

**Đã quan sát phục hồi trên cùng ván; không phải deadlock thật.** Dùng R3.2 đã kiểm SHA-256 và dựng độc lập đúng cây từ patch, Stockfish 19 Lite Single thật, PostgreSQL 17.12 DB34, GoTrue và PostgREST thật. Dữ liệu: một lần mua v2 bộ 32.000 đã ghi xong, sau đó đưa một ván hòa hợp lệ 20 lượt đơn (5+3) qua recorder. Không đi ván qua socket.

1. Stockfish chấm 14 vị trí ở lượt đầu. Cầu nối trả **HTTP 500 / `40P01` giả lập** đúng một lần cho worker; lượt đó **không được gửi xuống DB**. Ví 28.000/0, đúng −32.000, không có thưởng dở.
2. Bộ đọc PostgreSQL độc lập thấy ván vẫn pending, attempts 1 và lease cũ còn hiệu lực. Mẫu kế tiếp lúc 12:28:32.611 UTC thấy attempts 2 với lease mới, sau hạn lease cũ 12:28:29.817 UTC. Không đổi lease, không restart worker, không gọi chốt tay hoặc mua lại.
3. Sau tự nhận lại, đúng một ván `reviewed/confirmed`, 14 vị trí, Elo **1200/1200**, mỗi bên đúng một khoản **+25** gắn đúng ván. Ví cuối **28.025/25**, một bút toán −32.000, 6 món và 1 skin. Hai lần đọc riêng tại 12:28:46.644 và 12:28:57.026 UTC (**10.382 ms**), các giá trị không đổi.

Giữ hai FAIL của harness: [lượt chuẩn bị](app-j2-first.json) chưa mở chế độ báo giá trong stack mới, không có mua/ván; [driver lượt thật](app-j2-driver.json) dừng TypeError sau khi đã lưu phản hồi giả lập vì đầu đọc chuẩn hóa đã bỏ trường trạng thái ván. **Không chạy lại giao dịch**. Bổ sung bộ theo dõi **chỉ đọc** trên cùng DB và ván, khi lease cũ vẫn còn; chính worker tiếp tục tự nhiên. Vì driver đã dừng, trace HTTP của lần chốt thứ hai **NOT RUN**; diễn tiến nhận lại/chốt và sổ/ví được chứng minh bằng [các lần đọc PostgreSQL độc lập](app-j2-native-followup.json). [Checkpoint phản hồi giả lập](app-j2-synthetic-checkpoint.json) · [Kiểm cây R3.2](app-j2-provenance.txt).

Không có tranh chấp khóa, rollback thật, deadlock hay giao dịch SQL chồng nhau trong ca J2. Không dùng kết quả này để đóng W04-W01.

[Ma trận](matrix.csv) · [SHA-256](SHA256SUMS). Đã dọn các stack QA thuộc phạm vi, DB staging sẵn có vẫn healthy. Không sửa nhánh sản phẩm, merge, deploy, đổi Render, chạm production hay chuyển W05/W06/PR2/P04.
