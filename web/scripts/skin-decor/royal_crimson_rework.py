#!/usr/bin/env python3
"""
Tái thiết kế bàn cờ (bỏ thảm đỏ giữa, pattern Tứ Diệp nhạt, bảng màu Đỏ-Nâu ấm)
và đổi tông phụ kiện sáng đồng nhất cho 12 quân skin Hoàng Gia (`royal-crimson`).

Chạy từ thư mục gốc repo:
    python3 web/scripts/skin-decor/royal_crimson_rework.py
"""

import io
import json
import math
import os
import struct
import subprocess
import zlib
from PIL import Image

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SKIN_DIR = os.path.join(REPO_ROOT, "web", "public", "art", "skins", "royal-crimson")

# Bảng màu đã chốt (PA C nâng tông đỏ cao thêm 1 bậc)
LIGHT_HEX = "#b59f88"  # Nâu cát ấm (L* ~67)
DARK_HEX = "#a33f44"   # Đỏ hoàng gia ấm sáng vừa (L* ~40, chênh ~27 L* với ô sáng, +30 L* với quân Đen)


def hex_rgb(h: str):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def blend(c1, c2, t: float):
    return tuple(int(round(c1[i] * (1.0 - t) + c2[i] * t)) for i in range(3))


def save_png_raw(img: Image.Image, path: str):
    """Lưu PNG RGBA 8-bit filter=0 (chuẩn để verify-skin.mjs kiểm định)."""
    img = img.convert("RGBA")
    w, h = img.size
    raw = bytearray()
    px = img.tobytes()
    stride = w * 4
    for y in range(h):
        raw.append(0)  # filter type 0 (None)
        row_start = y * stride
        raw.extend(px[row_start : row_start + stride])

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


def make_quatrefoil_tile(base_hex: str, is_light: bool) -> Image.Image:
    """Sinh ô cờ 40x40 pattern Tứ Diệp + khung thoi ogee nhạt (dịu mắt, không tranh quân)."""
    base = hex_rgb(base_hex)
    if is_light:
        line_col = blend(base, (40, 24, 16), 0.13)
        hi_col = blend(base, (255, 250, 238), 0.12)
        dot_col = blend(base, (40, 24, 16), 0.17)
    else:
        line_col = blend(base, (255, 240, 220), 0.12)
        hi_col = blend(base, (36, 10, 12), 0.15)
        dot_col = blend(base, (255, 240, 220), 0.16)

    img = Image.new("RGBA", (40, 40), base + (255,))
    px = img.load()

    # 1. Khung thoi ogee 4 cạnh
    for y in range(40):
        for x in range(40):
            dx = abs(x - 19.5)
            dy = abs(y - 19.5)
            d = (dx / 18.0) ** 0.88 + (dy / 18.0) ** 0.88
            if 0.96 <= d <= 1.04:
                px[x, y] = line_col + (255,)
            elif 1.04 < d <= 1.11:
                px[x, y] = hi_col + (255,)

    # 2. Hoa văn Tứ Diệp (Quatrefoil) ở tâm ô
    cx, cy = 19.5, 19.5
    lobes = [(cx, cy - 5.2), (cx, cy + 5.2), (cx - 5.2, cy), (cx + 5.2, cy)]
    for y in range(40):
        for x in range(40):
            dx = abs(x - cx)
            dy = abs(y - cy)
            in_lobe = False
            on_lobe = False
            for lx, ly in lobes:
                dist = math.hypot(x - lx, y - ly)
                if dist <= 3.1:
                    in_lobe = True
                if 2.6 <= dist <= 3.6:
                    on_lobe = True
            md = dx + dy
            if (on_lobe and not in_lobe) or (abs(md - 6.0) <= 0.6 and (dx <= 1.5 or dy <= 1.5)):
                px[x, y] = line_col + (255,)
            if (dx < 0.8 and 8.0 <= dy <= 10.5) or (dy < 0.8 and 8.0 <= dx <= 10.5):
                px[x, y] = line_col + (255,)
            if 4.0 <= dx <= 5.2 and 4.0 <= dy <= 5.2:
                px[x, y] = dot_col + (255,)
            if md <= 2.2:
                px[x, y] = hi_col + (255,)
            elif 2.2 < md <= 3.2:
                px[x, y] = line_col + (255,)

    # 3. Chấm nối góc kiểu gạch cung điện
    for gx, gy in [(0, 0), (39, 0), (0, 39), (39, 39)]:
        for y in range(40):
            for x in range(40):
                if abs(x - gx) + abs(y - gy) == 3:
                    px[x, y] = line_col + (255,)
    return img


# Phụ kiện tông SÁNG đồng nhất cho cả Trắng và Đen:
# - Vàng hoàng kim sáng / sâm panh (#d8a438 -> #ebb94d -> #f8d878 -> #fff3c2)
# - Hồng ngọc sáng (#d44d72 -> #f27996 -> #ffb0c4)
WHITE_REMAP = {
    # Phụ kiện đỏ -> Đỏ Hoàng Gia rõ sắc, sáng hơn gốc 1 bậc (không ngả hồng nhạt)
    "#a02646": "#b81e3a",
    "#d23a5a": "#e02d4c",
    "#f27c94": "#ff5e78",
    # Phụ kiện vàng -> Vàng hoàng kim sáng (giống bên Đen)
    "#c4943a": "#d8a438",
    "#f4d070": "#f8d878",
    "#fffbe0": "#fff4c2",
    # Làm trong nhẹ thân ngà & viền ấm bên Trắng để cặp wk/bk đạt >= 28 L*
    "#d6c4a2": "#e8d9bd",
    "#f6eedd": "#fdf7ec",
    "#3a2030": "#4c2e3e",
}

