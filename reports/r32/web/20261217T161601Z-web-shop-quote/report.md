# Gate 01 · Bản thử báo giá Shop Q01–Q04

**Gate 01 BLOCKED.** Hai patch đề xuất riêng để điều phối rà. Không thay gói biên nhận đã giao, 31 migration đã ghim, candidate R3.2, nhánh sản phẩm, Render hoặc production. W05, PR2 và P04 tiếp tục dừng.

[Đầu vào](inputs.md) · [Dựng hai bản thử](reproduce-bases.sh) · [Ma trận](matrix.tsv) · [Vòng đời biên nhận](receipt-notes.md) · [SHA-256](SHA256SUMS)

## Bản thử làm gì

Đường mua mới lấy báo giá do server cấp theo tài khoản, SKU, giá, quyền lợi, điều kiện kệ và thời hạn; hòm đồng thời nêu loại phần thưởng có thể nhận, tỉ lệ và chính sách hoàn, không hứa kết quả quay. DB so điều khoản tại điểm ghi và sử dụng cùng đầu vào khi trừ/cấp. Khi điều khoản khác, báo giá cũ không trừ Wpoint hay cấp món. Giao diện hiển thị báo giá mới, đợi người chơi xác nhận riêng; không tự mua sau khi làm mới. Kết quả đã commit vẫn đọc được khi điều khoản đổi, không ghi lại hay dùng số dư lịch sử thay số dư hiện hành.

## Kết quả

**DB32, PostgreSQL 17.12:** 6/6 ca báo giá và 7/7 hồi quy biên nhận; 15/15 ca Shop trên PGlite nạp đủ 32 SQL. Giá 32.000 → 28.800 và sau đó tăng phải xác nhận lại. Giá không đổi nhưng quyền lợi, tỉ lệ hoặc điều kiện hoàn đổi cũng từ chối trước khi ghi. Kiểm hết hạn theo đồng hồ PostgreSQL với deadline fixture rút ngắn, biên nhận cũ, quyền chính chủ và gửi giao dịch ranked/Shop cùng ví. Chưa đo hết hạn trong lúc chờ khóa/ghi hoặc độ chồng câu lệnh. [Patch và báo cáo SQL](sql/).

**Web:** typecheck và build đạt; lượt cuối đúng tree đạt 1.099/1.099. Một lượt đầy đủ trên tree trước đó có một ca mời vào phòng Casual thất bại, chưa phân loại; ca App kiểm riêng đạt 58/58 cả ở nền và tree cuối. Giữ bằng chứng lần đầu, không khẳng định nguyên nhân. [Patch và báo cáo Web](web/).

**Chromium thật:** 7 nhóm đạt trên đúng tree Web cuối, với Auth/RPC giả lập loopback. Giá giảm và tăng, bộ cùng giá đổi quyền lợi, và hòm có cùng giá nhưng đổi số tiền hoàn đều hiển thị điều khoản mới và không tự mua. Hai tab chỉ ghi một lượt mô phỏng, khoản +25 vẫn còn. Tải lại phục hồi biên nhận hòm bằng đọc. [Bằng chứng trình duyệt](browser/).

## Giới hạn và quay lui

Đường cũ chưa được bảo vệ bởi guard báo giá mới. Không thể bảo đảm cho mọi client khi vẫn cho các RPC ghi cũ chạy; phải rà các tab và client đang mở trước khi chốt phương án. Phương án khóa bảo thủ trong SQL giúp đối chứng nhất quán catalog và quyền sở hữu, nhưng tuần tự hóa các lượt ghi liên quan trên DB thử. Chưa thể phát hành nếu chưa kiểm thứ tự khóa của các đường admin, độ trễ/tải, vòng đời báo giá và đường xác thực thật. Không sửa tính năng ngoài phạm vi.

Khi quay lui thử nghiệm, tạm dừng nhận mua mới, giữ RPC đọc và receipt/ledger đã commit cho chính chủ; quay lui Web trước, không xóa SQL đã ghi vận hành hay đảo giao dịch. Không xem biên nhận vắng mặt là đã hủy. Chỉ thay đổi database trên staging dùng một lần. Chưa kiểm xuyên Chromium → GoTrue/PostgREST → DB32 thật; không tính đóng W04, B1/B2/B3 hoặc điều chỉnh điểm thay điều phối.
