# WEB-B1 · Trả tiêu điểm và giới hạn phép đo Shop

**Hộp hòm: sau 250 ms, đề xuất về đúng nút mở ở 8/8 ca, gốc 4/8. Gate 01 vẫn BLOCKED.** Theo [QA 18/12 B tại `9c6e43a`](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/public-progress.md#qa-18-12-2026-b). Hai cây `15af7511d2db3d0926220da6e632bd6c5240b0d0` và `5fa26051bea76e0beaf4a5b9929801f3e0f9a8d7` không đổi. [Đầu vào và SHA](provenance.txt).

| Quan sát | Gốc | Đề xuất |
| --- | ---: | ---: |
| Hòm: mẫu sáu thao tác gặp cả Mở và Để sau | 4/8 | 4/8 |
| Hòm: chuỗi 9 Tab + 9 Shift+Tab gặp cả hai nút | 8/8 | 8/8 |
| Hòm: về đúng nút mở lúc đóng và lần đọc đầu sau đóng | 4/8 | 6/8 |
| Hòm: về đúng nút mở sau 250 ms | 4/8 | 8/8 |
| Hộp Lịch sử Wpoint dùng chung `PixelDialog`: về đúng nút mở ngay và sau 250 ms | 4/4 | 4/4 |

[Kế hoạch chốt trước](plan.tsv): 12 cặp, 24 ca, tiếng Việt 390×844 và tiếng Đức 320×640, điều khoản mở/thu gọn khi bắt đầu, Escape hoặc kích hoạt nút đóng bằng bàn phím. [Ma trận](matrix.tsv), [từng bước](keyboard-steps.tsv) và [mốc đóng](close-timeline.tsv) tách sự kiện đóng native, lần đọc đầu và mốc ổn định. Hai ca đề xuất ở `BODY` lúc đóng vẫn về nút mở sau 250 ms. Không ghi nhận nút nền nhận focus trong hộp; `BODY` khi document mất focus không phải nút nền. Không tràn ngang trong các vùng đo; không mua, đọc biên nhận hoặc kết thúc chờ, số dư/sổ/kho giả giữ nguyên.

### Phân loại

- **Giới hạn lấy mẫu:** sáu thao tác không luôn đi qua đủ hai nút. Không xem đó là hai lỗi riêng của đề xuất. [Kết quả qua đêm 25/28](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/r32/web/20261218T015347Z-overnight-web/web-03/attempts.tsv) và [QA A 26/28 trên cả hai cây](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/r32/web/20261218T044707Z-web-qa-followup/focus/browser-attempts.tsv) giữ nguyên, cùng các FAIL cũ. WEB-B1 không sửa hay chạy lại harness gốc.
- **Giới hạn bộ nhận dạng WEB-B1 đầu:** bám đúng node `summary` ban đầu. Cả 16 ca hòm mang cờ FAIL ở mục nhận dạng summary dù gặp đủ hai nút. [Chẩn đoán riêng](semantic-diagnostic-plan.tsv) chạy bốn cặp trên cùng bản build: **8/8** `Shift+Tab` từ Để sau tới summary hiện tại, `Tab` tới Mở; node cũ đã rời DOM 8/8. Không ghi đè kết quả lượt đầu.
- **Hành vi trên cả hai cây, không phải hồi quy mới:** bốn ca chẩn đoán bắt đầu với điều khoản mở (hai ngôn ngữ × hai cây) đều thấy vùng điều khoản biến mất rồi hiện lại thu gọn khi kiểm lại chế độ. Đây là quan sát giữ trạng thái UI trong các ca đo, không sửa ở lượt này.
- **Khác biệt đã kiểm:** gốc có bốn lần vẫn ở `BODY` sau 250 ms; đề xuất về đúng nút ở cả tám ca chính. Không suy rộng tới trình đọc màn hình, thiết bị thật hoặc mọi thời điểm phản hồi.

Hai lượt mới hoàn tất 24/24 và 8/8 quan sát, cùng exit 0; mã thoát là của công cụ đo, không phải tất cả tiêu chí giao diện đều đạt. [Mã thoát, kết quả chưa đạt và tổng hợp](verification.txt).

### Tái lập và giới hạn

Dùng hai bản build trên, Node 22.24.0, Chromium 158 và Playwright 1.65.2; cấu hình Vite Supabase/server vào mock cổng 43962 với khóa giả, web cổng 43961. Chạy riêng mỗi harness qua `unshare --user --map-root-user --net python3 loopback-only.py node web-b1-focus.qa.cjs` hoặc `web-b1-semantic.qa.cjs`. Truyền `QA_BASE_DIST`, `QA_CANDIDATE_DIST`, `QA_PLAYWRIGHT`, `QA_STATIC`, `QA_CHROMIUM` và `QA_OUTPUT`. Không dùng dữ liệu thật, DB, Auth thực hay dịch vụ ngoài loopback. Không sửa mã sản phẩm, bộ test gốc, quyết định phát hành hoặc nhánh nào.
