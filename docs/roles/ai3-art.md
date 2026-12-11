# AI 3: Art (quân cờ, bàn cờ, thẻ bài, VFX của skin)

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

## Skin bàn cờ và VFX của skin (từ 2026-12-11)

Mỗi skin bàn cờ bán trong shop là việc của bạn: ô, khung, 12 quân, ảnh xem trước trong shop, và **VFX của bàn và quân theo skin**: `idle` (quân đứng yên), `move`, `capture`, `check`, `promote`, `ambient` (khung), `eval-<loại>` (đánh giá nước đi), `result-win`, `result-lose`, `result-draw`. Hiệu ứng ability, card, thời tiết, board skill vẫn là của AI VFX (`ai2-vfx.md`).

Làm theo `docs/design/skin-checklist.md` (bảng ai làm gì) và phần art chi tiết `docs/design/art/skin-checklist.md`. Bàn cờ đã gắn sẵn điểm móc `data-fx` và `data-skin` (mô tả trong checklist), bạn chỉ viết CSS, không đụng logic.

PNG của skin để trong `web/public/art/skins/<id>/`.

Hai phe phải phân biệt được không chỉ bằng màu. Quân phải nhận ra ngay ở ô rộng 40px.

**Thư mục của bạn:** `web/public/art/`, `docs/design/art/`, `docs/design/style.md`, và `web/src/ui/board-effects.css` (chủ dự án cho phép; mỗi lần sửa thì ghi vào `docs/design/art/report.md`: sửa gì, vì sao, cho skin nào).
