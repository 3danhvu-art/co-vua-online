#!/usr/bin/env python3
"""
Sinh toàn bộ tài sản Art tĩnh cho skin Picasso (`picasso`, Epic — Pixel Art 40x40 + Lập thể Cubism).
Không tạo VFX hay hoạt ảnh (theo phạm vi Art-only).

Xuất tại `web/public/art/skins/picasso/`:
- pieces/{wk,wq,wr,wb,wn,wp,bk,bq,br,bb,bn,bp}.png (40x40px, alpha nhị phân 0/255, PNG filter=0)
- light.png, dark.png (40x40px) & board.png (320x320px, 8x8 ô cắt mảng lập thể nhạt biến thiên)
- frame.png (360x360px, viền 20px chuẩn border-image-slice: 20, lỗ giữa trong suốt)
- bg-atelier.png (480x270px, nền trang tĩnh pixel art phong cách xưởng họa lập thể)
- preview.png (180x180px, ảnh xem trước Shop)
- skin.json (`fx: []`)

Chạy từ thư mục gốc repo:
    python3 web/scripts/skin-decor/picasso_skin.py
"""

import json
import os
import struct
import zlib
from PIL import Image, ImageDraw

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SKIN_DIR = os.path.join(REPO_ROOT, "web", "public", "art", "skins", "picasso")

# PA 1 (đã duyệt): Toan Vẽ & Xanh Picasso (Atelier Canvas & Blue-Teal)
LIGHT_HEX = "#d8cdb8"   # Vải toan ngà (L* ~82)
DARK_HEX = "#3f6a7a"    # Xanh lam-mòng két trầm (L* ~42, chênh ~40 L*)
SEL_HEX = "#e2a832"     # Vàng đất Picasso cho ô đang chọn
LAST_L_HEX = "#cfc096"  # Vệt nước đi cuối trên ô sáng
LAST_D_HEX = "#34787d"  # Vệt nước đi cuối trên ô tối
INK_HEX = "#14101b"     # Mực đen viền tranh lập thể


def hex_rgb(h: str):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def blend(c1, c2, t: float):
    return tuple(int(round(c1[i] * (1.0 - t) + c2[i] * t)) for i in range(3))


def save_png_raw(img: Image.Image, path: str):
    """Lưu PNG RGBA 8-bit filter=0 (chuẩn verify-skin.mjs), ép alpha nhị phân 0/255."""
    img = img.convert("RGBA")
    w, h = img.size
    src = img.tobytes()
    raw = bytearray()
    stride = w * 4
    for y in range(h):
        raw.append(0)
        row_start = y * stride
        for x in range(w):
            i = row_start + x * 4
            a = src[i + 3]
            if a >= 128:
                raw.extend((src[i], src[i + 1], src[i + 2], 255))
            else:
                raw.extend((0, 0, 0, 0))

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


# ============================================================
# 1. 12 QUÂN CỜ PIXEL ART 40x40 (PICASSO CUBISM)
# ============================================================
# Tag màu tạm để tô bảng màu Trắng / Đen nhất quán
A = (255, 0, 0, 255)      # Mảng chính (sáng/trung)
B = (0, 255, 0, 255)      # Mảng nhấn 1 (vàng nắng / đỏ gạch)
C = (0, 0, 255, 255)      # Mảng nhấn 2 (xanh trời / mòng két)
D = (255, 255, 0, 255)    # Mảng nhấn 3 (đào / tím than)
K = (10, 10, 10, 255)     # Nét mực chia mảng bên trong
E = (250, 250, 250, 255)  # Lòng mắt sáng


def make_piece_canvas() -> Image.Image:
    return Image.new("RGBA", (40, 40), (0, 0, 0, 0))


def apply_outline(img: Image.Image, outline_rgba) -> Image.Image:
    """Thêm viền mực 1px (4-connected), đảm bảo không pixel nào chạm mép 0 hoặc 39."""
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if src[x, y][3] == 0:
                if (
                    src[x - 1, y][3] > 0
                    or src[x + 1, y][3] > 0
                    or src[x, y - 1][3] > 0
                    or src[x, y + 1][3] > 0
                ):
                    dst[x, y] = outline_rgba
    return out


