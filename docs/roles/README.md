# Phân vai và quy tắc chung

Phong cách toàn game: **pixel art**. Người quyết định cuối cùng là chủ dự án. Trao đổi bằng tiếng Việt.

> **Cập nhật 2026-12-13:** Các AI cũ (AI 1, AI 2, AI 3) tạm nghỉ do hết token. Cơ cấu mới chia lại thành **3 Role** (thêm mảng Cutscene/Trailer Shop và gộp Board Design + VFX). Các file cũ (`ai1-ui-ux.md`, `ai2-vfx.md`, `ai3-art.md`) được giữ lại để tham khảo lịch sử.

| Vai | Phụ trách | Bản giao việc | Skill trọng tâm |
|---|---|---|---|
| **Dev** | Gameplay, luật, server, database, tích hợp tính năng, rà soát và gộp PR | | `supabase`, `supabase-postgres-best-practices`, Spec Kit, `github`, `env-setup` |
| **Role 1** | **Web UI/UX** — bố cục trang, màn hình cờ thường & Weird, token màu skin, khung Shop, responsive 360px–1440px | [`role1-ui-ux.md`](role1-ui-ux.md) | `web-app-development`, `generative_ui`, Spec Kit |
| **Role 2** | **Board Cutscene / Trailer Shop** — cutscene mở màn, trailer giới thiệu skin trong Shop, storyboard & video MP4/WebM | [`role2-cutscene-trailer.md`](role2-cutscene-trailer.md) | `pixelcore`, `hyperframes` (bộ 6 core skill), `pixelfx`, `web-app-development`, `generative_ui`, Spec Kit |
| **Role 3** | **Board Design + VFX** — bàn cờ, quân cờ, thẻ bài, biểu tượng, skin bàn cờ và toàn bộ VFX trong trận | [`role3-board-vfx.md`](role3-board-vfx.md) | `pixelfx`, `generative_ui`, Spec Kit, script `web/scripts/skin-decor/` |

*Skill dùng chung cho cả 3 Role:* `github` (nhánh/PR), `env-setup` (kiểm tra `npm test` & `npm run build`). Không cấp `supabase` / `supabase-postgres-best-practices` cho 3 Role thiết kế.

## Thứ tự phối hợp khi làm skin / tính năng mới

1. **Role 3 (Board Design + VFX)** chốt phong cách, bảng màu (`skin.json`, `docs/design/art/report.md`), bộ quân/ô/khung và VFX trong trận của skin. Chủ dự án duyệt.
2. **Role 2 (Board Cutscene / Trailer Shop)** lấy đúng bảng màu và tài nguyên của Role 3 để dựng storyboard → cutscene/trailer giới thiệu skin (`pixelcore` + `hyperframes` + `pixelfx`), đưa bản preview cho chủ dự án duyệt trước khi xuất video/ghép vào Shop.
3. **Role 1 (Web UI/UX)** thiết kế/cập nhật khung trang Shop, token màu giao diện (`web/src/ui/skins/<id>.css`), luồng màn hình và trải nghiệm trên di động/máy tính.
4. **Dev** kiểm tra tích hợp, chạy test và gộp vào `main`.

## Đọc chung

- `README.md`
- `docs/design/style.md` (bảng màu, cỡ pixel đã chốt)
- `docs/design/skin-checklist.md` (checklist khi làm skin mới)
- `docs/superpowers/specs/2026-12-08-weirdchess-design.md` (luật Weird)
- `docs/superpowers/specs/2026-12-08-co-vua-online-design.md`

## Quy tắc

- Mỗi AI dùng **bản clone riêng** trong thư mục riêng.
- Chỉ sửa thư mục thuộc phạm vi Role của mình. Không đụng `shared/`, `server/`, `supabase/`, `render.yaml`, `wrangler.jsonc`, `.env*`, logic lõi trong `web/src/`, `docs/superpowers/`.
- Làm trên nhánh `design/<role>-<việc>` (ví dụ `design/role1-shop-layout`, `design/role2-horrorfic-trailer`, `design/role3-new-skin`). Không đẩy trực tiếp vào `main` (`main` tự triển khai lên web thật). Dev gộp sau khi chủ dự án duyệt.
- Trước khi đẩy: `npm test` và `npm run build` đạt.
- Kho code công khai: không đưa key bí mật lên git. Chỉ dùng hình, font, âm thanh được phép phát hành và ghi rõ nguồn.
- Không tự đổi luật chơi. Cần thay đổi từ vai khác thì ghi vào `docs/design/<thư-mục-role>/yeu-cau.md`.
- Dùng tốt ở màn hình rộng 360px; phóng pixel theo số nguyên, `image-rendering: pixelated`.

## Tên dùng chung

| Loại | Mã |
|---|---|
| Quân | `wp wn wb wr wq wk bp bn bb br bq bk` |
| Ability (Weird v2 — 11 mã) | `shield break jump boom confident zombie castle struggle quick fear bash` |
| Thời tiết & kỹ năng môi trường | `ice` (`wall`, `chill`), `lava` (`carpet`, `rock`), `disaster` (`quake`, `collapse`) |
| Skin hiện có | `default`, `sakura-blossom`, `royal-crimson`, `pet-board`, `horrorfic-chess` |

## Đã chốt (2026-12-09)

- Phong cách mặc định: **Antique Gold**, xem `docs/design/style.md`.
- Ô cờ **40×40 pixel** gốc, chỉ phóng theo số nguyên.
- Trên điện thoại **bỏ khung bàn cờ** (bàn rộng 320px), máy tính giữ khung.
