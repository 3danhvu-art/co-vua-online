# Gate 01 · DB30 · Đối soát sau rollback giao dịch QA

**Kết quả: một ca rollback/nhận lại lease trên DB30 PostgreSQL 17.12 đạt. Gate 01 vẫn BLOCKED.** Đây không phải phục hồi từ `40P01`, không xác nhận đã chữa W04 hoặc đã thử Worker tự phục hồi. Giữ W04-W01 **FAIL**, phục hồi đúng ca lịch sử **NOT RUN**. Không W05, P04 hoặc PR2.

## Đầu vào và phương pháp

Theo [điều phối tại b73a2dcc](https://github.com/3danhvu-art/co-vua-online/blob/b73a2dccb136ed398f52a5c290b5c1c13ed77b9e/reports/r32/coordinator/wallet-db30-review.md). Tạo bản sao dùng một lần của tree `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca` đã đối chiếu, chỉ chứa `supabase/`: R3 + hai SQL Shop tại #110, fixture patch và SQL patch đã duyệt thử. Cả 30 SHA-256 khớp; 29 đầu nguyên byte. SQL thứ 30 SHA-256 `314eeb546f2f5cdb7b9a6b6b8e2602c3d00b3b14ba327444d91c2a59d811fbee`, Git blob `a6e950f211a040e648f66473f7a146055f76c420`; hai patch nguyên hash đã ghim. Kiểm trên DB rằng toàn thân hàm có hiệu lực bằng đúng thân cũ chỉ thay câu khóa, đúng SECURITY DEFINER, trigger enabled và search_path rỗng (không lặp audit owner/ACL đầy đủ ở lượt này).

- PostgreSQL **17.12 Linux native** (`170012`), Node **22.24.0**, network namespace chỉ `lo` và không route, không endpoint thật. WAL fsync/full_page_writes/synchronous_commit đều on. SQL/RPC thật; **review là fixture SQL**, không có Stockfish/worker chạy, GoTrue hay PostgREST. Worker tự commit không thể dùng chung ranh giới ghi/rollback của bài QA này; không suy ra worker tự hồi phục từ kết quả.
- Một game giả G1 hòa 20 lượt đơn, 5+3. Dùng rate khác nhau 1500/1200 để thấy Elo thực sự thay đổi khi chốt rồi biến mất khi rollback: fixture này trả **+32/+25**, không phải mẫu +25/+25 của bài khác.
- Trước claim, tài khoản A có 60.000, mua bundle đúng một lần 32.000, nhận 6 món và 1 skin, ví đã commit **28.000/0**. Shop đã commit trước; không tạo giao dịch chồng nhau. Không pha `503`, deadlock, delay nhân tạo hay khóa thủ công.
- Các lần claim/complete chạy dưới role dịch vụ bình thường. Riêng đọc phần chưa commit trong phiên QA, trả lại role chủ fixture **sau** lời gọi Complete để đối chiếu hàng ví/sổ giả trong cùng phiên, không cấp quyền mới. Phiên độc lập Read Committed đọc trước/khi QA còn mở/sau rollback. Draft đầu dừng ở quan sát nội bộ do role dịch vụ không có SELECT ví; sửa đúng observer của harness, không sửa ACL, SQL, lease hoặc sản phẩm.

## Bằng chứng trên một game

| Mốc | Quan sát và kiểm |
|---|---|
| Claim A đã commit | Phiên độc lập đọc cùng UUID được giữ, attempts=1, trạng thái pending. Lúc đọc còn **74.996 ms** đến hạn tự nhiên. |
| Complete trong giao dịch QA hợp lệ | Trong phiên QA: confirmed, Elo **1489/1211**, ví **28.032/25**, hai dòng thưởng. Ngoài phiên QA: vẫn pending, Elo **1500/1200**, ví **28.000/0**, 0 dòng thưởng. |
| QA ROLLBACK | Snapshot ngoài phiên trùng chính xác snapshot sau claim A: thời hạn và lease không đổi, game pending, không Elo/thưởng dở, debit đã commit và sáu món và skin giữ nguyên, với đúng ref của khoản mua. Hai số dư luôn bằng tổng ledger tương ứng; SAN của G1 không đổi. |
| Hết hạn và claim B | Chờ DB vượt hạn đã ghi, không sửa/renew lease, không polling claim trước hạn. Đọc lại sau **203 ms** qua hạn. Nhận lại đúng UUID với lease khác, attempts=2; **75.211 ms** theo đồng hồ đơn điệu tiến trình từ quan sát claim A tới B. Tách riêng, hai lần đọc đồng hồ PostgreSQL cách **75.199 ms** (còn 74.996 ms + vượt hạn 203 ms); đây không phải khoảng giữ khóa hoặc thời điểm commit chính xác. |
| Thử lại lease A cũ qua RPC bình thường | Trả `false`, không đổi snapshot, không sinh dòng thưởng. |
| Complete với B và retry | Confirmed đúng một game với cùng UUID, cùng SAN/5+3. Một debit Shop, 6 món + 1 skin; đúng hai dòng thưởng **+32/+25** cho hai người và ví **28.032/25**, Elo **1489/1211**. `record_game_durable` retry trả đúng UUID; gọi Complete lại không chốt lần hai, ví/sổ/game/inventory không đổi. |
| Đọc ổn định | Sau **10.024 ms**, snapshot trùng toàn bộ, không thêm bút toán. |

Kết quả process native: `0`; TAP **1 PASS, 0 FAIL, 0 SKIP**. `G1`, `A/B`, `S1` chỉ là bí danh; không đăng UUID/lease/token, kết nối, raw trace hoặc ảnh. [Timeline](db30-rollback-timeline.json), [TAP lọc](db30-rollback-native.tap), [input checks](db30-input-check.txt) và [process exit](exit-codes.txt) tách riêng. Nhánh độc lập phát chứng cứ Shop riêng; không trộn mã thoát Shop với kết quả ca rollback này.

## Tái lập

Chỉ dùng bản compose DB30 mới ở máy thử đã cho phép, dựng theo [bàn giao đã ghim](https://github.com/3danhvu-art/co-vua-online/tree/e5b2e69e70f711cce5d00ea3f8ba964720e84547/reports/r32/web/20261217T140800Z-web-wallet-upgrade). Đặt bản sao `db30/` bên dưới thư mục harness, kiểm `sha256sum -c ../db30.sha256` từ `db30/`, kiểm Git tree ở trên. Dùng Node 22.24.0, hai gói `embedded-postgres` và native Linux x64 đúng `17.12.0-beta.19`, prefix cài fixture tuyệt đối qua `EVENT_TEST_POSTGRES_DEPS`. Linux QA có user/network namespace của wrapper, chỉ loopback, không nạp `.env` hoặc khóa thật.

```sh
mkdir -p evidence
unshare --user --map-root-user --net python3 loopback-only.py node --test verify-db30-rollback.qa.cjs
```

Runner có giới hạn 110 giây và hoạt động bằng chờ thực của lease, không thay đổi thời gian DB. Test sau rollback không claim lại tới khi qua hạn đã quan sát và chỉ gọi lại một lượt. Bài này không đo xung đột khóa, không chứng minh retry HTTP hay tự phục hồi worker, không mở lại rollout. Không sửa hai patch, không push, PR, merge, deploy hay truy cập môi trường thật.
