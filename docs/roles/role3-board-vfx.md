# Role 3: Board Design + VFX

> Gộp phạm vi của `ai3-art.md` (Art bàn cờ/quân/skin) và `ai2-vfx.md` (toàn bộ VFX trong trận) từ 2026-12-13. Đọc [`README.md`](README.md), [`docs/design/style.md`](../design/style.md) và [`docs/design/skin-checklist.md`](../design/skin-checklist.md) trước khi bắt đầu.

## Bộ Skill sử dụng

- **Trọng tâm (bắt buộc):**
  - `pixelfx` — dựng toàn bộ hiệu ứng pixel art, sprite animation và sprite sheet cho bàn cờ mặc định, từng skin và chế độ Weird.
  - Script vẽ pixel art sẵn có trong [`web/scripts/skin-decor/`](../../web/scripts/skin-decor/README.md) — tạo họa tiết nền, khung, trang trí bàn cờ đồng nhất theo từng skin.
- **Hỗ trợ & quy trình:**
  - `generative_ui` — dựng trang xem thử mẫu bàn cờ, quân cờ và VFX (tương tự `docs/design/vfx/index.html`) để chủ dự án duyệt.
  - **Spec Kit** (`speckit-specify`, `speckit-checklist`, `speckit-implement`, `speckit-converge`) — bám sát checklist đủ tài nguyên cho từng skin mới.
  - `github`, `env-setup` (nhánh `design/role3-*`, kiểm tra `npm test` & `npm run build`).

## Phần 1 — Board Design & Art

1. **Quân cờ, bàn cờ, thẻ bài, biểu tượng mặc định:**
   - `web/public/art/pieces/<mã quân>.png` (`wp wn wb wr wq wk bp bn bb br bq bk`)
   - `web/public/art/board/light.png`, `dark.png`, `frame.png`
   - `web/public/art/cards/<mã card>.png`, `back.png`
   - `web/public/art/icons/<mã ability>.png`, `<mã skill>.png`
2. **Skin bàn cờ (`web/public/art/skins/<id>/`):**
   - Bộ 12 quân **40×40px** nền trong suốt, `frame.png`, ô sáng/tối hoặc ảnh cả bàn, ảnh xem trước shop **180×180px** (`preview.png`), và `skin.json` (chứa token bàn cờ để Role 1 / Dev nối vào `theme.css`).
   - Ghi rõ bảng màu và ý tưởng chủ đạo của mỗi skin mới trong `docs/design/art/report.md` để **Role 2** (Trailer) và **Role 1** (UI token) bám theo.
   - Hai phe phải phân biệt rõ không chỉ bằng màu; quân phải nhận ra ngay ở ô rộng 40px.

## Phần 2 — Toàn bộ VFX trong trận

1. **VFX dùng chung cho mọi skin (chế độ Weird):**
   - 11 Ability: `shield`, `break`, `jump`, `boom`, `confident`, `zombie`, `castle`, `struggle`, `quick`, `fear`, `bash`.
   - 3 Thời tiết & 6 kỹ năng môi trường (lặp, kèm cảnh báo trước đợt): `ice` (`wall`, `chill`), `lava` (`carpet`, `rock`), `disaster` (`quake`, `collapse`).
   - Giữ sân khấu phát hiệu ứng ở `web/src/vfx/index.ts` đúng hợp đồng API (`playEffect`, `startAmbient`) để Dev gọi không cần biết bên trong.
2. **VFX theo từng skin (bám điểm móc `data-fx` và `data-skin`):**
   - Các loại: `idle` (quân đứng yên), `move`, `capture`, `check`, `promote`, `mate`, `ambient` (khung/bàn), `eval-<loại>` (đánh giá nước đi), `result-win`, `result-lose`, `result-draw`.
   - Viết sprite trong `web/public/art/skins/<id>/fx/` (`fx.json` + sprite) và CSS trong `web/src/ui/board-effects.css` (viết theo `.wc-fx[data-skin='<id>'][data-fx='<loại>']`, không theo `<html>`, không viết cứng màu ngoài token nếu bị `no-hardcoded-colors` kiểm tra).
   - Hiệu ứng một lần **không quá 1,2 giây**, không che mất quân cờ, chạy mượt 60fps trên di động; bật `prefers-reduced-motion` thì rút gọn.

## Thư mục phụ trách

- `web/public/art/` (trừ `web/public/art/skins/<id>/trailer/` thuộc Role 2)
- `web/public/vfx/`
- `web/src/vfx/`
- `web/src/ui/board-effects.css`
- `web/scripts/skin-decor/`
- `docs/design/art/`, `docs/design/vfx/`, `docs/design/style.md`

Cần thêm điểm móc `data-fx`, sự kiện game hoặc đăng ký skin mới trong `skin.ts` / Supabase thì ghi yêu cầu vào `docs/design/vfx/yeu-cau.md` hoặc `docs/design/art/yeu-cau.md` cho Dev.
