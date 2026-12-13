"""Sun / Moon Goddess — Gói tài sản dòng Huyền Thoại (Legendary).

Gồm:
- 12 quân v5 (sun_moon_v5.py): 12 pho tượng thần thoại thiết kế riêng biệt cho Nhật Điện & Nguyệt Điện.
- Mặt bàn Song Giới 320x320 (board.png): nửa trên Nguyệt Giới (đá ánh trăng & sao đêm) chuyển mượt sang
  nửa dưới Nhật Giới (đá cẩm thạch ấm & vân vàng), liên kết bởi Đài Thiên Văn Nhật–Nguyệt Thực nạm kim loại dịu.
- 8 mẫu di tích thần thoại lớn (Nguyệt Nha Kích, Nhật Quang Thương, Thiên Cầu Vỡ, Lư Hương, Cánh Vàng, Đèn Trăng...)
  rải tại 12 vị trí lệch tâm ô (props/ + props-layer.png + placements.json).
- Khung 360x360 chạm trổ pha trăng / cánh nắng + 4 góc phù điêu + 4 huy hiệu Vương Miện / Giao Điểm Nhật Thực.
- Ảnh preview shop 180x180 & skin.json, vượt kiểm định verify-skin.mjs 17/17.

    cd web/scripts/skin-decor && python3 sun_moon_board.py
"""
import json
import math
import os
import random
from PIL import Image
import sun_moon_v5 as pieces_v5

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SKIN_ID = 'sun-moon-goddess'
SKIN_DIR = os.path.join(ROOT, 'web', 'public', 'art', 'skins', SKIN_ID)
PROPS_DIR = os.path.join(SKIN_DIR, 'props')
PIECES_DIR = os.path.join(SKIN_DIR, 'pieces')

HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# Tông Song Giới: Moon (trên) mát xanh-bạc, Sun (dưới) ấm cẩm thạch-đồng;
# Fallback light.png / dark.png dùng sắc giao thoa trung hòa, chênh ~34 L*!
MOON_LIGHT = HEX('636c89')   # L* ~45.8
MOON_DARK  = HEX('11182f')   # L* ~9.7
SUN_LIGHT  = HEX('7a6b65')   # L* ~46.5
SUN_DARK   = HEX('211823')   # L* ~10.9
MID_LIGHT  = HEX('6e6b78')   # L* ~45.6 (cho light.png fallback)
MID_DARK   = HEX('171929')   # L* ~10.3 (cho dark.png fallback)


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


