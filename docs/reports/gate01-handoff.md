# Bàn giao Gate 01 · WeirdChess · P01–P03

**Nhánh:** `security/hardening` · **Base:** `7a20aef11eb19e6deef02442a30b0ce3ead82fd6`. Đối chiếu đúng HEAD của nhánh, không dùng kết quả trên PR giao diện/CI khác. Không có thay đổi frontend, shared, deploy hay cấu hình hạ tầng. **Chưa duyệt phát hành, dừng trước P04.**

| Gói | Thay đổi | Bằng chứng |
|---|---|---|
| P01 / SEC-015 | Hai tên migration tách version; fixture PostgreSQL độc lập, dữ liệu giả, danh mục quyền | [Mốc và hướng dẫn](gate01-baseline.md), `supabase/tests/gate01-baseline.test.cjs` |
| P02 / SEC-001 | Hòa thỏa thuận xếp hạng xét từ 10 nước mỗi bên. 19 lượt vẫn lưu hòa/SAN, không trả Elo hay Wpoint. 20 lượt chỉ là đủ điều kiện xét. Không sửa luật kết thúc khác. | `server/src/rankedDraw.test.ts`, `supabase/tests/gate01-draw.test.cjs`; hàng chờ và phòng, ghi hai kết nối |
| P03 / SEC-002, 009, 016 | Nhật ký cục bộ trước thông báo kết thúc; DB quyết định và chốt Elo/cộng Wpoint nguyên tử; cập nhật lại số điểm theo phiên bản | `server/src/outbox.test.ts`, `server/src/app.test.ts`, `supabase/tests/gate01-settlement.test.cjs` |

## Cơ chế và giới hạn

- `20261216160000_ranked_draw_eligibility.sql` và `20261216161000_atomic_game_settlement.sql` đi sau 19 migration nền. Bộ cài mới chạy 21 file trên PostgreSQL dùng hợp đồng Auth mô phỏng. Không coi đó là xác minh lịch sử Supabase thật.
- Match dùng SAN hợp lệ của server, không lấy kết quả từ web. Database kiểm tra cờ, lý do và số lượt; không dựng lại bàn cờ. Gọi lại cùng ID không trả hai lần. Giao lưu và trận không đủ điều kiện có trạng thái ineligible; không lưu ván hủy.
- Có khóa lưu ván thì server xếp hàng chấm. Pending không phát Elo hay thưởng trước. Review hợp lệ hoặc không đủ mẫu và không mang cờ thì chốt theo điểm mới nhất khi DB thực hiện, không phải bản chụp cũ lúc ghép. Chính sách giới hạn ngày theo thời điểm ghi sổ (giờ Việt Nam). Trận sau có thể bắt đầu với điểm được xác nhận gần nhất.
- Hết lần thử hoặc bị đánh dấu thì giữ ở review. Người vận hành có thẩm quyền đối chiếu lịch sử, các ván liên quan và sự cố worker, lưu quyết định độc lập qua `resolve_match_reward` có mã tham chiếu, không dùng thông tin cá nhân làm ghi chú. Đồng ý thì chốt một lần; từ chối chỉ không phát thưởng cho ván đó. Không tự ban, tịch thu, sửa trực tiếp Elo hay ví. Mọi điều chỉnh Wpoint độc lập phải được duyệt và đi qua sổ với tham chiếu riêng, không xóa lịch sử.
- Dữ liệu cũ ghi dấu legacy nhằm tránh trả lại các ván đã từng được chốt. Service nội bộ cũ gọi trực tiếp `not_configured` vẫn có ngữ nghĩa cũ: không chạy song song với server mới. EloGuard tiếp tục theo dõi ván bắt đầu trong RAM; DB bổ sung đối chiếu cặp đấu và bỏ cuộc ở các kết quả xếp hạng đã lưu. Không khôi phục ván đang chơi dở hoặc bộ đếm riêng của các ván bị hủy.
- RPC ghi kết quả có timeout 8 giây. Nếu lỗi, outbox giữ kết quả tối thiểu, thử lại sau mỗi lượt duyệt; không ghi token. Nếu ghi file lỗi, chưa phát kết quả cuối và còn thử lại khi tiến trình sống. Không đảm bảo cứu dữ liệu khi máy mất trước lúc ghi bền vững. DB chốt nguyên tử cùng lượt hoàn tất worker. Socket cập nhật sau xác nhận; quét lại các hồ sơ online mỗi 30 giây để sửa thông báo thiếu, bỏ kết quả cũ theo phiên và phiên bản. Chưa có giao diện hàng đợi duyệt thủ công.
- Kiểm chứng độc lập: DB restart thật sau khi lưu pending; hai kết nối hoàn tất song song rồi ghi lại cùng ID; xử lý review thủ công, rollback và chấm lại; chuyển đổi ván pending cũ. Server mô phỏng timeout, thay thế phiên, lỗi lưu và mở lại outbox. Đây không phải bài thử chịu tải hoặc kiểm thử toàn tuyến với dịch vụ ngoài.

## Kiểm thử và quyết định

- Node 22.24.0: PASS 411 shared, 100 server, 1.046 web và build ba workspace. PostgreSQL: PASS 8 bài Gate 01 có cả Wpoint/shop; bộ Event/Social cũ có 17 bài. Xem báo cáo tại thời điểm bàn giao để biết kết quả cuối.
- Chromium 158 riêng trên máy thử, Playwright: chưa đạt. Đã thấy lỗi/timeout khi chờ điều khiển trên trang phân tích, tài khoản khách và giao diện skin. Các tệp web và shared không thay đổi trong ba gói. Chưa kết luận nguyên nhân, chưa xác nhận hồi quy UI toàn bộ. Không bỏ qua hoặc tắt bài kiểm tra.
- BLOCKED cho phát hành: cần đối soát lịch sử migration cũ, nơi lưu riêng bền vững, worker Stockfish hoạt động và kết quả E2E đạt trên cấu hình đích. Không thử nghiệm tài khoản thật, staging hoặc production.

## Chuyển đổi và quay lui

1. Không chạy tự động trên DB đã có dữ liệu. Kiểm tra lịch sử và cấu trúc như hướng dẫn P01; yêu cầu bản sao, kế hoạch phục hồi và phê duyệt riêng trước mọi thay đổi ngoài local.
2. Dùng thư mục riêng có lưu trữ bền vững cho từng tiến trình qua `GAME_OUTBOX_DIR`. Mặc định `.game-outbox` không bảo vệ khi nền tảng thay máy hoặc xóa filesystem. Kiểm tra dung lượng, quyền ghi, backlog và worker. Cấu hình `STOCKFISH_PATH` hợp lệ trước khi bật xếp hạng: nếu thiếu, kết quả chờ chấm, không tự trả thưởng. Không có khóa ghi DB thì vẫn là chế độ không ghi ván hiện có.
3. Với nhánh chưa triển khai, bỏ thay đổi bằng cách quay lại base trong checkout riêng. Với DB local tạm, tạo lại bằng fixture. Không tự hạ schema đã có giao dịch. Nếu sau này cần quay lui khi đã triển khai: tạm dừng nhận ván, giữ và đối soát outbox, pending/review, lịch sử chấm và sổ trước khi chọn bản tương thích; ưu tiên sửa tiến, không chạy server cũ trên schema mới, không ghi đè giao dịch mới bằng bản sao cũ.
