# Báo cáo Bàn giao Basic Chess → AI #2 (AnomalyCs / WeirdChess)

Ngày: 2026-12-10
Người phụ trách giai đoạn 1: AI Basic Chess

## 1. Nền tảng Basic Chess đã hoàn thiện

1. **Luật cờ chuẩn hỗ trợ FEN (`shared/src/rules.ts`):**
   - `replay(moves, fen?)`, `getStatus(moves, fen?)`, `targetsFrom(moves, square, fen?)`, `needsPromotion(moves, from, to, fen?)`, `playMove(moves, from, to, promotion?, fen?)`.
   - Tương thích ngược 100% với `startpos` mặc định.
2. **Engine Stockfish 19 đa Elo & FEN (`web/src/bot/engine.ts`):**
   - 8 mức Elo (`elo400` → `elo2200`), dùng `MultiPV` + lọc `maxCpLoss` cho Elo < 1350 và `UCI_LimitStrength` + `UCI_Elo` cho 1500/1800.
   - `engine.bestMove(uciMoves, level, fen?, random?)` và `engine.analyse(uciMoves, depth, multipv?, fen?)` hỗ trợ trực tiếp `position fen <fen>`.
   - `analyse()` luôn reset `UCI_LimitStrength value false` để đảm bảo chấm điểm chuẩn xác.
3. **Hệ thống đánh giá & giải thích (`web/src/analysis/`):**
   - `moveFacts`, `seeLoss`, `classify`, `explain` hoạt động trực tiếp trên `fenBefore` + kết quả `MultiPV = 2`.
4. **Tính năng mới đã hoàn tất:**
   - **Puzzle (`/puzzles`):** 8 chủ đề chiến thuật, chấm nước đi + kiểm tra chiếu hết thay thế qua Stockfish, lưu rating & streak (`co-vua:puzzles`).
   - **Training Course (`/courses`):** 4 chặng (Luật FIDE, Chiến thuật, Khai cuộc, Tàn cuộc), lưu tiến độ (`co-vua:courses`).

## 2. Hợp đồng tích hợp cho AnomalyCs (WeirdChess AI)

AI #2 khi xây dựng **AnomalyCs** từ nền Stockfish 19 nên kế thừa trực tiếp theo 4 bước sau:

1. **Chuyển đổi trạng thái (`WeirdState -> FEN`):**
   - Trích xuất vị trí quân hiện tại của WeirdChess sang chuỗi FEN hợp lệ và gọi `engine.analyse([], depth, 5, fen)` để lấy đánh giá thế trận gốc (`Score`) và top 5 nước ứng viên cơ bản.
2. **Mở rộng & Lọc nước đi hợp lệ (`shared/src/weird/moves.ts`):**
   - Hợp nhất danh sách nước ứng viên của Stockfish với các nước đặc biệt từ ability `range`.
   - Loại bỏ nước đi không hợp lệ do `freeze`, `slow`, hoặc giới hạn tầm trượt từ thời tiết `ice` (tối đa 3 ô) / `blizzard` (2 ô) / `fur` (5 ô).
3. **Hàm tái định giá chiến thuật WeirdChess (`WeirdEvalAdjuster`):**
   - **Chặn (`block`) & Khiên (`shield`):** Giảm mạnh ưu tiên ăn quân địch đang có `block`/`shield` trừ khi dùng quân rẻ để phá hiệu ứng.
   - **Kéo theo (`drag`):** Cộng thêm giá trị quân bị loại ở 4 ô chéo kề bên vào đánh giá đổi quân tĩnh (`seeLoss`).
   - **Dung nham (`lava`):** Phạt nặng (vd. `-800 cp`) nếu để quân giá trị >= 3 đứng trên ô nứt ở lượt cuối đợt dung nham (trừ Vua).
   - **Năng lượng & Thẻ phép (`ENERGY`):** Quy đổi 3 điểm năng lượng = 1 lá (`p: 1, n: 1.5, b: 1.5, r: 6, q: 9`); chọn dùng thẻ (`teleport`, `shield`, `freeze`, `revive`) thay nước đi khi mức cải thiện `Score` vượt ngưỡng nước đi thường tốt nhất.
4. **Tách biệt lưu trữ & An toàn:**
   - Lưu trận đấu với `AnomalyCs` dưới key riêng `co-vua:weird-bot` (không ghi đè `co-vua:van-voi-may`).
   - Tuyệt đối không bật thanh đánh giá trong các trận xếp hạng Weird online.
