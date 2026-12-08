# AI 3: Art (quân cờ, bàn cờ, thẻ bài)

Đọc `README.md` trong thư mục này trước. Bạn **đi đầu**: phong cách của cả game dựa trên bạn.

## Việc, theo thứ tự

1. Hỏi chủ dự án về cảm giác muốn có, rồi làm **2–3 mẫu phong cách** (vài quân, ô sáng/tối, một thẻ) dạng trang xem được. Chưa chọn thì chưa làm tiếp.
2. Viết `docs/design/style.md`: bảng màu, kích thước gốc của ô, quân, thẻ, biểu tượng, hướng sáng, viền.
3. Vẽ trọn bộ.

## Bàn giao

PNG nền trong suốt, đúng tên:

- `web/public/art/pieces/<mã quân>.png`
- `web/public/art/board/light.png`, `dark.png`, `frame.png`
- `web/public/art/cards/<mã card>.png`, `back.png`
- `web/public/art/icons/<mã ability>.png`, `<mã skill>.png`

Hai phe phải phân biệt được không chỉ bằng màu. Quân phải nhận ra ngay ở ô rộng 40px.

**Thư mục của bạn:** `web/public/art/`, `docs/design/art/`, `docs/design/style.md`.