# ------------------------------------------------------------------ 1. Mặt bàn Song Giới 320x320
def paint_tile(im, ox, oy, base, seed, realm='mid'):
    """Vẽ 1 ô đá đền 40x40: vát mép, vân đá tự nhiên, vi sao đêm (Moon) hoặc vân chỉ vàng mảnh (Sun)."""
    px = im.load()
    rnd = random.Random(seed)
    hi = shift(base, 10)
    lo = shift(base, -10)
    mid_lo = shift(base, -5)
    mid_hi = shift(base, 5)
    is_dark = (base[0] + base[1] + base[2]) < 150

    for y in range(40):
        for x in range(40):
            c = base
            if y == 0 and 0 < x < 39:
                c = hi
            elif x == 0 and 0 < y < 39:
                c = mid_hi
            elif (y == 39 and x > 0) or (x == 39 and y > 0):
                c = lo
            else:
                h = hsh(x + ox, y + oy, seed) % 31
                if h == 0:
                    c = mid_lo
                elif h == 1:
                    c = mid_hi
                # Ô tối Nguyệt Giới có những hạt sao đêm cực mảnh & dịu
                elif realm == 'moon' and is_dark and hsh(x + ox, y + oy, seed + 7) % 197 == 0:
                    c = mix(base, (165, 206, 250), 0.34)
                # Ô tối Nhật Giới có những hạt bụi vàng cực mảnh & dịu
                elif realm == 'sun' and is_dark and hsh(x + ox, y + oy, seed + 13) % 211 == 0:
                    c = mix(base, (238, 194, 110), 0.28)
            px[ox + x, oy + y] = c + (255,)

    # Đường mạch đá / kintsugi cực mảnh ở góc ô (không che tâm ô)
    if rnd.random() < 0.65:
        sx = rnd.choice([rnd.randint(3, 10), rnd.randint(28, 34)])
        sy = rnd.choice([rnd.randint(3, 10), rnd.randint(28, 34)])
        length = rnd.randint(4, 8)
        gold_vein = mix(base, (226, 182, 98), 0.22) if realm == 'sun' else mix(base, (148, 192, 238), 0.22)
        for i in range(length):
            nx = sx + i
            ny = sy + (i // 2 if (seed % 2) else -(i // 2))
            if 2 <= nx <= 37 and 2 <= ny <= 37:
                px[ox + nx, oy + ny] = (gold_vein if i % 2 == 0 else mid_lo) + (255,)


def build_tiles_and_board():
    # light.png & dark.png (40x40) cho fallback & verify-skin.mjs
    lt = Image.new('RGBA', (40, 40))
    dk = Image.new('RGBA', (40, 40))
    paint_tile(lt, 0, 0, MID_LIGHT, 101, 'mid')
    paint_tile(dk, 0, 0, MID_DARK, 202, 'mid')
    pieces_v5.save_png_raw(lt, os.path.join(SKIN_DIR, 'light.png'))
    pieces_v5.save_png_raw(dk, os.path.join(SKIN_DIR, 'dark.png'))

    # board.png (320x320): Chuyển sắc Song Giới mượt từ Moon (hàng 0..3) xuống Sun (hàng 4..7)
    board = Image.new('RGBA', (320, 320))
    for by in range(8):
        # t = 0 ở hàng 0..1 (Moon), chuyển mượt ở hàng 2..5, t = 1 ở hàng 6..7 (Sun)
        t = max(0.0, min(1.0, (by - 1.5) / 4.0))
        lt_col = mix(MOON_LIGHT, SUN_LIGHT, t)
        dk_col = mix(MOON_DARK, SUN_DARK, t)
        realm = 'moon' if by < 4 else 'sun'
        for bx in range(8):
            even = (bx + by) % 2 == 0
            paint_tile(board, bx * 40, by * 40, lt_col if even else dk_col, 300 + by * 17 + bx, realm)

    px = board.load()
    cx = cy = 159.5

    GOLD_INLAY = (238, 194, 102)
    SILVER_INLAY = (156, 204, 248)

    def engrave(x, y, mode='groove', warm=None):
        """Khắc chìm & nạm kim loại dịu vào mặt đá: đủ sang trọng Huyền Thoại nhưng không bao giờ che quân!"""
        if not (0 <= x < 320 and 0 <= y < 320):
            return
        r, g, b, _ = px[x, y]
        is_light = ((x // 40) + (y // 40)) % 2 == 0
        if warm is None:
            warm = (y >= 160)
        metal = GOLD_INLAY if warm else SILVER_INLAY
        if mode == 'groove':
            f = 0.72 if is_light else 0.52
            nr, ng, nb = clamp(r * f), clamp(g * f), clamp(b * f)
        elif mode == 'inlay':
            # Chỉ vàng / chỉ bạc nạm trong rãnh đá — điểm nhấn nhận diện dòng Huyền Thoại!
            amt = 0.36 if is_light else 0.30
            nr, ng, nb = mix((r, g, b), metal, amt)
        elif mode == 'inlay_bright':
            amt = 0.46 if is_light else 0.40
            nr, ng, nb = mix((r, g, b), metal, amt)
        elif mode == 'band':
            amt = 0.09 if is_light else 0.08
            nr, ng, nb = mix((r, g, b), metal, amt)
        elif mode == 'glyph':
            amt = 0.30 if is_light else 0.26
            nr, ng, nb = mix((r, g, b), metal, amt)
        else:
            nr, ng, nb = r, g, b
        px[x, y] = (nr, ng, nb, 255)

    # A. Nền đá nâng bậc nhẹ của Vành Hoàng Đạo (r=86..114) & Đĩa Tâm Nhật Thực (r<=43)
    for y in range(320):
        for x in range(320):
            dist = math.hypot(x - cx, y - cy)
            if 87.0 <= dist <= 113.0:
                engrave(x, y, 'band')
            elif dist <= 42.0:
                engrave(x, y, 'band')

    def draw_circle(rad, mode, t0=0.0, t1=2 * math.pi, step=0.0022, warm=None):
        seen = set()
        t = t0
        while t <= t1:
            x, y = round(cx + rad * math.cos(t)), round(cy + rad * math.sin(t))
            if (x, y) not in seen:
                seen.add((x, y))
                engrave(x, y, mode, warm=warm)
            t += step

    # B. Các vòng tròn thiên văn nạm vàng (nửa Sun) & nạm bạc (nửa Moon)
    for rad in (114, 86, 43):
        draw_circle(rad, 'groove')
        draw_circle(rad - 1, 'inlay')
    # Vòng nhật thực kép ở trung tâm (r=27..28) — tỏa ánh vàng dưới / ánh bạc trên
    draw_circle(28, 'groove')
    draw_circle(27, 'inlay_bright')
    draw_circle(26, 'inlay')

    # C. 12 cung Hoàng Đạo dọc vành ngoài + ký tự thiên văn nạm kim loại
    GLYPHS = [
        ['..#..', '.###.', '#####', '.###.', '..#..'],  # Mặt trời
        ['.###.', '##...', '##...', '##...', '.###.'],  # Trăng khuyết
        ['..#..', '..#..', '#####', '..#..', '..#..'],  # Ngôi sao
        ['.###.', '#...#', '#.#.#', '#...#', '.###.'],  # Nhật thực
        ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],  # Chòm sao
        ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'],  # Kim cương thiên văn
    ]
    for i in range(12):
        ang = i * (2 * math.pi / 12.0)
        for s in range(87, 114):
            gx = round(cx + s * math.cos(ang))
            gy = round(cy + s * math.sin(ang))
            engrave(gx, gy, 'groove')
            engrave(gx + 1, gy, 'inlay')
        mid_a = ang + math.pi / 12.0
        mx = round(cx + 100.0 * math.cos(mid_a))
        my = round(cy + 100.0 * math.sin(mid_a))
        gl = GLYPHS[i % len(GLYPHS)]
        for j, row in enumerate(gl):
            for k, ch in enumerate(row):
                if ch == '#':
                    engrave(mx + k - 2, my + j - 2, 'glyph')

    # D. 8 tia la bàn thiên văn giữa đĩa tâm và vành ngoài (4 tia chính dài + 4 tia phụ ngắn)
    for idx in range(8):
        ang = idx * (math.pi / 4.0)
        r_start = 45 if idx % 2 == 0 else 56
        r_end = 84 if idx % 2 == 0 else 76
        for s in range(r_start, r_end):
            gx = round(cx + s * math.cos(ang))
            gy = round(cy + s * math.sin(ang))
            engrave(gx, gy, 'groove')
            engrave(gx + (0 if abs(math.cos(ang)) > 0.5 else 1), gy + (1 if abs(math.cos(ang)) > 0.5 else 0), 'inlay')

    # E. PHÙ ĐIÊU NHẬT – NGUYỆT GIAO HÒA NGAY TÂM BÀN (r <= 25)
    # Đường xích đạo phân giới ngang tâm đĩa
    for x in range(136, 184):
        engrave(x, 159, 'inlay_bright', warm=False)
        engrave(x, 160, 'inlay_bright', warm=True)
    # Nửa dưới: Mặt Trời 7 tia nạm vàng đồng rực dịu
    for k in range(7):
        a = math.pi * (0.10 + 0.133 * k)
        for s in range(8, 25):
            rx, ry = round(cx + s * math.cos(a)), round(cy + s * math.sin(a))
            engrave(rx, ry, 'inlay_bright' if s < 17 else 'inlay', warm=True)
            engrave(rx + 1, ry, 'groove', warm=True)
    # Vòng bán nguyệt mặt trời tâm (r <= 9, y >= 160)
    for y in range(160, 171):
        for x in range(149, 171):
            if math.hypot(x - cx, y - cy) <= 8.5:
                engrave(x, y, 'inlay_bright', warm=True)
    # Nửa trên: Vầng Trăng Khuyết nạm bạc lam + Ngôi Sao 4 cánh
    for y in range(135, 160):
        for x in range(142, 178):
            d1 = math.hypot(x - (cx - 2), y - (cy - 10))
            d2 = math.hypot(x - (cx + 3.5), y - (cy - 12))
            if 7.5 <= d1 <= 12.2 and d2 > 8.6:
                engrave(x, y, 'inlay_bright', warm=False)
                engrave(x, y + 1, 'groove', warm=False)
    for dx, dy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1), (-2, 0), (2, 0), (0, -2), (0, 2), (-3, 0), (3, 0), (0, -3), (0, 3)):
        engrave(round(cx + 8 + dx), round(cy - 12 + dy), 'inlay_bright', warm=False)

    # F. Đường Xích Đạo giao giới chạy ra hai biên trái/phải + 4 góc chạm hoa văn thiên văn
    for x in range(6, 314):
        if abs(x - cx) > 116:
            engrave(x, 158, 'groove', warm=False)
            engrave(x, 159, 'inlay', warm=False)
            engrave(x, 160, 'inlay', warm=True)
            engrave(x, 161, 'groove', warm=True)

    # 4 góc bàn cờ chạm cung tròn góc nạm bạc (trên) / vàng (dưới) để 4 góc bàn có hồn!
    corners = [(0, 0, False), (319, 0, False), (0, 319, True), (319, 319, True)]
    for kx, ky, is_warm in corners:
        for y in range(max(0, ky - 36), min(320, ky + 37)):
            for x in range(max(0, kx - 36), min(320, kx + 37)):
                d = math.hypot(x - kx, y - ky)
                if 27.5 <= d <= 28.8 or 34.5 <= d <= 35.5:
                    engrave(x, y, 'inlay', warm=is_warm)
                elif 28.8 < d <= 29.8:
                    engrave(x, y, 'groove', warm=is_warm)

    pieces_v5.save_png_raw(board, os.path.join(SKIN_DIR, 'board.png'))
    return board


