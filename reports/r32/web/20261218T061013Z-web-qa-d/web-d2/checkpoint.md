# WEB-D2 · Đối chiếu hai FAIL của lượt C

**4/4 bộ Web đầy đủ đạt trong lượt đối chiếu này. Gate 01 vẫn BLOCKED.** Đã chạy đúng một lần mỗi cây theo [điều phối QA D](https://github.com/3danhvu-art/co-vua-online/blob/54fef24bcf173fa02bab236599884f5af7e8fbb1/reports/public-progress.md#qa-18-12-2026-d). Hai cặp độc lập, không ghép patch.

| Nền / đề xuất | Cây rút gọn | Ca đạt / tổng | Exit | Giây thực đo |
| --- | --- | ---: | ---: | ---: |
| Shop gốc | 5fa2605 | 1127/1127 | 0 | 67.52 |
| Shop đề xuất | ee62e09 | 1131/1131 | 0 | 72.751 |
| Lịch sử đề xuất | b585522 | 1124/1124 | 0 | 65.093 |
| Lịch sử gốc | 9488e60 | 1119/1119 | 0 | 72.22 |

### Hai chữ ký cũ

| Cặp / ca | Nền | Đề xuất | Phân loại |
| --- | --- | --- | --- |
| Shop · timeout ảnh pixel art | Đạt trong tệp | Đạt trong tệp | Không tái hiện trong cặp lượt mới. Giữ FAIL QA C; nguyên nhân chưa xác định, không gọi là đã sửa. |
| Lịch sử · hộp mua còn mở khi tạm dừng | Đạt trong tệp | Đạt trong tệp | Không tái hiện trong cặp lượt mới. Giữ FAIL QA C; nguyên nhân chưa xác định, không gọi là đã sửa. |

Kết quả mới không ghi đè [Shop QA C](https://github.com/3danhvu-art/co-vua-online/blob/54fef24bcf173fa02bab236599884f5af7e8fbb1/reports/r32/web/20261218T054414Z-web-qa-c/web-c1/verification.txt) **1.130/1.131, exit 1** hay [Lịch sử QA C](https://github.com/3danhvu-art/co-vua-online/blob/54fef24bcf173fa02bab236599884f5af7e8fbb1/reports/r32/web/20261218T054414Z-web-qa-c/d2-projection/verification.txt) **1.123/1.124, exit 1**. [Chữ ký cũ](historical-failures.tsv), [quan sát hai test từng cây](two-targets.tsv) và [FAIL mới nếu có](failure-traces.tsv) giữ riêng. Nếu reporter không in mỗi ca, ghi rõ kết quả từ tệp test thành công và không có skip; không gán thời lượng tệp cho riêng ca.


- **Ảnh pixel art:** reporter in thời lượng riêng 1.834–2.077 ms trên bốn lượt, dưới ngưỡng 5.000 ms đã dùng; chỉ cho biết lượt này không vấp timeout.
- **Hộp mua tạm dừng:** cùng assertion đã từng thất bại trên nền **15af751** ở [QA A](https://github.com/3danhvu-art/co-vua-online/blob/54fef24bcf173fa02bab236599884f5af7e8fbb1/reports/r32/web/20261218T044707Z-web-qa-followup/focus/verification.txt), trước đề xuất thu hẹp lịch sử. Đây là dấu hiệu lỗi kiểm đã có từ trước, nhưng không phải quan sát FAIL mới trên đúng nền lịch sử **9488e60**. Không gán nguyên nhân chung cho mọi lượt.
- Lượt D không có FAIL mới nên tệp dấu vết mới chỉ có tiêu đề; hai chữ ký lịch sử vẫn có vị trí và nội dung lỗi trong tệp riêng.

### Phương pháp và giới hạn

- Tái dựng từng cặp trên đúng nền, kiểm SHA-256 bốn patch và cây runtime/trọn cặp trước khi chạy. [Provenance](provenance.txt) ghi hash lockfile/config. [Dấu vân tay](target-source.txt) xác nhận thân hai test không đổi giữa bốn cây. Vitest chạy từ mã nguồn; không dựng thêm gói sản phẩm.
- Cùng Node 22.24.0, Vitest 5.1.2, nguồn dependency, cấu hình test và lệnh maxWorkers 4 / reporter default; cùng UTC, mạng cô lập chỉ có loopback. Chạy nối tiếp bốn lượt, đảo thứ tự nền/đề xuất ở cặp thứ hai. Không tăng timeout, lọc test, sửa kỳ vọng hay chạy lại.
- [Kế hoạch](plan.tsv), [cách chạy](method.txt) và [ma trận đầy đủ](suite-matrix.tsv) ghi UTC, đồng hồ tiến trình, thời lượng Vitest, mã thoát và tải máy lấy mẫu. Số test giữa nền và đề xuất khác do test bổ sung đã ghim. Không dùng thời lượng để đo hiệu năng sản phẩm hay suy nguyên nhân. Một lượt/cây không ước lượng được độ chập chờn.

Không sửa mã sản phẩm, bản vá đầu vào, SQL hoặc nhánh nào; không deploy, chạm production hay duyệt Gate. Log thô ở máy QA, không nằm trong gói này.
