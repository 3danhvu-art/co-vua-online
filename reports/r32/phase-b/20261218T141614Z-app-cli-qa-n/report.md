# WeirdChess · QA 18-12-2026 N · APP-N1 và APP-N2

**APP-N1: đối chứng dương đạt. APP-N2 trên dịch vụ thật: BLOCKED. Gate 01 BLOCKED · 72/100 · D1 0/2.**
[Đối chứng N1](preflight.md) · [Ma trận](matrix.csv) · [Bằng chứng bàn giao N2](app-n2-handoff.json) · [SHA-256 lượt cuối](SHA256SUMS).

## APP-N1 · Native Windows QA

- Dựng đúng Web K1 `29b7207c1abb4fc0e5f5de3275ba73ae755785e2` trên DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c` (34 migration) với Chrome headless 159.0.8154.60. [Nguồn phiên bản](provenance.json). Dịch vụ Docker network nội bộ, bridge Windows chỉ loopback, SMTP tới Mailpit nội bộ không relay. Chỉ tài khoản giả và email xác nhận cục bộ; không đổi TTL, đồng hồ hay dữ liệu Auth.
- [Lượt chính](app-n1.json): hai trình duyệt độc lập của A và một của B; mỗi hồ sơ có hai lượt đọc tiến độ HTTP 200 và hai lượt `inbox_summary` HTTP 200 từ luồng ứng dụng. Bình thường đăng nhập và vào trang học, không gọi API thay người chơi. Lượt ghi đầu hết thời gian ở thao tác bàn cờ; NOT RUN giữ nguyên.
- [Lượt ghi bổ sung](app-n1-save.json): tài khoản giả mới; hoàn thành bài Nhập thành trong UI, đúng một phản hồi lưu HTTP 201, đọc DB độc lập thấy từ 0 bản ghi lên 1 bản ghi chứa bài vừa hoàn thành. Đây là đối chứng với cổng baseline, chưa bật guard WEB-N1. [SHA-256 đối chứng](PREFLIGHT-SHA256SUMS).

## APP-N2 · Gói đã nhận, thiếu điều kiện chạy native

- Ghim [WEB-N1 bc0f929](https://github.com/3danhvu-art/co-vua-online/blob/bc0f929118d67a609b6aa6cd7a67c79730bdd65c/reports/r32/web/20261218T141615Z-web-qa-n/early/report.md), đọc hướng nối cổng và rà phạm vi guard: đọc/lưu `learning_progress`, RPC đọc `inbox_summary`. Xác minh 6/6 SHA-256; chạy test đã bàn giao bằng Node 22.24.0 trong container cô lập: **33/33 PASS với adapter giả**, không có yêu cầu qua ứng dụng hay dịch vụ thật trong bài test đó. Không dùng kết quả mô phỏng này làm bằng chứng cho REC-09.
- [Bản bàn giao](https://github.com/3danhvu-art/co-vua-online/blob/bc0f929118d67a609b6aa6cd7a67c79730bdd65c/reports/r32/web/20261218T141615Z-web-qa-n/early/report.md) không có adapter live cho danh tính xác thực và nguồn trạng thái quyền hiện hành, và [điều phối xác nhận điểm chặn](https://github.com/3danhvu-art/co-vua-online/blob/b6756514e979fd5ddea90a71d8ab94895edf92e5/reports/public-progress.md#qa-18-12-2026-n). Không xác minh được nguồn được phép có thể liên kết chính danh tính, chủ và phiên, phân biệt phiên chơi thường với ngữ cảnh khôi phục, rồi trả quyết định hiệu lực hiện tại độc lập. Không hạ yêu cầu thành “Auth trả 200”, “có hàng phiên”, “đã nhận 204” hay “UI đã về đăng nhập”. Cũng không bật chế độ từ chối tất cả để lấy PASS.
- Do thiếu điều kiện trên, **không lắp guard vào đường thật, không đổi mật khẩu, không tạo yêu cầu native qua guard**. Mốc đổi/ACK/cho phép cuối/từ chối đầu, hiệu ứng ghi sau reset, lần làm mới tự nhiên và phiên mới/B qua guard đều **NOT RUN**. Để mở lại: bàn giao nguồn hiện trạng và adapter live được phép trên cùng QA, chứng minh đối chứng dương trước, sau đó mới chạy một ca UI với fixture mới và đo từng đường.
- **REC-09 QA K vẫn FAIL**; không suy sang Realtime, Socket.IO, yêu cầu đang bay, đường ngoài gateway hoặc production. Không lặp REC-06. Giữ mọi FAIL/BLOCKED/NOT RUN trước đây. [Dọn sandbox riêng](cleanup.json); không sửa nhánh sản phẩm/quyền/schema, tạo DB35, merge, deploy, đổi Render, chạm production hoặc chuyển W05/W06/PR2/P04.