# ------------------------------------------------------------------ 2. 8 Mẫu Di Tích Thần Thoại Lớn (12 vị trí)
PROP_PAL = {
    'K': HEX('090c18'),  # viền / bóng đổ
    'D': HEX('23283b'),  # đá tối
    'M': HEX('484f66'),  # đá trung
    'L': HEX('757c94'),  # đá sáng
    'H': HEX('a5acc2'),  # gờ sáng
    # Vàng đồng Nhật Điện
    'r': HEX('7a3c19'),
    'g': HEX('996628'),
    'G': HEX('cf963e'),
    'Y': HEX('f2c96c'),
    'W': HEX('fff5c4'),
    # Bạc lam Nguyệt Điện
    'd': HEX('1a3154'),
    'b': HEX('2f558a'),
    'B': HEX('598bc4'),
    'C': HEX('9bc6f0'),
    'I': HEX('e2f4ff'),
}


def make_prop(art, name):
    """Dựng sprite di tích pixel art trên canvas 36x36 trong suốt, bóng đổ 1px phía dưới-phải."""
    h = len(art)
    w = max(len(r) for r in art)
    im = Image.new('RGBA', (36, 36), (0, 0, 0, 0))
    px = im.load()
    ox = (36 - w) // 2
    oy = (36 - h) // 2
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch not in '. ':
                sx, sy = ox + i + 1, oy + j + 1
                if 0 <= sx < 36 and 0 <= sy < 36:
                    px[sx, sy] = PROP_PAL['K'] + (255,)
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch in PROP_PAL:
                px[ox + i, oy + j] = PROP_PAL[ch] + (255,)
    pieces_v5.save_png_raw(im, os.path.join(PROPS_DIR, f'{name}.png'))
    return im


