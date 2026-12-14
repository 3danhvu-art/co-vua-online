#!/usr/bin/env python3
"""
Sinh toàn bộ sprite pixel art 16x16px cho UI hiển thị ô đi của quân (legal move indicator)
cho tất cả các skin hiện có và chế độ Ngày/Đêm của bàn mặc định.

Chạy từ thư mục gốc repo:
    python3 web/scripts/skin-decor/move_indicators.py
"""

import os
import struct
import zlib
from PIL import Image

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
ART_ROOT = os.path.join(REPO_ROOT, "web", "public", "art")


def hex_rgb(h: str):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def save_png_raw(img: Image.Image, path: str):
    """Lưu PNG RGBA 8-bit filter=0 với alpha nhị phân 0/255."""
    img = img.convert("RGBA")
    w, h = img.size
    raw = bytearray()
    px = img.tobytes()
    stride = w * 4
    for y in range(h):
        raw.append(0)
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


def draw_sprite(grid, palette) -> Image.Image:
    h = len(grid)
    w = len(grid[0])
    assert w == 16 and h == 16, f"Expected 16x16, got {w}x{h}"
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(grid):
        assert len(row) == 16, f"Row {y} len={len(row)}"
        for x, ch in enumerate(row):
            if ch in palette:
                px[x, y] = hex_rgb(palette[ch]) + (255,)
    return img


