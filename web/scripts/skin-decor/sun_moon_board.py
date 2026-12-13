"""Sun / Moon Goddess — Vòng 2: Mặt bàn thiên văn 320x320, Props + placements.json, Khung 360x360, Preview 180x180 & skin.json.

Học kỹ thuật từ Horrorfic:
- Mặt bàn khắc chìm đồng tông đá (không vẽ nét sáng gắt cắt mặt quân), giữ tương phản 8x8 rõ ràng.
- 12 cụm prop nhỏ (di tích đền thiên văn Nhật/Nguyệt) đặt lệch về mép/góc giao ô, nằm dưới quân, có tọa độ neo VFX.
- Khung 360x360 viền 20px chuyển sắc Moon (nửa trên bạc lam) <-> Sun (nửa dưới đồng vàng), 4 góc phù điêu + 4 huy hiệu giữa cạnh.
- Xuất thẳng gói hoàn chỉnh vào web/public/art/skins/sun-moon-goddess/ để chạy verify-skin.mjs.

    cd web/scripts/skin-decor && python3 sun_moon_board.py
"""
import json
import math
import os
import random
from PIL import Image
import sun_moon_v4 as pieces_v4

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SKIN_ID = 'sun-moon-goddess'
SKIN_DIR = os.path.join(ROOT, 'web', 'public', 'art', 'skins', SKIN_ID)
PROPS_DIR = os.path.join(SKIN_DIR, 'props')
PIECES_DIR = os.path.join(SKIN_DIR, 'pieces')

HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
LIGHT_COL = HEX('676278')  # L* ~43.0
DARK_COL = HEX('151b2e')   # L* ~10.8 (chênh ~32.2 L*)


def clamp(v):
    return 0 if v < 0 else 255 if v > 255 else int(round(v))


def shift(rgb, delta):
    return (clamp(rgb[0] + delta), clamp(rgb[1] + delta), clamp(rgb[2] + delta))


def mix(c1, c2, t):
    return (
        clamp(c1[0] + (c2[0] - c1[0]) * t),
        clamp(c1[1] + (c2[1] - c1[1]) * t),
        clamp(c1[2] + (c2[2] - c1[2]) * t),
    )


