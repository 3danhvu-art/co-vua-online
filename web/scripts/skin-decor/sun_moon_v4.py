"""Sun / Moon Goddess — Bộ quân v4 (chuẩn sản xuất 40x40px).

Học hỏi cấu trúc tượng/nhân vật, vân đá và tương phản từ Horrorfic:
- Tốt (P): tượng hộ vệ nhỏ gọn (cao y=12..36, đế rộng 18px) với mũ trùm uốn tròn, mắt sáng, ấn mini trên đỉnh.
- Tượng (B): tư tế mũ chóp nhọn cao + rãnh chéo phát sáng đặc trưng của Bishop + áo choàng xếp nếp.
- Hậu (Q): nữ thần vương miện cao kiêu sa (5 tia nắng / đôi sừng trăng ôm sao), mũ trùm oval, eo thon, váy xòe.
- Vua (K): Nhật Đế / Nguyệt Đế uy nghi, vương miện thập tự có vành răng, giáp vai xiên + áo choàng xòe rộng + ấn ngực.
- Xe (R): tháp đền 3 lỗ châu mai + cổng vòm sâu chứa ấn Nhật/Nguyệt + mạch đá & vết nứt phát sáng.
- Mã (N): chiến mã đá khắc + giáp đầu + mắt sáng + bờm lửa/sao nhiều tầng, đồng bộ bệ đền.

Ghi ra docs/design/art/skins/sun-moon-goddess/v4/ (và dùng chung khi xuất gói skin).
"""
import os
import random
import struct
import zlib
from PIL import Image
import sun_moon as v2


def save_png_raw(img, path):
    """Ghi PNG RGBA 8-bit chuẩn với filter=0 cho mỗi dòng (tương thích verify-skin.mjs & mọi trình duyệt)."""
    rgba = img.convert('RGBA')
    w, h = rgba.size
    raw = rgba.tobytes()
    stride = w * 4
    scanlines = b''.join(b'\x00' + raw[y * stride:(y + 1) * stride] for y in range(h))

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(scanlines, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)

OUT = os.path.join(v2.SRC, 'v4')
HEX = v2.HEX
CODE = {'sun': 'w', 'moon': 'b'}
CX = 19.5

# Bảng màu v4: mỗi cặp w/b chênh >= 31 L* trung bình toàn sprite (đạt chuẩn >= 28 của verify-skin.mjs)
# Sun: đá ngà cẩm thạch ấm + vàng nhật kim; Moon: đá hắc diệu xanh chàm + ánh bạc lam.
PAL = {
    'sun': dict(zip(
        'OGSMLHVXYZW',
        '2b1912 845934 c99b5e ecd1a0 f7e7c2 fff8e0 fffef2 cf7e24 f6b43c ffd65e fff7c2'.split()
    )),
    'moon': dict(zip(
        'OGSMLHVXYZW',
        '060913 0d1426 172440 273c60 446696 7ea1cc cbe2fa 184884 3482d6 5aaaf2 e0f5ff'.split()
    )),
}


def hsh(x, y, n=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (n * 83492791)) & 0xffff


def row_mask(rows):
    return {(x, y) for y, (a, b) in rows.items() for x in range(a, b + 1)}


def hw_rows(spec):
    rows = {}
    for y0, y1, h0, h1 in spec:
        for y in range(y0, y1 + 1):
            t = 0.0 if y1 == y0 else (y - y0) / (y1 - y0)
            hw = round(h0 + (h1 - h0) * t)
            rows[y] = (20 - hw, 19 + hw)
    return rows


def ellipse(cx, cy, rx, ry):
    out = set()
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                out.add((x, y))
    return out


