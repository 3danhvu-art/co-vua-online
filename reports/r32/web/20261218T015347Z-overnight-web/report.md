# WeirdChess · Báo cáo AI Web WEB-01–07

**Gate 01 BLOCKED · Tiến độ mở công khai giữ 70/100.** Không cộng điểm. W04-W01 lịch sử vẫn FAIL.

Đầu vào: [reports/gate01 tại 841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a](https://github.com/3danhvu-art/co-vua-online/commit/841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a), cây 39d5bc057d10109a366a1f00630a93e6c843754b. Đã đọc README, tiến độ và [quyết định DB34](https://github.com/3danhvu-art/co-vua-online/blob/841ab9e3ca04c3e2145c6e5c822c8c4a6e6da22a/reports/r32/coordinator/db34-handoff-review.md), cùng [Web 285796b](https://github.com/3danhvu-art/co-vua-online/commit/285796b05c05e7415f686cb8cacd8a1bc0f195df) và [App 427d357](https://github.com/3danhvu-art/co-vua-online/commit/427d35705cc304ab8f7c3d802306b4bbde878c7f). Web trước đo chồng khoảng lệnh SQL với kết quả chấm giả; bốn ca App dùng worker/Stockfish thật nhưng **0 ms chồng RPC ghi**. Không gộp thành một ca worker chạy chồng.

[Ma trận tổng](matrix.tsv) · [Ưu tiên P0/P1/P2](findings.md) · [SHA-256](SHA256SUMS)

| Nhóm | Kết quả |
| --- | --- |
| [WEB-01 · Database consistency](web-01/checkpoint.md) | **34/34 migration và 8/8 patch** khớp. Native PostgreSQL 17.12: dựng sạch và nâng fixture DB27, DB29, DB30, DB33 lên DB34. Đối soát Elo, ví, sổ, kho, biên nhận, hủy và replay. Lượt đầu **5/6**; giữ lỗi chuẩn bị và lần kiểm DB27 còn thiếu kỳ vọng backfill. Lượt DB27 đích danh cuối **1/1**. Kiểm quyền 16 RPC và 11 bảng; đây không phải quyền mặc định hay sổ migration môi trường đích. |
| [WEB-02 · Database recovery](web-02/checkpoint.md) | Năm ca được xác minh: rollback với phiên đọc riêng và retry cùng UUID, mã đã hủy, báo giá đổi, thiếu tiền, hòm trùng hoàn **1.750**. Lượt đầu **2/5** do lỗi harness, lượt đích danh còn lại **3/3**; giữ cả hai TAP. Ca tuần tự, dùng payload review giả; không đo overlap hoặc phục hồi 40P01. |
| [WEB-03 · Shop UI](web-03/checkpoint.md) | **26/28** trên Chromium với RPC giả lập. Lượt đầu **25/28**, lượt chẩn đoán **2/4**, ghi đủ các lần thử. Sáu locale/fallback và vùng giao diện được đo không tràn ngang ở desktop, tablet, mobile và ca 320 px. Escape đóng mà không mua, nhưng desktop không trả focus về nút mở cả hai lượt; tablet đạt lượt đầu rồi lỗi lúc chẩn đoán. |
| [WEB-04 · Integration readiness](web-04/checkpoint.md) | Tĩnh: **78/78 mục tệp** PR #108–113 khớp; 62 đường dẫn giao nhau, 24 có nội dung khác hoặc thêm khác. Main còn hai cặp mã migration trùng; hai blob đã đổi số ở R3/DB34. WEB_ORIGINS, handshake, ACK, drain, Shop, Review/replay và #113 có cổng kiểm riêng; **chưa dựng bản tích hợp**. |
| [WEB-05 · Tài khoản và phân quyền](web-05/checkpoint.md) | **11/11 mock** trên main. Có đăng ký, nhắc xác nhận, đăng nhập/đăng xuất; chưa thấy reset mật khẩu hoặc gửi lại xác nhận trong ứng dụng. Hai quan sát P2 ở mức mã: thông báo đăng ký phân biệt tình trạng tài khoản và không thấy kiểm tra lại hết hạn/thu hồi trên socket đang mở. GoTrue, thư thật, recovery và revocation **NOT RUN**. |
| [WEB-06 · SEC-020](web-06/checkpoint.md) | Tĩnh: finished_at là mốc giao dịch ghi DB, không phải giờ kết thúc ván; hạn mức Wpoint theo giao dịch thưởng và lịch Việt Nam. Đề xuất tách giờ kết thúc trên server, ghi bền và quyết toán. Giữ Elo và ngày thưởng hiện tại trong bước đầu, không sửa dữ liệu đã chốt. Owner chưa quyết định cửa sổ, thứ tự và ngày quota. |

## Phạm vi bàn giao

Cây SQL thử 80a38eae8251ca3435fd6af0d0e383e0adc9836c; cây Web thử 15af7511d2db3d0926220da6e632bd6c5240b0d0; main rà tĩnh 6079986e564e3c475c0de917c79f7b83322b1673. Checkpoint từng nhóm ghi loại bằng chứng, các lần FAIL và cách tái lập. Ảnh đã cắt và kiểm tra.

Không kiểm sổ nâng cấp đích, E2E trên bản tích hợp, GoTrue thật trong lượt này, worker thật chạy chồng lúc mua hay phục hồi 40P01. Giữ FAIL lịch sử W04-W01 và FAIL mua Horrorfic trên R3.2. Không sửa nhánh sản phẩm, SQL hoặc test gốc; không tạo DB35, mở PR, merge, deploy, truy cập production, đổi Render, phát sinh chi phí hoặc chuyển W05/W06/PR2/P04.
