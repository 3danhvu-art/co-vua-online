# QA J · WEB-J2 · Worker xử lý hai phản hồi lỗi mô phỏng

**17/17 kiểm tập trung, build server đạt.** Ba ca bổ sung chạy worker và SDK thật của R3.2, chỉ thay phản hồi dependency bằng fixture trong bộ nhớ. Không gửi yêu cầu đến PostgREST, không mở DB, không gọi Stockfish thật. **Không tạo deadlock, không kiểm rollback SQL, không đóng W04-W01. Gate 01 BLOCKED, 72/100.**

Cây runtime đúng `da0c1119c77e6cb381c0a1ec07481c92220bf996`, dựng từ `6ba0e71b3dfab25d5df29201c4aead58c51c7d82` và [patch R3.2](https://github.com/3danhvu-art/co-vua-online/blob/d8f6ac116f62f7ea3e86fe48a226baaf68f82929/reports/r32/web/gate01-r32.patch). Test thêm riêng, không chạm runtime hoặc test gốc. Xem [kết quả lọc](mock-results.json), [ma trận](matrix.tsv), [provenance/exit](verification.txt).

## Phản ứng quan sát được

| Phản hồi đầu | Hành vi worker và mô hình |
| --- | --- |
| HTTP 500, body code `40P01` **giả** | Lần chốt đầu không đổi trạng thái mô hình. Sau log lỗi chung, worker quét tiếp mỗi 2 giây. Không gửi lại lệnh chốt trên lease cũ, không nhả lease, không notify. |
| HTTP 503 **giả trước ghi**, không SQLSTATE | Cùng nhánh như 500. Không retry ngay và không dùng lịch lùi 15/60 giây của lỗi phân tích engine. |
| HTTP 200, RPC `false` **giả** | Một lời gọi chốt thông thường được từ chối; không notify, ghi hoặc gửi lệnh thay thế. Không chạy thử token cũ/sai trên cơ sở dữ liệu. |

Trong mỗi ca lỗi, fixture dùng **đồng hồ ảo** với hạn lease nguyên gốc 75 giây. Có 37 lượt quét không nhận việc trước hạn. Lượt tự nhiên tiếp theo của worker ở +76 giây ảo nhận **đúng ván, lease mới**, lần nhận 2. Sau HTTP 200/`true`, mô hình ghi một lần và notify một lần; trong 10 giây ảo tiếp theo không gọi chốt thêm. Đây là số lần quan sát trong mock, **không phải** thời gian của hệ thống thật, số dư, bút toán hoặc bằng chứng phục hồi SQL.

## Điều kiện chống chốt hai lần, qua đọc mã

- [Worker và adapter](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/server/src/engineReviewWorker.ts#L48-L59) gửi ID ván/lease của claim. Adapter ném lỗi thông điệp, không giữ SQLSTATE thành nhánh xử lý riêng. [Vòng poll](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/server/src/engineReviewWorker.ts#L124-L148) bắt lỗi và đặt lịch thường. Kết quả được thông báo chỉ khi RPC xác nhận `true` và có kết quả chấm.
- [SQL claim và complete](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261211020000_engine_review_queue.sql#L14-L84) chỉ nhận ván pending đến hạn, cấp lease mới; chốt cần trạng thái pending, ID đúng và lease hiện còn hạn. Đường ghi chơi qua RPC giới hạn vai trò dịch vụ, không cấp đường ghi tắt vào bảng cho client, theo [migration quyền](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216183000_scope_game_settlement_writes.sql#L3-L23).
- [Trigger settlement](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261216181000_record_time_control_with_atomic_settlement.sql#L20-L70) không chạy lại chuyển trạng thái đã xử lý trên đường thường. Khi đủ điều kiện, cập nhật Elo, áp thưởng và chốt trong cùng giao dịch. [Sổ Wpoint](https://github.com/3danhvu-art/co-vua-online/blob/6ba0e71b3dfab25d5df29201c4aead58c51c7d82/supabase/migrations/20261211000000_create_wpoint_shop.sql#L59-L69) có ràng buộc duy nhất theo chủ/lý do/mã tham chiếu. Đây là các bảo vệ thấy trong mã; mock chỉ kiểm worker không tự chốt lần nữa.

Giữ [W04-W01 FAIL](https://github.com/3danhvu-art/co-vua-online/blob/d8f6ac116f62f7ea3e86fe48a226baaf68f82929/reports/r32/phase-b/20261217T121628Z-app-cli-w04/wallet-concurrency.json) và việc phục hồi chính ván cũ **NOT RUN**. [Đối chứng lịch sử HTTP 503](https://github.com/3danhvu-art/co-vua-online/blob/d8f6ac116f62f7ea3e86fe48a226baaf68f82929/reports/r32/phase-b/20261217T131234Z-app-cli-wallet-recovery/report.md) không phải deadlock. APP-J2 đo trên môi trường QA thật riêng, nhưng lỗi 40P01 đầu của App cũng phải mô phỏng trước DB theo phân công. Không suy ra nguyên nhân khóa, hồi phục sau lỗi commit mơ hồ, cạnh tranh SQL, thay đổi Elo hay phát thưởng thật từ lượt này.