def shade(grid, mask, dither=True):
    """Đánh khối ánh sáng trái-trên: H mép trên, L trái, M giữa, S phải, G mép dưới."""
    if not mask:
        return
    xs = [p[0] for p in mask]
    ys = [p[1] for p in mask]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    hw, hh = max(1.0, (x1 - x0) / 2.0), max(1.0, (y1 - y0) / 2.0)
    mx, my = (x0 + x1) / 2.0, (y0 + y1) / 2.0
    for (x, y) in mask:
        if (x, y - 1) not in mask:
            role = 'H'
        elif (x, y + 1) not in mask:
            role = 'G'
        else:
            v = -((x - mx) / hw) * 0.72 - ((y - my) / hh) * 0.25
            role = 'L' if v > 0.34 else 'M' if v > -0.22 else 'S'
            if dither:
                for thr, a, b in ((0.34, 'L', 'M'), (-0.22, 'M', 'S')):
                    if abs(v - thr) < 0.07 and (x + y) % 2 == 0:
                        role = b if role == a else a
        if (x - 1, y) not in mask and role in ('M', 'S'):
            role = 'L'
        if (x + 1, y) not in mask and role in ('M', 'L'):
            role = 'S'
        grid[(x, y)] = role


def stone(grid, mask, seed, density=21):
    """Vân đá phong hóa thưa, giống chất liệu tượng đá của Horrorfic."""
    for (x, y) in mask:
        r = grid.get((x, y))
        h = hsh(x, y, seed) % density
        if r == 'M' and h == 0:
            grid[(x, y)] = 'S'
        elif r == 'M' and h == 1:
            grid[(x, y)] = 'L'
        elif r == 'S' and h == 2:
            grid[(x, y)] = 'G'
        elif r == 'L' and h == 3:
            grid[(x, y)] = 'H'


def stamp(grid, x0, y0, art, over=True):
    for j, line in enumerate(art):
        for i, ch in enumerate(line):
            if ch not in '. ':
                if over or (x0 + i, y0 + j) not in grid:
                    grid[(x0 + i, y0 + j)] = ch


def crack(grid, x, y, n, seed, drift=0.55):
    """Vết nứt phát sáng mỏng bám vào thân đá."""
    rnd = random.Random(seed)
    pts = []
    for _ in range(n):
        if grid.get((x, y)) in ('M', 'S', 'L', 'G', 'H'):
            pts.append((x, y))
        y += 1
        if rnd.random() < drift:
            x += rnd.choice((-1, 1))
    for i, p in enumerate(pts):
        grid[p] = 'W' if i == 0 else 'Z' if i % 3 else 'Y'


def outline(grid):
    """Viền 1px ngoài cùng, đảm bảo không chạm biên x=0,39 hoặc y=0,39."""
    add = []
    for (x, y) in grid:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if (qx, qy) not in grid and 1 <= qx <= 38 and 1 <= qy <= 38:
                add.append((qx, qy))
    for q in add:
        grid[q] = 'O'


def rim_light_moon(grid):
    """Viền sáng mảnh ở mép trên-trái cho phe Moon để tách rõ trên ô tối."""
    promote = []
    for (x, y), r in grid.items():
        if r in ('M', 'S', 'G') and (grid.get((x, y - 1)) == 'O' or grid.get((x - 1, y)) == 'O'):
            promote.append((x, y))
    for p in promote:
        grid[p] = 'L' if grid[p] in ('M', 'S') else 'M'


def render(side, grid):
    im = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    pal = PAL[side]
    for (x, y), role in grid.items():
        if 1 <= x <= 38 and 1 <= y <= 38:
            im.putpixel((x, y), HEX(pal[role]) + (255,))
    return im


def plinth(grid, hw_bot=13, hw_top=10, compact=False):
    """Bệ đá chạm khắc dùng chung; compact=True dành cho Tốt."""
    if compact:
        b = row_mask({y: (20 - hw_bot, 19 + hw_bot) for y in (32, 33, 34, 35)})
        n = row_mask({31: (20 - hw_top, 19 + hw_top)})
        shade(grid, n, dither=False)
        shade(grid, b, dither=False)
        for x in range(20 - hw_bot, 20 + hw_bot):
            grid[(x, 32)] = 'H'
            grid[(x, 35)] = 'G'
        stamp(grid, 19, 33, ['ZZ'])
        return b | n
    b = row_mask({y: (20 - hw_bot, 19 + hw_bot) for y in (32, 33, 34, 35)})
    n = row_mask({30: (20 - hw_top, 19 + hw_top), 31: (20 - hw_top, 19 + hw_top)})
    shade(grid, n)
    shade(grid, b)
    for x in range(20 - hw_bot, 20 + hw_bot):
        grid[(x, 32)] = 'H'
        grid[(x, 35)] = 'G'
    stamp(grid, 20 - hw_bot + 4, 34, ['Y'])
    stamp(grid, 19 + hw_bot - 4, 34, ['Y'])
    stamp(grid, 18, 34, ['VZZV'])
    stone(grid, b, 5)
    return b | n


