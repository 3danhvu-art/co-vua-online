# Gate 01 · Chrome #112 mở hòm và worker DB30 sau rollback

**Gate 01 vẫn BLOCKED.** Trên đúng Chrome Windows và web #112 kết nối DB30 chưa vá hòm, **cả nhánh trùng và nhánh nhận món mới** đều ghi đúng ví và kho nhưng báo lỗi sau khi mất phản hồi. Một lượt khác xác nhận worker Stockfish thật tự nhận lại cùng ván sau rollback QA.

## Chrome #112 · Kế toán đạt, UI lỗi ở H02/H03

| Ca | DB sau một lần xác nhận | UI |
|---|---|---|
| H01 · có phản hồi, hòm trùng | 60.000 → **56.750**; trừ 5.000, hoàn 1.750; không cấp thêm | Hiện đúng khoản hoàn và số dư. |
| H02 · mất phản hồi sau commit, hòm trùng | 60.000 → **56.750**; trừ 5.000, hoàn 1.750; không cấp thêm | Báo lỗi chung, vẫn hiện **60.000**. |
| H03 · mất phản hồi sau commit, nhận món mới | 60.000 → **55.000**; trừ 5.000, không hoàn; thêm đúng khung Pet Board | Báo lỗi chung, vẫn hiện **60.000**. |

H02 và H03 dùng hai tài khoản giả độc lập. Cả hai upstream trả 200 sau khi ghi; mất phản hồi chỉ được tạo trong proxy QA. Có thêm một lượt gửi dây mạng với **cùng ID** trước bước kiểm thủ công, trong khi Playwright chỉ thấy một lượt gửi ở lớp ứng dụng. Phát lại cùng ID bị từ chối `P0005`, không trừ, hoàn hay cấp thêm. Không tạo ID mua mới. Sau reload, số dư, các dòng lịch sử và Locker khớp DB; không tự mở hòm lại, nhưng UI không hiện lại kết quả của lần mở gốc. Không coi đây là lỗi trừ điểm hai lần.

Lượt đầu giữ H01 và quan sát đầu H02; probe cùng ID dừng ở guard QA HTTP 409, không phải phản hồi từ sản phẩm. Chạy tiếp hai fixture mới cho H02/H03 trong giới hạn đã ghi. Không chạy Q01 (giá cũ) hoặc kiểm hai tab trong lượt này. [Chi tiết Chrome đã lọc](chrome-chest.json).

**Ảnh Chrome đã lọc:** [Thông báo lỗi](H03-purchase-message.png), [ví cũ 60.000](H03-purchase-balance.png), [H02 sau tải lại](H02-after-reload-history.png), [H03 sau tải lại](H03-after-reload-history.png).

## Stockfish thật tự nhận lại sau rollback QA

**PASS, 1 ca** trên PostgreSQL 17.12 DB30 riêng, GoTrue/PostgREST và worker R3.2 nguyên bản. Cùng một ván giả hòa 20 lượt đơn, 5+3, Elo đầu 1500/1200. Mua Minimalist 32.000 đã commit trước, ví còn 28.000/0 với đủ vật phẩm.

| Mốc | Ván / Elo | Ví và ledger |
|---|---|---|
| Claim QA đầu đã commit | Pending, 1500/1200 | 28.000/0, chưa thưởng |
| Trong giao dịch chốt thử | Phiên ghi thấy chốt và Elo 1489/1211; giao dịch chưa commit | Hai khoản +32/+25 chỉ thấy trong phiên ghi |
| Sau rollback, phiên độc lập | Vẫn pending, Elo 1500/1200; lease cũ nguyên | 28.000/0, không có thưởng dở; mua và quyền sở hữu giữ nguyên |
| Worker tự nhận lại và chốt | Cùng mã ván, lease mới sau hạn cũ khoảng 1,134 giây; Stockfish chấm 14 vị trí, Elo 1489/1211 | 28.032/25; một debit Shop, +32/+25 đúng một lần, một lịch sử ván |

Cửa sổ lease tự nhiên 75 giây. Sau khi đã rollback, không gọi chốt tay, chỉnh thời hạn hay ép giao dịch chồng nhau. Đọc lại sau 10 giây và gửi lại cùng mã không phát sinh ghi lặp. **Đây là phục hồi sau rollback QA, không phải phục hồi từ deadlock `40P01` hoặc ca 503.** Không kiểm trình duyệt/Socket.IO ở lane worker. [Timeline đã lọc](worker-rollback.json).

## Bàn giao

[Ma trận](matrix.csv) · [Nguồn và giới hạn](provenance.md) · [Checksum](SHA256SUMS). **6 PASS, 2 FAIL, 3 NOT RUN** theo các lớp đối soát riêng trong ma trận cuối. Chuyển bằng chứng cho AI điều phối; không áp patch hòm, không sửa candidate/30 SQL hay nhánh sản phẩm, không merge, deploy, chạm production, đổi Render hoặc mở W05/P04.
