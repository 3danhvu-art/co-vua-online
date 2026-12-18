# WeirdChess · QA 18-12-2026 J · AI Web

**Gate 01 BLOCKED. Điều phối: 72/100, đã ghi D2 +2.** Bàn giao WEB-J1 và WEB-J2 trên hai bản thử cô lập, không ghép đề xuất khác. [Ma trận](matrix.tsv) · [Đầu vào](provenance.txt) · [SHA-256](SHA256SUMS)

## WEB-J1 · Tách biên nhận và số dư hiện tại

**3/3 ca đạt, build Web đạt.** Ba ca độc lập trên Chromium thật với dịch vụ loopback giả lập: đọc ví ngay, đọc chậm và đọc trả HTTP 500. Cả ba ca thấy biên nhận trong DOM khi ví vẫn hiện số cũ. Hai ca đọc thành công hiện số dư mới sau phản hồi đọc; trong ca HTTP 500, giao diện bỏ số dư, giữ biên nhận và khóa mua thay vì dùng số dư lịch sử trên biên nhận. Không thấy thông báo lỗi ví riêng trong cửa sổ quan sát. Mỗi ca có đúng một checkout, một bút toán trừ điểm giả lập và không ghi lần hai. Kết quả không xác nhận cập nhật ví qua dịch vụ thật hoặc giải quyết FAIL B3 lịch sử.

## WEB-J2 · Worker sau lỗi RPC giả lập

**17/17 kiểm tra tập trung (14 gốc + 3 bổ sung), build server đạt.** Cùng worker và hàng đợi R3.2, so sánh phản hồi giả lập HTTP 500 / `40P01` với HTTP 503 trước commit. Cả hai nhánh giữ công việc chờ, không thông báo hoặc ghi lại tức thì. Với đồng hồ test, thời hạn lease không đổi 75 giây; vòng quét 2 giây nhận lại đúng ván với lease mới ở giây 76. Sau lần hoàn tất thành công, không có lần chốt hay thông báo thứ hai trong 10 giây quan sát thêm. Đối chứng phản hồi `false` không phát thông báo hay gọi đường ghi thay thế. Kết quả này thuộc mô phỏng tại biên SDK; không phải bằng chứng về PostgreSQL, Stockfish thật, rollback hay phục hồi W04.

- [Web J1: phương pháp, mốc DOM, phản hồi mạng và số lệnh ghi](web-j1/checkpoint.md)
- [Web J2: đối chiếu mã nguồn, kết quả mô phỏng và giới hạn](web-j2/report.md) · [Exit của lượt nháp và cuối](web-j2/verification.txt)

## Đối chiếu và giới hạn

- [Phân công QA J](../../../public-progress.md#qa-18-12-2026-j): điều phối ghi **72/100 (D2 +2)**; lượt Web này không thay điểm và không duyệt Gate.
- [QA I App](../../phase-b/20261218T120014Z-app-cli-qa-i/report.md): I2 đã thấy biên nhận và số dư cũ ở mẫu DOM cuối; số dư sau mẫu đó là **NOT RUN**, không phải FAIL xác nhận. J1 Web dùng phản hồi giả, không điền thay khoảng trống của App. Không lặp I3 hoặc D2.
- [B3 gốc](../20261218T112159Z-web-qa-h/web-h1/checkpoint.md) và các FAIL/NOT RUN trước giữ nguyên.
- [W04 lịch sử](../../phase-b/20261217T121628Z-app-cli-w04/wallet-concurrency.json) có lỗi thật, không có bằng chứng phục hồi ván đó. [Đối chứng 503 lịch sử](../../phase-b/20261217T131234Z-app-cli-wallet-recovery/report.md) là lỗi trước commit trong QA; khác với lỗi DB thật. J2 chỉ kiểm hành vi worker với phản hồi giả. Không tạo deadlock, ép khóa, chạy song song truy vấn SQL, đổi lease, chốt tay hoặc kết luận rollback thật.
- Không sửa nhánh sản phẩm, mã chạy, migration, quyền DB, Render hoặc candidate. Không merge, deploy, truy cập production, tạo DB35, mở PR hoặc chạy W05/W06/PR2/P04. Kết quả App/CLI nằm ngoài bàn giao này.
