# WeirdChess · QA O · Bằng chứng nước đáp của Bot khách sau #118

**Chromium cục bộ: 2/2 bản gốc, 2/2 bản tăng cường; mô phỏng: 6/6.** Chỉ bổ sung phép kiểm, không sửa phiên bản phát hành. [Patch](guest-bot-proof.patch) · [Ma trận](guest-bot-evidence.tsv) · [Dữ liệu kết quả đã lọc](guest-bot-results.json) · [SHA-256](SHA256SUMS).

Phạm vi theo [phân công QA O](https://github.com/3danhvu-art/co-vua-online/blob/44c5bfd4eee678dc72c8ff68023de2a7cd399f11/reports/r32/coordinator/qa-o-guest-118-handoff.md). Đọc nhánh báo cáo tại 44c5bfd4 khi bắt đầu, và [đối chiếu N](https://github.com/3danhvu-art/co-vua-online/blob/8e8838745edb8c48ffc2317d66de0a0248aee29c/reports/public-progress.md#đối-chiếu-qa-n). Bản khách ghim [1f3d99d4d8eff01aaa9d341870ea514afe8812ef](https://github.com/3danhvu-art/co-vua-online/commit/1f3d99d4d8eff01aaa9d341870ea514afe8812ef), Git tree **0f620627e0453c221d69d72d4f3fb9106509ca99**. Patch chỉ sửa/thêm ba tệp kiểm thử ở web/scripts; tree tạm **2dfb6bdafe872bf34542a5d97a2415f092153560**. Git apply --check đạt trên bản #118 sạch.

## Trước và sau

- **Gốc:** [phép kiểm #118](https://github.com/3danhvu-art/co-vua-online/blob/1f3d99d4d8eff01aaa9d341870ea514afe8812ef/web/scripts/check-public-guest.cjs#L90-L100) đạt tại **1366 px và 375 px** (exit 0). Sau 1.e4 chỉ đợi nhãn đến lượt người chơi và ô e4 có quân. Hai dấu hiệu này không chứng minh đã có nước Đen. Không suy ra bản gốc thất bại lúc chạy; đây là thiếu điều kiện kiểm.
- **Tăng cường:** vẫn mở đúng lối khách tiếng Anh, vào Bot, chọn Trắng và đi e2–e4 qua thao tác cũ. Kiểm **hai lượt đơn chính xác** từ lịch sử ván khách đã lưu; mở tab Move list, so cả hai SAN và chỉ dấu nước mới nhất với lịch sử. Dùng chess.js phát lại từ thế chuẩn, yêu cầu một nước Đen hợp lệ, so các quân qua nhãn của **64 ô đang hiển thị**, kiểm ván chưa kết thúc và lượt về Trắng. 1366 px quan sát **1...b6**; 375 px quan sát **1...c5**. Hai nước quan sát được không phải đầu vào/kỳ vọng cố định. Cả hai khung đạt (exit 0); các điều kiện hiện có trên script cũng đạt.
- **Đối chứng mô phỏng:** 2 nước hợp lệ khác nhau được chấp nhận; 4 tình huống không đủ bằng chứng bị từ chối. Một tình huống có chữ Your turn và quân Trắng ở e4, nhưng chưa có lượt Đen: nó thỏa điều kiện cũ và bị điều kiện mới từ chối. Các tình huống còn lại là lịch sử hợp lệ nhưng bàn cờ cũ, SAN Đen bất hợp lệ, và thiếu lượt Đen trong danh sách hiển thị. 6/6 đạt, không bỏ qua, exit 0.
- **Giữ lỗi thiết lập:** lượt launcher đầu tìm sai điểm vào package Chromium (exit 1), chưa mở trang, nên không có kết quả Bot ở lượt đó. Sửa launcher cục bộ để nạp binary đã có; không thay ứng dụng, timeout, mã Bot hay gói phụ thuộc.

## Tái lập và giới hạn

Node 22.24.0, Playwright 1.65.2, Chromium 158.0.8127.0, chess.js 1.4.0, Stockfish package 19.0.1, Vite 8.4.2. Dùng phụ thuộc theo lockfile #118; giữ môi trường mạng chỉ loopback, không có route ra ngoài. Build npm run build -w web một lần từ #118 (exit 0), xác minh **1.235 tệp build đồng byte** giữa hai lượt. Không đặt GUEST_VERIFY_ORIGIN; script tự dùng HTTP 127.0.0.1. PLAYWRIGHT_CHROMIUM_EXECUTABLE trỏ Chromium cục bộ và PLAYWRIGHT_SINGLE_PROCESS=1 theo môi trường thử này.

    # Trong bản sao cục bộ #118 với phụ thuộc/Chromium đã chuẩn bị:
    npm run build -w web
    node web/scripts/check-public-guest.cjs
    git apply --check /duong-dan/guest-bot-proof.patch
    git apply /duong-dan/guest-bot-proof.patch
    node --test web/scripts/guest-bot-proof.test.cjs
    node web/scripts/check-public-guest.cjs

Dùng cùng một dist, không rebuild sản phẩm khi chỉ đổi script. Dữ liệu FEN/SAN trong JSON là ván cờ giả lập bằng thao tác người dùng bình thường. Kiểm thấy tải JS/WASM và nhận được nước đi của Bot, nhưng không khẳng định nguồn chọn nước cụ thể (kết quả tính toán hay đường dự phòng hợp lệ). 375 px là mô phỏng, không phải điện thoại thật. Không kiểm riêng 320 px, tiếng Việt, ma trận UI toàn phần, Auth/Online, GCP hay dịch vụ phát hành ở gói này. Không truy cập production, không ghép K1/DB34/R3.2, không mở PR hay push. REC-06/REC-09, D1 và Gate 01 không thay đổi.
