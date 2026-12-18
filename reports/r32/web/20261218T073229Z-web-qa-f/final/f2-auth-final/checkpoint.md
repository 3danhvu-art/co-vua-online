# QA F · WEB-F2 · xác minh riêng bổ sung Auth

**Cây bàn giao bổ sung** `049c119f3fbc1b60ff2b434370e03a11aed4d9b4`, khác cây F1 `a6bf1ade1ca8e338d4dba8d34bf38b4c0941e907`. Dựng lại độc lập đúng Git tree, mọi test gốc không đổi. Kết quả cũ (full 1124/1127, Chromium lần 01 3/4) vẫn giữ nguyên; đây là cây khác và phép đo khác.

- **Browser thật, backend mock:** 2/2, exit 0. Ca đăng ký thông thường qua trình duyệt và ca chuyển scope; không gửi email, không chạy trên ứng dụng thật. Kiểm chính xác chuyển trạng thái Auth ban đầu trong lúc form đang gửi là ca jsdom riêng, không giả định đã kiểm điều kiện đó bằng Chromium.
- **Full Web một lần:** FAIL, exit 1. Test Files 2 failed | 111 passed (113); Tests 2 failed | 1126 passed (1128); Duration 69.57s (tests 44%, environment 33%, import 15%, transform 8%). Bộ App gốc 58/58, ca Auth mới 1/1, suite scope học 8/8, Shop 47/47. 
- **Phân loại:** nếu App gốc và ca mới đạt thì điều đó ủng hộ kết luận giữ form trong chuyển trạng thái Auth, không thay đổi bất kỳ assertion gốc nào. EventsHub/Lobby vẫn đòi dữ liệu legacy chưa xác định chủ nếu còn FAIL; không sửa fixture hoặc hiển thị dữ liệu cũ để lấy PASS. Cây đang là đề xuất riêng.

Giữ bản nháp riêng trong draft-summary.tsv: build 0, Chromium 2/2, full 1124/1128 với test Auth mới hỏng selector và một ca Shop B3 (dialog còn mở). So sánh Git giữa nháp và bản cuối chỉ đổi một file test mới, không đổi runtime; kết quả khác nhau nếu có không đủ kết luận nguyên nhân Shop.

Không chạy mã trước vá. Không thay đổi main/candidate, không dùng production, không nâng trạng thái Gate 01 (**BLOCKED 70/100**). Tệp này không thay bằng chứng AI App Auth/PostgREST thật, và không chứa thông tin định danh, giá trị tiến độ, session, hay trace thô.
