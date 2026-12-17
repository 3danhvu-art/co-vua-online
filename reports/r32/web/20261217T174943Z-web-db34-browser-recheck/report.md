# Gate 01 · Kiểm lại Chromium DB34 và đối chiếu hợp đồng giả lập

**Gate 01 BLOCKED.** Chỉ thay bộ kiểm thử lượt mới; giữ nguyên mã Web/SQL, tám patch đã ghim và hai lượt Chromium trước. Không thay R3.2, nhánh sản phẩm hoặc môi trường đích. Không chuyển W05/PR2/P04.

[Đầu vào và hai lượt FAIL đã giữ](inputs.md) · [Dựng gốc kiểm](reproduce-pinned-web.sh) · [Ma trận](matrix.tsv) · [SHA-256](SHA256SUMS)

## Đối chiếu phát hiện

1. Thiếu RPC khả năng mua phải hiện “cần cập nhật”, khác dữ liệu chế độ không xác minh được. Hộp thoại en-US dùng nút **Not now**. Kiểm đúng nhãn và đúng hộp thoại; không nới kiểm số lệnh, ví, sổ, kho và biên nhận.
2. Bộ giả lập xét kết quả đã ghi hoặc đã hủy theo chủ, mã và hàng trước khi xét trạng thái tạm dừng, phiên báo giá hay hết hạn. Kết quả `cancelled` có đúng `requestId`. Đây là sửa hợp đồng dữ liệu kiểm, không phải bản sửa sản phẩm.

## Kết quả

**Chromium 158: 12/12 ca, mã thoát 0** (TAP 13/13 tính cả mục cha). Xin hai báo giá nhưng chỉ xác nhận một lần; tạm dừng làm báo giá đang mở mất hiệu lực; mở lại cần xác nhận báo giá mới; báo giá thuộc phiên cũ dù còn hạn không ghi tiền. Ca đã ghi trước pause rồi mất phản hồi khôi phục đúng một biên nhận 32.000 và năm món; ví hiện tại 28.025 vẫn giữ khoản +25 mới, không mua lại. Toàn lượt: 7 báo giá, 4 lần gọi v2 (3 giao dịch trên các fixture riêng và 1 từ chối phiên cũ), 9 lần đọc biên nhận, 3 lần kết thúc chờ do người dùng xác nhận, 0 lần ghi qua đường cũ. Lượt đầu của đợt này đạt 11/12 rồi timeout ở bộ tìm nút mua: sau khi còn 28.025, nút bộ 32.000 thực tế là “Not enough Wpoint”. Giữ kết quả lượt đó; lượt cuối kiểm nhãn mới đồng thời xác nhận nút hòm còn đủ tiền vẫn bị khóa. Không tăng giới hạn ca. [Log, số lần gọi và ảnh đã lọc](browser/).

**Đối chứng riêng: 10/10**, gồm một kiểm tra SHA/thân SQL đã ghim và chín ca trên cùng helper Node sử dụng trong Chromium. Đối chiếu biên nhận/dấu hủy qua pause và mở lại, mã và chủ khớp, khác chủ hoặc khác mặt hàng không trả kết quả nhầm. Không gọi DB hay API thật. [Kiểm hợp đồng](contract/rpc-fidelity-report.md).

**Phát hiện nội dung Việt/Anh:** Khi không xác minh được chế độ mua, thông báo “Shop hiện chỉ dùng để tra cứu” / “Shop is read-only for now” nói quá rộng. Hai CTA mua mới bị chặn nhưng chính chủ vẫn có thể yêu cầu **kết thúc chờ**; thao tác xác nhận có thể ghi dấu hủy, dù không trừ tiền hoặc cấp món. Kiểm tra biên nhận, tải lại và đóng hộp vẫn chỉ đọc. Đề xuất đổi thành “Chưa xác minh được chế độ mua. Tạm thời không thể mua mới.” / “Purchase mode could not be verified. New purchases are unavailable for now.” Không đổi mã sản phẩm trong lượt này. [Đối chiếu hai ngôn ngữ](copy/copy-review.md).

## Giới hạn

Chromium và ứng dụng là thật, tài khoản/RPC/ví và ledger là giả lập loopback. Không thay cho phần AI App chạy qua GoTrue/PostgREST/DB34 thật, không kết luận cắt chuyển DB33 hoặc tải thực, không tự đóng B3 hoặc W04. Chờ phân công tiếp theo.
