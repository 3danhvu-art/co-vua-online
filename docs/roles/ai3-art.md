# AI 3: Art (quân cờ, bàn cờ, thẻ bài, skin bàn cờ)

> **Lưu trữ (2026-12-13):** Bản phân vai đang áp dụng đã gộp Art + VFX sang [`role3-board-vfx.md`](role3-board-vfx.md).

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

## Skin bàn cờ

Mỗi skin bàn cờ bán trong shop là việc của bạn: ô, khung, 12 quân và ảnh xem trước trong shop. Từ 2026-12-12 (chủ dự án quyết), VFX của skin (`idle move capture check promote mate ambient eval-* result-*`) chuyển sang AI 2 (`ai2-vfx.md`); với mỗi skin mới, ghi bảng màu và ý tưởng trong `docs/design/art/report.md` để AI 2 làm VFX khớp.

Làm theo `docs/design/skin-checklist.md` (bảng ai làm gì) và phần art chi tiết `docs/design/art/skin-checklist.md`.

PNG của skin để trong `web/public/art/skins/<id>/` (thư mục con `fx/` là của AI 2).

Hai phe phải phân biệt được không chỉ bằng màu. Quân phải nhận ra ngay ở ô rộng 40px.

**Thư mục của bạn:** `web/public/art/` (trừ `web/public/art/skins/<id>/fx/`), `docs/design/art/`, `docs/design/style.md`.
