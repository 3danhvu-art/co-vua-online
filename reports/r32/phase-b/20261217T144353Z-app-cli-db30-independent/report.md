# Gate 01 · Kiểm chứng độc lập DB30

**Gate 01 vẫn BLOCKED.** Kiểm byte, nâng cấp/quay lui và ba ca SQL cùng ví đạt trong phạm vi thử. Không tái hiện `40P01` của W04 trên DB29, không thay đổi kết quả W04-W01, không kết luận mọi deadlock đã được loại bỏ.

## Bản thử và dữ liệu qua nâng cấp

- **Đầu vào đạt:** 24/24 tệp bàn giao, 30/30 SQL, đúng ba cây Git và đúng Git blob của SQL30. Hai patch áp được riêng và nối tiếp trên scratch. Không sửa R3.2 hay 29 SQL gốc.
- **Windows PostgreSQL 17.12:** DB30 dựng mới và DB29 có dữ liệu nâng lên DB30 đều đạt. Ván đã trả, ván chờ, Elo, ví, ledger và quyền sở hữu Shop giữ nguyên qua nâng cấp và khởi động lại thật. Ván chờ sau đó chốt đúng +25 mỗi bên. Kiểm quyền 7 RPC service, RLS 6 bảng, không có quyền ghi trực tiếp cột game cho ba role đã kiểm; người chơi thấy ván của mình, người ngoài không thấy.
- **Quay lui trên bản sao:** khôi phục chính xác định nghĩa cũ, OID/chủ sở hữu/quyền/trigger giữ nguyên. Không đảo giao dịch đã commit. Khởi động lại và gửi lại cùng ID không nhân đôi thưởng hay đổi dữ liệu. Đây là quay lui định nghĩa hàm trên DB giả, không phải diễn tập production/ledger Supabase.

## WP08–10 cùng ví: PostgreSQL native trên Linux, fixture review SQL

| Ca | Quan sát | Kết quả ví và quyền sở hữu |
|---|---|---|
| WP08 · Bộ | PASS, có chồng khoảng thân câu lệnh | Một debit 32.000, một thưởng +25/bên; **28.025/25**; 1 skin + 6 item. |
| WP09 · Món lẻ | PASS, có chồng khoảng thân câu lệnh | Một debit 4.000, một thưởng +25/bên; **56.025/25**; 1 item. |
| WP10 · Hòm | PASS, có chồng khoảng thân câu lệnh | Một debit 5.000, một thưởng +25/bên; **55.025/25**; 1 item mới, không có hoàn trong ca này. |

Mỗi ca đúng một ván, ledger khớp số dư và lưu cùng ID không ghi lại. Đã đo 3/3 khoảng thân câu lệnh chồng nhau, **không** đo khóa hay chồng thời điểm commit. Các fixture dùng kết quả review SQL, không dùng Stockfish. Hai ca WP09–10 dừng trước giao dịch ở lượt đầu vì tên giả trùng; bằng chứng giữ lại, sau đó chạy ca chưa thực hiện với tên khác. Không chạy lại WP08 để chọn kết quả đẹp. Nhánh hòm có hoàn dương chưa được quan sát trong lượt DB30 này.

## Worker R3.2 + Stockfish thật trên Windows Docker

- **19 lượt đơn:** hòa được lưu, Stockfish chấm 13 vị trí; trạng thái cuối không đủ điều kiện, không tính Elo và không phát thưởng. Hai ví vẫn 0, không có dòng thưởng. Hai tài khoản giả được GoTrue xác thực đều đọc được lịch sử.
- **20 lượt đơn + mua bộ trên cùng ví:** Stockfish chấm 14 vị trí; chốt đúng một khoản +25 mỗi bên. Mua Minimalist trừ 32.000 đúng một lần và cấp đủ skin + 6 item. Ví **60.000 → 28.000 → 28.025**, ví bên kia **0 → 25**. Cùng ID trả lại biên nhận, lịch sử và ledger khớp khi đọc bằng Auth; sau 10 giây không ghi trùng.
- Trên lượt worker thật, mua và RPC hoàn tất thưởng thực tế **tuần tự, chồng 0 ms**; không đo khoảng câu lệnh trong DB. Vì vậy chưa xác minh cùng ví **đồng thời với worker thật**. Đây là dữ liệu GoTrue/PostgREST thật trên DB giả và recorder native, không phải ván chạy qua UI/socket.

## Bàn giao

[Ma trận](matrix.csv) · [Đầu vào](inputs.json) · [Nâng cấp/quay lui](windows-native.json) · [WP08–10 native](native-overlap.json) · [Worker thật](windows-worker.json) · [Phạm vi](provenance.md) · [SHA-256](SHA256SUMS).

**9 PASS, 0 FAIL, 0 BLOCKED, 4 NOT RUN** theo ma trận cuối; các lần dừng do fixture ban đầu được giữ riêng. Không có lượt phục hồi `40P01` mới, không suy bằng chứng từ ca SQL sang worker/Browsers. Phần kiểm rollback giao dịch chưa commit thuộc lượt AI Web, tách với quay lui định nghĩa đã kiểm tại đây.

Chỉ gửi bằng chứng để điều phối đánh giá A1/A2. Không nhập nhánh, deploy, áp vào production, đổi Render hay mở W05/P04.