def paint_piece(template: Image.Image, side: str) -> Image.Image:
    img = template.copy()
    px = img.load()
    if side == "w":
        c_ivory = hex_rgb("#fffaf0") + (255,)
        c_cream = hex_rgb("#f5edd8") + (255,)
        c_yellow = hex_rgb("#f4cb66") + (255,)
        c_sky = hex_rgb("#a8d1e7") + (255,)
        c_peach = hex_rgb("#f2a68d") + (255,)
        c_ink = hex_rgb("#1c1726") + (255,)
        c_eye = (255, 255, 255, 255)
        for y in range(40):
            for x in range(40):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                t = (r, g, b)
                if t == (255, 0, 0):
                    px[x, y] = c_ivory if y < 22 else c_cream
                elif t == (0, 255, 0):
                    px[x, y] = c_yellow
                elif t == (0, 0, 255):
                    px[x, y] = c_sky
                elif t == (255, 255, 0):
                    px[x, y] = c_peach
                elif t == (10, 10, 10):
                    px[x, y] = c_ink
                elif t == (250, 250, 250):
                    px[x, y] = c_eye
        return apply_outline(img, c_ink)
    else:
        c_navy = hex_rgb("#21385e") + (255,)
        c_indigo = hex_rgb("#152238") + (255,)
        c_brick = hex_rgb("#8f2c36") + (255,)
        c_teal = hex_rgb("#235463") + (255,)
        c_plum = hex_rgb("#3e244a") + (255,)
        c_ink = hex_rgb("#0a080f") + (255,)
        c_eye = hex_rgb("#f2d68a") + (255,)
        for y in range(40):
            for x in range(40):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                t = (r, g, b)
                if t == (255, 0, 0):
                    px[x, y] = c_navy if y < 22 else c_indigo
                elif t == (0, 255, 0):
                    px[x, y] = c_brick
                elif t == (0, 0, 255):
                    px[x, y] = c_teal
                elif t == (255, 255, 0):
                    px[x, y] = c_plum
                elif t == (10, 10, 10):
                    px[x, y] = c_ink
                elif t == (250, 250, 250):
                    px[x, y] = c_eye
        return apply_outline(img, c_ink)


def draw_base(d, x0=9, x1=30, y0=31, y1=35):
    mid = (x0 + x1) // 2 - 1
    d.rectangle([x0, y0, mid, y1], fill=A)
    d.rectangle([mid + 1, y0, x1 - 5, y1], fill=C)
    d.rectangle([x1 - 4, y0, x1, y1], fill=B)
    d.line([(x0, y0), (x1, y0)], fill=K)
    d.line([(mid, y0), (mid + 2, y1)], fill=K)
    d.line([(x1 - 4, y0), (x1 - 4, y1)], fill=K)


def build_pawn():
    im = make_piece_canvas()
    d = ImageDraw.Draw(im)
    draw_base(d, 11, 28, 31, 35)
    # Thân thang chia chéo 2 nửa
    d.polygon([(16, 20), (20, 20), (18, 30), (12, 30)], fill=B)
    d.polygon([(20, 20), (24, 20), (27, 30), (18, 30)], fill=A)
    d.polygon([(23, 25), (26, 25), (27, 30), (22, 30)], fill=D)
    d.line([(20, 20), (18, 30)], fill=K)
    # Đầu tròn Picasso chia đôi 2 góc nhìn
    d.ellipse([13, 10, 26, 21], fill=A)
    d.pieslice([13, 10, 26, 21], start=-70, end=100, fill=C)
    d.line([(20, 10), (18, 16), (20, 20)], fill=K)
    d.line([(16, 20), (24, 20)], fill=K)
    # Mắt trái nhìn thẳng, mắt phải lệch cao nhìn ngang
    d.rectangle([15, 14, 17, 16], fill=E)
    d.point((16, 15), fill=K)
    d.line([(21, 13), (23, 13)], fill=E)
    d.point((22, 13), fill=K)
    return im


