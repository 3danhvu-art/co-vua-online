# WeirdChess · AI Web · Focus Shop, SEC-020 và Mailpit

**Gate 01 BLOCKED · 70/100.** Lượt này không tích hợp bản vá, không đổi điểm và không thay kết quả trước.

Đầu vào: [QA 18-12-2026 tại 73573318e7031da912698d596f1208331e3caf1d](https://github.com/3danhvu-art/co-vua-online/blob/73573318e7031da912698d596f1208331e3caf1d/reports/public-progress.md#qa-18-12-2026). Đây là phần AI Web; không chạy các ca biên nhận hay lease của AI App.

| Việc | Kết quả |
| --- | --- |
| **Focus Shop** | Trên cây gốc ghim 15af7511d2db3d0926220da6e632bd6c5240b0d0 tái hiện mất focus khi đóng quote bộ và món. Bản đề xuất trả focus cho nút mở hợp lệ; dùng tiêu đề Shop khi nút không còn dùng được. Tách patch giao diện và patch test. Escape/Not now không tạo giao dịch, không giành focus nếu người dùng đã chuyển sang điều khiển khác. |
| **Kiểm hồi quy** | Chromium với RPC giả lập: bộ chẩn đoán lưu trước **28/28**, bộ gốc giới hạn sáu bước Tab vẫn **26/28** với hai lỗi quan sát Tab cũng có trên gốc; ca bổ sung **10/10**. Shop cuối **55/55**, toàn bộ Web **1.127/1.127**, build đạt trên cây thử 5fa26051bea76e0beaf4a5b9929801f3e0f9a8d7. Giữ các lượt lỗi trước, gồm lỗi assertion biên nhận khi pause thấy ở cả cây gốc và các lượt ứng viên đầu, không gộp hai bộ Chromium thành một kết quả. |
| **SEC-020** | [Ma trận 7 ca](sec020/matrix.tsv), đều **NOT RUN**. Theo quyết định mới, hạn mức Wpoint tính theo **ngày kết thúc ván do máy chủ xác định, theo giờ Việt Nam**: ván kết thúc 23:58 ngày 18 và chốt thưởng 00:03 ngày 19 vẫn dùng ngày 18. Đề xuất không thay Elo theo thứ tự quyết toán, không đảo giao dịch đã chốt. Ngưỡng trễ, ván đến đảo thứ tự chưa trả, hạn mức ngày cũ đã đầy và dữ liệu cũ thiếu giờ tin cậy chưa được quyết định. DB34 hiện chưa áp dụng quy tắc mới. |
| **Khôi phục mật khẩu** | [Kế hoạch Mailpit riêng](auth/mailpit-recovery-plan.md), **10 ca NOT RUN**. Bằng chứng xác nhận email đăng ký đã có không chứng minh đặt lại mật khẩu. Chỉ chạy sau khi có ứng viên và phê duyệt riêng, trong QA nội bộ không gửi thư ngoài. |

[Báo cáo Focus Shop](focus/checkpoint.md) · [Patch tiêu điểm](focus/shop-quote-focus-only.patch) · [Patch test riêng](focus/shop-quote-focus-tests-only.patch) · [Log và mã thoát](focus/verification.txt) · [Quyết định và giới hạn SEC-020](sec020/report.md).

Không thay SQL, không tạo DB35, không truy cập production hoặc thay Render, không sửa nhánh sản phẩm/candidate, mở PR, merge hay deploy. W05, W06, PR2 và P04 vẫn tạm dừng. W04-W01 lịch sử vẫn FAIL, phục hồi 40P01 chưa xác minh. Kiểm gói bằng `sha256sum -c SHA256SUMS`.
