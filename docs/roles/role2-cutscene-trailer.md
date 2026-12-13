# Role 2: Board Cutscene / Trailer Shop

> Vai mới từ 2026-12-13. Đọc [`README.md`](README.md) và [`docs/design/skin-checklist.md`](../design/skin-checklist.md) trước khi bắt đầu.

## Bộ Skill sử dụng

- **Trọng tâm (bắt buộc):**
  - `pixelcore` — dựng các shot cảnh pixel art có chiều sâu (depth planes, parallax, ánh sáng WebGL2, đổ bóng, bloom, sương mù/haze, ép bảng màu chuẩn pixel) và quay clip MP4/GIF bằng `scripts/record.mjs`.
  - **HyperFrames** (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`) — dựng storyboard, ghép timeline, chữ động, chuyển cảnh, nhạc/SFX và render video trailer MP4/WebM.
  - `pixelfx` — tạo hiệu ứng chuyển cảnh, hạt phép, ánh sáng nổ/quét pixel ngắn cho các nhịp cao trào trong cutscene.
- **Hỗ trợ tích hợp & quy trình:**
  - `web-app-development` — tích hợp player/cutscene nhẹ, mượt, responsive vào khung Shop (`SkinShowcase.tsx`), có nút phát/dừng/bỏ qua và fallback cho `prefers-reduced-motion`.
  - `generative_ui` — tạo trang preview/storyboard nhanh nếu cần duyệt bố cục.
  - **Spec Kit** (`speckit-specify` → `speckit-plan` → `speckit-tasks` → `speckit-implement`) — viết spec kịch bản trailer (nhịp cảnh, thời lượng, trigger trong Shop).
  - `github`, `env-setup` (nhánh `design/role2-*`, kiểm tra `npm test` & `npm run build`).

## Phạm vi công việc

1. **Trailer & Cutscene giới thiệu skin trong Shop:** đặc biệt cho các skin độ hiếm cao (Epic / Legendary như `horrorfic-chess`, `royal-crimson`, `sakura-blossom`, `pet-board` và các skin mới).
2. **Cutscene mở khóa / xem trước bàn cờ:** màn trình diễn khi người chơi bấm xem trước hoặc mua thành công skin trong Shop.
3. **Sân khấu trưng bày trong Shop (`SkinShowcase`):** phát video/cutscene nén gọn (WebM/MP4) hoặc loop pixel nhẹ, hiển thị đẹp ở cả di động 360px lẫn desktop.

## Quy trình sản xuất chuẩn (tránh làm lại nhiều lần)

1. **Nhận tài nguyên từ Role 3:** đọc bảng màu, chủ đề và asset của skin trong `docs/design/art/report.md` và `web/public/art/skins/<id>/`.
2. **Duyệt Storyboard trước (HyperFrames):** phác thảo các nhịp cảnh (thường 6–15 giây cho trailer Shop, 2–4 giây cho cutscene mua/mở khóa), gửi chủ dự án duyệt trước khi render full.
3. **Dựng cảnh Pixel Art (`pixelcore`) & hiệu ứng (`pixelfx`):** xây các shot nền có chiều sâu ánh sáng theo đúng bảng màu của skin.
4. **Hậu kỳ & xuất bản (`hyperframes` + `ffmpeg`):** ghép shot, tiêu đề tiếng Việt có dấu, nhạc/SFX (`media-use`), nén thành **WebM/MP4** dung lượng nhẹ (ưu tiên tải nhanh trên Cloudflare Workers và không nặng CPU điện thoại).
5. **Tích hợp vào Shop:** gắn vào `SkinShowcase.tsx` kèm poster tĩnh (`preview.png`), tôn trọng `prefers-reduced-motion` (dừng auto-play hoặc hiển thị ảnh tĩnh).

## Lưu ý bắt buộc

- **Ranh giới với Role 3:** Role 2 chỉ làm **cutscene/trailer cho Shop**, không chỉnh sửa bộ quân, ô cờ hay VFX trong trận (`web/src/vfx/`, `web/src/ui/board-effects.css`, `web/public/art/skins/<id>/fx/`).
- **Dung lượng tài nguyên:** giữ file video tối ưu để không làm phình `web/dist`; ghi rõ độ phân giải, thời lượng và dung lượng trong `docs/design/trailer/report.md`.
- Chỉ dùng âm thanh/nhạc/font có giấy phép phát hành và ghi rõ nguồn.

## Thư mục phụ trách

- `web/src/shop/SkinShowcase.tsx`
- `web/src/shop/showcase.css`
- `web/src/shop/cutscenes/` (nếu tách component cutscene riêng)
- `web/public/art/skins/<id>/trailer/` (video/poster cutscene của từng skin)
- `docs/design/trailer/` (storyboard, spec, báo cáo, trang preview)

Cần thay đổi luồng mua/mở khóa trong `ShopPage.tsx` hoặc dữ liệu skin thì ghi vào `docs/design/trailer/yeu-cau.md` cho Role 1 / Dev.
