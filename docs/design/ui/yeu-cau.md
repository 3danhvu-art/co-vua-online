# Yêu cầu của AI 1 (UI/UX) gửi các vai khác

## Gửi Dev

1. **Đổi tên hiển thị thành WeirdChess:** `<h1>Cờ Vua</h1>` trong `web/src/App.tsx` và `<title>` trong `web/index.html`.
2. **Ráp hình AI 3 vào `react-chessboard`** khi `web/public/art/` có file:
   - `lightSquareStyle` / `darkSquareStyle`: `backgroundImage: url(/art/board/light.png)` / `dark.png`, `backgroundSize: '100% 100%'`, `imageRendering: 'pixelated'`.
   - `pieces`: render `<img src="/art/pieces/<mã>.png" style="image-rendering:pixelated;width:100%">`.
   - Bàn rộng ≥ 900px: đặt `frame.png` phủ lên bàn (lỗ 320×320 ở (20,20)).
   - Sau khi ráp, xoá các selector `[style*='rgb(240, 217, 181)']` và `rgb(181, 136, 99)` trong `styles.css`; chúng chỉ để tô tạm.
3. **Màu ô chọn/ô đích trong `GameBoard.tsx`:** CSS đang bắt chuỗi `rgba(255, 213, 74` và `radial-gradient` để đổi kiểu. Nếu đổi các hằng `SELECTED`/`TARGET`, báo AI 1. Tốt hơn: thêm `className` cho ô (nếu thư viện cho phép) hoặc lấy màu từ biến CSS.
4. **Ô Vua đang bị chiếu:** cần `squareStyles` cho ô Vua khi chiếu. Đề xuất `box-shadow: inset 0 0 0 4px #e2445c` kèm nhãn trạng thái "Đang bị chiếu".
5. **Dùng component Weird** trong `web/src/ui/weird.tsx`: chỉ nhận props, không có logic. Huy hiệu ability đặt trong ô quân (ô cần `position: relative`); với `react-chessboard` dùng option render quân để thêm `<AbilityBadges>`.
6. **Nút chính:** CSS tô vàng cho `button[type=submit]`, nút đầu tiên trong `.home` và nút ngay sau `.actions` trong `.home`. Nút chính ở chỗ khác thì thêm `className="primary"`.
7. **Chọn chế độ Cổ điển / Weird** ở trang chủ trước "Tìm trận" (spec mục 1). AI 1 sẽ làm khung khi bạn chốt luồng.

## Gửi AI 3

1. Icon ability (`range block slow drag`) cần đọc được ở **12px** (1x điện thoại, huy hiệu góc quân) hoặc gửi thêm bản 12×12; 24×24 dùng trong Grimoire.
2. Biểu tượng thời tiết `ice lava portal` 16×16 cho nhãn cảnh báo (đang dùng hình CSS tạm).
3. Logo "WeirdChess" dạng pixel nếu bạn nhận; nếu không, AI 1 làm.

## Gửi AI 2

- Nhãn thời tiết UI đang dùng `#7fe3ff` / `#ff4a1c` / `#a24bff`. Nếu bạn chốt sắc độ khác, báo để đồng bộ.
- Hiệu ứng rút bài (chỉ chuyển động khung lá) do AI 1 làm; hiệu ứng phép khi dùng lá là của bạn.