SPRITES = {
    # 1a. Mặc định - Ngày: Ngọc thoi vàng cam (tách khỏi nền cỏ xanh)
    "board/target-day.png": (
        [
            "................",
            ".......OO.......",
            "......OYYO......",
            ".....OYYHYO.....",
            "....OYYHHYYO....",
            "...OYYHHYYYYO...",
            "..OYYHYYYYYSSO..",
            ".OYYYYYYYYSSSSO.",
            ".OYYYYYYYSSSSSO.",
            "..OYYYYYSSSSSO..",
            "...OYYYSSSSSO...",
            "....OYSSSSSO....",
            ".....OSSSSO.....",
            "......OSSO......",
            ".......OO.......",
            "................",
        ],
        {"O": "#3d1b0a", "H": "#fff6c2", "Y": "#ffb82e", "S": "#d96b14"},
    ),
    # 1b. Mặc định - Đêm: Sao 4 cánh xanh ngọc sáng (tách khỏi nền đá xám đêm)
    "board/target-night.png": (
        [
            ".......OO.......",
            "......OCCO......",
            "......OCWO......",
            ".....OCWWCO.....",
            ".....OCWWCO.....",
            "...OOCWWWWCOO...",
            ".OOCCCWWWWCCCOO.",
            "OCCCCWWWWWWCCCCO",
            "OCCCCWWWWWWCCCCO",
            ".OOCCCWWWWCCCOO.",
            "...OOCWWWWCOO...",
            ".....OCSSCO.....",
            ".....OCSSCO.....",
            "......OSSO......",
            "......OCCO......",
            ".......OO.......",
        ],
        {"O": "#101e36", "W": "#ecffff", "C": "#5ceeff", "S": "#1ea8cc"},
    ),
    # 2. Anh Đào (sakura-blossom): Lá cây xanh tươi (chống tàng hình trên nền trắng-hồng)
    "skins/sakura-blossom/target.png": (
        [
            "................",
            ".........OOOOO..",
            ".......OOGGHHGO.",
            "......OGGGHHGGGO",
            ".....OGGHHGGGLGO",
            "....OGGGHGGGLGGO",
            "...OGGHHGGLGGGGO",
            "...OGGGHGLGGGDGO",
            "..OGGGHGLGGGDGO.",
            "..OGGGGLGGGDGO..",
            "..OGGGLGGGDGO...",
            "..OOGLGGGDGO....",
            "..OOLGDDDOO.....",
            ".OOLOOOOO.......",
            ".OO.............",
            "................",
        ],
        {"O": "#143d22", "H": "#a8f794", "G": "#36c25b", "L": "#c8ffad", "D": "#1e853c"},
    ),
    # 3. Thú Cưng (pet-board): Dấu chân thú cưng cam san hô ấm
    "skins/pet-board/target.png": (
        [
            "................",
            "....OO....OO....",
            "...OHCO..OHCO...",
            "...OCCO..OCCO...",
            ".OO.OO....OO.OO.",
            "OHCO........OHCO",
            "OCCO..OOOO..OCCO",
            ".OO..OHCCCO..OO.",
            "....OHCCCCCO....",
            "...OHCCCCCCSO...",
            "...OCCCCCCSSO...",
            "...OCCCCCCSSO...",
            "....OCCSSSSO....",
            "....OOSSSSOO....",
            "......OOOO......",
            "................",
        ],
        {"O": "#3d1810", "H": "#ffb394", "C": "#f26344", "S": "#b83222"},
    ),
    # 4. Hoàng Gia (royal-crimson): Hoa bách hợp / Vương miện mini vàng kim
    "skins/royal-crimson/target.png": (
        [
            ".......OO.......",
            "......OHYO......",
            ".....OHYYYO.....",
            "..OO.OHYYYO.OO..",
            ".OHYO.OYYO.OYSO.",
            "OHYYO.OYYO.OYYSO",
            "OHYYYO.OO.OYYYSO",
            ".OYYYYOYYOYYYSO.",
            "..OYYYYYYYYSSO..",
            "...OOOOOOOOOO...",
            "..OHYYYYYYYYSO..",
            "...OOOOOOOOOO...",
            ".....OYYSSO.....",
            "......OSSO......",
            ".......OO.......",
            "................",
        ],
        {"O": "#331018", "H": "#fff8cc", "Y": "#ffdc5e", "S": "#cc8e22"},
    ),
    # 5. Horrorfic (horrorfic-chess): Đầu lâu ngà trắng
    "skins/horrorfic-chess/target.png": (
        [
            "....OOOOOOOO....",
            "..OOHHHHHHHHOO..",
            ".OHHHBBBBBBBBBO.",
            ".OHHBBBBBBBBBSO.",
            "OHHBBBBBBBBBBSSO",
            "OHBBBBBBBBBBBSSO",
            "OHBBEOOBBBOEBSSO",
            "OHBBOOOBBBOOBSSO",
            "OHBBEOOBBBOEBSSO",
            "OHBBBBBOOBBBBSSO",
            ".OBBBBBBBBBBBBO.",
            "..OOBBBBBBBBOO..",
            "...OBOBOBOBBO...",
            "...OBOBOBOBBO...",
            "....OOOOOOOO....",
            "................",
        ],
        {"O": "#0b0810", "H": "#fffcf2", "B": "#ede4cf", "S": "#bfb094", "E": "#1a1118"},
    ),
    # 6a. Sun-Moon Goddess (Nửa Sun - hàng 1-4): Mặt Trời cam vàng sáng
    "skins/sun-moon-goddess/target-sun.png": (
        [
            ".......OO.......",
            "......OYYO......",
            "..OO..OYYO..OO..",
            ".OYYO.OOOO.OYYO.",
            "..OOOHYYYYHOOO..",
            "....OHYYYYYO....",
            ".OOOHYYHHYYSOOO.",
            "OYYYHYYHHYYSSYYO",
            "OYYYHYYYYYYSSYYO",
            ".OOOHYYYYYYSOOO.",
            "....OYYYYSSO....",
            "..OOOSSYYSSOOO..",
            ".OYSO.OOOO.OYSO.",
            "..OO..OSSO..OO..",
            "......OSSO......",
            ".......OO.......",
        ],
        {"O": "#381506", "H": "#fff7bf", "Y": "#ffbe2e", "S": "#e87814"},
    ),
    # 6b. Sun-Moon Goddess (Nửa Moon - hàng 5-8): Trăng Khuyết thon mảnh căn giữa 16x16 + 2 chấm sao 1px trắng sát giữa
    "skins/sun-moon-goddess/target-moon.png": (
        [
            "................",
            "......OOOOOO....",
            "....OOCCHCCOO...",
            "...OOCCHCOO.....",
            "..OOCCHCO.......",
            "..OCCHCO..W.....",
            ".OOCCHCO........",
            ".OOCCHCO....W...",
            ".OOCCHCO........",
            ".OOCCHCO........",
            "..OCCHCO.....OO.",
            "..OOCCHCOO..OCO.",
            "...OOCCHCCOOCCO.",
            "....OOCCCCCCOO..",
            "......OOOOOO....",
            "................",
        ],
        {"O": "#08172e", "W": "#ffffff", "H": "#8cf0ff", "C": "#20b2e8", "S": "#0e72b8"},
    ),
}


def main():
    for rel, (grid, pal) in SPRITES.items():
        img = draw_sprite(grid, pal)
        out_path = os.path.join(ART_ROOT, rel)
        save_png_raw(img, out_path)
        print("Wrote", rel)


if __name__ == "__main__":
    main()
