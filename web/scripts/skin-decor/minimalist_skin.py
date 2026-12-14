#!/usr/bin/env python3
"""
Sinh toàn bộ tài sản cho skin Minimalist (`minimalist`, Rare, phi-pixel góc cạnh sắc nét):
- 12 quân cờ 256x256px (Concept A: Geometric Faceted, supersampled 4x LANCZOS)
- Ô sáng (#d4cab9 - cát ấm Bắc Âu) & Ô tối (#668096 - xanh phiến Bắc Âu sáng vừa) 128x128px
- Khung bàn kiến trúc 360x360px (viền 20px chuẩn border-image-slice: 20)
- Icon ô đi 64x64px (target.png)
- VFX tối giản 8 frame x 128x128px: fx/move.png & fx/capture.png
- Ảnh xem trước Shop 180x180px (preview.png) & manifest skin.json

Chạy từ thư mục gốc repo:
    python3 web/scripts/skin-decor/minimalist_skin.py
"""

import json
import math
import os
from PIL import Image, ImageChops, ImageDraw

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SKIN_DIR = os.path.join(REPO_ROOT, "web", "public", "art", "skins", "minimalist")

# Bảng màu Nordic Slate (sáng hơn 1 bậc) & Warm Scandinavian Sand (tách rõ quân Trắng)
LIGHT_HEX = "#d4cab9"   # Cát ấm Bắc Âu (L* ~81 -> tách mạnh quân Trắng #ffffff)
DARK_HEX = "#668096"    # Xanh phiến Bắc Âu sáng vừa (L* ~52 -> chênh 29 L* ô sáng, +36 L* quân Đen)
TARGET_RED = "#e53935"  # Đỏ kiểu target cho VFX move/capture, capture ring & điểm nhấn góc khung
TARGET_HI = "#ff7d7d"   # Đỏ target sáng nhấn
SEL_HEX = "#d98276"     # Ô đang chọn (đỏ san hô dịu để không trùng đỏ chiếu)
LAST_L_HEX = "#c9b69a"
LAST_D_HEX = "#55768f"
FRAME_BG = "#1f2630"
FRAME_OUT = "#12161c"


