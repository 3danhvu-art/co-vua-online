# D2 · Bản vá đề xuất thu gọn dữ liệu lịch sử và replay

**Gate 01 BLOCKED; QA C không tự cộng điểm.** [Đầu vào 4be0b51d](https://github.com/3danhvu-art/co-vua-online/blob/4be0b51d8758abff82efe548fafcc9bdf9e7ae71/reports/public-progress.md#qa-18-12-2026-c). Dùng cây Web DB34 độc lập `9488e6029a32b4801474292bf529146c6e0e7b11`, không ghép WEB-C1 hoặc patch phần khác. Đây là hai **tệp đề xuất**, chưa tích hợp, không thay SQL/quyền DB, không push sản phẩm hay deploy.

| Thành phần | Định danh |
| --- | --- |
| [Patch nguồn](d2-history-projection-web.patch) | Một tệp `web/src/history/games.ts`; SHA-256 `2e429fabb901f931ce0bd0b34e199490a25b6c4e2b6e6222c94980e3fc6a26ca`; cây `d85260491dad5929b419d3465d9ecd9d3f953356` |
| [Patch test riêng](d2-history-projection-test-only.patch) | Chỉ thêm `History.projection.test.tsx`; SHA-256 `c54fe8d80b470266f12fd3d73f511c60e47db3aef36481d2d1612ce3a6f27f76` |
| Cây thử với cả hai patch | `b585522f97591b86e1d5612f963bd899bdcdefb6`; [kiểm áp thứ tự và dựng lại index độc lập](apply-check.txt) |

## Dữ liệu cần và không cần

[Danh mục trường](field-inventory.tsv). Thay wildcard bằng **13 cột ván + hai phép nối chỉ lấy tên hiển thị**. Cần SAN để dựng quân/Review, thời gian và kết quả để hiển thị lịch sử, Elo để chọn đúng phía và tính chênh lệch. Bỏ cột `black_id` khỏi phần trả về: mã hiện hành xác định phía qua `white_id`; giữ tên FK nối hồ sơ, không lấy riêng giá trị khóa phía đen. `integrity_reason` còn cần dưới hợp đồng hiện tại để phân biệt ván giao lưu và ranked không tính Elo, chỉ dùng có/không trong UI. Vẫn giữ giới hạn 50 ván và sắp xếp thời điểm kết thúc như trước.

Không yêu cầu metadata luồng worker/review hoặc settlement, email, ví hay kho từ truy vấn này. Replay đưa SAN và hướng bàn vào Review, không đọc kết quả hàng đợi từ DB. Dùng literal để Supabase phân tích projection và type override SDK cho hai FK nullable to-one đã biết; chỉ annotate kiểu, không đổi chế độ cắt/nới field. Không có fallback wildcard khi API lỗi.

“Ván cũ” là hàng cũ trong schema DB34 (cột mới có thể null, tên đối thủ có thể không còn). Không hứa chạy với schema tiền-R3 chưa có những cột có tên trong projection. [Kế hoạch DB và khoảng trống UI sau block](db-narrowing-plan.md) là ghi chú, không phải patch bổ sung.

## Kiểm chứng

[Ma trận](matrix.tsv) · [Log gọn và mã thoát](verification.txt). Node 22.24.0, Supabase JS 2.120.0 theo lockfile, network namespace chỉ loopback. Test dùng mock API, bộ phân tích engine và hiển thị bàn; vẫn chạy component History và Review, đi từng SAN và kiểm hướng bàn trong test DOM. Không gọi Chrome, GoTrue, PostgREST hay DB thật trong lane này.

- Gốc exact: **22/22** History/Review cũ. Test mới trên gốc (đối chứng âm): **4/5**, chỉ thất bại vì nguồn còn yêu cầu wildcard, bốn hành vi còn lại đúng.
- Cây cuối: **27/27** History/Review (5 ca mới), TypeScript và Vite build **exit 0**. Danh sách cột thực xin, không có trường vận hành, hai hiển thị tên, dữ liệu cũ/trắng và mới/đen, Elo, null cũ, SAN và lỗi API đều được kiểm. Không sửa hai bộ test có trước.
- Tách đầy đủ các lượt nháp. Lúc đầu test dư khớp chữ khóa ngoại trong tên join (không phải cột trả về); allowlist exact vẫn được giữ, giới hạn kiểm phụ lại cho cột cấp ván và kiểm alias riêng. Hai lần build nháp bắt kiểu chuỗi quá rộng và kiểu cardinality embed suy đoán sai; đã sửa bằng literal và override kiểu nullable to-one của SDK. Giữ lỗi đầu. Cả hai tệp patch đã được kiểm áp lại từ index đúng gốc.
- **Full Web trên đúng cây cuối: 1.123/1.124, exit 1.** Ca không đạt là Shop B3 về hộp mua khi biên nhận đã ghi và Shop đang paused (kỳ vọng không còn dialog). Cùng ca đã lỗi trong full nháp đầu; suite nháp literal sau đó **1.124/1.124**, và Shop chạy riêng ở gốc và nháp literal đều **47/47**. Không sửa hoặc bỏ ca Shop, không suy nguyên nhân hay kết luận đã có hồi quy. Không dùng pass của cây nháp để thay kết quả cây cuối. [Log gắn đúng từng cây](verification.txt).

**Ranh giới tiếp theo:** patch này giảm request của Web, không thu quyền của client khác trên DB34. Không có kết luận về payload PostgREST thực, quyền trên môi trường hosted, Realtime, danh tính sau block hoặc quyền đọc lịch sử của cặp đã chặn qua UI. Giữ D2 phần chưa nghiệm thu và các hạn chế QA C.

## Chạy lại

Ở bản sao exact Web DB34, dùng Node 22.24.0 và lockfile đó. Áp patch nguồn rồi patch test riêng (chạy `git apply --check --index` trước mỗi bước trong bản sao). Chạy `npm test -w web -- src/history/History.test.tsx src/history/History.projection.test.tsx src/analysis/Review.test.tsx` và `npm run build -w web` trong môi trường không truy cập hệ thống thật. Đối chứng âm chỉ áp patch test lên gốc. Không dùng lệnh nào với tài khoản hoặc schema triển khai.
