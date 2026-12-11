# AI 2: VFX

Đọc `README.md` trong thư mục này trước. Dùng skill **pixelfx**. Chờ `docs/design/style.md` được duyệt để lấy đúng bảng màu và cỡ pixel.

## Hiệu ứng cần có

Phạm vi của bạn là hiệu ứng **dùng chung cho mọi skin**:

- Ability: `range block slow drag`.
- Card: `teleport shield freeze revive`.
- Thời tiết (lặp, kèm cảnh báo trước 1 lượt): `ice lava portal`.
- Board skill: `fur boots blizzard`.

Từ 2026-12-11 (chủ dự án chia lại): hiệu ứng theo từng skin bàn cờ (quân đứng yên `idle`, đi quân, ăn quân, chiếu, phong cấp, hiệu ứng khung, hiệu ứng đánh giá nước đi, thắng/thua/hòa) thuộc **AI 3 (Art)**, xem `ai3-art.md` và `docs/design/skin-checklist.md`. Bạn giữ sân khấu phát hiệu ứng (`web/src/vfx/`) để hiệu ứng của bạn chạy trên mọi skin.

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

**Thư mục của bạn:** `web/src/vfx/`, `web/public/vfx/`, `docs/design/vfx/`.
