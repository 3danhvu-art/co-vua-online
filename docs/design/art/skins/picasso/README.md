# Bàn giao & Preview — Skin `picasso` (Common — Pixel Art 40×40 + Lập thể Cubism)

> **Phạm vi:** Art tĩnh (12 quân, ô cờ/bàn cờ, khung tranh, ảnh nền trang tĩnh, Shop preview & `skin.json`), **không có VFX hay hoạt ảnh**. Đã đạt `node docs/design/art/tools/verify-skin.mjs picasso` (**17/17 PASS**).

## 1. Hình ảnh Preview

![Toàn cảnh bàn cờ Picasso](./picasso_final_board.png)

![12 quân Picasso 3x và nền trang xưởng họa tĩnh](./picasso_final_pieces_and_bg.png)

## 2. Bảng màu & Thông số (`web/public/art/skins/picasso/skin.json`)

- **Độ hiếm:** `common` (`baseTheme: "light"`, `fx: []`)
- **Ô sáng (`--sq-light`):** `#d8cdb8` (vải toan ngà)
- **Ô tối (`--sq-dark`):** `#3f6a7a` (xanh lam-mòng két trầm — chênh **38 L\***)
- **Chọn ô (`--sq-sel`):** `#e2a832` (vàng đất Picasso)
- **Nước cuối (`--last-light` / `--last-dark`):** `#cfc096` / `#34787d`
- **Quân Trắng:** kem toan `#fffaf0` / `#f5edd8`, vàng nắng `#f4cb66`, xanh trời nhạt `#a8d1e7`, đào nhạt `#f2a68d`, viền mực `#1c1726`
- **Quân Đen:** xanh chàm `#21385e` / `#152238`, đỏ gạch `#8f2c36`, mòng két `#235463`, tím than `#3e244a`, nhấn mắt `#f2d68a`, viền mực `#0a080f`
- **Tài sản:** `pieces/{wk..bp}.png` (`40×40`), `light.png` / `dark.png` (`40×40`), `board.png` (`320×320`), `frame.png` (`360×360`, viền `20px`), `bg-atelier.png` (`480×270`), `preview.png` (`180×180`)
- **Script tái tạo:** `web/scripts/skin-decor/picasso_skin.py`