def hsh(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 0xffff


# ------------------------------------------------------------------ 1. Ô chuẩn & Mặt bàn 320x320
def paint_tile(im, ox, oy, base, seed):
    """Vẽ 1 ô đá 40x40: vát mép nhẹ, vân đá dịu, rạn nhỏ tự nhiên."""
    px = im.load()
    rnd = random.Random(seed)
    hi = shift(base, 9)
    lo = shift(base, -9)
    mid_lo = shift(base, -5)
    mid_hi = shift(base, 5)
    for y in range(40):
        for x in range(40):
            c = base
            # Vát mép nhẹ 1px (tạo cảm giác phiến đá ghép)
            if y == 0 and 0 < x < 39:
                c = hi
            elif x == 0 and 0 < y < 39:
                c = mid_hi
            elif (y == 39 and x > 0) or (x == 39 and y > 0):
                c = lo
            else:
                h = hsh(x + ox, y + oy, seed) % 37
                if h == 0:
                    c = mid_lo
                elif h == 1:
                    c = mid_hi
            px[ox + x, oy + y] = c + (255,)
    # 1-2 vệt xước đá rất nhỏ để bề mặt hữu cơ
    for _ in range(rnd.randint(1, 2)):
        sx, sy = rnd.randint(4, 34), rnd.randint(4, 34)
        length = rnd.randint(3, 7)
        dc = mid_lo if rnd.random() < 0.7 else mid_hi
        for i in range(length):
            nx, ny = sx + i, sy + (i // 3)
            if 1 <= nx <= 38 and 1 <= ny <= 38:
                px[ox + nx, oy + ny] = dc + (255,)


def build_tiles_and_board():
    # light.png & dark.png (40x40) cho fallback & verify-skin.mjs
    lt = Image.new('RGBA', (40, 40))
    dk = Image.new('RGBA', (40, 40))
    paint_tile(lt, 0, 0, LIGHT_COL, 101)
    paint_tile(dk, 0, 0, DARK_COL, 202)
    pieces_v4.save_png_raw(lt, os.path.join(SKIN_DIR, 'light.png'))
    pieces_v4.save_png_raw(dk, os.path.join(SKIN_DIR, 'dark.png'))

    # board.png (320x320): 8x8 ô đá + Đài Thiên Văn Nhật-Nguyệt Thực khắc chìm đồng tông!
    board = Image.new('RGBA', (320, 320))
    for by in range(8):
        for bx in range(8):
            even = (bx + by) % 2 == 0
            paint_tile(board, bx * 40, by * 40, LIGHT_COL if even else DARK_COL, 300 + by * 11 + bx)

    px = board.load()
    cx = cy = 159.5

    def engrave(x, y, mode='groove', warm=None):
        """Khắc chìm vào đá theo đúng tông ô đó (học trực tiếp từ Horrorfic: dịu, không che quân)."""
        if not (0 <= x < 320 and 0 <= y < 320):
            return
        r, g, b, _ = px[x, y]
        is_light = ((x // 40) + (y // 40)) % 2 == 0
        if warm is None:
            warm = (y > 159.5)
        tint = (232, 198, 128) if warm else (150, 190, 232)
        if mode == 'groove':
            f = 0.76 if is_light else 0.60
            nr, ng, nb = clamp(r * f), clamp(g * f), clamp(b * f)
        elif mode == 'bevel':
            amt = 0.18 if is_light else 0.14
            nr, ng, nb = mix((r, g, b), tint, amt)
        elif mode == 'band':
            amt = 0.08 if is_light else 0.07
            nr, ng, nb = mix((r, g, b), tint, amt)
        elif mode == 'glyph':
            f = 0.70 if is_light else 0.54
            nr, ng, nb = clamp(r * f), clamp(g * f), clamp(b * f)
        else:
            nr, ng, nb = r, g, b
        px[x, y] = (nr, ng, nb, 255)

    # A. Vành Thiên Văn Hoàng Đạo (r = 86..113) — nền phiến đá khắc nhẹ + 12 phân đoạn
    for y in range(320):
        for x in range(320):
            dx, dy = x - cx, y - cy
            dist = math.hypot(dx, dy)
            if 88.0 <= dist <= 111.0:
                engrave(x, y, 'band')
            if dist <= 40.5:
                engrave(x, y, 'band')

    def draw_circle(rad, mode, t0=0.0, t1=2 * math.pi, step=0.0025):
        seen = set()
        t = t0
        while t <= t1:
            x, y = round(cx + rad * math.cos(t)), round(cy + rad * math.sin(t))
            if (x, y) not in seen:
                seen.add((x, y))
                engrave(x, y, mode)
            t += step

    for rad in (112, 87, 42, 26):
        draw_circle(rad, 'groove')
        draw_circle(rad - 1, 'bevel')

    GLYPHS = [
        ['..#..', '.###.', '#####', '.###.', '..#..'],
        ['.###.', '##...', '##...', '##...', '.###.'],
        ['..#..', '..#..', '#####', '..#..', '..#..'],
        ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
        ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
        ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'],
    ]
    for i in range(12):
        ang = i * (2 * math.pi / 12.0)
        for s in range(88, 112):
            gx = round(cx + s * math.cos(ang))
            gy = round(cy + s * math.sin(ang))
            engrave(gx, gy, 'groove')
            engrave(gx + 1, gy, 'bevel')
        mid_a = ang + math.pi / 12.0
        mx = round(cx + 99.5 * math.cos(mid_a))
        my = round(cy + 99.5 * math.sin(mid_a))
        gl = GLYPHS[i % len(GLYPHS)]
        for j, row in enumerate(gl):
            for k, ch in enumerate(row):
                if ch == '#':
                    engrave(mx + k - 2, my + j - 2, 'glyph')

    for ang in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
        for s in range(46, 84):
            if s % 9 < 6:
                gx = round(cx + s * math.cos(ang))
                gy = round(cy + s * math.sin(ang))
                engrave(gx, gy, 'groove')
                engrave(gx + (0 if abs(math.cos(ang)) > 0.5 else 1), gy + (1 if abs(math.cos(ang)) > 0.5 else 0), 'bevel')

    # Chạm khắc Nhật - Nguyệt Thực ở tâm bàn: nửa dưới 7 tia mặt trời, nửa trên trăng khuyết + sao 4 cánh
    for k in range(7):
        a = math.pi * (0.12 + 0.125 * k)
        for s in range(11, 25):
            rx, ry = round(cx + s * math.cos(a)), round(cy + s * math.sin(a))
            engrave(rx, ry, 'groove', warm=True)
            engrave(rx + 1, ry, 'bevel', warm=True)
    for y in range(134, 160):
        for x in range(142, 178):
            d1 = math.hypot(x - cx, y - (cy - 10))
            d2 = math.hypot(x - (cx + 4.5), y - (cy - 12))
            if 8.5 <= d1 <= 12.5 and d2 > 8.8:
                engrave(x, y, 'groove', warm=False)
                engrave(x - 1, y, 'bevel', warm=False)
    for dx, dy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1), (-2, 0), (2, 0), (0, -2), (0, 2)):
        engrave(round(cx + 6 + dx), round(cy - 11 + dy), 'bevel', warm=False)

    for x in range(12, 308):
        if abs(x - cx) > 115:
            if x % 6 < 4:
                engrave(x, 159, 'groove', warm=False)
                engrave(x, 160, 'bevel', warm=True)

    pieces_v4.save_png_raw(board, os.path.join(SKIN_DIR, 'board.png'))
    return board


# ------------------------------------------------------------------ 2. Props (8 mẫu, 12 vị trí)
PROP_PAL = {
    'K': HEX('0c101e'),  # viền tối / bóng đổ
    'D': HEX('262a3c'),  # đá tối
    'M': HEX('494e63'),  # đá trung
    'L': HEX('74798f'),  # đá sáng
    'H': HEX('9ea3b8'),  # gờ đá sáng
    # Đồng vàng (Sun)
    'g': HEX('7a5526'),
    'G': HEX('b88642'),
    'Y': HEX('e3bc72'),
    'W': HEX('fff1bf'),
    # Bạc lam (Moon)
    'b': HEX('27456e'),
    'B': HEX('4e7cb0'),
    'C': HEX('8cb9e6'),
    'I': HEX('d6ecff'),
}


def make_prop(art, name):
    """Dựng sprite prop pixel art trên canvas 32x32 trong suốt, có bóng đổ tối 1px phía dưới."""
    h = len(art)
    w = max(len(r) for r in art)
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    px = im.load()
    ox = (32 - w) // 2
    oy = (32 - h) // 2
    # Bóng đổ 1px dưới-phải trước
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch not in '. ':
                sx, sy = ox + i + 1, oy + j + 1
                if 0 <= sx < 32 and 0 <= sy < 32:
                    px[sx, sy] = PROP_PAL['K'] + (255,)
    # Thân prop
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch in PROP_PAL:
                px[ox + i, oy + j] = PROP_PAL[ch] + (255,)
    pieces_v4.save_png_raw(im, os.path.join(PROPS_DIR, f'{name}.png'))
    return im


PROP_ARTS = {
    'temple-stones': (
        'Đá vụn đền cổ', 'debris', (16, 16),
        [
            '....KKKK.........',
            '...KHLMMK........',
            '...KDDMDK..KKKK..',
            '....KKKK..KHLLMK.',
            '..........KDDMDK.',
            '.KKKK......KKKK..',
            'KHLLMK....KKKK...',
            'KDMDDK...KLMMK...',
            '.KKKK....KDDDK...',
            '..........KKK....',
        ]
    ),
    'sun-shard': (
        'Mảnh nhật thạch', 'embedded', (16, 15),
        [
            '..........KKK....',
            '.........KGYWK...',
            '........KGGYYK...',
            '.......KMgGggK...',
            '......KLMgGggK...',
            '.....KHLMMgDK....',
            '....KHLMMMDK.....',
            '...KLLDDDDK..KK..',
            '...KDDDDDK..KMK..',
            '....KKKKK....KK..',
        ]
    ),
    'moon-shard': (
        'Mảnh nguyệt thạch', 'embedded', (16, 15),
        [
            '..........KKK....',
            '.........KBCIK...',
            '........KBBCCK...',
            '.......KMbBbbK...',
            '......KLMbBbbK...',
            '.....KHLMMbDK....',
            '....KHLMMMDK.....',
            '...KLLDDDDK..KK..',
            '...KDDDDDK..KMK..',
            '....KKKKK....KK..',
        ]
    ),
    'broken-astrolabe': (
        'Vòng thiên cầu gãy', 'fallen', (15, 16),
        [
            '......KKKKKKKK...',
            '...KKKGYYYYYYGKK.',
            '..KGYGGKKKKKKGYGK',
            '.KGYGK..KKKK..KGG',
            '.KGGK..KggggK..KK',
            '.KggK..KggK......',
            '.KgGK...KK.......',
            '..KgGKK..........',
            '...KKgGKK........',
            '.....KKKK........',
        ]
    ),
    'fallen-crescent': (
        'Mảnh trăng bạc rơi', 'fallen', (15, 16),
        [
            '......KKKKK......',
            '...KKKCIICCK.....',
            '..KCIBBKKKK......',
            '.KCBBK...........',
            '.KBBK.....KK.....',
            '.KbBK....KCIK....',
            '.KbBKK....KK.....',
            '..KbBBKK.........',
            '...KKBBBBKK......',
            '.....KKKKKK......',
        ]
    ),
    'sun-tablet': (
        'Phiến bia mặt trời', 'fallen', (16, 16),
        [
            '...KKKKKKKKKK....',
            '..KHHLLLLLLMMK...',
            '.KHLMMMgGgMMMK...',
            '.KLMggGYWYGgMK...',
            '.KLMMgGYGYggDK...',
            '.KDLMMMgGgMDDK...',
            '..KDDDDDDDDDK....',
            '...KKKKKKKKK.....',
        ]
    ),
    'broken-scepter': (
        'Đoạn trượng nghi lễ', 'fallen', (17, 15),
        [
            '.............KKKK',
            '............KGYWK',
            '...........KGGYYK',
            '..........KgGYYGK',
            '.........KgGKKKK.',
            '........KgGK.....',
            '.......KgGK......',
            '......KMgK.......',
            '.....KDMK........',
            '....KDDK.........',
            '...KDDK..........',
            '....KK...........',
        ]
    ),
    'star-crystal': (
        'Tinh thể sao', 'embedded', (16, 14),
        [
            '........KK.......',
            '.......KCIK......',
            '......KCCCK......',
            '...KKKBBCCBKKK...',
            '..KCIBBCCCCBCIK..',
            '..KBBBbDDDDbBBK..',
            '...KbbDDDDDDbbK..',
            '....KKKKKKKKKK...',
        ]
    ),
}

# 12 cụm prop lệch tâm ô (x, y là góc trên-trái sprite 32x32 trên bàn 320x320)
# Nửa trên (y < 160) thiên về Moon/bạc; nửa dưới (y >= 160) thiên về Sun/vàng đồng.
PLACEMENTS = [
    ('01-temple-stones',    'temple-stones',    24,  28, False),
    ('02-moon-shard',       'moon-shard',      260,  22, False),
    ('03-fallen-crescent',  'fallen-crescent',  24,  66, False),
    ('04-star-crystal',     'star-crystal',    144,  66, False),
    ('05-temple-stones',    'temple-stones',    66, 108, True),
    ('06-moon-shard',       'moon-shard',      222, 106, True),
    ('07-broken-astrolabe', 'broken-astrolabe', 22, 182, False),
    ('08-sun-shard',        'sun-shard',       262, 180, False),
    ('09-sun-tablet',       'sun-tablet',      222, 224, False),
    ('10-broken-scepter',   'broken-scepter',   64, 224, False),
    ('11-temple-stones',    'temple-stones',   144, 266, True),
    ('12-sun-shard',        'sun-shard',       262, 262, True),
]


def build_props():
    os.makedirs(PROPS_DIR, exist_ok=True)
    sprites = {}
    for name, (_, _, _, art) in PROP_ARTS.items():
        sprites[name] = make_prop(art, name)

    layer = Image.new('RGBA', (320, 320), (0, 0, 0, 0))
    items = []
    for pid, name, tx, ty, flip in PLACEMENTS:
        label, ptype, (ax, ay), _ = PROP_ARTS[name]
        sp = sprites[name].transpose(Image.FLIP_LEFT_RIGHT) if flip else sprites[name]
        rax = (31 - ax) if flip else ax
        layer.alpha_composite(sp, (tx, ty))
        items.append({
            'id': pid,
            'sprite': f'props/{name}.png',
            'label': label,
            'placement': ptype,
            'topLeftPx': {'x': tx, 'y': ty},
            'flipX': flip,
            'vfxAnchorInRenderedSpritePx': {'x': rax, 'y': ay},
            'vfxAnchorOnBoardPx': {'x': tx + rax, 'y': ty + ay},
        })

    pieces_v4.save_png_raw(layer, os.path.join(SKIN_DIR, 'props-layer.png'))
    meta = {
        'tileSize': 40,
        'boardSize': {'width': 320, 'height': 320},
        'orientation': 'white',
        'boardOrigin': 'top-left, a8',
        'layers': ['board.png', 'ground-vfx', 'props-layer.png', 'pieces', 'piece-vfx', 'frame.png'],
        'placements': items,
    }
    with open(os.path.join(SKIN_DIR, 'placements.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    return layer


# ------------------------------------------------------------------ 3. Khung 360x360 (viền 20px)
def build_frame():
    """Khung đền thiên văn 360x360, lỗ trong suốt 320x320 tại (20,20).
    Nửa trên mang sắc Moon (đá xanh đêm + bạc lam), nửa dưới mang sắc Sun (đá tối ấm + đồng vàng),
    4 góc khắc phù điêu Mặt Trời / Trăng Khuyết, 4 huy hiệu giữa cạnh.
    """
    im = Image.new('RGBA', (360, 360), (0, 0, 0, 0))
    px = im.load()

    INK = HEX('070912')
    # Tông đá khung (Moon ở trên, Sun ở dưới)
    M_DARK, M_MID, M_HI = HEX('12182b'), HEX('202a45'), HEX('344366')
    S_DARK, S_MID, S_HI = HEX('1d161b'), HEX('2e2329'), HEX('4a3a3d')
    # Nẹp kim loại: bạc lam (Moon) vs đồng vàng (Sun)
    SLV_D, SLV_M, SLV_H, SLV_W = HEX('3b5c8a'), HEX('6e96c7'), HEX('b2d2f2'), HEX('e6f6ff')
    GLD_D, GLD_M, GLD_H, GLD_W = HEX('7d5321'), HEX('bd883c'), HEX('ebd082'), HEX('fff4c4')

    def blend_t(y):
        # 0.0 = Moon (trên), 1.0 = Sun (dưới), chuyển mềm quanh giữa khung y=155..205
        if y <= 155:
            return 0.0
        if y >= 205:
            return 1.0
        return (y - 155) / 50.0

    def rail_cols(y):
        t = blend_t(y)
        return (
            mix(M_DARK, S_DARK, t),
            mix(M_MID, S_MID, t),
            mix(M_HI, S_HI, t),
            mix(SLV_D, GLD_D, t),
            mix(SLV_M, GLD_M, t),
            mix(SLV_H, GLD_H, t),
            mix(SLV_W, GLD_W, t),
        )

    # Bước 1: Tô thanh viền 20px (trừ lỗ giữa 20..339)
    for y in range(360):
        st_d, st_m, st_h, mt_d, mt_m, mt_h, mt_w = rail_cols(y)
        for x in range(360):
            if 20 <= x < 340 and 20 <= y < 340:
                continue
            # Khoảng cách tới biên ngoài (0..19) và biên trong lỗ
            d_out = min(x, 359 - x, y, 359 - y)
            d_in = min(abs(x - 19) if x < 20 else (abs(x - 340) if x >= 340 else 99),
                       abs(y - 19) if y < 20 else (abs(y - 340) if y >= 340 else 99))
            # Vị trí ngang dọc của thanh (k = 0 ở ngoài, 19 ở mép lỗ trong)
            k = d_out
            c = st_m
            if k == 0 or k == 19:
                c = INK
            elif k == 1:
                c = mt_d
            elif k == 2:
                c = mt_h if (x + y) % 2 == 0 else mt_m
            elif k == 3:
                c = mt_d
            elif k == 4 or k == 15:
                c = INK
            elif k == 16:
                c = mt_d
            elif k == 17:
                c = mt_m
            elif k == 18:
                c = st_d
            else:
                # Lõi đá khung (k = 5..14): đục mạch đá theo từng khối dài 24px + vân đá
                along = x if (y < 20 or y >= 340) else y
                if k == 5:
                    c = st_h
                elif k == 14:
                    c = st_d
                else:
                    h = hsh(x, y, 91) % 29
                    c = st_h if h == 0 else st_d if h in (1, 2) else st_m
                    # Khe chia khối đá dọc thanh
                    if along % 24 == 0 and 6 <= k <= 13:
                        c = INK
                    elif along % 24 == 1 and 6 <= k <= 13:
                        c = st_h
                    # Đường chỉ kim loại mảnh chạy chính giữa rãnh (k = 9..10) + hạt thoi mỗi 24px
                    if k in (9, 10) and (along % 24) in (11, 12, 13):
                        c = mt_h if (along % 24 == 12) else mt_d
                    elif k == 9 and (along % 24) in (5, 6, 7, 17, 18, 19):
                        c = mt_d
            px[x, y] = c + (255,)

    def stamp_on_frame(x0, y0, art, pal):
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                if ch in pal:
                    tx, ty = x0 + i, y0 + j
                    if 0 <= tx < 360 and 0 <= ty < 360 and not (20 <= tx < 340 and 20 <= ty < 340):
                        px[tx, ty] = pal[ch] + (255,)

    # Bước 2: 4 Ô phù điêu góc 20x20
    CORNER_MOON = [
        'KKKKKKKKKKKKKKKKKKKK',
        'KddddddddddddddddddK',
        'KdHHHHHHHHHHHHHHHHdK',
        'KdHKKKKKKKKKKKKKKHdK',
        'KdHKssssssssssssKHdK',
        'KdHKssmmHHHHmmssKHdK',
        'KdHKsmHHWWWWmsmsKHdK',
        'KdHKsmHWWsssssssKHdK',
        'KdHKsmHWssssWsssKHdK',
        'KdHKsmHWsssWWWssKHdK',
        'KdHKsmHWssssWsssKHdK',
        'KdHKsmHWWsssssssKHdK',
        'KdHKsmHHWWWHmmssKHdK',
        'KdHKssmmHHHHmmssKHdK',
        'KdHKssssssssssssKHdK',
        'KdHKKKKKKKKKKKKKKHdK',
        'KdHHHHHHHHHHHHHHHHdK',
        'KddddddddddddddddddK',
        'KmmmmmmmmmmmmmmmmmmK',
        'KKKKKKKKKKKKKKKKKKKK',
    ]
    CORNER_SUN = [
        'KKKKKKKKKKKKKKKKKKKK',
        'KddddddddddddddddddK',
        'KdHHHHHHHHHHHHHHHHdK',
        'KdHKKKKKKKKKKKKKKHdK',
        'KdHKsssssHHsssssKHdK',
        'KdHKssHssHHssHssKHdK',
        'KdHKsssHmWWmHsssKHdK',
        'KdHKssssWWWWssssKHdK',
        'KdHKsHHWWWWWWsHsKHdK',
        'KdHKHHWWWWWWWWHHKHdK',
        'KdHKHHWWWWWWWWHHKHdK',
        'KdHKsHHWWWWWWsHsKHdK',
        'KdHKssssWWWWssssKHdK',
        'KdHKsssHmWWmHsssKHdK',
        'KdHKssHssHHssHssKHdK',
        'KdHKsssssHHsssssKHdK',
        'KdHKKKKKKKKKKKKKKHdK',
        'KdHHHHHHHHHHHHHHHHdK',
        'KddddddddddddddddddK',
        'KKKKKKKKKKKKKKKKKKKK',
    ]
    pal_m = {'K': INK, 'd': SLV_D, 'm': SLV_M, 'H': SLV_H, 'W': SLV_W, 's': M_DARK}
    pal_s = {'K': INK, 'd': GLD_D, 'm': GLD_M, 'H': GLD_H, 'W': GLD_W, 's': S_DARK}

    stamp_on_frame(0, 0, CORNER_MOON, pal_m)
    stamp_on_frame(340, 0, [r[::-1] for r in CORNER_MOON], pal_m)
    stamp_on_frame(0, 340, CORNER_SUN, pal_s)
    stamp_on_frame(340, 340, CORNER_SUN, pal_s)

    # Bước 3: 4 Huy hiệu giữa cạnh (Top = Moon, Bottom = Sun, Left/Right = Eclipse)
    CARTOUCHE_H = [
        '........KKKKKKKKKKKKKKKKKKKKKKKKKKKK........',
        '.....KKKddddddddddddddddddddddddddddKKK.....',
        '...KKddHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHddKK...',
        '..KdHHKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKHHdK..',
        '.KdHKsssssssssssssmmHHmmsssssssssssssssKHdK.',
        'KdHKssssssmmmmmssmmWWWWmmssmmmmmssssssssKHdK',
        'KdHKsHHmmHHsssHHmWWWWWWWWmHHsssHHmmHHsssKHdK',
        'KdHKsHHmmHHsssHHmWWWWWWWWmHHsssHHmmHHsssKHdK',
        'KdHKssssssmmmmmssmmWWWWmmssmmmmmssssssssKHdK',
        '.KdHKsssssssssssssmmHHmmsssssssssssssssKHdK.',
        '..KdHHKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKHHdK..',
        '...KKddHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHddKK...',
        '.....KKKddddddddddddddddddddddddddddKKK.....',
        '........KKKKKKKKKKKKKKKKKKKKKKKKKKKK........',
    ]
    stamp_on_frame(158, 3, CARTOUCHE_H, pal_m)
    stamp_on_frame(158, 343, CARTOUCHE_H, pal_s)

    # Huy hiệu dọc ở cạnh trái & phải (nửa trên bạc lam, nửa dưới đồng vàng — giao điểm Nhật/Nguyệt!)
    cw, ch = len(CARTOUCHE_H[0]), len(CARTOUCHE_H)
    for j in range(cw):
        for i in range(ch):
            ch_code = CARTOUCHE_H[i][j]
            pal = pal_m if j < cw // 2 else pal_s
            if ch_code in pal:
                col = pal[ch_code] + (255,)
                px[3 + i, 158 + j] = col
                px[343 + i, 158 + j] = col

    pieces_v4.save_png_raw(im, os.path.join(SKIN_DIR, 'frame.png'))
    return im


# ------------------------------------------------------------------ 4. Preview 180x180 & skin.json
def build_preview(board, props_layer, frame):
    full = Image.new('RGBA', (360, 360), (0, 0, 0, 255))
    full.alpha_composite(board, (20, 20))
    full.alpha_composite(props_layer, (20, 20))
    full.alpha_composite(frame, (0, 0))
    # 4 quân tiêu biểu đúng bố cục chuẩn shop (giống Horrorfic)
    samples = [
        ('bk', 20 + 0 * 40, 20 + 0 * 40),
        ('bq', 20 + 2 * 40, 20 + 0 * 40),
        ('wn', 20 + 1 * 40, 20 + 2 * 40),
        ('wp', 20 + 3 * 40, 20 + 3 * 40),
    ]
    for code, x, y in samples:
        sp = Image.open(os.path.join(PIECES_DIR, f'{code}.png')).convert('RGBA')
        full.alpha_composite(sp, (x, y))
    prev = full.crop((0, 0, 180, 180))
    pieces_v4.save_png_raw(prev, os.path.join(SKIN_DIR, 'preview.png'))
    return prev


def build_manifest():
    manifest = {
        'id': SKIN_ID,
        'rarity': 'legendary',
        'baseTheme': 'dark',
        'pieces': True,
        'boardImage': 'board.png',
        'board': {
            '--sq-light': '#676278',
            '--sq-dark': '#151b2e',
            '--sq-sel': 'rgb(245 196 105 / 40%)',
            '--last-light': 'rgb(225 182 108 / 32%)',
            '--last-dark': 'rgb(138 176 230 / 28%)',
            '--board-frame': f"url('/art/skins/{SKIN_ID}/frame.png')",
        },
        'preview': 'preview.png',
        'fx': ['idle', 'move', 'capture', 'ambient', 'promote', 'result-win', 'result-lose', 'result-draw'],
    }
    with open(os.path.join(SKIN_DIR, 'skin.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')


def build_all():
    os.makedirs(SKIN_DIR, exist_ok=True)
    pieces_v4.build_all(PIECES_DIR)
    board = build_tiles_and_board()
    props_layer = build_props()
    frame = build_frame()
    build_preview(board, props_layer, frame)
    build_manifest()
    print('ok ->', SKIN_DIR)


if __name__ == '__main__':
    build_all()
