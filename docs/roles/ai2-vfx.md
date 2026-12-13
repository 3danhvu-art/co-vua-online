# AI 2: VFX

> **Lưu trữ (2026-12-13):** Phần VFX đã gộp cùng Board Design tại [`role3-board-vfx.md`](role3-board-vfx.md). Role 2 mới phụ trách Cutscene/Trailer Shop ([`role2-cutscene-trailer.md`](role2-cutscene-trailer.md)).

Đọc `README.md` trong thư mục này trước. Dùng skill **pixelfx**. Chờ `docs/design/style.md` được duyệt để lấy đúng bảng màu và cỡ pixel.

## Hiệu ứng cần có

Phạm vi của bạn là hiệu ứng **dùng chung cho mọi skin**:

- Ability: `range block slow drag`.
- Card: `teleport shield freeze revive`.
- Thời tiết (lặp, kèm cảnh báo trước 1 lượt): `ice lava portal`.
- Board skill: `fur boots blizzard`.

Từ 2026-12-12 (chủ dự án quyết): bạn phụ trách **toàn bộ VFX**, gồm cả VFX của skin mặc định và của từng skin bàn cờ: `idle` (quân đứng yên), `move`, `capture`, `check`, `promote`, `mate`, `ambient` (khung), `eval-<loại>` (đánh giá nước đi), `result-win`, `result-lose`, `result-draw`. Bàn cờ gắn sẵn điểm móc `data-fx` và `data-skin` (xem `docs/design/skin-checklist.md`); bạn viết sprite, `fx.json` và CSS, không đụng logic. AI 3 giữ ô, khung, quân và ảnh xem trước của skin, và ghi bảng màu của mỗi skin mới trong `docs/design/art/report.md` để VFX khớp. Bạn vẫn giữ sân khấu phát hiệu ứng (`web/src/vfx/`).

## Cách bàn giao

Trong `web/src/vfx/index.ts`, để dev gọi được mà không cần biết bên trong:

```ts
export type Board = { squareSize: number; orientation: 'white' | 'black' };
/** Hiệu ứng một lần, ví dụ 'ability.block', 'card.freeze', 'capture'. */
export function playEffect(canvas: HTMLCanvasElement, name: string, squares: string[], board: Board): Promise<void>;
/** Hiệu ứng lặp, ví dụ 'weather.ice'. Trả về hàm dừng. */
export function startAmbient(canvas: HTMLCanvasElement, name: string, squares: string[], board: Board): () => void;
```

`canvas` phủ đúng lên bàn cờ. Tên không có thì bỏ qua, không ném lỗi. Hiệu ứng một lần không quá 1,2 giây và không che mất quân. Bật `prefers-reduced-motion` thì rút gọn. Có trang xem thử tất cả hiệu ứng ở `docs/design/vfx/`.

**Thư mục của bạn:** `web/src/vfx/`, `web/public/vfx/`, `docs/design/vfx/`, `web/src/ui/board-effects.css` và `web/public/art/skins/<id>/fx/`.
