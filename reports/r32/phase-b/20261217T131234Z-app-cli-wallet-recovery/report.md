# Gate 01 · Tự phục hồi hàng đợi thưởng trên DB29 nguyên trạng

**2 PASS, 0 FAIL, 0 BLOCKED, 3 NOT RUN** trong [ma trận lượt này](matrix.csv). **Gate 01 vẫn BLOCKED.** Worker nguyên bản tự phục hồi sau lỗi transport trước commit trên cùng một ván. Kết quả này không xác minh phục hồi từ deadlock PostgreSQL `40P01` và không thay đổi lỗi W04.

| Ca | Kết quả |
|---|---|
| Đối chứng, không chèn lỗi | Worker nhận một lần, Stockfish chấm 14 vị trí, chính thức chốt ván. Ví 60.000/0 → 60.025/25; đúng hai khoản +25. |
| Một HTTP 503 trước commit | Lần chấm thật đầu hoàn tất 14 vị trí nhưng QA không chuyển lần ghi xuống PostgREST. Cùng ván vẫn pending, attempts 1, lease cũ còn hiệu lực, ví 60.000/0 và không có khoản thưởng. |
| Tự nhận lại cùng ván | Claim 2 dùng lease mới, cách claim 1 **75,214 giây** (sau `ready_at` thực); không có renew trong ca này. Stockfish chấm lại 14 vị trí; complete HTTP 200/true, review `reviewed`, settlement `confirmed`. Từ lúc trả 503 đến lúc ghi thành công: 73,996 giây. |
| Sau khi đã chốt | Mỗi bên nhận đúng một khoản +25 liên kết đúng ván; không phát sinh dòng thưởng hoặc lượt worker mới khi kiểm lại sau 10 giây. Hai bên có Elo 1200/1200, không đổi sau hòa. Lịch sử qua REST có đúng một ván 20 ply, 5+3. |
| Shop tuần tự sau xác nhận | Cả hai fixture giả mua Minimalist 32.000 đúng một lần sau khi kiểm thưởng. Mỗi lượt thêm 1 skin, 6 item, không hoàn điểm; số dư cuối mỗi cặp: **28.025/25**. |

Không restart worker trong bài thử, không chỉnh `ready_at`, không bù điểm và không gọi complete thủ công. 503 là lỗi QA trước commit, **không có SQLSTATE**. Không tái hiện deadlock mới, không đo ca giao dịch Shop bị hủy và không suy từ thử tuần tự sang khả năng an toàn khi mua đồng thời chốt thưởng. UI trình duyệt chưa chạy; chỉ xác nhận lịch sử REST với quyền người chơi.

## Đối chiếu W04 cũ

Dấu vết cục bộ xác nhận RPC mua thật là `buy_bundle` (HTTP 200, một khoản trừ 32.000, quyền sở hữu đã ghi). `complete_engine_review` thất bại riêng với HTTP 500/`40P01`; review và settlement pending, Elo không đổi, chưa có khoản +25. Không tìm thấy đồ thị khóa hay log PostgreSQL DETAIL/CONTEXT đã lưu. Fixture cũ đã dọn: **phục hồi ván W04 cũ vẫn NOT RUN**. Không suy diễn nguyên nhân từ dữ liệu hiện có.

## Bằng chứng và bàn giao

[Xem timeline đã lọc](timeline.json) · [Phiên bản, môi trường và phương pháp](provenance.md) · [Checksum](SHA256SUMS). Tái kiểm chức năng trên DB disposable: ghim đúng tree và 29 migration, dùng dữ liệu giả và cùng worker Stockfish thật, theo dõi một ván xuyên qua hạn lease thực mà không sửa trạng thái. Với bài thử lỗi tạm thời, giữ tách biệt lỗi trước commit và lỗi DB thật. Không công bố trace nhận dạng hay công thức gây gián đoạn.

Bàn giao cho AI điều phối. Không chỉnh candidate hoặc schema sản phẩm, không tích hợp, merge, deploy hay chạm production. W05 và P04 vẫn tạm dừng.
