# Phát hiện, giới hạn và việc chưa chốt

1. **Cửa sổ 19/20 lượt đơn đúng trong ba ván live.** Ở 10+0 ván 19 lượt giữ kết quả/chơi lại không thưởng; ván 20 lượt ở 10+0 và 5+3 đều có đúng hai dòng +25 tổng cộng mỗi ván, một cho mỗi chính chủ. Elo vẫn 1200. Mở được replay, không kiểm bước tua từng lượt. ACK ghi ván có đối chiếu gateway, không đồng nhất với ACK từng nước hoặc thông báo settlement UI.
2. **Restart giữ dữ liệu và hàng chờ chưa claim.** Ván pending chưa nhận sống qua một lần stop/start ba dịch vụ QA và tự chốt sau đó. Không đo phục hồi khi lease hoạt động, gián đoạn Docker Desktop, crash đột ngột hay deadlock. Không có khoản tự bù hoặc ghi tay.
3. **Shop nâng bản và mất phản hồi.** Hai nâng schema món lẻ giữ đúng ID sau lỗi trước gửi, và không trừ. Hai ca hòm v2 mất trả lời sau ghi có biên nhận thật và đúng số dư sau +321. Đây là hai loại lỗi khác nhau. Dòng chi tiết hoàn/giá trên UI hòm chưa xác minh. Hòm cùng người chơi ranked không chạy vì kệ không có mặt hàng trong lượt đã chốt.
4. **Chưa có khôi phục mật khẩu trong web đã kiểm.** Xác nhận email local và đăng ký trùng đã có bằng chứng; không đại diện cho SMTP, cấu hình email hoặc tính gửi được bên ngoài.
5. **W04-W01 là lỗi lịch sử còn mở.** Lần này không ép khóa hay chủ động dựng lại lỗi; không đo khoảng SQL chồng nhau với worker thật. Mốc 70/100 và Gate 01 BLOCKED giữ nguyên; không cộng điểm hay suy diễn sẵn sàng release từ số ca PASS.
6. **Cỡ mẫu nhỏ, host chia sẻ.** Thời gian quan sát settlement gồm UI/queue/worker/ghi dữ liệu; không phải thời gian Stockfish thuần. CPU/RAM là ảnh chụp tức thời. Không ngoại suy công suất production.

**Hai tab và đổi tài khoản:** chỉ một writer; lượt sửa assertion bằng kiểm nhắm mục tiêu xác minh đúng biên nhận sau A→B→A và reload chỉ đọc. Không đo khả năng chịu hai writers đồng thời.