PROP_ARTS = {
    'lunar-glaive': (
        'Nguyệt Nha Kích', 'fallen', (22, 13),
        [
            '..............KKKKKK......',
            '............KKCIICBBK.....',
            '...........KCIBBKKKK......',
            '..........KCBBK..KK.......',
            '..........KBBK..KCIK......',
            '.........KdbBK...KK.......',
            '........KdbBKK............',
            '.......KdbK.KKBKK.........',
            '......KdbK....KKKK........',
            '.....KdbK.................',
            '....KdbK..................',
            '...KDbK...................',
            '..KDDK....................',
            '...KK.....................',
        ]
    ),
    'solar-halberd': (
        'Nhật Quang Thương', 'fallen', (23, 12),
        [
            '.................KK.......',
            '................KYWK......',
            '..............KKGYYWK.....',
            '.............KGYWWYYK.....',
            '............KgGYYYYGK.....',
            '...........KgGKKGGKK......',
            '..........KgGK..KK........',
            '.........KgGK.............',
            '........KgGK..............',
            '.......KrgK...............',
            '......KMgK................',
            '.....KDMK.................',
            '....KDDK..................',
            '.....KK...................',
        ]
    ),
    'shattered-astrolabe': (
        'Thiên Cầu Bạc Vỡ', 'fallen', (18, 18),
        [
            '......KKKKKKKKK...........',
            '...KKKBCCCCCCBBKK.........',
            '..KBCBBKKKKKKKBCBK........',
            '.KBCBK..KKKK...KBBK.......',
            '.KBBK..KCIICK...KK........',
            '.KbBK..KCIIBK.............',
            '.KbBK...KKKK.....KK.......',
            '..KbbK..........KCK.......',
            '...KKbBKK.......KK........',
            '.....KKBBKK...............',
            '.......KKKK...............',
        ]
    ),
    'sun-brazier': (
        'Lư Hương Thái Dương Nứt', 'embedded', (18, 16),
        [
            '.......KK..KK.............',
            '......KYWKKWYK............',
            '.....KGYWWWWYGK...........',
            '...KKKgGYYYYGgKKK.........',
            '..KHLLMgGGGGgMLLHK........',
            '..KDLMMggggggMMLDK........',
            '...KDDMMggggMMDDK.........',
            '....KDDDDMMDDDDK..........',
            '.....KKKKKKKKKK...........',
        ]
    ),
    'golden-wing-relic': (
        'Mảnh Cánh Nhật Thần', 'fallen', (18, 17),
        [
            '...........KKKKKK.........',
            '........KKKGYYYYWK........',
            '......KKGYYYYWWYYK........',
            '....KKGYYGGYYYYGK.........',
            '...KGYGGKKGGYYGK..........',
            '..KgGGK..KggGGK...........',
            '..KgGK...KggK.............',
            '...KK.....KK..............',
        ]
    ),
    'moon-lantern': (
        'Đèn Trăng Đổ', 'fallen', (19, 17),
        [
            '............KKKK..........',
            '..........KKBCCC K........'.replace(' ', ''),
            '........KKBCIIICBK........',
            '......KKbBCIIIIBCK........',
            '.....KDbBBCIIIBbK.........',
            '....KDDbBBCCCCbK..........',
            '....KDDDbBBBBbK...........',
            '.....KDDKKKKKK............',
            '......KK..................',
        ]
    ),
    'star-crystal': (
        'Cụm Tinh Thể Sao', 'embedded', (18, 16),
        [
            '.........KK...............',
            '........KCIK..............',
            '.......KCCIK...KK.........',
            '....KKKBBCCBK.KCIK........',
            '...KCIBBCCCCBKCCBK........',
            '..KBBBbBCCCCbBBbK.........',
            '..KbbDDDDbDDDDbbK.........',
            '...KKKKKKKKKKKKK..........',
        ]
    ),
    'temple-stones': (
        'Đá Đền Khảm Vàng Bạc', 'debris', (18, 18),
        [
            '....KKKK..................',
            '...KHLMMK.................',
            '...KDMYDK...KKKK..........',
            '....KKKK...KHLLMK.........',
            '...........KDMMDK.........',
            '.KKKK.......KKKK..........',
            'KHLLMK.....KKKK...........',
            'KDMCDK....KLMMK...........',
            '.KKKK.....KDDDK...........',
            '...........KKK............',
        ]
    ),
}

