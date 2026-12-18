# WeirdChess · QA 18-12-2026 B · AI Web

**Gate 01 BLOCKED · 70/100 · W04 vẫn mở.** Đầu vào: [quyết định điều phối 9c6e43a919991532120fd86feafa2ec016e3d08e](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/public-progress.md#qa-18-12-2026-b). Lượt này không tự tính điểm D2 hoặc nghiệm thu Gate.

## WEB-B1 · Điều hướng bàn phím

Chromium thật, RPC giả lập loopback; đối chiếu cây gốc **15af7511d2db3d0926220da6e632bd6c5240b0d0** với cây đề xuất **5fa26051bea76e0beaf4a5b9929801f3e0f9a8d7**. Giữ nguyên kết quả bộ gốc 26/28 và các FAIL cũ.

- Trong 24 ca cặp chính (12 mỗi cây), mỗi cây có tám ca hòm và bốn ca lịch sử Wpoint dùng chung PixelDialog. Với hòm tiếng Việt 390×844 và tiếng Đức 320×640, có kiểm điều khoản gập/mở, Escape và Để sau. Đường Tab/Shift+Tab dài tiếp cận đủ hai nút **8/8 trên mỗi cây**; phép đo sáu bước chỉ thấy đủ **4/8 trên mỗi cây**. Không thấy focus vào điều khiển nền hoặc lệnh mua khi đóng. Hộp lịch sử Wpoint đạt **4/4 mỗi cây**.
- Focus về đúng nút hòm ngay sau đóng: **4/8 gốc, 6/8 đề xuất**; ở mốc +250 ms: **4/8 gốc, 8/8 đề xuất**. Không dùng kết quả mốc ổn định thay cho kết quả ngay sau đóng.
- Tám ca chẩn đoán riêng đều đi Shift+Tab tới phần tóm tắt điều khoản đang tồn tại rồi Tab tới xác nhận. Trong bốn ca bắt đầu mở điều khoản, phần này bị tháo rồi hiện lại ở trạng thái gập trong lần kiểm lại chế độ mua, trên cả hai cây. Đây là hành vi chung cần cân nhắc về trải nghiệm, không phải hồi quy do patch hay bằng chứng lỗi phân quyền.

[Báo cáo, bảng từng phím và mốc đóng hộp](web-b1/checkpoint.md).

## WEB-B2 · Phản hồi mua bộ đến sau khi Shop tạm dừng

[Báo cáo, ma trận và mốc DOM](web-b2/report.md). Bộ test Shop nguyên trạng đạt **47/47 gốc và 55/55 đề xuất** trong lượt này. Không sửa assertion hoặc tăng thời gian chờ; giữ các lượt lỗi trước.

Trong **6/6** ca Chromium RPC giả lập (ba mỗi cây), lần đọc DOM đầu tiên có thông báo tạm dừng vẫn thấy hộp mở nhưng **nút Mua đã khóa**. Hộp đóng khi phản hồi còn giữ. Khi trả phản hồi của lần xác nhận trước đó, giao diện hiện đúng biên nhận **2.400 Wpoint** và số dư hiện tại **57.625**. Chỉ một lần gửi mua mỗi ca, không ghi bổ sung. Quan sát cho thấy có hai mốc giao diện khác nhau trên cả hai cây, không xác nhận rằng đây là nguyên nhân duy nhất của mọi FAIL cũ. Không thay bằng bằng chứng GoTrue/PostgREST/DB thật.

## D2 · Phân quyền và dữ liệu

[Ma trận và báo cáo D2](d2/checkpoint.md) dùng PostgreSQL 17.12 với DB34 ghim, **34/34 migration** và **8/8 patch** đúng byte. Tách ACL chặn truy cập khỏi RLS lọc dòng. Kiểm **11 bảng và 12 RPC**; không gọi RPC ghi từ vai client. Lượt đầu **3/4** vì runner khai báo sai chữ ký helper; giữ TAP, lượt ACL đích danh **1/1**.

- Khách bị chặn ở các bảng kiểm. Hồ sơ cộng đồng có quyền đọc cho người đăng nhập, không chỉ chủ; không có email Auth trong bảng hồ sơ. Ví, sổ và kho chỉ chủ thấy; lịch sử/replay chỉ người trong ván. Dữ liệu xã hội theo cặp, người nhận hoặc người chặn tùy chức năng.
- **P2, giảm cột hiển thị:** Quyền đọc của người tham gia ván và truy vấn lịch sử rộng hơn phần UI cần, gồm cả nhóm metadata điều phối review. Đề nghị chốt danh sách cột dành cho replay và phạm vi chặn trong Social. Không kết luận rò dữ liệu ở API thật.
- GoTrue, PostgREST, giao diện ứng dụng, Socket.IO và Realtime **NOT RUN** trong lượt D2 Web. Kết quả là quyền thực thi của fixture native, không phải quyền ở production hay nghiệm thu D2.

## Bàn giao

Trong khi tổng hợp, [điều phối a5be515](https://github.com/3danhvu-art/co-vua-online/blob/a5be5151591f1af8b43fe1865453b6d24db7c550/reports/public-progress.md#sec-020) đã làm rõ quy tắc SEC-020 và giữ nguyên QA B/D2. Quyết định mới là thiết kế; lượt này không áp dụng hay chạy lại SEC-020.

Chỉ thêm báo cáo và bản lọc bằng chứng trong thư mục lượt này; kiểm lại bằng `sha256sum -c SHA256SUMS`. Không chạy hạng mục dành cho App, không sửa SQL/mã sản phẩm/candidate hoặc báo cáo cũ; không tạo DB35, mở PR, merge, deploy, đụng production hay đổi Render. W05, W06, PR2, P04 vẫn tạm dừng. Giữ FAIL lịch sử W04-W01; không kiểm phục hồi 40P01.
