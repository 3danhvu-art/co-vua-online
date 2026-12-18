# WEB-B2 · Phản hồi mua bộ đến sau khi Shop tạm dừng

**Chẩn đoán trên hai cây Web đúng bản, Chromium với RPC giả lập nội bộ; không đổi mã, assertion, timeout gốc hoặc trạng thái Gate 01.** Nguồn: [QA 18/12/2026 B, commit 9c6e43a](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/public-progress.md#qa-18-12-2026-b).

| Kiểm tra | Web gốc `15af7511d2db3d0926220da6e632bd6c5240b0d0` | Web đề xuất `5fa26051bea76e0beaf4a5b9929801f3e0f9a8d7` |
| --- | ---: | ---: |
| Build sạch, TypeScript + Vite | exit 0 | exit 0 |
| Chạy nguyên tệp kiểm Shop, không lọc tên; assertion B3 cũ còn nguyên | 47/47, exit 0 | 55/55, exit 0 |
| Chromium bổ sung, thứ tự có kiểm soát | 3/3, exit 0 | 3/3, exit 0 |
| Truy vấn kiểu assertion cũ: nhìn chữ tạm dừng rồi đọc dialog **ngay bằng truy vấn kế tiếp** | 3/3 dialog đã đóng | 3/3 dialog đã đóng |
| Mẫu DOM sớm nhất nhìn thấy thông báo tạm dừng | 3/3 dialog **còn mở**, nút Mua **đã khóa** | 3/3 dialog **còn mở**, nút Mua **đã khóa** |
| Từ mẫu đầu có thông báo đến mẫu đầu đóng dialog | 1,0–3,3 ms | 1,6–24,5 ms |

Hai phép lấy mẫu khác nhau: Playwright có chuyến gọi tách rời; MutationObserver trong trang nhìn được lần cập nhật DOM đầu. Số đo sáu ca chỉ mô tả môi trường thử, không dùng để kết luận cây nào nhanh/chậm hơn. [FAIL Vitest trước](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/r32/web/20261218T044707Z-web-qa-followup/focus/verification.txt) vẫn giữ nguyên: `baseline-shop-first` 46/47 và `focus-vitest-second` 54/55, cả hai exit 1; lượt kiểm riêng trên gốc cũng FAIL. Log cho thấy thông báo đã có trong khi hộp còn mở nhưng nút bị khóa, và ca dừng **trước khi gọi hàm nhả phản hồi**. Không đổi FAIL thành PASS, không dùng lượt mới để thay [bộ Chromium 28 ca trước](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/r32/web/20261218T044707Z-web-qa-followup/focus/browser-attempts.tsv).

## Thứ tự đã quan sát trong cả sáu ca Chromium

1. Người dùng giả xác nhận một lần; request v2 đúng chủ, báo giá và ID. Fixture ghi một giao dịch mua bộ 2.400 Wpoint khi còn mở và giữ lại phản hồi trả về.
2. Fixture chọn tạm dừng. UI đọc và hiện thông báo, nút Mua đã khóa; dialog tự đóng sau đó. Kiểm được dialog đóng và chưa có biên nhận **trong lúc phản hồi còn bị giữ**. Không đóng bằng tay, tải lại hay gọi tra biên nhận để làm ca đạt.
3. Fixture cộng độc lập 25 Wpoint rồi nhả phản hồi đã ghi. UI hiển thị biên nhận gốc **2.400** rồi số dư hiện tại **57.625**; không lấy số dư trong biên nhận cũ ghi đè. Mỗi ca: một báo giá, đúng một v2 đã xác nhận, một quyền sở hữu, sổ giả lập **−2.400, +25**, không lookup biên nhận, gọi resolver hoặc mua qua đường cũ.

Nguồn hai cây đều render thông báo với mode mới rồi có `useEffect` riêng để đóng quote khi checkout đang bận (`ShopPage.tsx:533–544` gốc, `537–548` đề xuất). Bằng chứng phù hợp với **hai lần cập nhật giao diện** có thể bị assertion tức thời quan sát xen giữa. Không thấy hồi quy nhận biên nhận riêng ở cây đề xuất trong ca này. Không kết luận lỗi kỳ vọng cũ đã được sửa hoặc mọi lịch thực thi đều giống nhau. Nếu sau này được duyệt xem lại test, tách kiểm “khóa ngay khi thấy pause” khỏi “dialog đóng trước khi nhả phản hồi”, rồi vẫn đối chiếu biên nhận/ví và số lần ghi. Lượt này không thay test.

## Phạm vi, chạy lại và chứng cứ

- Nguồn hai cây từ chuỗi [bản vá đã ghim](https://github.com/3danhvu-art/co-vua-online/blob/9c6e43a919991532120fd86feafa2ec016e3d08e/reports/r32/web/20261218T044707Z-web-qa-followup/focus/apply-check.txt). Tạo Git archive sạch riêng cho từng cây. Node 22.24.0, Chromium 158.0.8127.0, Playwright 1.65.2. Mỗi cây dùng namespace loopback riêng, chỉ origin 43961/43962; account, quote, RPC và kinh tế đều giả.
- Build trong `web/` bằng prebuild Copy Stockfish asset, `tsc --noEmit` và `vite build`, cấu hình Supabase/Server vào `http://127.0.0.1:43962` với publishable placeholder giả. Không khởi động engine hoặc xếp hạng. Chạy nguyên `node ../node_modules/vitest/vitest.mjs run src/shop/ShopPage.test.tsx --reporter=verbose --maxWorkers=1` trong namespace.
- Dùng đúng [harness](bundle-pause.qa.cjs) và [isolation wrapper](loopback-only.py). Đặt `QA_CHROMIUM`, `QA_PLAYWRIGHT`, `QA_STATIC`, `QA_WEB_DIST`, `QA_JSON`, `QA_TREE`, rồi chạy `unshare --user --map-root-user --net python3 loopback-only.py node --test bundle-pause.qa.cjs`. Ba ca định trước mỗi cây. Đồng hồ trong DOM và trong fixture có gốc riêng; so thứ tự giữa chúng bằng tín hiệu giữ/nhả, không trừ timestamp giữa hai tiến trình.
- [Ma trận](matrix.tsv), [mã thoát và kết quả test gốc hiện tại](exits-and-vitest.txt), [provenance](provenance.txt), Chromium [gốc](base-browser.tap) / [đề xuất](proposed-browser.tap), trace đã lọc [gốc](base-browser.json) / [đề xuất](proposed-browser.json). Không dùng dữ liệu thật, không có GoTrue/PostgREST/PG thật, không quyết toán/rollout ở đích; APP-B2 độc lập đọc riêng. Không sửa sản phẩm/migration; Gate 01 **BLOCKED**, tiến độ giữ nguyên.