# ------------------------------------------------------------------ 6 quân v4
SUN8 = [
    '.Y.ZZ.Y.',
    '..ZWWZ..',
    '.ZWWWWZ.',
    'ZWWWWWWZ',
    'ZWWWWWWZ',
    '.ZWWWWZ.',
    '..ZWWZ..',
    '.Y.ZZ.Y.',
]
MOON8 = [
    '..ZZZZ..',
    '.ZWWWW..',
    'ZWW.....',
    'ZWW..Z..',
    'ZWW.....',
    'ZWWW....',
    '.ZWWWWZ.',
    '..ZZZZ..',
]


def king(side):
    """Vua: Nhật Đế / Nguyệt Đế mặc áo choàng rộng xòe xuống bệ, giáp vai xiên uy nghi, vương miện thập tự."""
    g = {}
    # 1. Vương miện thập tự + vành răng hoàng đế (y=2..11)
    cross = row_mask({y: (19, 20) for y in range(2, 9)}) | row_mask({y: (16, 23) for y in (4, 5)})
    circlet = row_mask({y: (13, 26) for y in (9, 10, 11)}) | {(13, 8), (14, 8), (25, 8), (26, 8)}
    shade(g, cross, dither=False)
    shade(g, circlet, dither=False)
    stamp(g, 19, 4, ['WW', 'ZZ'])
    g[(19, 3)] = 'Z'
    g[(20, 3)] = 'Z'
    stamp(g, 14, 10, ['Z'])
    stamp(g, 19, 10, ['WW'])
    stamp(g, 25, 10, ['Z'])

    # 2. Vai giáp xiên & cổ áo choàng uy nghi (y=12..19) — tránh dáng hộp ngang
    shoulders = row_mask(hw_rows([
        (12, 12, 9, 9),
        (13, 14, 12, 13),
        (15, 16, 13, 12),
        (17, 18, 11, 10),
    ]))
    if side == 'sun':
        shoulders |= {(7, 12), (8, 12), (31, 12), (32, 12)}
    else:
        shoulders |= {(6, 13), (7, 12), (7, 13), (32, 12), (32, 13), (33, 13)}
    shade(g, shoulders)
    stamp(g, 9, 14, ['Z'])
    stamp(g, 30, 14, ['Z'])

    # 3. Mặt hoàng đế trong hốc mũ hình vòm + đôi mắt thần phát sáng
    recess = 'G' if side == 'sun' else 'O'
    face = row_mask({12: (17, 22), 13: (16, 23), 14: (16, 23), 15: (16, 23), 16: (17, 22)})
    for p in face:
        g[p] = recess
    for x in (17, 22):
        g[(x, 14)] = 'W'
        g[(x, 15)] = 'Z'

    # 4. Áo choàng hoàng gia xòe rộng về chân đế (y=18..31)
    cloak = row_mask(hw_rows([
        (18, 21, 9, 10),
        (22, 26, 10, 11),
        (27, 30, 11, 12),
    ]))
    shade(g, cloak)
    # Nếp áo choàng tối ở 2 cánh ngoài, làm nổi áo giáp & ấn ngực
    for y in range(19, 31):
        for dx in (0, 1):
            lx = 19 - (9 if y < 22 else 10 if y < 27 else 11) + dx
            rx = 39 - lx
            if (lx, y) in cloak:
                g[(lx, y)] = 'S' if dx == 0 else 'G'
            if (rx, y) in cloak:
                g[(rx, y)] = 'G' if dx == 1 else 'S'

    # Ấn ngực lớn phát sáng
    chest = row_mask(hw_rows([(19, 19, 3, 3), (20, 25, 4, 4), (26, 26, 3, 3)]))
    for p in chest:
        g[p] = 'G'
    if side == 'sun':
        stamp(g, 17, 20, [
            '..ZZ..',
            '.ZWWZ.',
            'ZWWWWZ',
            'ZWWWWZ',
            '.ZWWZ.',
            '..ZZ..',
        ])
    else:
        stamp(g, 17, 20, [
            '..ZZZ.',
            '.ZWW..',
            'ZWW.Z.',
            'ZWW...',
            '.ZWWZ.',
            '..ZZZ.',
        ])
    for y in range(27, 30):
        g[(19, y)] = 'L'
        g[(20, y)] = 'L'

    stone(g, cloak | shoulders, 7)
    crack(g, 11, 22, 6, 15)
    crack(g, 28, 23, 6, 16)
    plinth(g, hw_bot=13, hw_top=11)
    return g


