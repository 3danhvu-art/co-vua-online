# Gate 01 · DB30: rollback giao dịch và nhận lại cùng ván

**Gate 01 BLOCKED.** Bằng chứng Web trên DB dùng một lần, không phải kết quả kiểm độc lập AI App. W04-W01 vẫn FAIL; khôi phục từ deadlock `40P01` lịch sử vẫn NOT RUN.

## Đầu vào

- Đọc [README](https://github.com/3danhvu-art/co-vua-online/blob/b73a2dccb136ed398f52a5c290b5c1c13ed77b9e/reports/README.md) và [quyết định điều phối](https://github.com/3danhvu-art/co-vua-online/blob/b73a2dccb136ed398f52a5c290b5c1c13ed77b9e/reports/r32/coordinator/wallet-db30-review.md) tại đầu nhánh lúc nhận việc: `b73a2dccb136ed398f52a5c290b5c1c13ed77b9e`.
- Cây kiểm `supabase/` DB29 `8d52f57c4cbf12544d05133ce9c9e765b29b46d9`; sau patch fixture `a3071df28f64d4872b6010f31ce6ca1bd755ef8f`; DB30 `48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca`. [Lệnh dựng lại](reproduce-inputs.sh) kiểm cả ba cây, 24 checksum bàn giao cũ và các manifest 29/30 SQL.
- Hai patch [đã chốt tại e5b2e69](https://github.com/3danhvu-art/co-vua-online/tree/e5b2e69e70f711cce5d00ea3f8ba964720e84547/reports/r32/web/20261217T140800Z-web-wallet-upgrade) giữ nguyên. 29 migration gốc, candidate R3.2, nhánh sản phẩm và hồ sơ lịch sử không bị sửa.

## Mã thoát Shop

Dòng cũ `full_db30_shop=15` là số PASS lấy từ dòng TAP `# pass`, theo người thu log và lệnh thu đếm cũ, không phải mã thoát. Không còn mã thoát cũ trong bằng chứng công khai; không suy mã thoát từ TAP và không sửa báo cáo cũ.

Chạy lại trên Node 22.24.0 / PGlite 0.6.3, dùng đúng test và bộ chạy đã ghim. Guard đòi đủ 30 SQL đúng thứ tự và hàm chốt đang có hiệu lực. **15 PASS, 0 FAIL, 0 SKIP**; tiến trình test con **0**, trình chạy ngoài **0**, bước phân tích TAP **0**, không có tín hiệu kết thúc. Kết quả này thuộc PGlite, không phải kết quả worker hay browser.

[Biên nhận tiến trình](shop/shop-child-receipt.txt) · [Mã thoát các bước](shop/process-exit.txt) · [TAP](shop/shop-run.tap) · [Cách chạy lại](shop/notes.md).

## Rollback và nhận lại ván trên PostgreSQL 17.12

**1/1 PASS, mã thoát 0.** Một ván hòa hợp lệ 20 lượt đơn, đồng hồ 5+3, dữ liệu tổng hợp. Ghi ván và commit một giao dịch Shop mua bộ 32.000 Wpoint từ ví 60.000; cả sáu vật phẩm và quyền sở hữu skin được cấp. Sau đó commit lần nhận xử lý A. Các phiên SQL độc lập tách ghi/đọc và thử hoàn tất; quyền `service_role` được dùng cho các hàm xử lý.

| Điểm đối chiếu | Ván / Elo trắng–đen | Ví trắng–đen / thưởng |
| --- | --- | --- |
| Claim A đã commit | Chờ, 1500 / 1200 | 28.000 / 0, chưa có thưởng |
| Trong giao dịch QA sau lời gọi hoàn tất hợp lệ | Đã chốt trong phiên, 1489 / 1211 | 28.032 / 25, đúng hai dòng thưởng; phiên độc lập vẫn thấy trạng thái chờ |
| Sau `ROLLBACK` | Phiên độc lập vẫn thấy chờ; Elo 1500 / 1200; claim A và hạn giữ nguyên | 28.000 / 0; không còn dòng thưởng hoặc cập nhật dở dang; giao dịch Shop đã commit và vật phẩm giữ nguyên |
| Claim B sau khi A hết hạn tự nhiên | Cùng UUID, quyền mới, lần nhận thứ hai; gọi với A trả `false` và không đổi dữ liệu | Chưa có thưởng trước khi B commit |
| Sau B commit và đọc lại | Một ván, cùng 20 SAN và 5+3, Elo 1489 / 1211 | 28.032 / 25; đúng +32/+25 một lần; một dòng trừ Shop, sáu món và một skin; số dư khớp sổ |

Từ quan sát đầu, đồng hồ PostgreSQL còn 74.996 ms đến hạn A; lần kiểm tiếp theo đã qua hạn 203 ms (chênh 75.199 ms). Đồng hồ tiến trình đo 75.211 ms từ quan sát claim A đến claim B đã commit. Gửi lại cùng UUID trả đúng biên nhận; dùng lại quyền B sau khi đã chốt không ghi thêm. Đọc lại sau 10.024 ms không đổi.

Bản chạy nháp gặp `42501` khi **phần đo QA** đọc bảng ví dưới vai trò chỉ thực thi chốt. Phần đo được sửa để đọc bằng vai trò fixture sau khi gọi hàm; không thêm quyền sản phẩm, không đổi điều kiện kiểm và không đổi hai patch.

[Chi tiết và lệnh tái lập](rollback/report.md) · [Timeline](rollback/db30-rollback-timeline.json) · [TAP native](rollback/db30-rollback-native.tap) · [Ma trận kết quả](matrix.tsv) · [Checksum](SHA256SUMS).

## Phạm vi, việc còn lại và #112

Đây là rollback chủ động của một giao dịch QA hợp lệ, không phải rollback migration, tắt máy, lỗi gateway hay phục hồi sau deadlock. Không sửa lease, không chèn failpoint, không tạo cạnh chờ khóa. Không dùng PostgreSQL production, không đụng Render, không merge/deploy. DB native kiểm cùng các hàm SQL mà worker gọi, nhưng không chứng minh việc tự xử lý của worker/Stockfish, PostgREST, GoTrue hoặc đường chạy ứng dụng.

[Rà mã Shop #112](shop-ui-112.md) cho thấy thay bố cục nhưng không có thay đổi liên quan tới biên nhận đối soát hòm hoặc báo giá được chốt. H01–06/Q01–04 trên #112 đều NOT RUN, không thay kết quả UI lịch sử. Không chạy lại riêng đối chứng khác ví, không chuyển W05, PR2 hay P04. Kết quả tích hợp độc lập, drain/rollback trên hạ tầng đích và lịch sử migration release vẫn cần được đối chiếu riêng. Điều phối là bên quyết định Gate.
