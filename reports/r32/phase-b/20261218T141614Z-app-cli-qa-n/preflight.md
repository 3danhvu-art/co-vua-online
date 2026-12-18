# WeirdChess · QA N · APP-N1

**Đối chứng dương đã xác minh qua native Chrome, GoTrue, PostgREST và PostgreSQL DB34.** Ghim [mốc điều phối](https://github.com/3danhvu-art/co-vua-online/blob/8c5ba12997befe98859a8c675029fe077d10c714/reports/public-progress.md#qa-18-12-2026-n).

- [Lượt chính](app-n1.json): ba hồ sơ độc lập (hai của A, một của B), tất cả đăng nhập qua UI và phát lượt đọc tiến độ và inbox_summary HTTP 200 theo thao tác bình thường, mỗi đường có hai phản hồi mỗi hồ sơ. Giữ NOT RUN của lần thao tác lưu do bộ điều khiển giao diện hết giới hạn chờ; không đánh dấu lỗi sản phẩm.
- [Lượt bổ sung chỉ đường lưu](app-n1-save.json): dùng tài khoản giả mới tách riêng, không chạy lại ma trận đọc. Chọn bài Nhập thành và đi e1→g1 qua giao diện bàn cờ. Đúng một lưu tiến độ HTTP 201 quan sát được, đối chiếu PostgreSQL độc lập: trước 0 bản ghi, sau đúng 1 bản ghi chứa bài đã hoàn thành. Không dùng API thay thao tác UI.
- Kiểm [cây và SHA-256 đầu vào](provenance.json): K1 `29b7207c1abb4fc0e5f5de3275ba73ae755785e2`; DB34 `80a38eae8251ca3435fd6af0d0e383e0adc9836c`, 34 migration gốc. Windows Chrome headless, Docker network nội bộ, không publish cổng dịch vụ; bridge chỉ loopback; Mailpit không relay, xác nhận email và redirect chỉ nội bộ. Không đổi TTL, đồng hồ, mã sản phẩm, schema hoặc quyền.

Đây là baseline chưa qua WEB-N1; không thử reset hoặc thu hồi phiên trong APP-N1. APP-N2 chờ gói WEB-N1 ghim được từ nhánh báo cáo. Gate 01 BLOCKED. [SHA-256](PREFLIGHT-SHA256SUMS).

