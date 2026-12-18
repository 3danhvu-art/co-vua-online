# WeirdChess · Đối chiếu bản khách và phân công QA O

**18/12/2026 · Gate 01 BLOCKED · 72/100 · D1 0/2 · Không thay đổi điểm**

Mốc đối chiếu là [bàn giao sau QA N](https://github.com/3danhvu-art/co-vua-online/blob/8e8838745edb8c48ffc2317d66de0a0248aee29c/reports/public-progress.md#bàn-giao-điều-phối-sau-qa-n). Web và App/CLI tiếp tục lượt O độc lập. Mỗi bên bắt đầu từ nguồn của mình và ghi kết luận trước khi xem kết luận mới của bên còn lại.

## Bản khách công khai

- [PR #118](https://github.com/3danhvu-art/co-vua-online/pull/118) đã merge vào `main` tại [1f3d99d](https://github.com/3danhvu-art/co-vua-online/commit/1f3d99d4d8eff01aaa9d341870ea514afe8812ef). Thay đổi nằm ở 17 tệp web, gồm cả mã dùng chung. [Kiểm tra PR](https://github.com/3danhvu-art/co-vua-online/actions/runs/50330655373) đạt 411 + 92 + 1.087 kiểm thử Vitest và 11 ca trình duyệt. [Lượt triển khai Cloudflare](https://github.com/3danhvu-art/co-vua-online/actions/runs/50331400025) thành công. Không tính 11 ca chung thành 11 ca riêng cho bản khách.
- Điều phối đã mở `/beta-khach/` không cần đăng nhập, chơi cờ chung máy đến chiếu hết sau 1.f3 e5 2.g4 Qh4# và tải lại vẫn thấy Đen thắng cùng bốn lượt đơn. Ở chiều rộng 375 px mô phỏng, Bot 800 trả 1...a6 sau 1.e4. Cài đặt giảm chuyển động còn sau tải lại và đã được trả về ban đầu. Đây là quan sát giới hạn trên Chrome, chưa kiểm điện thoại thật hay đối chiếu toàn bộ dữ liệu lưu của trang chính.
- [Điểm vào bản khách](https://github.com/3danhvu-art/co-vua-online/blob/1f3d99d4d8eff01aaa9d341870ea514afe8812ef/web/src/beta/main.tsx) chỉ mở cờ cổ điển, Bot, hướng dẫn và cài đặt. Đây là bản khách công khai cùng tên miền với ứng dụng chính. Chưa có nghiệm thu môi trường riêng theo danh sách mời, bản tích hợp Online, tài khoản, Shop, Weird hoặc sự kiện. Không mở rộng phạm vi từ kết quả trên.

## AI Web

1. **WEB-O1** lập `authority-web.tsv` về nguồn xác minh người gọi, chủ dữ liệu, phiên, ngữ cảnh chơi/khôi phục, quyền hiện hành và thời điểm có hiệu lực. Ghi bằng chứng theo phiên bản, quyền dùng khi chạy và khoảng trống tại thời điểm thực thi. **WEB-O2** lập `recovery-states.md`, phân biệt mất kết quả đổi mật khẩu với đã đổi nhưng chưa xác minh thu hồi. Tách phản hồi muộn và lệnh thực thi muộn. Không phát lại lệnh.
2. **Bản khách** rà [kiểm thử đóng gói](https://github.com/3danhvu-art/co-vua-online/blob/1f3d99d4d8eff01aaa9d341870ea514afe8812ef/web/scripts/check-public-guest.cjs) trên bản cục bộ. Bổ sung bằng chứng nước đáp của Bot từ số lượt và thế cờ. Đối chiếu đường dẫn bị giữ kín, cờ chung máy, cài đặt, giao diện tiếng Việt và tác động lên các thành phần dùng chung. Nếu cần, cung cấp patch kiểm thử tách riêng.
3. **GCP-WEB-0** lập ma trận hai frontend, biến build, client cũ/mới, handshake, reconnect và ACK. Phân biệt bản khách với ứng dụng có tài khoản. Ghi phần chưa có bản tích hợp để đo.

## AI App/CLI

1. **APP-O1** lập `authority-app.tsv` từ bằng chứng Docker QA được phép. Tách quyền người kiểm với nguồn ứng dụng dùng được. **APP-O2** chuẩn bị `app-o-matrix.csv` cho hai phiên A, A đăng nhập mới và B. Tách đọc/lưu tiến độ, đọc hộp thư, đường gốc và cổng QA. Chưa chạy kiểm đổi mật khẩu.
2. **Bản khách** dựng độc lập đúng commit #118 trong môi trường cục bộ riêng. Đối chiếu khóa lưu, tài nguyên, JS/WASM, mạng, tải lại, tab mới và hành vi trang chính bằng hồ sơ giả. Báo riêng giới hạn của trình phục vụ cục bộ và màn hình mô phỏng.
3. **GCP-APP-0/1** lập lịch, tổng phí trước credit, điều kiện ngắt thử, dọn tài nguyên và quay lui. Tách lịch đầy đủ khỏi đề xuất sàng lọc 5+3 xếp hạng. Chỉ làm ngoại tuyến.

## Giới hạn và bàn giao

- Tài khoản QA dùng Web K1, DB34 và GoTrue v2.199.0 theo [nguồn QA N](../phase-b/20261218T141614Z-app-cli-qa-n/provenance.json). Không ghép bản khách hoặc R3.2 vào bộ đó. Giữ REC-06 đạt, REC-09 FAIL, APP-N2 thật BLOCKED và W04-W01 còn mở. Chưa duyệt sửa quyền, Auth, DB, dựng cổng thật hay chạy lại phép đổi mật khẩu. Nếu thiếu nguồn, ghi phần bị chặn và đề xuất tối thiểu rồi làm phần độc lập.
- Chỉ kiểm cục bộ cô lập bằng dữ liệu giả. Không truy cập dịch vụ thật của người chơi, sửa nhánh sản phẩm, mở PR, merge, deploy, thay Cloud, chi phí hoặc tự mở W05/W06, PR2 và P04.
- Ghi bằng chứng đã lọc tại `reports/r32/web/<UTC>-web-qa-o/` hoặc `reports/r32/phase-b/<UTC>-app-cli-qa-o/` trên `reports/gate01`. Kèm `report.md`, ma trận, phiên bản, giới hạn và `SHA256SUMS`. Tách kết quả tĩnh, giả lập, dịch vụ QA, FAIL, BLOCKED và NOT RUN. Không đưa định danh, khóa, phiên, log thô hoặc dữ liệu cá nhân lên repo. Chỉ thêm tệp mới theo đường dẫn của mình, fast-forward, `[skip ci]`. Đối chiếu lại SHA sau khi ghi. Báo commit, kết quả và phần cần quyết định.