def build_rook():
    im = make_piece_canvas()
    d = ImageDraw.Draw(im)
    draw_base(d, 9, 30, 31, 35)
    # Thân tháp chia mảng chéo lập thể
    d.polygon([(11, 15), (21, 15), (18, 30), (11, 30)], fill=A)
    d.polygon([(21, 15), (28, 15), (28, 30), (18, 30)], fill=C)
    d.polygon([(22, 23), (28, 20), (28, 30), (23, 30)], fill=B)
    d.line([(21, 15), (18, 30)], fill=K)
    d.line([(18, 23), (28, 20)], fill=K)
    # 3 răng tháp lệch chiều cao nhẹ kiểu Picasso
    d.rectangle([9, 7, 14, 14], fill=B)
    d.rectangle([17, 9, 22, 14], fill=D)
    d.rectangle([25, 6, 30, 14], fill=A)
    d.rectangle([10, 13, 29, 15], fill=C)
    d.line([(10, 15), (29, 15)], fill=K)
    # Cửa sổ tháp / mắt lập thể
    d.rectangle([14, 19, 16, 22], fill=E)
    d.point((15, 20), fill=K)
    return im


def build_knight():
    """Ngựa lập thể kiểu Guernica: gọt gọn khe cổ rõ dáng chữ L sắc nét, dễ đọc ở 1x."""
    im = make_piece_canvas()
    d = ImageDraw.Draw(im)
    draw_base(d, 9, 30, 31, 35)
    # Cổ & ức phải thon gọn hơn, chừa khe trống phía dưới mõm để ra dáng chữ L rõ ràng
    d.polygon([(14, 30), (19, 20), (26, 20), (29, 30)], fill=A)
    d.polygon([(19, 20), (24, 11), (28, 14), (26, 20)], fill=C)
    # Bờm ngựa 3 mảng răng cưa sắc cạnh
    d.polygon([(24, 10), (29, 10), (27, 14)], fill=B)
    d.polygon([(27, 14), (31, 17), (26, 20)], fill=D)
    d.polygon([(26, 20), (30, 24), (27, 27)], fill=B)
    # Tai nhọn dựng sắc + đầu ngựa góc cạnh
    d.polygon([(16, 5), (20, 10), (24, 10), (19, 17), (13, 14)], fill=B)
    # Mõm ngựa vươn dài sang trái, cắt khe rõ phía dưới cổ
    d.polygon([(7, 16), (13, 13), (19, 17), (13, 21), (8, 20)], fill=D)
    d.line([(13, 13), (19, 17)], fill=K)
    d.line([(19, 20), (26, 20)], fill=K)
    d.line([(20, 10), (19, 17)], fill=K)
    # 2 mắt lệch kiểu Guernica
    d.rectangle([14, 11, 16, 13], fill=E)
    d.point((15, 12), fill=K)
    d.rectangle([20, 12, 22, 13], fill=E)
    d.point((21, 12), fill=K)
    # Lỗ mũi & đường miệng
    d.point((9, 17), fill=K)
    d.line([(9, 19), (12, 19)], fill=K)
    return im


def build_bishop():
    im = make_piece_canvas()
    d = ImageDraw.Draw(im)
    draw_base(d, 9, 30, 31, 35)
    d.polygon([(15, 19), (20, 19), (22, 30), (11, 30)], fill=C)
    d.polygon([(20, 19), (24, 19), (28, 30), (22, 30)], fill=A)
    d.line([(20, 19), (22, 30)], fill=K)
    # Mũ Tượng hình thoi bất đối xứng + khuôn mặt 2 nửa
    d.polygon([(19, 5), (27, 13), (24, 19), (19, 19)], fill=B)
    d.polygon([(19, 5), (12, 13), (15, 19), (19, 19)], fill=D)
    d.line([(19, 5), (18, 12), (21, 14), (19, 19)], fill=K)
    d.line([(22, 9), (25, 12)], fill=K)  # khía chéo mũ Tượng
    d.rectangle([14, 13, 16, 15], fill=E)
    d.point((15, 14), fill=K)
    d.rectangle([22, 15, 24, 16], fill=E)
    d.point((23, 15), fill=K)
    d.line([(15, 19), (24, 19)], fill=K)
    return im


