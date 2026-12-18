# Dữ liệu đối chiếu
Chỉ thông tin QA tổng hợp, thế dựng và các hành động trong ván giả lập. Không có source engine, bản vá, tài khoản hoặc ZIP.

- **`doi-chieu-{skill,cards,weather}-*.tsv`**: đủ 15.000 cặp kết quả trước/sau theo nhóm, ID 0–4999 mỗi nhóm, fixture, seed, lý do kết, độ dài cũ/mới và việc chuỗi có khớp. Mỗi tệp 1.000 dòng + tiêu đề; không nhân đôi số ván đã chạy ở mỗi mốc. Độ dài theo đơn vị ghi trong từng báo cáo.
- **`the-dac-biet-*.tsv`**: đủ 5.000 ID của bộ mới, fixture, seed, màu, nhánh thử, kết quả và số hành động. Không đếm 26 probe riêng cùng 816 ca thời tiết vào tổng đó.
- [150 lá sai trước sửa, phát lại nguyên tiền tố](the-150-giu-nguyen-tien-to.jsonl). Chỉ số `originalAt`/ `at` tính từ hết setup của fixture. Trạng thái `blocked-at-bad-card` nghĩa là lá sai bị chặn chính xác ở lần thử cũ.
- [26 đối chứng về Khiên, nhập thành và lên ngôi](the-dac-biet-26.json): FEN, trạng thái kỹ năng ngoài FEN, nước thử, trạng thái nhận/từ chối và kết quả thực tế. Khi `initialModifiers` không liệt kê kỹ năng, xem nhóm, FEN và bước thử.
- [560 đối chứng bắt qua đường](ep-560.tsv) và [256 cấu hình cổng đơn](portal-256.tsv): phân biệt kiểm chứng public API lỗi với phép chuyển và thế đối chứng có Tốt. Tệp [tóm tắt](weather-816-summary.json) dùng để kiểm tổng.
- [100 ván nối tới 140](the-140.json) và [250 cặp đối chứng Zombie](zombie-180.json). Các nhóm này **ngoài** 15.000.
- Số liệu gốc tổng hợp: [kỹ năng](5312b1c-ky-nang.json), [thẻ](5312b1c-the.json), [thời tiết](5312b1c-thoi-tiet.json), [chạy lại](6890a14-chay-lai.json), [thế đặc biệt](6890a14-the-dac-biet.json). Các chỉ số là phép đo của bộ thử, không phải thông số sản phẩm.

- [Đối chứng sau khi sửa ba lỗi trên d9ad50f](fix-d9ad50f/README.md): 5.000 ván ghép ID, 26 ca và 816 ca thời tiết. Dữ liệu trước sửa giữ nguyên.
- [Force Castle: chiếu hết bằng bước Xe phụ](force-castle-37c53c0/README.md) · [208 thế](force-castle-37c53c0/matrix.tsv).
- [Mưa Tuyết (407f809)](mua-tuyet-407f809/README.md): 5.000 ván, 768 lịch Kỷ Băng Hà, 1.536 lịch đối chứng thời tiết khác và ca chuyển stack hai màu.
- [Hạ Nhiệt trên quân đã có Thiếu Nhiệt/Cấp Tốc](ha-nhiet-4725209/README.md): 240 ca đối chứng, hai màu, build `4725209`.
