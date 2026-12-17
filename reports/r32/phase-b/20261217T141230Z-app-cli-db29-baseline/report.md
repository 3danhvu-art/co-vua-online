# Gate 01 · Đối chứng độc lập #106 và #110 → DB29

**Hai đường nâng cấp SQL đều PASS trên PostgreSQL 17.12 cô lập. WP08–10 trên cùng ví chưa chạy. Gate 01 vẫn BLOCKED.** Không áp DB30 và không sửa R3.2 hay 29 migration gốc.

## Kết quả

| Đường | Dữ liệu được tạo thật trước nâng cấp | Sau nâng cấp DB29 |
|---|---|---|
| #106 → DB29 | Mua Horrorfic qua Shop cũ: 60.000 → 45.000 Wpoint; quyền sở hữu và skin đang dùng có thật trong snapshot. | Giữ số dư, sổ, quyền sở hữu và diện mạo. Migration cuối thêm đúng avatar Horrorfic và khung miễn phí theo [SQL gốc](https://github.com/3danhvu-art/co-vua-online/blob/3ee0e95259cf0d43efb2e059c65d07918fbbbc94/supabase/migrations/20261217010000_shop_v2_prices_chests.sql#L89-L94), không thêm debit. Gọi lại đường mua cũ trả `P0002`, không thay đổi dữ liệu. |
| #110 → DB29 | Mua Minimalist qua Shop V2: 60.000 → 28.000, có đủ 6 item. | Giữ đủ 6 item, số dư và ledger. Gửi lại yêu cầu mua đã sở hữu trả `P0003`, không ghi thêm. |
| Ván lịch sử trên cả hai đường | Một ván chiếu hết 15+10 được recorder cũ lưu và trả thưởng trước khi nạp các migration tiếp theo. | Vẫn đúng một ván `legacy`, cùng SAN/đồng hồ/Elo, hai khoản cũ +10 và +50. Gửi lại cùng mã ván qua recorder durable giữ biên nhận Elo, không tạo bản ghi hoặc trả thưởng lần hai. Phiên psql mới đọc lại trạng thái không đổi. |

Ở lần đầu #106, harness đánh FAIL vì kỳ vọng không có item mới. Hai item là backfill có chủ đích của SQL gốc, không phải lỗi mất dữ liệu. Bằng chứng lần đầu được giữ; lần chạy mới #106 chỉ sửa kỳ vọng fixture và kiểm cả hai món lẫn không thay đổi ledger. Lỗi tương thích `buy_skin` W04 không được đổi thành PASS.

## Không nằm trong bằng chứng

- **WP08** mua bundle + thưởng, **WP09** mua item + thưởng, **WP10** mở hòm + thưởng trên cùng ví: **NOT RUN**. Không chủ động dựng lại tình huống đồng thời trên cùng ví của lớp deadlock đã biết. Không đo và không tuyên bố có chồng khoảng RPC/câu lệnh hay transaction DB ở ba ca đó. Các phép kiểm tuần tự ở trên chỉ kiểm tính bảo toàn dữ liệu và chống trả lặp qua nâng cấp; không thay WP08–10. Không lặp lại WD-1/WD-2.
- Không có lần đo phục hồi mới từ `40P01`; W04-W01 giữ FAIL. Hai snapshot là mô hình SQL từ Git, không xác nhận migration ledger Supabase thật hoặc rollout online. Không cần suy từ psql reconnect sang container restart.

**Ma trận: 3 PASS, 0 FAIL, 0 BLOCKED, 4 NOT RUN** cho kết quả cuối, tách khỏi lần dừng do kỳ vọng fixture. [Ma trận](matrix.csv) · [Bằng chứng nâng cấp đã lọc](upgrade-results.json) · [Đối chiếu 29 SQL, 20/20 của #106 và 22/22 của #110](source-audit.json) · [Phương pháp](provenance.md) · [SHA-256](SHA256SUMS).

Để xác minh hành vi nâng cấp, dùng đúng snapshot/thứ tự ghi trong provenance, tạo ván và mua bằng các hàm chính thức trên DB giả, rồi đối soát trước/sau qua phiên riêng. Chỉ bàn giao cho AI điều phối; chưa merge, deploy, chạy production hay đổi Render. W05 và P04 vẫn tạm dừng.