def hex_rgb(h: str):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def rgb_lstar(rgb):
    def f(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = f(rgb[0]), f(rgb[1]), f(rgb[2])
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return 116 * (y ** (1 / 3)) - 16 if y > 0.008856 else 903.3 * y


def poly_pts(pts, s):
    return [(x * s, y * s) for x, y in pts]


def rot_pts(pts, deg: float, cx: float = 0.0, cy: float = 0.0):
    rad = math.radians(deg)
    ca, sa = math.cos(rad), math.sin(rad)
    out = []
    for x, y in pts:
        dx, dy = x - cx, y - cy
        out.append((cx + dx * ca - dy * sa, cy + dx * sa + dy * ca))
    return out


def erase_poly(img: Image.Image, pts, s: float):
    mask = Image.new("L", img.size, 255)
    ImageDraw.Draw(mask).polygon(poly_pts(pts, s), fill=0)
    img.putalpha(ImageChops.darker(img.split()[3], mask))


def clip_shadow(base_img: Image.Image, shadow_pts, s: float, shad_rgba):
    """Tô mảng bóng cứng cắt chéo sắc nét, chỉ áp dụng trong phạm vi hình quân."""
    ov = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    ImageDraw.Draw(ov).polygon(poly_pts(shadow_pts, s), fill=shad_rgba)
    ov.putalpha(ImageChops.darker(base_img.split()[3], ov.split()[3]))
    base_img.alpha_composite(ov)


# ============================================================
# 1. 12 QUÂN CỜ — CONCEPT A: GEOMETRIC FACETED (256x256px)
# ============================================================
def render_piece(draw_fn, side: str, size: int = 256) -> Image.Image:
    ss = 1024
    s = ss / 100.0
    img = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if side == "w":
        pal = {
            "main": hex_rgb("#ffffff") + (255,),
            "mid": hex_rgb("#e0e6ee") + (255,),
            "shad": hex_rgb("#bec8d6") + (255,),
        }
        drop_rgba = (22, 28, 38, 76)
    else:
        pal = {
            "main": hex_rgb("#2b313a") + (255,),
            "mid": hex_rgb("#1c2027") + (255,),
            "shad": hex_rgb("#0e1116") + (255,),
        }
        drop_rgba = (8, 10, 14, 72)

    draw_fn(d, s, pal, img)

    # Bóng thả kiến trúc cứng mảnh (2.2%, 2.6%) giúp quân Trắng tách tuyệt đối khỏi ô sáng mà không cần viền đen
    alpha = img.split()[3]
    shad_layer = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    shad_fill = Image.new("RGBA", (ss, ss), drop_rgba)
    shad_layer.paste(shad_fill, (int(2.2 * s), int(2.6 * s)), alpha)
    out = Image.alpha_composite(shad_layer, img)
    return out.resize((size, size), Image.Resampling.LANCZOS)


def draw_pawn(d, s, p, img):
    d.polygon(poly_pts([(23, 78), (77, 78), (77, 90), (23, 90)], s), fill=p["main"])
    d.polygon(poly_pts([(43, 47), (57, 47), (66, 78), (34, 78)], s), fill=p["main"])
    d.ellipse([36.5 * s, 23 * s, 63.5 * s, 50 * s], fill=p["main"])
    clip_shadow(img, [(0, 0), (47, 0), (47, 100), (0, 100)], s, p["mid"])
    clip_shadow(img, [(33, 48), (58, 46), (46, 58), (33, 58)], s, p["shad"])
    clip_shadow(img, [(23, 78), (44, 78), (44, 90), (23, 90)], s, p["shad"])


def draw_rook(d, s, p, img):
    d.polygon(poly_pts([(20, 77), (80, 77), (80, 90), (20, 90)], s), fill=p["main"])
    d.polygon(poly_pts([(32, 37), (68, 37), (71, 77), (29, 77)], s), fill=p["main"])
    d.polygon(poly_pts([(24, 30), (76, 30), (71, 38), (29, 38)], s), fill=p["main"])
    for x0, x1 in [(24, 37), (43.5, 56.5), (63, 76)]:
        d.polygon(poly_pts([(x0, 15), (x1, 15), (x1, 31), (x0, 31)], s), fill=p["main"])
    clip_shadow(img, [(0, 0), (44, 0), (44, 100), (0, 100)], s, p["mid"])
    clip_shadow(img, [(24, 37), (74, 37), (34, 62), (24, 62)], s, p["shad"])
    clip_shadow(img, [(20, 77), (44, 77), (44, 90), (20, 90)], s, p["shad"])


def draw_knight(d, s, p, img):
    d.polygon(poly_pts([(20, 77), (80, 77), (80, 90), (20, 90)], s), fill=p["main"])
    body = [
        (28, 77),
        (23, 51),
        (31, 25),
        (44, 13),
        (50, 19),
        (56, 15.5),
        (78, 33),
        (71, 45.5),
        (54, 40.5),
        (48, 48.5),
        (74, 67),
        (68, 77),
    ]
    d.polygon(poly_pts(body, s), fill=p["main"])
    clip_shadow(img, [(20, 13), (44, 13), (37, 44), (56, 61), (48, 77), (20, 77)], s, p["mid"])
    clip_shadow(img, [(46, 39.5), (76, 43.5), (58, 56.5), (44, 48.5)], s, p["shad"])
    clip_shadow(img, [(20, 77), (44, 77), (44, 90), (20, 90)], s, p["shad"])


def draw_bishop(d, s, p, img):
    d.polygon(poly_pts([(20, 77), (80, 77), (80, 90), (20, 90)], s), fill=p["main"])
    d.polygon(poly_pts([(38, 43), (62, 43), (70, 77), (30, 77)], s), fill=p["main"])
    d.polygon(poly_pts([(50, 11), (70, 31), (59, 45), (41, 45), (30, 31)], s), fill=p["main"])
    erase_poly(img, [(57, 18), (66, 27), (54, 33), (50, 29)], s)
    clip_shadow(img, [(0, 0), (47, 0), (47, 100), (0, 100)], s, p["mid"])
    clip_shadow(img, [(30, 43), (66, 43), (36, 59), (30, 59)], s, p["shad"])
    clip_shadow(img, [(20, 77), (45, 77), (45, 90), (20, 90)], s, p["shad"])


def draw_queen(d, s, p, img):
    d.polygon(poly_pts([(19, 77), (81, 77), (81, 90), (19, 90)], s), fill=p["main"])
    d.polygon(poly_pts([(37, 44), (63, 44), (71, 77), (29, 77)], s), fill=p["main"])
    crown = [(37, 45), (19.5, 17), (38, 29), (50, 11), (62, 29), (80.5, 17), (63, 45)]
    d.polygon(poly_pts(crown, s), fill=p["main"])
    clip_shadow(img, [(0, 0), (46, 0), (46, 100), (0, 100)], s, p["mid"])
    clip_shadow(img, [(30, 44), (66, 44), (36, 57), (30, 57)], s, p["shad"])
    clip_shadow(img, [(19, 77), (45, 77), (45, 90), (19, 90)], s, p["shad"])


def draw_king(d, s, p, img):
    d.polygon(poly_pts([(19, 77), (81, 77), (81, 90), (19, 90)], s), fill=p["main"])
    d.polygon(poly_pts([(37, 47), (63, 47), (72, 77), (28, 77)], s), fill=p["main"])
    d.polygon(poly_pts([(25.5, 29), (50, 24), (74.5, 29), (63, 48), (37, 48)], s), fill=p["main"])
    d.polygon(poly_pts([(46.5, 7.5), (53.5, 7.5), (53.5, 26), (46.5, 26)], s), fill=p["main"])
    d.polygon(poly_pts([(39.5, 12.5), (60.5, 12.5), (60.5, 18.5), (39.5, 18.5)], s), fill=p["main"])
    clip_shadow(img, [(0, 0), (47, 0), (47, 100), (0, 100)], s, p["mid"])
    clip_shadow(img, [(32, 47), (68, 47), (36, 60), (32, 60)], s, p["shad"])
    clip_shadow(img, [(19, 77), (45, 77), (45, 90), (19, 90)], s, p["shad"])


# ============================================================
# 2. Ô BÀN CỜ (128x128px) & KHUNG BÀN KIẾN TRÚC (360x360px, VIỀN 20px)
# ============================================================
def make_tile(base_hex: str, is_light: bool, size: int = 128) -> Image.Image:
    base = hex_rgb(base_hex)
    img = Image.new("RGBA", (size, size), base + (255,))
    d = ImageDraw.Draw(img)
    hi = tuple(min(255, c + (6 if is_light else 7)) for c in base) + (255,)
    lo = tuple(max(0, c - (7 if is_light else 8)) for c in base) + (255,)
    d.line([(0, 0), (size - 1, 0)], fill=hi, width=1)
    d.line([(0, 0), (0, size - 1)], fill=hi, width=1)
    d.line([(0, size - 1), (size - 1, size - 1)], fill=lo, width=1)
    d.line([(size - 1, 0), (size - 1, size - 1)], fill=lo, width=1)
    return img


def make_frame() -> Image.Image:
    """Khung bàn 360x360 với viền 20px (lỗ giữa 320x320 trong suốt) khớp border-image-slice: 20."""
    img = Image.new("RGBA", (360, 360), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bg = hex_rgb(FRAME_BG) + (255,)
    out = hex_rgb(FRAME_OUT) + (255,)
    trim = hex_rgb(LIGHT_HEX) + (255,)
    slate = hex_rgb(DARK_HEX) + (255,)
    acc = hex_rgb(TARGET_RED) + (255,)

    d.rectangle([0, 0, 359, 359], fill=bg)
    d.rectangle([0, 0, 359, 359], outline=out, width=2)
    d.rectangle([5, 5, 354, 354], outline=slate, width=1)
    d.rectangle([16, 16, 343, 343], outline=trim, width=1)
    d.rectangle([18, 18, 341, 341], outline=out, width=2)

    # 4 điểm nhấn vuông nhỏ đỏ target ở 4 góc khung
    for gx, gy in [(8, 8), (347, 8), (8, 347), (347, 347)]:
        d.rectangle([gx, gy, gx + 4, gy + 4], fill=acc)

    px = img.load()
    for y in range(20, 340):
        for x in range(20, 340):
            px[x, y] = (0, 0, 0, 0)
    return img


# ============================================================
# 3. ICON Ô ĐI HÌNH VUÔNG CHUẨN (4 CẠNH BẰNG NHAU) XOAY NGHIÊNG 45° (128x128px)
#    - Đúng hình vuông 90°, không lệch độ dài cạnh
#    - 2 lớp tách rời hoàn toàn không viền border, hình ngoài rỗng ruột không nền
#    - Màu tương phản theo phe:
#        + Phe Trắng: trong Trắng (#ffffff), ngoài Đen (#161b22)
#        + Phe Đen:   trong Đen (#161b22), ngoài Trắng (#ffffff)
# ============================================================
def make_target_diamond(side: str, size: int = 128) -> Image.Image:
    ss = 512
    cx = cy = ss / 2.0
    tilt = 45.0

    def square_tilted(half_side: float):
        pts = [
            (cx - half_side, cy - half_side),
            (cx + half_side, cy - half_side),
            (cx + half_side, cy + half_side),
            (cx - half_side, cy + half_side),
        ]
        return rot_pts(pts, tilt, cx, cy)

    white = (255, 255, 255, 255)
    black = (22, 27, 34, 255)
    if side == "w":
        inner_col = white
        outer_col = black
    else:
        inner_col = black
        outer_col = white

    img = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 1. Khung hình vuông bên ngoài (rỗng ruột, không nền, không viền thừa)
    d.polygon(square_tilted(146), fill=outer_col)
    hole_mask = Image.new("L", (ss, ss), 255)
    ImageDraw.Draw(hole_mask).polygon(square_tilted(114), fill=0)
    img.putalpha(ImageChops.darker(img.split()[3], hole_mask))

    # 2. Hình vuông đặc bên trong (tách biệt rõ khỏi khung ngoài, không viền!)
    inner_layer = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    ImageDraw.Draw(inner_layer).polygon(square_tilted(66), fill=inner_col)
    img.alpha_composite(inner_layer)

    return img.resize((size, size), Image.Resampling.LANCZOS)


# ============================================================
# 4. VFX DI CHUYỂN: BLUR TRAIL EFFECT (PIXEL-STRETCH MOTION SMEAR) THEO MÀU PHE
#    - Kéo dài ~2.2 ô (128 x 288px mỗi frame, 8 frame = 1024 x 288px)
#    - Nằm DƯỚI layer quân cờ (z-index: 0), chạy nhanh từ vị trí ban đầu rút lên thân quân
#    - Phe Trắng (fx/move-white.png): trail từ dưới đi nhanh lên quân ở ô đích
#    - Phe Đen   (fx/move-black.png): trail từ trên đi nhanh xuống quân ở ô đích
# ============================================================
def make_move_trail_vfx(side: str) -> Image.Image:
    """Dải blur trail dạng sọc kéo mờ (pixel-stretch motion blur) theo đúng mảng sắc độ của quân cờ."""
    from PIL import ImageFilter

    frames = 8
    fw, fh = 128, 288  # 1 ô rộng (128px) x 2.25 ô dài (288px)
    strip = Image.new("RGBA", (frames * fw, fh), (0, 0, 0, 0))

    # Các dải sọc dọc tạo hiệu ứng pixel-stretch giống ảnh mẫu (mô phỏng các dải sắc độ của quân cờ trượt tốc độ cao)
    # (x_start_ratio, x_end_ratio, rgb, weight)
    if side == "w":
        bands = [
            (0.19, 0.23, hex_rgb("#c4cedb"), 0.55),
            (0.23, 0.30, hex_rgb("#e4eaf2"), 0.80),
            (0.30, 0.36, hex_rgb("#bcc7d6"), 0.90),
            (0.36, 0.45, hex_rgb("#d6dfe9"), 0.95),
            (0.45, 0.50, hex_rgb("#ffffff"), 1.00),
            (0.50, 0.62, hex_rgb("#f7f9fc"), 1.00),
            (0.62, 0.70, hex_rgb("#ffffff"), 0.95),
            (0.70, 0.77, hex_rgb("#dce4ef"), 0.82),
            (0.77, 0.81, hex_rgb("#b9c4d3"), 0.55),
        ]
    else:
        bands = [
            (0.19, 0.23, hex_rgb("#3f4857"), 0.55),
            (0.23, 0.30, hex_rgb("#1c2129"), 0.82),
            (0.30, 0.37, hex_rgb("#0d1015"), 0.92),
            (0.37, 0.46, hex_rgb("#262d38"), 0.95),
            (0.46, 0.52, hex_rgb("#11151b"), 1.00),
            (0.52, 0.63, hex_rgb("#2b323e"), 0.98),
            (0.63, 0.71, hex_rgb("#171b22"), 0.90),
            (0.71, 0.77, hex_rgb("#353e4c"), 0.80),
            (0.77, 0.81, hex_rgb("#4b5566"), 0.55),
        ]

    # Tạo 1 tấm sọc dọc hoàn chỉnh cao fh, đã làm mờ ngang rất nhẹ để mượt như motion blur thật
    base_bands = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
    bd = ImageDraw.Draw(base_bands)
    for x0r, x1r, rgb, wgt in bands:
        x0 = int(round(x0r * fw))
        x1 = int(round(x1r * fw))
        bd.rectangle([x0, 0, x1, fh - 1], fill=rgb + (int(235 * wgt),))
    base_bands = base_bands.filter(ImageFilter.GaussianBlur(radius=1.4))

    # Tạo hoạt ảnh 8 frame nhanh:
    # - Với phe Trắng (đi từ dưới lên trên): đầu quân nằm ở phần trên (y ~ 56), vị trí ban đầu ở phía dưới (y ~ 280).
    #   Frame 0: dải dài từ gần đáy lên sát đầu quân -> nhanh chóng rút đuôi từ dưới lên trên về đúng vị trí quân rồi tan!
    # - Với phe Đen (đi từ trên xuống dưới): lật dọc (FLIP_TOP_BOTTOM) để kéo từ trên xuống đúng vị trí quân!
    for i in range(frames):
        t = i / (frames - 1)  # 0..1
        if i == frames - 1:
            continue

        # Đầu trail (y_head): tiến nhanh từ y=110 lên sát tâm quân y=58 (ô đích chiếm y=0..127)
        y_head = int(round(92 - (1.0 - (1.0 - t) ** 2.6) * 44))
        # Đuôi trail (y_tail): bắt đầu từ vị trí xuất phát y=278, rút cực nhanh lên sát y_head
        y_tail = int(round(278 - (t ** 1.45) * 218))
        span = max(1, y_tail - y_head)
        if span < 8:
            continue

        global_fade = 1.0 - max(0.0, (t - 0.35) / 0.65)
        # Mask alpha dọc: đậm nhất sát lưng quân (y_head), mờ dần mượt về phía đuôi (y_tail)
        mask_col = Image.new("L", (1, fh), 0)
        mp = mask_col.load()
        for y in range(fh):
            if y < y_head:
                # Mép trên sát thân quân có đoạn chuyển êm 14px để không bị cắt cộc
                if y_head - y <= 14:
                    a = (1.0 - (y_head - y) / 14.0) * 0.92
                else:
                    a = 0.0
            elif y <= y_tail:
                # Chạy từ đầu (1.0) về đuôi (0.0) theo đường cong mềm mịn giống blur trail ảnh mẫu
                u = (y - y_head) / float(span)
                a = ((1.0 - u) ** 1.35) * 0.94
            else:
                a = 0.0
            mp[0, y] = int(max(0, min(255, round(a * global_fade * 255))))

        full_mask = mask_col.resize((fw, fh), Image.Resampling.NEAREST)
        fr = base_bands.copy()
        fr.putalpha(ImageChops.multiply(fr.split()[3], full_mask))

        # Làm mờ dọc nhẹ tăng cảm giác kéo tốc độ cao (motion blur)
        fr = fr.filter(ImageFilter.BoxBlur(radius=1.0))
        if side == "b":
            fr = fr.transpose(Image.Transpose.FLIP_TOP_BOTTOM)

        strip.paste(fr, (i * fw, 0))
    return strip


# ============================================================
# 5. HAI VFX ĂN QUÂN ĐỎ KIỂU TARGET (8 frame x 128x128px = 1024x128px)
#    - fx/capture-target.png (vòng ngắm): Mã (N), Hậu (Q), Tượng (B)
#    - fx/capture-slash.png  (lát cắt):   Tốt (P), Xe (R), Vua (K)
# ============================================================
def make_capture_target_vfx() -> Image.Image:
    """Vòng ngắm đỏ target + 4 dấu góc chữ L + 4 tick ngắm chữ thập (dùng cho Mã, Hậu, Tượng)."""
    frames = 8
    fsize = 128
    ss = 256
    strip = Image.new("RGBA", (frames * fsize, fsize), (0, 0, 0, 0))
    red = hex_rgb(TARGET_RED)
    hi = hex_rgb(TARGET_HI)
    wht = (255, 255, 255)

    for i in range(frames):
        t = i / (frames - 1)
        ease = 1.0 - (1.0 - t) ** 2
        alpha = int(255 * (1.0 - max(0.0, (t - 0.28) / 0.72)))
        if alpha <= 0:
            continue
        im = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        cx = cy = ss // 2

        # Vòng ngắm tròn đỏ target mở rộng
        rad = int(26 + ease * 78)
        w = max(3, int(11 * (1.0 - t * 0.65)))
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], outline=red + (alpha,), width=w)
        if rad > 36:
            r2 = rad - 10
            d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=hi + (int(alpha * 0.8),), width=max(2, w // 2))

        # 4 dấu góc khung ngắm chữ L trắng sắc nét
        span = int(34 + ease * 78)
        arm = int(18 + (1.0 - t) * 10)
        lw = max(3, int(7 * (1.0 - t * 0.5)))
        for sx, sy in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
            px0, py0 = cx + sx * span, cy + sy * span
            d.line([(px0, py0), (px0 - sx * arm, py0)], fill=wht + (alpha,), width=lw)
            d.line([(px0, py0), (px0, py0 - sy * arm)], fill=wht + (alpha,), width=lw)

        # 4 tick ngắm đỏ ở 4 hướng N/S/E/W + chấm khóa tâm ở 2 frame đầu
        tick_r0 = max(14, rad - 9)
        tick_r1 = rad + 12
        for dx, dy in [(0, -1), (0, 1), (-1, 0), (1, 0)]:
            d.line(
                [(cx + dx * tick_r0, cy + dy * tick_r0), (cx + dx * tick_r1, cy + dy * tick_r1)],
                fill=red + (alpha,),
                width=max(3, lw),
            )
        if i <= 2:
            cr = 10 - i * 2
            d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=red + (alpha,))

        strip.paste(im.resize((fsize, fsize), Image.Resampling.LANCZOS), (i * fsize, 0))
    return strip