def build_queen():
    im = make_piece_canvas()
    d = ImageDraw.Draw(im)
    draw_base(d, 8, 31, 31, 35)
    d.polygon([(14, 19), (20, 19), (17, 30), (10, 30)], fill=B)
    d.polygon([(20, 19), (25, 19), (29, 30), (17, 30)], fill=A)
    d.polygon([(23, 22), (26, 22), (29, 30), (24, 30)], fill=C)
    d.line([(20, 19), (17, 30)], fill=K)
    # Khuôn mặt 2 góc nhìn
    d.polygon([(13, 12), (26, 12), (25, 19), (14, 19)], fill=D)
    d.polygon([(19, 12), (26, 12), (25, 19), (20, 19)], fill=A)
    d.line([(19, 12), (18, 16), (20, 19)], fill=K)
    d.rectangle([15, 14, 16, 16], fill=E)
    d.point((15, 15), fill=K)
    d.rectangle([21, 13, 23, 15], fill=E)
    d.point((22, 14), fill=K)
    # Vương miện 3 chóp bất đối xứng sắc nét
    d.polygon([(12, 12), (8, 6), (15, 10), (19, 5), (23, 9), (30, 5), (27, 12)], fill=B)
    d.polygon([(19, 5), (23, 9), (30, 5), (27, 12), (19, 12)], fill=C)
    d.line([(13, 12), (26, 12)], fill=K)
    d.line([(14, 19), (25, 19)], fill=K)
    return im


def build_king():
    """Vua lập thể: đài vương miện rộng hơn Hậu và chữ thập đỉnh tách viền mực rõ ràng."""
    im = make_piece_canvas()
    d = ImageDraw.Draw(im)
    draw_base(d, 8, 31, 31, 35)
    d.polygon([(13, 20), (20, 20), (21, 30), (10, 30)], fill=A)
    d.polygon([(20, 20), (26, 20), (29, 30), (21, 30)], fill=C)
    d.polygon([(11, 25), (17, 23), (17, 30), (10, 30)], fill=B)
    d.line([(20, 20), (21, 30)], fill=K)
    # Đài vương miện rộng, viền trên rõ nét để tách chữ thập
    d.polygon([(10, 11), (29, 11), (26, 20), (13, 20)], fill=B)
    d.polygon([(20, 11), (29, 11), (26, 20), (20, 20)], fill=D)
    d.line([(10, 11), (29, 11)], fill=K)
    d.line([(20, 11), (19, 15), (22, 17), (20, 20)], fill=K)
    d.rectangle([14, 14, 16, 16], fill=E)
    d.point((15, 15), fill=K)
    d.rectangle([23, 13, 25, 15], fill=E)
    d.point((24, 14), fill=K)
    d.line([(13, 20), (26, 20)], fill=K)
    # Chữ thập đỉnh rõ nét, tách viền mực (y: 3..10)
    d.rectangle([18, 3, 21, 10], fill=B)
    d.rectangle([15, 5, 24, 7], fill=A)
    d.line([(18, 10), (21, 10)], fill=K)
    return im


# ============================================================
# 2. Ô BÀN CỜ (40x40) & MẶT BÀN 320x320 (MẢNG LẬP THỂ NHẠT BIẾN THIÊN)
# ============================================================
def make_cubist_tile(base_hex: str, is_light: bool, variant: int = 0) -> Image.Image:
    base = hex_rgb(base_hex)
    m1 = blend(base, (255, 252, 240), 0.07 if is_light else 0.08)
    m2 = blend(base, (20, 16, 26), 0.07 if is_light else 0.10)
    ln = blend(base, (20, 16, 26), 0.12 if is_light else 0.16)
    img = Image.new("RGBA", (40, 40), base + (255,))
    d = ImageDraw.Draw(img)

    v = variant % 6
    if v == 0:
        d.polygon([(0, 0), (26, 0), (14, 39), (0, 39)], fill=m1 + (255,))
        d.polygon([(22, 22), (39, 10), (39, 39), (16, 39)], fill=m2 + (255,))
        d.line([(26, 0), (14, 39)], fill=ln + (255,))
        d.line([(20, 20), (39, 10)], fill=ln + (255,))
    elif v == 1:
        d.polygon([(0, 0), (39, 0), (39, 18), (0, 28)], fill=m1 + (255,))
        d.polygon([(0, 28), (19, 23), (25, 39), (0, 39)], fill=m2 + (255,))
        d.line([(0, 28), (39, 18)], fill=ln + (255,))
        d.line([(19, 23), (25, 39)], fill=ln + (255,))
    elif v == 2:
        d.polygon([(12, 0), (39, 0), (39, 39), (24, 39)], fill=m1 + (255,))
        d.polygon([(0, 0), (12, 0), (18, 22), (0, 32)], fill=m2 + (255,))
        d.line([(12, 0), (24, 39)], fill=ln + (255,))
        d.line([(0, 32), (18, 22)], fill=ln + (255,))
    elif v == 3:
        d.polygon([(0, 0), (20, 0), (30, 39), (0, 39)], fill=m2 + (255,))
        d.polygon([(20, 0), (39, 0), (39, 24), (25, 18)], fill=m1 + (255,))
        d.line([(20, 0), (30, 39)], fill=ln + (255,))
        d.line([(25, 18), (39, 24)], fill=ln + (255,))
    elif v == 4:
        d.polygon([(0, 12), (39, 0), (39, 39), (0, 39)], fill=m1 + (255,))
        d.polygon([(0, 12), (18, 6), (22, 39), (0, 39)], fill=m2 + (255,))
        d.line([(0, 12), (39, 0)], fill=ln + (255,))
        d.line([(18, 6), (22, 39)], fill=ln + (255,))
    else:
        d.polygon([(0, 0), (34, 0), (10, 39), (0, 39)], fill=m1 + (255,))
        d.polygon([(24, 16), (39, 28), (39, 39), (10, 39)], fill=m2 + (255,))
        d.line([(34, 0), (10, 39)], fill=ln + (255,))
        d.line([(24, 16), (39, 28)], fill=ln + (255,))

    # Hạt vải toan dệt thô cực nhẹ (tất định, không ngẫu nhiên)
    px = img.load()
    for y in range(40):
        for x in range(40):
            if (x * 7 + y * 13 + variant * 5) % 41 == 0:
                r, g, b, a = px[x, y]
                delta = -4 if (x + y) % 2 == 0 else 4
                px[x, y] = (max(0, min(255, r + delta)), max(0, min(255, g + delta)), max(0, min(255, b + delta)), 255)
    return img