# 12 vị trí di tích đặt lệch về góc/mép giao ô (canvas 36x36 đặt trên 320x320)
PLACEMENTS = [
    ('01-temple-stones',       'temple-stones',       22,  26, False),
    ('02-lunar-glaive',        'lunar-glaive',       256,  18, False),
    ('03-moon-lantern',        'moon-lantern',        18,  64, False),
    ('04-star-crystal',        'star-crystal',       142,  64, False),
    ('05-shattered-astrolabe', 'shattered-astrolabe', 62, 102, False),
    ('06-temple-stones',       'temple-stones',      222, 106, True),
    ('07-golden-wing-relic',   'golden-wing-relic',   18, 182, False),
    ('08-sun-brazier',         'sun-brazier',        260, 178, False),
    ('09-solar-halberd',       'solar-halberd',      218, 220, False),
    ('10-temple-stones',       'temple-stones',       64, 226, False),
    ('11-sun-brazier',         'sun-brazier',        142, 264, True),
    ('12-golden-wing-relic',   'golden-wing-relic',  260, 262, True),
]


def build_props():
    os.makedirs(PROPS_DIR, exist_ok=True)
    sprites = {name: make_prop(art, name) for name, (_, _, _, art) in PROP_ARTS.items()}
    layer = Image.new('RGBA', (320, 320), (0, 0, 0, 0))
    items = []
    for pid, name, tx, ty, flip in PLACEMENTS:
        label, ptype, (ax, ay), _ = PROP_ARTS[name]
        sp = sprites[name].transpose(Image.FLIP_LEFT_RIGHT) if flip else sprites[name]
        rax = (35 - ax) if flip else ax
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
    pieces_v5.save_png_raw(layer, os.path.join(SKIN_DIR, 'props-layer.png'))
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