def make_capture_slash_vfx() -> Image.Image:
    """Lát cắt chéo 45° đỏ target + khung thoi ngắm + 4 mảnh tam giác (dùng cho Tốt, Xe, Vua)."""
    frames = 8
    fsize = 128
    ss = 256
    strip = Image.new("RGBA", (frames * fsize, fsize), (0, 0, 0, 0))
    red = hex_rgb(TARGET_RED)
    hi = hex_rgb(TARGET_HI)
    slate = hex_rgb("#1a1f28")

    for i in range(frames):
        t = i / (frames - 1)
        ease = 1.0 - (1.0 - t) ** 2.2
        alpha = int(255 * (1.0 - max(0.0, (t - 0.3) / 0.7)))
        if alpha <= 0:
            continue
        im = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        cx = cy = ss // 2

        if i <= 5:
            st = i / 5.0
            half_len = int(42 + st * 84)
            half_w = max(2, int(16 * (1.0 - st * 0.8)))
            sa = int(255 * (1.0 - st * 0.85))
            pts1 = [
                (cx + half_len, cy - half_len),
                (cx + half_w, cy + half_w),
                (cx - half_len, cy + half_len),
                (cx - half_w, cy - half_w),
            ]
            d.polygon(pts1, fill=red + (sa,))
            iw = max(1, half_w // 2)
            pts1_in = [
                (cx + int(half_len * 0.85), cy - int(half_len * 0.85)),
                (cx + iw, cy + iw),
                (cx - int(half_len * 0.85), cy + int(half_len * 0.85)),
                (cx - iw, cy - iw),
            ]
            d.polygon(pts1_in, fill=(255, 255, 255, sa))

        dr = int(28 + ease * 88)
        dw = max(3, int(9 * (1.0 - t * 0.6)))
        diamond = [(cx, cy - dr), (cx + dr, cy), (cx, cy + dr), (cx - dr, cy)]
        d.polygon(diamond, outline=red + (alpha,), width=dw)

        dist = int(22 + ease * 86)
        tri = max(6, int(22 * (1.0 - t * 0.65)))
        for idx, (dx, dy) in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]):
            tx, ty = cx + dx * dist, cy + dy * dist
            col = hi if idx % 2 == 0 else slate
            p_tri = [
                (tx + dx * tri, ty + dy * tri),
                (tx - dx * tri // 2 + dy * tri // 2, ty - dy * tri // 2 - dx * tri // 2),
                (tx - dx * tri // 2 - dy * tri // 2, ty - dy * tri // 2 + dx * tri // 2),
            ]
            d.polygon(p_tri, fill=col + (alpha,))

        strip.paste(im.resize((fsize, fsize), Image.Resampling.LANCZOS), (i * fsize, 0))
    return strip


def main():
    os.makedirs(os.path.join(SKIN_DIR, "pieces"), exist_ok=True)
    os.makedirs(os.path.join(SKIN_DIR, "fx"), exist_ok=True)

    # 1. 12 quân 256x256px
    fns = {
        "p": draw_pawn,
        "r": draw_rook,
        "n": draw_knight,
        "b": draw_bishop,
        "q": draw_queen,
        "k": draw_king,
    }
    pieces = {}
    for side in ("w", "b"):
        for kind, fn in fns.items():
            code = f"{side}{kind}"
            im = render_piece(fn, side, size=256)
            pieces[code] = im
            im.save(os.path.join(SKIN_DIR, "pieces", f"{code}.png"), "PNG")

    # 2. Ô sáng, ô tối (128x128px) & khung (360x360px)
    light_tile = make_tile(LIGHT_HEX, True, 128)
    dark_tile = make_tile(DARK_HEX, False, 128)
    light_tile.save(os.path.join(SKIN_DIR, "light.png"), "PNG")
    dark_tile.save(os.path.join(SKIN_DIR, "dark.png"), "PNG")

    frame = make_frame()
    frame.save(os.path.join(SKIN_DIR, "frame.png"), "PNG")

    # 3. Icon ô đi theo phe (128x128px): hình chữ nhật vuông góc xoay nghiêng 2 lớp không viền
    target_w = make_target_diamond("w", 128)
    target_b = make_target_diamond("b", 128)
    target_w.save(os.path.join(SKIN_DIR, "target-white.png"), "PNG")
    target_b.save(os.path.join(SKIN_DIR, "target-black.png"), "PNG")
    target_w.save(os.path.join(SKIN_DIR, "target.png"), "PNG")

    # 4. VFX di chuyển (trail theo màu phe) & 2 VFX ăn quân (lát cắt / vòng ngắm)
    make_move_trail_vfx("w").save(os.path.join(SKIN_DIR, "fx", "move-white.png"), "PNG")
    make_move_trail_vfx("b").save(os.path.join(SKIN_DIR, "fx", "move-black.png"), "PNG")
    make_capture_slash_vfx().save(os.path.join(SKIN_DIR, "fx", "capture-slash.png"), "PNG")
    make_capture_target_vfx().save(os.path.join(SKIN_DIR, "fx", "capture-target.png"), "PNG")
    # Xóa 2 file cũ move.png / capture.png nếu còn tồn tại
    for old_f in ("move.png", "capture.png"):
        old_p = os.path.join(SKIN_DIR, "fx", old_f)
        if os.path.exists(old_p):
            os.remove(old_p)

    # 5. Ảnh preview Shop 180x180px
    prev_ss = Image.new("RGBA", (360, 360), hex_rgb(FRAME_BG) + (255,))
    sq = 80
    pad = 20
    lt80 = light_tile.resize((sq, sq), Image.Resampling.LANCZOS)
    dt80 = dark_tile.resize((sq, sq), Image.Resampling.LANCZOS)
    for r in range(4):
        for c in range(4):
            prev_ss.paste(lt80 if (r + c) % 2 == 0 else dt80, (pad + c * sq, pad + r * sq))
    demo = [("bk", 0, 0), ("bq", 1, 1), ("wn", 1, 2), ("wp", 2, 1), ("wk", 3, 3)]
    for code, r, c in demo:
        prev_ss.alpha_composite(pieces[code].resize((sq, sq), Image.Resampling.LANCZOS), (pad + c * sq, pad + r * sq))
    tw38 = target_w.resize((38, 38), Image.Resampling.LANCZOS)
    tb38 = target_b.resize((38, 38), Image.Resampling.LANCZOS)
    prev_ss.alpha_composite(tw38, (pad + 2 * sq + 21, pad + 2 * sq + 21))
    prev_ss.alpha_composite(tb38, (pad + 2 * sq + 21, pad + 0 * sq + 21))
    prev_ss.alpha_composite(frame, (0, 0))
    preview = prev_ss.resize((180, 180), Image.Resampling.LANCZOS)
    preview.save(os.path.join(SKIN_DIR, "preview.png"), "PNG")

    # 6. Manifest skin.json
    meta = {
        "id": "minimalist",
        "rarity": "legendary",
        "baseTheme": "light",
        "renderStyle": "vector-sharp",
        "pieces": True,
        "tiles": True,
        "board": {
            "--sq-light": LIGHT_HEX,
            "--sq-dark": DARK_HEX,
            "--sq-sel": SEL_HEX,
            "--last-light": LAST_L_HEX,
            "--last-dark": LAST_D_HEX,
            "--target-dot": TARGET_RED,
            "--capture": TARGET_RED,
            "--board-frame": "url('/art/skins/minimalist/frame.png')",
        },
        "fx": ["move", "capture"],
        "preview": "preview.png",
    }
    with open(os.path.join(SKIN_DIR, "skin.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print("Hoan tat cap nhat skin minimalist V3 (icon chu nhat nghieng 2 lop + move trail + 2 capture VFX)")


if __name__ == "__main__":
    main()