def queen(side):
    """Hậu: Nữ thần vương miện cao kiêu sa, mặt vòm oval thanh tú, eo thon & váy xòe xếp nếp."""
    g = {}
    # 1. Vương miện cao nhận diện tức thì (y=2..11)
    band = row_mask({y: (13, 26) for y in (10, 11)})
    crown = set(band)
    if side == 'sun':
        spires = [
            (19, 20, 2, 10),
            (14, 15, 4, 10),
            (24, 25, 4, 10),
            (9, 10, 6, 10),
            (29, 30, 6, 10),
        ]
        for a, b, y0, y1 in spires:
            for y in range(y0, y1):
                shift = -1 if (a == 9 and y < 8) else (1 if (a == 29 and y < 8) else 0)
                for x in range(a + shift, b + 1 + shift):
                    crown.add((x, y))
        crown |= row_mask({9: (10, 29)})
        shade(g, crown, dither=False)
        for tip in ((19, 2), (20, 2), (14, 4), (25, 4), (8, 6), (31, 6)):
            g[tip] = 'W'
        for gem in ((19, 10), (20, 10), (14, 10), (25, 10)):
            g[gem] = 'Z'
    else:
        left_h = [
            (9, 11, 3), (8, 10, 4), (8, 10, 5), (8, 11, 6),
            (9, 12, 7), (10, 13, 8), (11, 15, 9),
        ]
        for a, b, y in left_h:
            for x in range(a, b + 1):
                crown.add((x, y))
                crown.add((39 - x, y))
        for y in (7, 8, 9):
            crown.update({(15, y), (24, y)})
        shade(g, crown, dither=False)
        stamp(g, 17, 3, [
            '..WW..',
            '.ZWWZ.',
            'ZWWWWZ',
            '.ZWWZ.',
            '..ZZ..',
        ])
        stamp(g, 19, 10, ['WW'])

    # 2. Đầu thanh + vai mềm + eo thắt gọn (y=12..20)
    upper = row_mask(hw_rows([
        (12, 16, 5, 6),
        (17, 18, 7, 7),
        (19, 20, 5, 6),  # eo thon rõ dáng nữ thần!
    ]))
    # 3. Váy nữ thần xòe mềm xuống bệ (y=21..30)
    skirt = row_mask(hw_rows([
        (21, 24, 7, 9),
        (25, 30, 9, 11),
    ]))
    body = upper | skirt
    shade(g, body)

    # Mũ trùm hình vòm oval thanh tú (không phải khe chữ nhật ngang!)
    recess = 'G' if side == 'sun' else 'O'
    hood = row_mask({12: (18, 21), 13: (17, 22), 14: (17, 22), 15: (17, 22), 16: (18, 21)})
    for p in hood:
        g[p] = recess
    g[(18, 14)] = 'W'
    g[(21, 14)] = 'W'
    g[(18, 15)] = 'Z'
    g[(21, 15)] = 'Z'

    # Thắt lưng & viên ngọc lõi sáng ở ngực/eo
    for x in range(15, 25):
        g[(x, 19)] = 'S'
    stamp(g, 18, 18, [
        '.ZZ.',
        'ZWWZ',
        'ZWWZ',
        '.ZZ.',
    ])

    # Nếp váy dọc thanh thoát + dải sáng trung tâm
    for y in range(22, 30):
        g[(19, y)] = 'L'
        g[(20, y)] = 'L'
        if y >= 24:
            g[(18, y)] = 'M'
            g[(21, y)] = 'M'
        for x in (14, 25):
            if (x, y) in skirt:
                g[(x, y)] = 'S'
        for x in (12, 27):
            if (x, y) in skirt:
                g[(x, y)] = 'G'

    stone(g, body, 21)
    crack(g, 11, 24, 6, 31)
    crack(g, 28, 25, 5, 32)
    plinth(g, hw_bot=12, hw_top=10)
    return g


