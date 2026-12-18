# WeirdChess · QA O Web · Bàn giao sớm WEB-O1/O2

**Mốc đầu nhánh lúc bắt đầu:** `44c5bfd4eee678dc72c8ff68023de2a7cd399f11`. Phạm vi từ [biên bản điều phối](https://github.com/3danhvu-art/co-vua-online/blob/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/coordinator/qa-o-guest-118-handoff.md). WEB-O1/O2 được chốt độc lập trước khi đọc kết luận mới của App.

- [authority-web.tsv](authority-web.tsv): quyền theo chủ ở DB34 có bằng chứng; chưa xác minh nguồn hiện hành được phép dùng cho đúng người, chủ, phiên, mục đích phiên và quyền tại thời điểm thực thi cả ba thao tác HTTP thuộc pilot.
- [recovery-states.md](recovery-states.md): giữ riêng kết quả đổi mật khẩu chưa biết và trạng thái thu hồi chưa xác nhận; không tự phát lại lần đổi hay đăng xuất toàn cục.
- APP-N2 thật vẫn **BLOCKED**, REC-09 vẫn **FAIL**, D1 **0/2**. Không chạy lại 33 ca mô phỏng, không dùng bằng chứng tĩnh như kết quả chạy dịch vụ. Không mở lại HTTP pilot hay cổng thật.
- Chỉ xin duyệt thiết kế kiểm chứng tối thiểu nếu cần đi tiếp: nguồn phía server chỉ đọc, trả quyết định giới hạn cho đúng caller/phiên/đường yêu cầu; quyền dùng phải được chính chủ dự án và quản trị Auth/DB xác nhận. Còn phải xác định ranh giới thực thi và kiểm đối chứng dương. Không đổi quyền hay schema ở QA O.
- Bản khách #118 và GCP-WEB-0 bàn giao ở phần cuối riêng. Không tích hợp bộ tài khoản QA, bản khách hay R3.2. Gate 01 **BLOCKED, 72/100**; không đổi điểm hay trạng thái lịch sử.
