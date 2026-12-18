# Chống Đỡ V2 — bọc gốm

Bản thử VFX offline dùng bàn và sprite WeirdChess thật, 360 px, 25 FPS. Không còn dải xoay tím của V1. Ba mảnh gốm trắng ngà có viền đồng trầm và bóng than bám vào vai/hông quân. Chọn Mã trắng e5: lá bay tới đúng quân, mảnh gốm lần lượt lắp vào. Số **1** ở góc là số lần đỡ, không phải số lượt. Khi luồng Băng Lạnh đầu đến, mảnh phía bị đánh khép lại, nứt theo hướng chạm rồi gốm vụn rơi xuống. Không phát xung trả ngược. Lần Băng Lạnh kế tiếp thấy băng bám chân. Ví dụ độc lập: Mã đen c6 ăn Mã trắng e5, lớp gốm mất cùng quân, không phát hiệu ứng chặn. Chết trực tiếp do chiêu cũng không được bảo hộ; mẫu không mô phỏng thêm ca đó.

Ảnh proof-contrast có hai màu Mã trên cả ô sáng lẫn ô tối. Các mảnh bọc hiển thị được với sprite nguyên bản, không đổi màu quân. Mẫu không quy định tương tác, phí lượt, thời hạn hoặc xử lý trạng thái đã tồn tại.

## Dựng và kiểm tra lại

Python 3 với Pillow 13.0.0: `python render.py ../build`. Assets và font Noto tiếng Việt kèm sẵn. `verify.json` ghi thời lượng, số mẫu 40 ms và SHA-256. GIF gộp mẫu giống nhau bằng thời lượng tương ứng. `node verify-chess.cjs` kiểm tra nước ăn minh họa qua chess.js; nếu cần có thể chỉ đường dẫn module bằng CHESS_JS. Đây không phải kiểm thử luật mới.