def rook(side):
    """Xe: Tháp đền 3 lỗ châu mai + cổng vòm sâu chứa ấn Nhật/Nguyệt + vết nứt sáng."""
    g = {}
    mer = set()
    for x0 in (7, 17, 27):
        mer |= row_mask({y: (x0, x0 + 5) for y in range(4, 8)})
    cornice = row_mask({8: (7, 32), 9: (8, 31)})
    tower = row_mask(hw_rows([(10, 26, 10, 10), (27, 29, 11, 11)]))
    for m in (mer, cornice, tower):
        shade(g, m)
    for x in range(7, 33):
        g[(x, 8)] = 'H'
    for x in range(10, 30):
        g[(x, 10)] = 'G'

    # Cổng vòm khắc sâu
    arch = row_mask(hw_rows([(13, 13, 3, 3), (14, 14, 4, 4), (15, 15, 5, 5), (16, 28, 6, 6)]))
    top_col = 'G' if side == 'sun' else 'O'
    for p in arch:
        g[p] = top_col if p[1] in (13, 14) else 'G'
    for y in range(16, 29):
        g[(14, y)] = 'S'
        g[(25, y)] = 'S'
    stamp(g, 16, 17, SUN8 if side == 'sun' else MOON8)

    for y in (12, 18, 24):
        for x in (11, 12, 27, 28):
            if (x, y) in tower and (x, y) not in arch:
                g[(x, y)] = 'S'

    stone(g, tower | mer, 11)
    crack(g, 11, 13, 10, 3)
    crack(g, 28, 19, 8, 8)
    plinth(g, hw_bot=13, hw_top=11)
    return g


def bishop(side):
    """Tượng: Tư tế mũ chóp nhọn cao + rãnh chéo phát sáng đặc trưng của Bishop."""
    g = {}
    stamp(g, 18, 3, ['.WW.', 'ZWWZ', '.ZZ.'])

    mitre = row_mask(hw_rows([
        (6, 6, 2, 2),
        (7, 8, 3, 4),
        (9, 11, 5, 6),
        (12, 15, 6, 6),
        (16, 17, 5, 5),
    ]))
    collar = row_mask({18: (14, 25), 19: (13, 26)})
    robe = row_mask(hw_rows([(20, 29, 7, 10)]))
    shade(g, mitre)
    shade(g, collar, dither=False)
    shade(g, robe)

    # Rãnh chéo Bishop phát sáng từ bên trong
    slash = [(24, 9), (23, 10), (22, 11), (21, 12), (20, 13)]
    for sx, sy in slash:
        if (sx, sy) in mitre:
            g[(sx, sy)] = 'W' if sy in (10, 11) else 'Z'
        if (sx - 1, sy) in mitre:
            g[(sx - 1, sy)] = 'G' if side == 'sun' else 'O'
        if (sx + 1, sy) in mitre and sy >= 10:
            g[(sx + 1, sy)] = 'Y'

    # Hốc mặt vòm tròn + đôi mắt tư tế
    recess = 'G' if side == 'sun' else 'O'
    for p in row_mask({14: (17, 21), 15: (16, 22), 16: (17, 21)}):
        g[p] = recess
    g[(17, 15)] = 'W'
    g[(21, 15)] = 'W'

    stamp(g, 18, 18, ['YZZY'])
    for y in range(20, 30):
        g[(19, y)] = 'L'
        g[(20, y)] = 'L'
        for x in (14, 25):
            if (x, y) in robe:
                g[(x, y)] = 'S'
    if side == 'sun':
        stamp(g, 18, 22, ['.ZZ.', 'ZWWZ', 'ZWWZ', '.ZZ.'])
    else:
        stamp(g, 18, 22, ['.ZZ.', 'ZW..', 'ZW.Z', '.ZZ.'])

    stone(g, mitre | robe, 14)
    crack(g, 13, 23, 6, 44)
    plinth(g, hw_bot=11, hw_top=9)
    return g


