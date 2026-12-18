# WeirdChess · Hồ sơ kiểm thử luật
Cập nhật 18/12/2026 (UTC+7). Đây là **nhánh báo cáo**, không phải bản chơi, không trao quyền merge/deploy. SHA trong tên báo cáo là **build luật đã thử riêng**, không có nghĩa build đó nằm trong nhánh này. Không dùng dữ liệu tài khoản hay bàn người chơi.

**Để quyết định phần nào có thể đưa lên web, xem [bảng duyệt phát hành theo spec 18/12](release/README.md).** Các báo cáo cũ bên dưới chỉ là bằng chứng theo từng SHA.

| Tài liệu theo thời gian | Dùng để làm gì |
|---|---|
| [Ma trận gốc](WeirdChess-QA-luat-va-combo.md) · [fixture](WeirdChess-QA-fixtures.json) | Hai màu trên `main@3ee0e95` là **đối chứng luật cũ**, không phải lỗi bản mới. |
| [P0 và Dịch Bệnh](p0-dich-benh-9e9b34b.md) | Khiên/Phản Chấn/Break rồi độc, khói, axit, vắc-xin. |
| [Lỗ Sâu 163138e](lo-sau-163138e.md) · [fixture](lo-sau-163138e-fixtures.json) | Cổng mở dưới quân, vào cổng và trao lượt khi chiếu, 48 ván smoke. |
| [Khiên 66c5816](khien-66c5816.md) · [fixture](khien-66c5816-fixtures.json) | **Lịch sử**, quy định được ăn 1 ô sau vỡ đã bị thay thế. |
| [Khiên 5312b1c](khien-5312b1c.md) · [fixture](khien-5312b1c-fixtures.json) | **Luật hiện hành trong lab:** sau vỡ chỉ đi ô trống theo dấu +; tự phá để chiếu là lựa chọn riêng. |
| [15.000 ván trước sửa](swarm-15000-5312b1c.md) | Đối chứng, ba lỗi phân xử, tình huống chờ luật. |
| [Chạy lại 15.000 trên 6890a14](rerun-15000-6890a14.md) | Sửa lỗi, đối chiếu cùng seed, 150 tiền tố lỗi, mở rộng 140 và timing. |
| [5.000 ván thế đặc biệt + 816 ca thời tiết](the-dac-biet-6890a14.md) | Trạng thái **trước sửa**; dùng làm đối chứng cho bản d9ad50f. |
| [Sửa ba lỗi và đối chứng d9ad50f](evidence/fix-d9ad50f/README.md) | 5.000 ván cùng seed + 26 ca nhập thành/Struggle + 816 ca Dịch Bệnh/Lỗ Sâu; hai điểm thứ tự còn chờ luật. |
| [Force Castle: nước phụ chiếu hết thật](evidence/force-castle-37c53c0/README.md) | Hai cánh, hai màu, Khiên, Trợ Quân và đồng hồ lượt; 208 thế/2.384 ứng viên. |

**Mục tra nhanh:** [số liệu, hành động và kết quả để đối chiếu](evidence/README.md). Chạm trần chạy không đồng nghĩa hòa. Dừng vì luật Lỗ Sâu chưa quy định không phải crash. Không lấy số liệu từ các thế được chọn để gây lỗi làm tỷ lệ gặp trong game thật. Mục tiêu kế tiếp chỉ dùng các luật đã chốt: không tự quyết thứ tự kích hoạt đồng thời của Lỗ Sâu hay ưu tiên của Struggle Round.

### Kiểm bổ sung sau Force Castle
- [Lặp thế, 50 nước và Force Castle × Lỗ Sâu](evidence/draws-phases-37c53c0/README.md) · 5.000 ván chu kỳ, 560 ca Dịch Bệnh, 768 ca cổng; hai lỗi mở, không sửa mã.

### Cập nhật Kỷ Băng Hà
- [Mưa Tuyết: ba ô, chuỗi lạnh và 5.000 ván native](evidence/mua-tuyet-407f809/README.md) · build thử `407f809`, chưa đưa lên web.
- [Hạ Nhiệt: cộng theo trạng thái sẵn có](evidence/ha-nhiet-4725209/README.md) · điều chỉnh sau Mưa Tuyết, build `4725209`.
- [Nguồn thời tiết ngoài: Băng Lạnh và Đóng Băng cộng stack](evidence/lanh-tu-thoi-tiet-00316e9/README.md) · `00316e9`; thay quy định cũ cho Tường Băng.

### Cột Lửa và Đá Lở
- [Hai kỹ năng thứ ba: luật đã chạy, kết quả đối chứng và hồ sơ tái hiện](evidence/cot-lua-da-lo-5b55afa/README.md) · bản nháp riêng, không đổi lịch tự động hoặc web.
- [Cột Lửa: giảm Cháy thường từ lượt phe thứ 11](evidence/cot-lua-luot-11-c73e793/README.md) · sửa riêng mốc hết Bỏng Suy Giảm; đối chứng 5.000 ván trên đúng seed cũ.

### QA sau bàn giao spec 18/12
- [10.000 ván C12/C13, đối chứng Dịch Bệnh/Force Castle, cổng chồng kích hoạt và save cũ](evidence/qa-post-handoff-7033b55/README.md) · runtime `7033b55`; kèm nước tái hiện, phân biệt lỗi luật, lỗi tương thích và các ca đạt.
