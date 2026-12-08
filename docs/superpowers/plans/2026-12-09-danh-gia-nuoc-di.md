# Thanh đánh giá và chấm nước đi (Cổ điển) — Thiết kế ngắn và kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Mục đích:** cho người chơi biết ai đang lợi thế và nước nào hay, dở, như các web cờ lớn.

**Đã chốt với chủ dự án:** dùng Stockfish; chỉ ở **xem lại ván** và **chơi với máy** (bật/tắt được); không bao giờ trong ván online đang đấu.

**Cách tính (Claude chọn):**
- Độ sâu 12. Đổi điểm thành xác suất thắng: `100 / (1 + e^(-0.00368208 × cp))`.
- Phân loại theo xác suất thắng bị mất của người đi: đi đúng nước máy chọn = Tốt nhất; < 2 Xuất sắc; < 5 Tốt; < 10 Thiếu chính xác `?!`; < 20 Sai lầm `?`; còn lại Sai lầm nghiêm trọng `??`.
- Độ chính xác mỗi nước: `103.1668 × e^(-0.04354 × mất) − 3.1669` (giới hạn 0–100), ván lấy trung bình.

**Review Focus:** thế kết thúc (chiếu hết, hoà) không hỏi máy; đi lại khi đang phân tích không dùng nhầm kết quả; không tải được máy thì báo lỗi; ván 0 nước không lỗi; màn online không có đánh giá.

**File:** `web/src/bot/engine.ts` (thêm `analyse`), `web/src/analysis/*`, gắn vào `history/Replay.tsx` và `bot/BotGame.tsx`. CSS để riêng trong `analysis/analysis.css` vì `styles.css` thuộc AI 1.