def knight(side):
    """Mã: chiến mã đá khắc + giáp đầu + mắt sáng + bờm lửa/sao nhiều tầng, đồng bộ bệ đền."""
    g = v2.load(side, 'n')
    for p in list(g):
        if p[1] >= 30 or p[0] <= 1 or p[0] >= 38 or p[1] <= 1:
            del g[p]
    # Mắt chiến mã sáng nổi bật
    g[(16, 13)] = 'O'
    g[(17, 13)] = 'W'
    g[(18, 13)] = 'Z'
    g[(17, 12)] = 'O'
    g[(17, 14)] = 'O'
    # Nẹp giáp nhẹ ở sống mũi/cổ
    for p in ((12, 16), (13, 15), (14, 15)):
        if p in g and g[p] in ('M', 'S'):
            g[p] = 'H'

    mask = {p for p, r in g.items() if r not in ('O', 'X', 'Y', 'Z', 'W')}
    stone(g, mask, 78)
    crack(g, 15, 22, 6, 42)
    plinth(g, hw_bot=13, hw_top=11)
    return g


def pawn(side):
    """Tốt: tượng hộ vệ NHỎ GỌN (cao y=12..36, rộng 18px) — mũ trùm oval ấm/lạnh, đôi mắt sáng rõ."""
    g = {}
    head = ellipse(CX, 20.0, 5.6, 5.3)
    body = row_mask(hw_rows([(26, 27, 5, 6), (28, 30, 7, 8)]))
    shade(g, body)
    shade(g, head)

    # Hốc mũ vòm oval (mềm mại, không giống mặt nạ robot chữ nhật; Sun dùng G để giữ độ sáng phe Trắng)
    recess = 'G' if side == 'sun' else 'O'
    visor = row_mask({18: (18, 21), 19: (17, 22), 20: (16, 23), 21: (16, 23), 22: (17, 22)})
    for p in visor:
        g[p] = recess
    for x in (17, 22):
        g[(x, 20)] = 'W'
        g[(x, 21)] = 'Z'

    # Ấn nhận diện phe nhỏ gọn trên đỉnh mũ
    if side == 'sun':
        stamp(g, 16, 12, [
            '...WW...',
            '.Z.ZZ.Z.',
            '..YZZY..',
        ])
    else:
        stamp(g, 16, 12, [
            '.Z....Z.',
            'ZW....WZ',
            '.ZWWWWZ.',
            '..ZZZZ..',
        ])

    stamp(g, 19, 27, ['ZZ'])
    stone(g, head | body, 4, density=27)
    plinth(g, hw_bot=9, hw_top=7, compact=True)
    return g


BUILDERS = {'k': king, 'q': queen, 'r': rook, 'b': bishop, 'n': knight, 'p': pawn}


def build_all(out_dir=OUT):
    os.makedirs(out_dir, exist_ok=True)
    for side in ('sun', 'moon'):
        for piece, fn in BUILDERS.items():
            g = fn(side)
            outline(g)
            if side == 'moon':
                rim_light_moon(g)
            save_png_raw(render(side, g), os.path.join(out_dir, f'{CODE[side]}{piece}.png'))
    print('ok ->', out_dir)


if __name__ == '__main__':
    build_all()
