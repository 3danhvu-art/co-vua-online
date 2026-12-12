# Bàn giao cho AI 1: màn Xem lại ván đấu

Ngày: 2026-12-09. Người làm: dev (gameplay). Thiết kế gốc: `docs/superpowers/specs/2026-12-09-xem-lai-van-design.md`.

Phần logic đã xong và có test. Giao diện hiện là **bản tạm**: CSS nằm trong `web/src/analysis/analysis.css`. Cần vẽ lại theo phong cách pixel Antique Gold, lưới 40×40. **Không dùng hình hay icon của chess.com.**

## Các màn và thành phần

| Thành phần | File | Ghi chú |
|---|---|---|
| Màn tóm tắt | `web/src/analysis/ReviewSummary.tsx` (`.review-summary`, `.kind-table`) | Dòng khai cuộc, độ chính xác, bảng 10 loại × 2 bên (ô là nút, bấm thì nhảy tới nước đó), thanh tiến độ `role="progressbar"`, nút **Xem lại**. |
| Màn từng nước | `web/src/analysis/Review.tsx` (`.review`, `.with-bar`, `.actions.replay`) | Thanh đánh giá + bàn cờ, nút ⏮ ◀ ▶ ⏭, thẻ nhận xét, nút **Xem đường đi / Dừng**, danh sách nước, biểu đồ, dòng ghi công. Có phím ← →. |
| Thẻ nhận xét | `web/src/analysis/MoveCard.tsx` (`.verdict`) | `{SAN}{ký hiệu} {tên loại}`, câu chính, câu "Tốt hơn: …". Cũng dùng trong ván với máy và ván chung máy khi bật "Hiện đánh giá". |
| Dấu trên ô | `web/src/game/GameBoard.tsx` (`.move-mark.k-{loại}`) | Góc trên phải của ô đích nước vừa đi. |
| Thanh đánh giá | `web/src/analysis/parts.tsx` `EvalBar` (`.eval-bar`) | Dọc, cạnh trái bàn cờ, có điểm `+1.2` / `M3`. |
| Biểu đồ | `parts.tsx` `Chart` (`.eval-chart`) | Bấm vào để nhảy tới nước. |
| Danh sách nước | `Review.tsx` (`.move-list`, nút có lớp `k-{loại}`, nước đang xem có `.current`) | |
| Công tắc | `.toggle` trong `BotGame.tsx`, `LocalGame.tsx` | "Hiện đánh giá", được nhớ qua lần tải trang. |

## 10 loại nước (lớp `k-{loại}`)

Mỗi lớp đặt biến `--k` là màu tạm. Cần một **icon pixel 16×16 hoặc 20×20** cho mỗi loại, đọc rõ trên nền tối và trên ô bàn cờ sáng lẫn tối.

| Lớp | Tên | Ký hiệu chữ hiện tại | Màu tạm |
|---|---|---|---|
| `k-brilliant` | Thiên tài | `!!` | `#26c9c3` |
| `k-great` | Tuyệt | `!` | `#5b8def` |
| `k-book` | Theo sách | `Sách` | `#b08968` |
| `k-best` | Tốt nhất | `★` | `#7bd36b` |
| `k-excellent` | Xuất sắc | (không) | `#96bc4b` |
| `k-good` | Tốt | (không) | `#b5c99a` |
| `k-inaccuracy` | Thiếu chính xác | `?!` | `#f0c94a` |
| `k-mistake` | Sai lầm | `?` | `#ff9f43` |
| `k-miss` | Bỏ lỡ | `✗` | `#e68a8a` |
| `k-blunder` | Sai lầm nghiêm trọng | `??` | `#ff6b6b` |

## Việc cần sửa ở bản tạm (dev đã thấy khi chạy thử)

- Nút trong danh sách nước kế thừa chữ in hoa, nên `Qh4#` hiện thành `QH4#`, sai ký hiệu cờ vua. Ký hiệu nước đi phải **giữ nguyên chữ hoa/thường**.
- Bảng tóm tắt chưa có tiêu đề cột **Trắng / Đen**.
- Màn tóm tắt chưa có bàn cờ hay biểu đồ. Có thể thêm biểu đồ lợi thế ở đây cho đẹp.

## Hành vi cần giữ khi vẽ lại

- Mũi tên xanh chỉ **nước lẽ ra nên đi**, và chỉ hiện khi nước vừa đi chưa tốt nhất.
- Không có thanh đánh giá nào trong ván online đang đấu.
- Dòng ghi công `Sách khai cuộc: lichess-org/chess-openings (CC0)` phải còn hiện.
