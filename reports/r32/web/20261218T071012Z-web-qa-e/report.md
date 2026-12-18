# WeirdChess · QA E · AI Web

**Gate 01 BLOCKED, 70/100 không đổi.** [Phạm vi và mốc ghim](scope.md) · [SHA256SUMS](SHA256SUMS). Các lane chạy trên cây độc lập; không ghép đề xuất Shop, lịch sử hoặc cập nhật bản App đang kiểm.

## WEB-E1 · Bản nháp chat và tin cũ

So với nền, cây QA D `16aca43` làm mất focus/vị trí con trỏ khi làm mới danh sách bạn; nội dung bản nháp xuất hiện lại. Hai ca khác vẫn phát một tìm kiếm mới sau khi chuyển sang Tin nhắn cũ. Giữ cả ba FAIL. Ca đọc tin cũ qua trang hội thoại thứ hai ở 390×844 đi đúng 50 → 61 tin rồi quay lại danh sách.

Bản đề xuất riêng giữ ô đang soạn và tiêu điểm, khóa Gửi trong lúc kiểm lại và bỏ ô soạn khi xác nhận mất quan hệ. Không chạy tìm kiếm mới trong kho tin cũ. **Chromium 5/5 với dịch vụ giả lập, Social 32/32, bộ Web 1.135/1.135**, build đạt. Lượt nháp Social **30/31** vẫn giữ nguyên. Không dùng kết quả mock để xác nhận Realtime/DB34 thật. [Báo cáo và bằng chứng](web-e1/report.md) · [Patch Web](web-e1/web-e1-revalidation-web.patch) · [Patch test bổ sung](web-e1/web-e1-revalidation-tests.patch). Cặp patch kiểm áp lại tuần tự trên `16aca43`: runtime `88a090c1d836203eb53e77159cb30a995960e7a3`, runtime + test `6e40a53171517a306feb5145cefc068e3c5f2768`.

## WEB-E2 · Phân tách tiến độ (ưu tiên D2)

**Rà mã xác nhận kho trình duyệt hiện không tách bài học/câu đố theo tài khoản.** Đồng bộ chọn đúng hàng cloud của phiên, nhưng có thể nhập tiến độ cục bộ chưa rõ chủ vào hàng đó. Đây là rủi ro lẫn dữ liệu ở Web, **không** phải bằng chứng đọc hàng của người khác qua RLS hoặc xác nhận đã ghi chéo trên DB thật. 21/21 test gốc và 1/1 đối chứng phiên rỗng với phản hồi muộn đạt; trường hợp hai bộ tiến độ riêng trên cùng hồ sơ và DB thật vẫn chưa xác minh trong lượt Web.

Đề xuất giữ nguyên dữ liệu cũ chưa rõ chủ, không tự nhập/xóa; tách kho khách và kho mỗi tài khoản, gắn mọi thao tác và phản hồi với đúng phiên. Nếu có dữ liệu cloud đã bị trộn, không thể tách an toàn theo thời điểm cập nhật. [Báo cáo và phương án bảo toàn](web-e2/report.md) · [Ma trận](web-e2/matrix.tsv). Không chỉnh dữ liệu, mã hay quyền.

## WEB-E3 · Chỉ thay đổi giá, giữ nguyên phiên Shop

**PASS 1/1 trên PostgreSQL 17.12, DB34 dùng một lần.** Đổi giá bộ từ 32.000 lên 32.800 Wpoint, giữ phiên, chủ, quyền lợi và cửa sổ bán. Báo giá cũ còn hạn trả `quote_changed`; ví, sổ, kho và biên nhận không đổi. Xin báo giá mới không ghi; một lần xác nhận mới ghi đúng một giao dịch 32.800 Wpoint, cấp sáu món và một skin, ví còn 27.200. [Bằng chứng DB34](web-e3/report.md) · [Cách dựng fixture cho App](web-e3/app-fixture.md). Chrome/GoTrue/PostgREST chưa được kiểm trong lượt này; không thay NOT RUN trước đó.

## Giới hạn còn lại

Không chạy thay APP-E1/APP-E2. [Báo cáo App độc lập](https://github.com/3danhvu-art/co-vua-online/blob/585d5815e6d5928bf4fcfc8f6670a75d8ecca998/reports/r32/phase-b/20261218T071012Z-app-cli-qa-e/report.md) trên dịch vụ QA thật đã xác minh hai người đọc được 61 tin sau chặn trên cây QA D, không có ghi xã hội khi xem. App cũng quan sát tiến độ cũ hiện sang tài khoản mới; lần ghi liên quan bị chặn ở gateway QA, dữ liệu DB không đổi. Kết quả App không kiểm bản đề xuất WEB-E1; D2 chưa đạt vì tiến độ học chưa tách theo tài khoản. Không sửa hoặc ghi đè bất kỳ FAIL/NOT RUN cũ nào, gồm W04-W01 và các lượt QA C/D. Không thay candidate, nhánh sản phẩm, SQL, migration hoặc quyền, không tạo DB35, merge, deploy, đổi Render hay tiếp xúc production. W05/W06/PR2/P04 vẫn tạm dừng.
