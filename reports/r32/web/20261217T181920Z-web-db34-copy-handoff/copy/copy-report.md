# B3 · Đề xuất sửa một câu thông báo Shop

**Chỉ đề xuất câu chữ; không tích hợp.** [Phân công 46460d4](https://github.com/3danhvu-art/co-vua-online/blob/46460d42f9280e3cb5c497abc96f62cf12f7a9d7/reports/r32/coordinator/db34-independent-review.md). Khi chưa xác minh được chế độ mua, Shop không nhận mua mới nhưng vẫn cho phép tra cứu và xác nhận riêng để kết thúc chờ. Câu mới mô tả đúng điều đang bị chặn, không nói Shop chỉ dùng để tra cứu.

## Phạm vi và định danh

- Gốc Web DB34 `9488e6029a32b4801474292bf529146c6e0e7b11`; gốc SQL DB34 và tám patch đã ghim giữ nguyên, không có DB35.
- [Patch đề xuất](db34-mode-unknown-copy.patch) SHA-256 `6ce38e2625b790fd3815f9d2044a30fc5384698536805baeeb95220dbd0c074f`, tree `f020bb3376b4ba57ae4f26dbdf2d5847630b8d26`. [Apply từ bản sao sạch](apply-check.txt) xác nhận mỗi tệp chỉ đổi đúng một giá trị của `shopv2.modeUnknown`, không đổi các byte khác. Không sửa logic, nhãn khác, SQL hay bộ test gốc.
- [Năm bản dịch và fallback](locale-inventory.tsv). `en-GB` kế thừa đúng câu `en-US`; lựa chọn ngôn ngữ không hợp lệ, không lưu hoặc không đọc được dùng mặc định `en-US`. Không bổ sung khóa riêng cho English (UK).

## Kết quả kiểm

[Log đã lọc](copy-verification.txt) và [test bổ sung ngoài patch](db34-copy-supplement.qa.test.tsx). TypeScript, chuẩn bị asset và Vite build của cây sạch đều thoát 0. Tám ca bổ sung đạt trên component thật với RPC giả lập và mạng chỉ loopback: Việt/Anh phân biệt lỗi mạng với thiếu RPC; đọc và đóng hộp không gọi lệnh kết thúc chờ; xác nhận mới gọi đúng mã, không tự mua; đối chiếu năm bản dịch, English (UK) và fallback. Lượt Chromium giả lập độc lập trên đúng cây đạt 10/10, lưu riêng khỏi bằng chứng App dùng DB thật.

**Không merge patch này một mình nếu CI vẫn giữ hai so sánh nguyên văn cũ.** Cùng bộ Shop gốc trên DB34 trước sửa đạt **47/47**, sau patch **45/47**, exit **1**. Hai kiểm tra “B3: malformed response fails closed but an exact paid receipt remains visible” và “B3: network fails closed but an exact paid receipt remains visible” không tìm được câu cũ. Giữ cả hai lỗi trong log. Khi được duyệt tích hợp sau này, cập nhật **kỳ vọng câu chữ** tương ứng, giữ nguyên kiểm tra hành vi. Không dùng 8 ca bổ sung để đổi nhãn kết quả suite gốc.

[Hướng dẫn cập nhật từ tab cũ](update-guide.md) dựa trên mã đã ghim, không phải kiểm tích hợp trên DB hay hồ sơ thật. Web cũ đã tải không tự hiện câu mới. App/CLI tiếp tục dùng đúng DB34 chưa sửa chữ. B3/W04 và Gate 01 không được đóng theo patch này.