# ------------------------------------------------------------------ 3. Khung Huyền Thoại 360x360 (viền 20px)
def build_frame():
    """Khung Thánh Điện Nhật – Nguyệt Thực 360x360, lỗ trong suốt 320x320 tại (20,20).
    - Nửa trên (Moon): đá hắc diệu khảm bạc lam + họa tiết chuỗi pha trăng (crescent -> half -> full) dọc thanh viền.
    - Nửa dưới (Sun): đá đồng cổ khảm vàng ròng + họa tiết tia nắng & vảy cánh hoàng kim dọc thanh viền.
    - 4 góc 20x20 chạm phù điêu Nguyệt Thần / Nhật Thần nạm ngọc.
    - 4 huy hiệu giữa cạnh: Vương Miện Nguyệt Thần (Top), Vương Miện Nhật Thần (Bottom), Ấn Nhật Thực Giao Hòa (Left/Right).
    """
    im = Image.new('RGBA', (360, 360), (0, 0, 0, 0))
    px = im.load()

    INK = HEX('060811')
    M_DARK, M_MID, M_HI = HEX('101629'), HEX('1d2845'), HEX('334570')
    S_DARK, S_MID, S_HI = HEX('201518'), HEX('342326'), HEX('543a38')
    SLV_D, SLV_M, SLV_H, SLV_W = HEX('385d91'), HEX('6d9bd1'), HEX('b8d9f8'), HEX('eaf8ff')
    GLD_D, GLD_M, GLD_H, GLD_W = HEX('8a571c'), HEX('cf9238'), HEX('f5d682'), HEX('fff8cc')

    def blend_t(y):
        if y <= 154:
            return 0.0
        if y >= 206:
            return 1.0
        return (y - 154) / 52.0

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

    # Bước 1: Thanh viền điêu khắc có hoa văn thiên văn chạy lặp dọc 4 cạnh
    for y in range(360):
        st_d, st_m, st_h, mt_d, mt_m, mt_h, mt_w = rail_cols(y)
        is_sun = y >= 180
        for x in range(360):
            if 20 <= x < 340 and 20 <= y < 340:
                continue
            k = min(x, 359 - x, y, 359 - y)
            along = x if (y < 20 or y >= 340) else y
            c = st_m
            if k == 0 or k == 19:
                c = INK
            elif k == 1:
                c = mt_d
            elif k == 2:
                # Viền kim loại chạm hạt ngọc nhịp đều
                c = mt_w if (along % 10 == 5) else (mt_h if (x + y) % 2 == 0 else mt_m)
            elif k == 3:
                c = mt_d
            elif k == 4 or k == 15:
                c = INK
            elif k == 16:
                c = mt_h if (along % 8 == 0) else mt_d
            elif k == 17:
                c = mt_m
            elif k == 18:
                c = st_d
            else:
                # Lõi chạm nổi 10px (k=5..14): hoa văn Pha Trăng (Moon) & Hoa văn Tia Nắng / Cánh Vàng (Sun)
                p = along % 20
                if k == 5:
                    c = st_h
                elif k == 14:
                    c = st_d
                else:
                    h = hsh(x, y, 91) % 27
                    c = st_h if h == 0 else st_d if h in (1, 2) else st_m
                    if p == 0:
                        c = INK
                    elif p == 1:
                        c = st_h
                    elif not is_sun:
                        # Họa tiết Pha Trăng & Sao 4 cánh trên nửa Moon
                        if (k == 9 or k == 10) and p in (4, 5, 15, 16):
                            c = mt_d
                        elif p == 10 and k in (8, 9, 10, 11):
                            c = mt_w if k in (9, 10) else mt_h
                        elif k in (9, 10) and p in (9, 11):
                            c = mt_h
                        elif k in (7, 12) and p in (9, 10, 11):
                            c = mt_d
                    else:
                        # Họa tiết Tia Nắng & Cánh Hoàng Kim trên nửa Sun
                        if k in (9, 10) and p in (3, 4, 5, 15, 16, 17):
                            c = mt_m
                        elif p in (9, 10, 11) and k in (8, 9, 10, 11):
                            c = mt_w if (p == 10 and k in (9, 10)) else mt_h
                        elif (p == 8 or p == 12) and k in (7, 9, 10, 12):
                            c = mt_d
                        elif (p == 10) and k in (7, 12):
                            c = mt_h
            px[x, y] = c + (255,)

    def stamp_on_frame(x0, y0, art, pal):
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                if ch in pal:
                    tx, ty = x0 + i, y0 + j
                    if 0 <= tx < 360 and 0 <= ty < 360 and not (20 <= tx < 340 and 20 <= ty < 340):
                        px[tx, ty] = pal[ch] + (255,)

    # Bước 2: 4 Ô góc 20x20 điêu khắc Huy Hiệu Nhật/Nguyệt nạm ngọc
    CORNER_MOON = [
        'KKKKKKKKKKKKKKKKKKKK',
        'KddddddddddddddddddK',
        'KdHHHHHHHHHHHHHHHHdK',
        'KdHWKKKKKKKKKKKKWHdK',
        'KdHKssssssssssssKHdK',
        'KdHKssmmHHHHmmssKHdK',
        'KdHKsmHHWWWWmmssKHdK',
        'KdHKsmHWWssssWssKHdK',
        'KdHKsmHWssssWWWssHdK',
        'KdHKsmHWsssWWWWWKHdK',
        'KdHKsmHWssssWWWssHdK',
        'KdHKsmHWWssssWssKHdK',
        'KdHKsmHHWWWWmmssKHdK',
        'KdHKssmmHHHHmmssKHdK',
        'KdHKssssssssssssKHdK',
        'KdHWKKKKKKKKKKKKWHdK',
        'KdHHHHHHHHHHHHHHHHdK',
        'KddddddddddddddddddK',
        'KmmmmmmmmmmmmmmmmmmK',
        'KKKKKKKKKKKKKKKKKKKK',
    ]
    CORNER_SUN = [
        'KKKKKKKKKKKKKKKKKKKK',
        'KddddddddddddddddddK',
        'KdHHHHHHHHHHHHHHHHdK',
        'KdHWKKKKKKKKKKKKWHdK',
        'KdHKsssssHHsssssKHdK',
        'KdHKssHssWWssHssKHdK',
        'KdHKsssHmWWmHsssKHdK',
        'KdHKssssWWWWssssKHdK',
        'KdHKsHHWWWWWWsHsKHdK',
        'KdHKHWWWWWWWWWWKHHdK',
        'KdHKHWWWWWWWWWWKHHdK',
        'KdHKsHHWWWWWWsHsKHdK',
        'KdHKssssWWWWssssKHdK',
        'KdHKsssHmWWmHsssKHdK',
        'KdHKssHssWWssHssKHdK',
        'KdHKsssssHHsssssKHdK',
        'KdHWKKKKKKKKKKKKWHdK',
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

    # Bước 3: 4 Huy hiệu Vương Miện / Giao Điểm Nhật Thực lớn hơn (54x16) cực sang trọng!
    CROWN_MOON_H = [
        '..........KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........',
        '......KKKKddddddddddddddddddddddddddddddddddKKKK......',
        '....KKddHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHddKK....',
        '..KKdHHKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKHHdKK..',
        '.KdHKsssssHHmmssssssssmHHHHHHmssssssssmmHHsssssssKHdK.',
        'KdHKssssHHWWmmssssssmmHHWWWWWWmmssssssmmWWHHssssssKHdK',
        'KdHKssHHWWsssssssssmHHWWsssssWWHmsssssssssWWHHssssKHdK',
        'KdHKsHWWmmHHmmHHmmmHHWWssWWWssWWHmmmHHmmHHmmWWHsssKHdK',
        'KdHKsHWWmmHHmmHHmmmHHWWssWWWssWWHmmmHHmmHHmmWWHsssKHdK',
        'KdHKssHHWWsssssssssmHHWWsssssWWHmsssssssssWWHHssssKHdK',
        'KdHKssssHHWWmmssssssmmHHWWWWWWmmssssssmmWWHHssssssKHdK',
        '.KdHKsssssHHmmssssssssmHHHHHHmssssssssmmHHsssssssKHdK.',
        '..KKdHHKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKHHdKK..',
        '....KKddHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHddKK....',
        '......KKKKddddddddddddddddddddddddddddddddddKKKK......',
        '..........KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........',
    ]
    CROWN_SUN_H = [
        '..........KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........',
        '......KKKKddddddddddddddddddddddddddddddddddKKKK......',
        '....KKddHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHddKK....',
        '..KKdHHKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKHHdKK..',
        '.KdHKssssssHHmsssssssmmHWWWWWHmmsssssssmHHsssssssKHdK.',
        'KdHKssssmHHWWmsssssmmHHWWWWWWWHHmmsssssmWWHHmsssssKHdK',
        'KdHKssmHHWWmmHHmmmHHWWWWWWWWWWWWWHHmmmHHmmWWHHmsssKHdK',
        'KdHKsHHWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWHHssKHdK',
        'KdHKsHHWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWHHssKHdK',
        'KdHKssmHHWWmmHHmmmHHWWWWWWWWWWWWWHHmmmHHmmWWHHmsssKHdK',
        'KdHKssssmHHWWmsssssmmHHWWWWWWWHHmmsssssmWWHHmsssssKHdK',
        '.KdHKssssssHHmsssssssmmHWWWWWHmmsssssssmHHsssssssKHdK.',
        '..KKdHHKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKHHdKK..',
        '....KKddHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHddKK....',
        '......KKKKddddddddddddddddddddddddddddddddddKKKK......',
        '..........KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK..........',
    ]
    stamp_on_frame(153, 2, CROWN_MOON_H, pal_m)
    stamp_on_frame(153, 342, CROWN_SUN_H, pal_s)

    # Hai Huy hiệu Giao Điểm Nhật–Nguyệt Thực ở giữa cạnh trái & phải (16x54): nửa trên Moon, nửa dưới Sun, tâm Nhật Thực!
    cw, ch = len(CROWN_SUN_H[0]), len(CROWN_SUN_H)
    for j in range(cw):
        for i in range(ch):
            src = CROWN_MOON_H if j < cw // 2 else CROWN_SUN_H
            ch_code = src[i][j]
            pal = pal_m if j < cw // 2 else pal_s
            if ch_code in pal:
                col = pal[ch_code] + (255,)
                px[2 + i, 153 + j] = col
                px[342 + i, 153 + j] = col

    pieces_v5.save_png_raw(im, os.path.join(SKIN_DIR, 'frame.png'))
    return im


# ------------------------------------------------------------------ 4. Preview Shop 180x180 & skin.json
def build_preview(board, props_layer, frame):
    full = Image.new('RGBA', (360, 360), (0, 0, 0, 255))
    full.alpha_composite(board, (20, 20))
    full.alpha_composite(props_layer, (20, 20))
    full.alpha_composite(frame, (0, 0))
    # 4 quân tiêu biểu v5 trong khung shop 180x180 (có cả Nữ Thần Sun/Moon & Chiến Mã!)
    samples = [
        ('bk', 20 + 0 * 40, 20 + 0 * 40),
        ('bq', 20 + 2 * 40, 20 + 0 * 40),
        ('wq', 20 + 1 * 40, 20 + 2 * 40),
        ('wp', 20 + 3 * 40, 20 + 3 * 40),
    ]
    for code, x, y in samples:
        sp = Image.open(os.path.join(PIECES_DIR, f'{code}.png')).convert('RGBA')
        full.alpha_composite(sp, (x, y))
    prev = full.crop((0, 0, 180, 180))
    pieces_v5.save_png_raw(prev, os.path.join(SKIN_DIR, 'preview.png'))
    return prev


def build_manifest():
    manifest = {
        'id': SKIN_ID,
        'rarity': 'legendary',
        'baseTheme': 'dark',
        'pieces': True,
        'boardImage': 'board.png',
        'board': {
            '--sq-light': '#6e6b78',
            '--sq-dark': '#171929',
            '--sq-sel': 'rgb(245 196 105 / 40%)',
            '--last-light': 'rgb(232 184 96 / 34%)',
            '--last-dark': 'rgb(122 178 240 / 30%)',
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
    pieces_v5.build_all(PIECES_DIR)
    board = build_tiles_and_board()
    props_layer = build_props()
    frame = build_frame()
    build_preview(board, props_layer, frame)
    build_manifest()
    print('ok ->', SKIN_DIR)


if __name__ == '__main__':
    build_all()