# ============================================================
# 3. KHUNG TRANH LẬP THỂ (360x360px, VIỀN 20px, LỖ 320x320 TRONG SUỐT)
# ============================================================
def make_frame() -> Image.Image:
    img = Image.new("RGBA", (360, 360), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = hex_rgb(INK_HEX) + (255,)
    segs = [
        hex_rgb("#e2a832") + (255,),  # vàng đất
        hex_rgb("#c94038") + (255,),  # đỏ son
        hex_rgb("#2f78a8") + (255,),  # xanh lam
        hex_rgb("#f2e5c9") + (255,),  # kem toan
        hex_rgb("#3f6a7a") + (255,),  # mòng két
        hex_rgb("#d9822b") + (255,),  # cam đất
        hex_rgb("#21385e") + (255,),  # chàm sâu
    ]

    # Nền mực đen cho toàn khung
    d.rectangle([0, 0, 359, 359], fill=ink)

    # 4 cạnh (dải 20..339, dày 12px từ 4..15 và 344..355) ghép các mảng hình thang cắt chéo kiểu Picasso
    step = 20
    for i in range(16):
        p0 = 20 + i * step
        p1 = p0 + step
        tilt = 4 if i % 2 == 0 else -4
        c_top = segs[i % len(segs)]
        c_bot = segs[(i + 3) % len(segs)]
        c_lft = segs[(i + 5) % len(segs)]
        c_rgt = segs[(i + 2) % len(segs)]

        # Cạnh trên (y: 4..15)
        d.polygon([(p0 + 1, 4), (p1 - 1, 4), (p1 - 1 + tilt, 15), (p0 + 1 + tilt, 15)], fill=c_top, outline=ink)
        # Cạnh dưới (y: 344..355)
        d.polygon([(p0 + 1 - tilt, 344), (p1 - 1 - tilt, 344), (p1 - 1, 355), (p0 + 1, 355)], fill=c_bot, outline=ink)
        # Cạnh trái (x: 4..15)
        d.polygon([(4, p0 + 1), (15, p0 + 1 + tilt), (15, p1 - 1 + tilt), (4, p1 - 1)], fill=c_lft, outline=ink)
        # Cạnh phải (x: 344..355)
        d.polygon([(344, p0 + 1 - tilt), (355, p0 + 1), (355, p1 - 1), (344, p1 - 1 - tilt)], fill=c_rgt, outline=ink)

    # Đường chỉ viền mảnh màu kem sát mép trong & mép ngoài (tạo cảm giác khung tranh bảo tàng)
    trim = hex_rgb("#e8dcc2") + (255,)
    d.rectangle([2, 2, 357, 357], outline=trim, width=1)
    d.rectangle([17, 17, 342, 342], outline=trim, width=1)
    # Viền mực đen dày 2px ở mép ngoài (0..1) và mép trong (18..19)
    d.rectangle([0, 0, 359, 359], outline=ink, width=2)
    d.rectangle([18, 18, 341, 341], outline=ink, width=2)

    # 4 góc 20x20: ô vuông cắt chéo 4 mảng lập thể + chấm mực tâm
    corners = [(0, 0), (340, 0), (0, 340), (340, 340)]
    for ci, (gx, gy) in enumerate(corners):
        d.rectangle([gx, gy, gx + 19, gy + 19], fill=ink)
        c1 = segs[ci % len(segs)]
        c2 = segs[(ci + 1) % len(segs)]
        c3 = segs[(ci + 2) % len(segs)]
        c4 = segs[(ci + 3) % len(segs)]
        mx, my = gx + 10, gy + 10
        d.polygon([(gx + 3, gy + 3), (gx + 16, gy + 3), (mx, my)], fill=c1, outline=ink)
        d.polygon([(gx + 16, gy + 3), (gx + 16, gy + 16), (mx, my)], fill=c2, outline=ink)
        d.polygon([(gx + 16, gy + 16), (gx + 3, gy + 16), (mx, my)], fill=c3, outline=ink)
        d.polygon([(gx + 3, gy + 16), (gx + 3, gy + 3), (mx, my)], fill=c4, outline=ink)
        d.rectangle([mx - 2, my - 2, mx + 1, my + 1], fill=ink)

    # Khoét lỗ trong suốt tuyệt đối 20..339
    px = img.load()
    for y in range(20, 340):
        for x in range(20, 340):
            px[x, y] = (0, 0, 0, 0)
    return img


# ============================================================
# 4. NỀN TRANG TĨNH PIXEL ART (480x270px — XƯỞNG HỌA LẬP THỂ DỊU MẮT)
# ============================================================
def make_atelier_bg() -> Image.Image:
    """Ảnh nền tĩnh pixel art 480x270 (16:9) phủ sau bàn cờ: mảng tranh lập thể trầm dịu, không tranh quân."""
    w, h = 480, 270
    img = Image.new("RGBA", (w, h), hex_rgb("#263440") + (255,))
    d = ImageDraw.Draw(img)

    # Các mảng đa giác lớn trầm dịu (tông toan vẽ + xanh Picasso + điểm nhấn vàng/đỏ rất dịu)
    planes = [
        ([(0, 0), (190, 0), (120, 270), (0, 270)], "#2c3f4d"),
        ([(190, 0), (350, 0), (290, 270), (120, 270)], "#21303b"),
        ([(350, 0), (479, 0), (479, 270), (290, 270)], "#334754"),
        ([(0, 0), (130, 0), (65, 165), (0, 120)], "#3b5361"),
        ([(0, 170), (95, 140), (140, 270), (0, 270)], "#4b3e36"),
        ([(375, 0), (479, 0), (479, 130), (335, 95)], "#4e4438"),
        ([(350, 155), (479, 115), (479, 270), (310, 270)], "#283945"),
        # Vệt nhấn tranh Picasso mờ ở 2 rìa trái & phải (vùng thoáng ngoài bàn cờ)
        ([(18, 42), (78, 22), (96, 118), (30, 136)], "#594833"),   # vàng đất trầm
        ([(36, 168), (82, 156), (92, 232), (24, 246)], "#4f2c30"), # đỏ son trầm
        ([(392, 34), (456, 48), (442, 138), (376, 118)], "#573236"),
        ([(388, 162), (462, 146), (450, 238), (368, 250)], "#544732"),
    ]
    line_col = hex_rgb("#18222a") + (255,)
    for pts, col in planes:
        d.polygon(pts, fill=hex_rgb(col) + (255,), outline=line_col)

    # Đường kẻ kiến trúc mảnh tạo bố cục xưởng họa lập thể
    accent_line = hex_rgb("#3e5361") + (255,)
    d.line([(0, 135), (145, 88)], fill=accent_line, width=1)
    d.line([(335, 185), (479, 140)], fill=accent_line, width=1)
    d.line([(68, 0), (112, 269)], fill=line_col, width=1)
    d.line([(412, 0), (368, 269)], fill=line_col, width=1)

    # Hạt toan vải rất nhẹ
    px = img.load()
    for y in range(h):
        for x in range(w):
            if (x * 11 + y * 17) % 53 == 0:
                r, g, b, a = px[x, y]
                delta = 3 if (x + y) % 2 == 0 else -3
                px[x, y] = (max(0, min(255, r + delta)), max(0, min(255, g + delta)), max(0, min(255, b + delta)), 255)
    return img


def main():
    os.makedirs(os.path.join(SKIN_DIR, "pieces"), exist_ok=True)

    # 1. 12 quân 40x40px
    builders = {
        "p": build_pawn,
        "r": build_rook,
        "n": build_knight,
        "b": build_bishop,
        "q": build_queen,
        "k": build_king,
    }
    pieces = {}
    for side in ("w", "b"):
        for kind, fn in builders.items():
            code = f"{side}{kind}"
            im = paint_piece(fn(), side)
            pieces[code] = im
            save_png_raw(im, os.path.join(SKIN_DIR, "pieces", f"{code}.png"))

    # 2. Ô sáng/tối 40x40 & bàn cờ 320x320 biến thiên 6 kiểu cắt mảng lập thể nhạt
    light_tiles = [make_cubist_tile(LIGHT_HEX, True, v) for v in range(6)]
    dark_tiles = [make_cubist_tile(DARK_HEX, False, v) for v in range(6)]
    save_png_raw(light_tiles[0], os.path.join(SKIN_DIR, "light.png"))
    save_png_raw(dark_tiles[0], os.path.join(SKIN_DIR, "dark.png"))

    board = Image.new("RGBA", (320, 320))
    for r in range(8):
        for c in range(8):
            idx = (r * 3 + c * 5) % 6
            tile = light_tiles[idx] if (r + c) % 2 == 0 else dark_tiles[idx]
            board.paste(tile, (c * 40, r * 40))
    save_png_raw(board, os.path.join(SKIN_DIR, "board.png"))

    # 3. Khung tranh 360x360 (viền 20px)
    frame = make_frame()
    save_png_raw(frame, os.path.join(SKIN_DIR, "frame.png"))

    # 4. Nền trang tĩnh pixel art 480x270
    bg = make_atelier_bg()
    save_png_raw(bg, os.path.join(SKIN_DIR, "bg-atelier.png"))

    # 5. Ảnh preview Shop 180x180 (góc trên-trái khung + 4x4 ô + quân tiêu biểu)
    full = Image.new("RGBA", (360, 360), (0, 0, 0, 0))
    full.paste(board, (20, 20))
    demo = [("bk", 0, 0), ("bq", 1, 1), ("wn", 1, 2), ("wp", 2, 1), ("wk", 3, 3)]
    for code, r, c in demo:
        full.alpha_composite(pieces[code], (20 + c * 40, 20 + r * 40))
    full.alpha_composite(frame, (0, 0))
    preview = full.crop((0, 0, 180, 180))
    save_png_raw(preview, os.path.join(SKIN_DIR, "preview.png"))

    # 6. Manifest skin.json (Art-only, không VFX)
    meta = {
        "id": "picasso",
        "rarity": "common",
        "baseTheme": "light",
        "pieces": True,
        "tiles": True,
        "board": {
            "--sq-light": LIGHT_HEX,
            "--sq-dark": DARK_HEX,
            "--sq-sel": SEL_HEX,
            "--last-light": LAST_L_HEX,
            "--last-dark": LAST_D_HEX,
            "--board-frame": "url('/art/skins/picasso/frame.png')",
        },
        "boardImage": "board.png",
        "boardImageTokens": {
            "--sq-light": "transparent",
            "--sq-dark": "transparent",
            "--sq-sel": "rgba(226, 168, 50, 0.52)",
            "--last-light": "rgba(207, 192, 150, 0.55)",
            "--last-dark": "rgba(52, 120, 125, 0.55)",
        },
        "fx": [],
        "preview": "preview.png",
    }
    with open(os.path.join(SKIN_DIR, "skin.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print("Hoan tat sinh skin picasso (Art-only, PNG filter=0):")
    print("  12 pieces, light.png, dark.png, board.png, frame.png, bg-atelier.png, preview.png, skin.json")


if __name__ == "__main__":
    main()