BLACK_REMAP = {
    # Chỉ remap phụ kiện đỏ -> Đỏ Hoàng Gia rõ sắc, sáng hơn gốc 1 bậc (giữ nguyên #3a1c2e là bóng thân áo đen)
    "#701830": "#b81e3a",
    "#a82a4a": "#e02d4c",
    "#d0506e": "#ff5e78",
    # Chỉ remap phụ kiện vàng -> Vàng hoàng kim sáng (giữ nguyên #1e1208/#34200e/#5a3c20 là thân tối Xe Đen)
    "#8a6018": "#b88628",
    "#d8a838": "#f2ca60",
    "#ffe88a": "#fff0b3",
}


def load_original_piece(piece_name: str) -> Image.Image:
    """Đọc quân gốc từ nhánh main để script chạy lại nhiều lần vẫn đồng nhất."""
    rel = f"web/public/art/skins/royal-crimson/pieces/{piece_name}.png"
    try:
        data = subprocess.check_output(
            ["git", "show", f"origin/main:{rel}"],
            cwd=REPO_ROOT,
            stderr=subprocess.DEVNULL,
        )
        return Image.open(io.BytesIO(data)).convert("RGBA")
    except Exception:
        return Image.open(os.path.join(REPO_ROOT, rel)).convert("RGBA")


def recolor_piece(img: Image.Image, side: str) -> Image.Image:
    remap = {hex_rgb(k): hex_rgb(v) for k, v in (WHITE_REMAP if side == "w" else BLACK_REMAP).items()}
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a > 0:
                nr, ng, nb = remap.get((r, g, b), (r, g, b))
                px[x, y] = (nr, ng, nb, 255)
            else:
                px[x, y] = (0, 0, 0, 0)
    return out


def main():
    # 1. Ô sáng & ô tối 40x40 (pattern Tứ Diệp nhạt)
    light_tile = make_quatrefoil_tile(LIGHT_HEX, True)
    dark_tile = make_quatrefoil_tile(DARK_HEX, False)
    save_png_raw(light_tile, os.path.join(SKIN_DIR, "light.png"))
    save_png_raw(dark_tile, os.path.join(SKIN_DIR, "dark.png"))

    # 2. Bàn cờ 320x320 (8x8 đồng đều, bỏ hoàn toàn thảm đỏ giữa)
    board = Image.new("RGBA", (320, 320))
    for r in range(8):
        for c in range(8):
            tile = light_tile if (r + c) % 2 == 0 else dark_tile
            board.paste(tile, (c * 40, r * 40))
    save_png_raw(board, os.path.join(SKIN_DIR, "board.png"))

    # 3. 12 quân cờ (phụ kiện sáng đồng nhất cả Trắng & Đen)
    pieces = {}
    for side in ("w", "b"):
        for kind in ("k", "q", "r", "b", "n", "p"):
            name = f"{side}{kind}"
            orig = load_original_piece(name)
            recolored = recolor_piece(orig, side)
            pieces[name] = recolored
            save_png_raw(recolored, os.path.join(SKIN_DIR, "pieces", f"{name}.png"))

    # 4. Ảnh preview Shop 180x180 (góc trên-trái khung frame.png + 4x4 ô mới + quân mới)
    frame_path = os.path.join(SKIN_DIR, "frame.png")
    frame = Image.open(frame_path).convert("RGBA")
    full_framed = Image.new("RGBA", (360, 360), (0, 0, 0, 0))
    full_framed.paste(board, (20, 20))
    # Đặt quân tiêu biểu giống bố cục preview cũ (góc 4x4 ô trên-trái)
    demo_positions = [
        ("bk", 0, 0),
        ("bq", 1, 1),
        ("wn", 1, 2),
        ("wp", 2, 1),
        ("wk", 3, 3),
    ]
    for pname, r, c in demo_positions:
        full_framed.alpha_composite(pieces[pname], (20 + c * 40, 20 + r * 40))
    full_framed.alpha_composite(frame, (0, 0))
    preview = full_framed.crop((0, 0, 180, 180))
    save_png_raw(preview, os.path.join(SKIN_DIR, "preview.png"))

    # 5. Cập nhật màu trong skin.json
    skin_json_path = os.path.join(SKIN_DIR, "skin.json")
    with open(skin_json_path, "r", encoding="utf-8") as f:
        meta = json.load(f)
    meta["board"]["--sq-light"] = LIGHT_HEX
    meta["board"]["--sq-dark"] = DARK_HEX
    with open(skin_json_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print("Hoan tat tai tao royal-crimson:")
    print(f"  --sq-light = {LIGHT_HEX}, --sq-dark = {DARK_HEX}")
    print("  light.png, dark.png, board.png, 12 pieces, preview.png, skin.json")


if __name__ == "__main__":
    main()
