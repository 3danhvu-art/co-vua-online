"""Sun / Moon Goddess — Bộ quân v5 (Dòng Huyền Thoại / Legendary, chuẩn 40x40px).

Thiết kế riêng từng quân như 12 pho tượng thần thoại đối lập giữa Nhật Điện (Sun = Trắng) và Nguyệt Điện (Moon = Đen):
- Vua (wk / bk): Nhật Đế cánh vàng xòe rộng + vương miện thập tự tia nắng vs Nguyệt Đế áo choàng tinh tú + giáp cánh trăng + lõi nhật thực.
- Hậu (wq / bq): Nữ Thần Mặt Trời hào quang 5 tia + dải lụa nắng bay vs Nữ Thần Mặt Trăng sừng trăng ôm sao + khăn choàng tinh vân.
- Xe (wr / br): Tháp Thái Dương có vòng thiên cầu vàng treo trong cổng vòm vs Tháp Nguyệt Thực có chuông/quả lắc trăng bạc treo + dây bạc leo tường.
- Tượng (wb / bb): Đại Tư Tế mũ chóp nhọn + dải quyền trượng ánh nắng chém chéo vs Tiên Tri mũ trùm + dải tinh tú & trăng khuyết chéo thân.
- Mã (wn / bn): Chiến Mã Nhật Quang giáp vàng + bờm lửa rực nhiều tầng vs Thiên Mã Nguyệt Quang sừng trăng trán + bờm tinh vân lấp lánh sao.
- Tốt (wp / bp): Lư Lửa Hộ Vệ cánh vàng nhỏ gọn vs Đèn Trăng Tinh Linh chân bạc ôm trăng khuyết mini (tỉ lệ nhỏ gọn, không lẫn Tượng).

Ghi ra docs/design/art/skins/sun-moon-goddess/v5/ (và dùng chung khi xuất gói skin).
"""
import math
import os
import random
import struct
import zlib
from PIL import Image
import sun_moon as v2

OUT = os.path.join(v2.SRC, 'v5')
CODE = {'sun': 'w', 'moon': 'b'}
HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
CX = 19.5

# Bảng màu đa chất liệu cho dòng Huyền Thoại:
# O viền, G tối sâu, S bóng, M thân đá, L sáng đá, H mép sáng, V điểm sáng tinh
# R đồng tối / tím đêm sâu (tạo chiều sâu áo choàng/điêu khắc)
# X/Y/Z lõi phép (đậm/vừa/sáng), W tâm phát sáng rực nhất
PAL = {
    'sun': {
        'O': HEX('26150f'),
        'G': HEX('7a4e2c'),
        'S': HEX('c29153'),
        'M': HEX('ebd09d'),
        'L': HEX('f7e8c4'),
        'H': HEX('fff9e2'),
        'V': HEX('fffef5'),
        'R': HEX('8e451e'),  # đồng cổ ấm / bóng áo choàng hoàng gia
        'X': HEX('d4721c'),
        'Y': HEX('f7ae2e'),
        'Z': HEX('ffda62'),
        'W': HEX('fff8c6'),
    },
    'moon': {
        'O': HEX('050812'),
        'G': HEX('0c1324'),
        'S': HEX('16223e'),
        'M': HEX('25385e'),
        'L': HEX('426294'),
        'H': HEX('7ea3cf'),
        'V': HEX('cbe3fa'),
        'R': HEX('262552'),  # sắc chàm tinh vân sâu cho áo choàng Nguyệt Điện
        'X': HEX('1a4b8c'),
        'Y': HEX('3888de'),
        'Z': HEX('6eb8fa'),
        'W': HEX('e6f8ff'),
    },
}


def save_png_raw(img, path):
    """Ghi PNG RGBA 8-bit filter=0 tương thích verify-skin.mjs & mọi trình duyệt."""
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
    return {
        (x, y)
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2)
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
        if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0
    }


def shade(grid, mask, dither=True):
    """Đánh khối ánh sáng trái-trên rõ nét cho tượng đá/kim loại."""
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


def stone(grid, mask, seed, density=23):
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


def mirror_stamp(grid, art, y0, cx_left=0):
    """Đóng dấu đối xứng ngang qua tâm x=19.5 (chỉ cần vẽ nửa trái x=0..19)."""
    for j, line in enumerate(art):
        for i, ch in enumerate(line):
            if ch not in '. ':
                x = cx_left + i
                grid[(x, y0 + j)] = ch
                grid[(39 - x, y0 + j)] = ch


def crack(grid, x, y, n, seed, drift=0.55):
    rnd = random.Random(seed)
    pts = []
    for _ in range(n):
        if grid.get((x, y)) in ('M', 'S', 'L', 'G', 'H', 'R'):
            pts.append((x, y))
        y += 1
        if rnd.random() < drift:
            x += rnd.choice((-1, 1))
    for i, p in enumerate(pts):
        grid[p] = 'W' if i == 0 else 'Z' if i % 3 else 'Y'


def outline(grid):
    add = []
    for (x, y) in grid:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if (qx, qy) not in grid and 1 <= qx <= 38 and 1 <= qy <= 38:
                add.append((qx, qy))
    for q in add:
        grid[q] = 'O'


def rim_light_moon(grid):
    promote = []
    for (x, y), r in grid.items():
        if r in ('M', 'S', 'G', 'R') and (grid.get((x, y - 1)) == 'O' or grid.get((x - 1, y)) == 'O'):
            promote.append((x, y))
    for p in promote:
        grid[p] = 'L' if grid[p] in ('M', 'S') else 'M'


def render(side, grid):
    im = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    pal = PAL[side]
    for (x, y), role in grid.items():
        if 1 <= x <= 38 and 1 <= y <= 38:
            im.putpixel((x, y), pal[role] + (255,))
    return im


# ------------------------------------------------------------------ 1. VUA (wk / bk)
def king(side):
    """Vua Huyền Thoại: Nhật Đế áo choàng hoàng kim cánh đại bàng vs Nguyệt Đế áo choàng tinh tú & giáp trăng."""
    g = {}
    # 1. Vương miện Thập Tự + hào quang đỉnh (y=2..10)
    cross = row_mask({y: (19, 20) for y in range(2, 9)}) | row_mask({y: (16, 23) for y in (4, 5)})
    shade(g, cross, dither=False)
    stamp(g, 19, 3, ['ZZ', 'WW', 'WW', 'ZZ'])
    if side == 'sun':
        mirror_stamp(g, [
            '....Z.....',
            '.....Y....',
            '..ZZZYYZZZ',
            '..HLMYYYYM',
        ], y0=7, cx_left=10)
    else:
        mirror_stamp(g, [
            '..Z.......',
            '.ZW.......',
            '..ZZZHHHZZ',
            '...HLMVVLM',
        ], y0=7, cx_left=10)
    g[(19, 9)] = 'W'
    g[(20, 9)] = 'W'

    # 2. Cổ áo choàng & Giáp vai cánh LIỀN KHỐI ôm sát vai, xòe uy nghi (x=5..34, y=11..19)
    shoulders = row_mask(hw_rows([
        (11, 11, 8, 8),
        (12, 13, 12, 14),
        (14, 15, 15, 14),
        (16, 17, 13, 11),
        (18, 19, 10, 10),
    ]))
    if side == 'sun':
        # Mũi cánh vàng vểnh lên ở 2 chóp vai
        shoulders |= {(5, 11), (6, 11), (7, 11), (32, 11), (33, 11), (34, 11)}
    else:
        # Sừng giáp trăng cong vút lên ở 2 chóp vai
        shoulders |= {(5, 10), (5, 11), (6, 11), (33, 11), (34, 10), (34, 11)}
    shade(g, shoulders)
    # Đường lông vũ vàng / viền bạc chạm nổi dọc giáp vai
    for dx in range(6, 13):
        col = 'Z' if dx < 9 else 'Y'
        if side == 'moon':
            col = 'V' if dx < 9 else 'H'
        g[(dx, 13)] = col
        g[(39 - dx, 13)] = 'Y' if side == 'sun' else 'H'
        if dx < 11:
            g[(dx + 1, 15)] = 'Y' if side == 'sun' else 'L'
            g[(38 - dx, 15)] = 'X' if side == 'sun' else 'S'

    # 3. Mặt nạ chiến thần có sống mũi sắc + đôi mắt sáng uy nghi
    helm = row_mask({11: (16, 23), 12: (15, 24), 13: (15, 24), 14: (15, 24), 15: (16, 23), 16: (17, 22)})
    shade(g, helm, dither=False)
    for p in ((16, 13), (17, 13), (18, 13), (21, 13), (22, 13), (23, 13),
              (16, 14), (17, 14), (18, 14), (21, 14), (22, 14), (23, 14),
              (17, 15), (18, 15), (21, 15), (22, 15)):
        g[p] = 'G' if side == 'sun' else 'O'
    g[(19, 13)] = 'H'
    g[(20, 13)] = 'L'
    g[(19, 14)] = 'L'
    g[(20, 14)] = 'M'
    g[(19, 15)] = 'M'
    g[(20, 15)] = 'S'
    g[(17, 13)] = 'W'
    g[(18, 14)] = 'Z'
    g[(22, 13)] = 'W'
    g[(21, 14)] = 'Z'

    # 4. Áo choàng Hoàng Gia xẻ vạt uy nghi + Lõi Nhật/Nguyệt Thực ở ngực (y=18..35)
    body = row_mask(hw_rows([
        (18, 21, 9, 10),
        (22, 27, 10, 12),
        (28, 33, 12, 13),
        (34, 35, 13, 14),
    ]))
    shade(g, body)
    # Vạt áo choàng 2 bên: Sun dùng sắc vàng ấm (L/S/Y) để giữ độ sáng phe Trắng; Moon dùng sắc chàm sao (R/S/Z)
    for y in range(18, 35):
        hw = 9 if y < 21 else 10 if y < 24 else 11 if y < 28 else 12 if y < 34 else 13
        for dx in range(4):
            lx = 20 - hw + dx
            rx = 19 + hw - dx
            if (lx, y) in body:
                if side == 'sun':
                    g[(lx, y)] = 'H' if dx == 0 else ('Y' if dx == 1 else ('M' if dx == 2 else 'S'))
                else:
                    g[(lx, y)] = 'L' if dx == 0 else ('R' if dx in (1, 2) else 'S')
            if (rx, y) in body:
                if side == 'sun':
                    g[(rx, y)] = 'S' if dx == 0 else ('Y' if dx == 1 else ('S' if dx == 2 else 'G'))
                else:
                    g[(rx, y)] = 'G' if dx == 0 else ('R' if dx in (1, 2) else 'S')
        if side == 'moon' and y in (23, 27, 31):
            g[(20 - hw + 2, y)] = 'Z'
            g[(19 + hw - 2, y)] = 'Z'

    # Khoang ngực + Lõi Thần phát sáng
    core_bg = row_mask(hw_rows([(19, 19, 3, 3), (20, 25, 4, 4), (26, 26, 3, 3)]))
    for p in core_bg:
        g[p] = 'G' if side == 'sun' else 'O'
    if side == 'sun':
        stamp(g, 16, 19, [
            '...YY...',
            '.Y.WW.Y.',
            '..ZWWZ..',
            'YZWWWWZY',
            '..ZWWZ..',
            '.Y.WW.Y.',
            '...YY...',
        ])
    else:
        stamp(g, 16, 19, [
            '..ZZZZ..',
            '.ZWWWWZ.',
            'ZWO..OWZ',
            'ZWO..OWZ',
            'ZWO..OWZ',
            '.ZWWWWZ.',
            '..ZZZZ..',
        ])

    # Đai hoàng đế + vạt áo xẻ giữa lộ bậc đá
    for x in range(15, 25):
        g[(x, 28)] = 'Z' if side == 'sun' else 'H'
        g[(x, 29)] = 'X' if side == 'sun' else 'S'
    for y in range(29, 34):
        g[(19, y)] = 'H' if side == 'sun' else 'L'
        g[(20, y)] = 'L' if side == 'sun' else 'M'
    for x in range(6, 34):
        g[(x, 34)] = 'H' if x < 20 else 'L' if side == 'sun' else 'M'
        g[(x, 35)] = 'S' if side == 'sun' else 'G'
    stamp(g, 18, 34, ['YWWY' if side == 'sun' else 'HWWZ'])
    stone(g, body, 7, density=29)
    return g


# ------------------------------------------------------------------ 2. HẬU (wq / bq)
def queen(side):
    """Hậu Huyền Thoại — Tâm điểm của skin Sun / Moon Goddess!
    Nữ Thần Mặt Trời hào quang 5 tia sắc nét + dải lụa nắng bay vs Nữ Thần Mặt Trăng sừng trăng ôm sao + khăn tinh vân.
    """
    g = {}
    if side == 'sun':
        # 1. Hào quang Nữ Thần Mặt Trời 5 chóp vương miện dày dặn (sắc nét ở 40px, không rối viền!)
        rays = [
            (19, 2, 19, 10), (20, 2, 20, 10),
            (13, 3, 16, 10), (14, 3, 17, 10),
            (25, 3, 22, 10), (26, 3, 23, 10),
            (7, 7, 13, 12),  (8, 8, 13, 12),
            (32, 7, 26, 12), (31, 8, 26, 12),
        ]
        for x0, y0, x1, y1 in rays:
            steps = max(abs(x1 - x0), abs(y1 - y0), 1)
            for s in range(steps + 1):
                rx = round(x0 + (x1 - x0) * s / steps)
                ry = round(y0 + (y1 - y0) * s / steps)
                g[(rx, ry)] = 'W' if s <= 1 else ('Z' if s <= 4 else 'Y')
        for x in range(13, 27):
            g[(x, 10)] = 'W' if 18 <= x <= 21 else 'Z'
            g[(x, 11)] = 'Y'
    else:
        # 1. Đôi sừng Trăng Khuyết vươn cao ôm Ngôi Sao Bắc Đẩu phát sáng (y=2..12)
        horn_l = [
            (9, 10, 2), (8, 10, 3), (7, 9, 4), (7, 9, 5), (7, 10, 6),
            (8, 11, 7), (9, 12, 8), (10, 14, 9), (12, 16, 10),
        ]
        hmask = set()
        for a, b, y in horn_l:
            for x in range(a, b + 1):
                hmask.add((x, y))
                hmask.add((39 - x, y))
        shade(g, hmask, dither=False)
        for a, b, y in horn_l[:6]:
            g[(b, y)] = 'V'
            g[(39 - b, y)] = 'H'
        stamp(g, 16, 2, [
            '...WW...',
            '...WW...',
            '..ZWWZ..',
            'ZZWWWWZZ',
            '..ZWWZ..',
            '...ZZ...',
        ])

    # 2. Hình tượng Nữ Thần điêu khắc thanh thoát: đầu nhỏ thanh, vai mềm, eo thắt, váy xòe dài!
    head = ellipse(CX, 13.0, 3.6, 3.6)
    torso = row_mask(hw_rows([
        (17, 18, 6, 6),
        (19, 21, 5, 5),
        (22, 26, 6, 8),
        (27, 32, 9, 11),
        (33, 35, 11, 12),
    ]))
    shade(g, torso)
    shade(g, head, dither=False)

    # Khuôn mặt Nữ Thần thanh tú
    g[(19, 11)] = 'W'
    g[(20, 11)] = 'W'
    if side == 'sun':
        for p in ((18, 13), (19, 13), (20, 13), (21, 13), (18, 14), (19, 14), (20, 14), (21, 14)):
            g[p] = 'H'
        g[(18, 13)] = 'G'
        g[(21, 13)] = 'G'
    else:
        for p in ((18, 13), (19, 13), (20, 13), (21, 13), (18, 14), (19, 14), (20, 14), (21, 14)):
            g[p] = 'G'
        g[(18, 13)] = 'W'
        g[(21, 13)] = 'W'

    # 3. Dải lụa thần nối liền vai uốn lượn 2 bên thân (không đứt đoạn!)
    ribbon_l = [
        (13, 17), (12, 17), (11, 18), (10, 19), (9, 20), (8, 21),
        (8, 22), (9, 23), (9, 24), (8, 25), (7, 26), (7, 27), (8, 28), (8, 29), (9, 30),
    ]
    for idx, (rx, ry) in enumerate(ribbon_l):
        col1 = 'W' if (side == 'sun' and idx % 4 == 0) else ('Z' if idx % 2 == 0 else 'Y')
        col2 = 'Z' if side == 'sun' else 'L'
        g[(rx, ry)] = col1
        g[(rx + 1, ry)] = col2
        g[(39 - rx, ry)] = col2
        g[(38 - rx, ry)] = 'Y' if side == 'sun' else 'X'

    # 4. Đôi tay nâng quả cầu Mặt Trời / Trăng Khuyết ngay trước ngực
    stamp(g, 17, 17, [
        '..ZZ..',
        '.ZWWZ.',
        'ZWWWWZ',
        '.ZWWZ.',
        '..ZZ..',
    ] if side == 'sun' else [
        '..ZZZ.',
        '.ZWW..',
        'ZWW.W.',
        '.ZWWZ.',
        '..ZZZ.',
    ])

    # 5. Nếp váy xếp dài mềm mại + chân đế hoa sen / vầng trăng
    for y in range(23, 34):
        g[(19, y)] = 'V' if side == 'sun' else 'L'
        g[(20, y)] = 'H' if side == 'sun' else 'M'
        for dx in (3, 6):
            if (19 - dx, y) in torso:
                g[(19 - dx, y)] = 'M' if side == 'sun' else 'S'
            if (20 + dx, y) in torso:
                g[(20 + dx, y)] = 'S' if side == 'sun' else ('G' if dx == 6 else 'S')
    for x in range(8, 32):
        g[(x, 34)] = 'Z' if 17 <= x <= 22 else ('H' if x < 20 else ('L' if side == 'sun' else 'M'))
        g[(x, 35)] = 'S' if side == 'sun' else 'G'
    g[(19, 34)] = 'W'
    g[(20, 34)] = 'W'
    stone(g, torso, 21, density=29)
    return g


# ------------------------------------------------------------------ 3. XE (wr / br)
def rook(side):
    """Xe Huyền Thoại (học tháp chuông Horrorfic):
    - Sun Rook: Tháp Thái Dương 3 lỗ châu mai + Vòng Thiên Cầu Vàng treo giữa cổng vòm + chậu lửa trên đỉnh.
    - Moon Rook: Tháp Nguyệt Thực cổ + Quả Lắc Trăng Bạc treo lơ lửng trong cổng vòm + dây tinh tú leo tường.
    """
    g = {}
    # 1. Ba tháp châu mai đỉnh có chóp nhẹ + khe sâu
    mer = set()
    for x0 in (7, 17, 27):
        mer |= row_mask({y: (x0, x0 + 5) for y in range(4, 8)})
    cornice = row_mask({8: (6, 33), 9: (7, 32)})
    tower = row_mask(hw_rows([(10, 26, 11, 11), (27, 30, 12, 12), (31, 35, 13, 14)]))
    for m in (mer, cornice, tower):
        shade(g, m)
    for x in range(6, 34):
        g[(x, 8)] = 'H'
    for x in range(9, 31):
        g[(x, 10)] = 'G'

    # Chốt sáng đỉnh 3 lỗ châu mai (lửa vàng nhỏ cho Sun / sao bạc cho Moon)
    for cx0 in (9, 19, 29):
        g[(cx0, 3)] = 'Z'
        g[(cx0 + 1, 3)] = 'W' if cx0 == 19 else 'Z'
        g[(cx0, 4)] = 'Y'
        g[(cx0 + 1, 4)] = 'Y'

    # 2. Hai trụ cột chạm nổi hai bên cổng vòm
    for y in range(12, 31):
        g[(11, y)] = 'H'
        g[(12, y)] = 'L'
        g[(27, y)] = 'S'
        g[(28, y)] = 'G'

    # 3. Cổng vòm thánh điện sâu tối + vật treo sống động bên trong!
    arch = row_mask(hw_rows([(12, 12, 3, 3), (13, 13, 4, 4), (14, 14, 5, 5), (15, 29, 6, 6)]))
    for p in arch:
        g[p] = 'R' if (side == 'sun' and p[1] > 14) else 'O'
    # Xích/trục treo từ đỉnh vòm
    for y in range(13, 17):
        g[(19, y)] = 'Y' if side == 'sun' else 'H'
        g[(20, y)] = 'Z' if side == 'sun' else 'L'

    if side == 'sun':
        # Vòng Thiên Cầu Mặt Trời treo lơ lửng tỏa sáng trong vòm
        stamp(g, 15, 16, [
            '...YYYY...',
            '.YY.ZZ.YY.',
            '.Y.ZWWZ.Y.',
            'Y.ZWWWWZ.Y',
            'Y.ZWWWWZ.Y',
            '.Y.ZWWZ.Y.',
            '.YY.ZZ.YY.',
            '...YYYY...',
        ])
        # Đế lửa cháy nhẹ dưới chân vòm
        stamp(g, 16, 26, ['..YZZY..', '.XYWWYX.', 'XXYYYYXX'])
    else:
        # Quả lắc Trăng Khuyết Bạc treo trong vòm + đốm sao lấp lánh
        stamp(g, 15, 16, [
            '...HHHH...',
            '..HWWWW...',
            '.HWW....Z.',
            '.HW...ZZW.',
            '.HW.....Z.',
            '.HWW......',
            '..HWWWWZ..',
            '...ZZZZ...',
        ])
        # Mặt nước phản chiếu ánh trăng ở ngưỡng cửa vòm
        stamp(g, 16, 27, ['.XXZZXX.', 'XYYWWYYX'])

    # 4. Dây nứt phép / dây leo kim loại bám lệch 1 bên tường (học chất bất đối xứng của Xe Horrorfic!)
    vine = [(29, 9), (30, 10), (30, 11), (29, 12), (28, 13), (29, 14), (30, 15), (30, 16), (29, 17), (28, 18), (29, 19), (30, 20)]
    for i, (vx, vy) in enumerate(vine):
        g[(vx, vy)] = 'W' if i in (0, 6) else ('Z' if i % 2 == 0 else 'Y')
    crack(g, 10, 18, 9, 3)

    # Bậc thang đá cổ ở chân tháp
    for x in range(7, 33):
        g[(x, 31)] = 'H' if x < 20 else 'M'
        g[(x, 33)] = 'H' if x < 20 else 'M'
        g[(x, 35)] = 'G'
    stamp(g, 18, 33, ['YWWY' if side == 'sun' else 'HWWZ'])
    stone(g, tower | mer, 11)
    return g


# ------------------------------------------------------------------ 4. TƯỢNG (wb / bb)
def bishop(side):
    """Tượng Huyền Thoại (học dải chéo táo bạo của Tượng Horrorfic):
    Mũ chóp nhọn cao uy nghiêm + dải phép Nhật Quang / Tinh Tú quấn chéo thân cực nổi bật ở 40px!
    """
    g = {}
    # 1. Đỉnh quyền trượng / mũ chóp (y=2..5)
    if side == 'sun':
        stamp(g, 17, 2, [
            '..WW..',
            '.ZWWZ.',
            'YWWWWY',
            '.YZZY.',
        ])
    else:
        stamp(g, 17, 2, [
            '.Z..Z.',
            'ZW..WZ',
            '.ZWWZ.',
            '..ZZ..',
        ])

    # 2. Thân mũ chóp cao + vai hẹp + áo choàng dài thướt tha (y=6..35)
    mitre = row_mask(hw_rows([
        (6, 6, 2, 2),
        (7, 8, 3, 4),
        (9, 11, 5, 6),
        (12, 16, 6, 6),
        (17, 18, 5, 5),
    ]))
    robe = row_mask(hw_rows([
        (19, 20, 7, 7),
        (21, 27, 8, 10),
        (28, 33, 10, 12),
        (34, 35, 11, 12),
    ]))
    shade(g, mitre)
    shade(g, robe)

    # Mặt tư tế kín đáo dưới mũ trùm (hơi nghiêng bí ẩn, không robot!)
    for p in ((17, 14), (18, 14), (19, 14), (20, 14), (21, 14),
              (17, 15), (18, 15), (19, 15), (20, 15), (21, 15),
              (18, 16), (19, 16), (20, 16)):
        g[p] = 'R' if side == 'sun' else 'O'
    g[(18, 15)] = 'W'
    g[(21, 15)] = 'W'

    # 3. DẢI PHÉP CHÉO BISHOP (quấn từ đỉnh-phải mũ xuống gấu-trái áo choàng!) — SIGNATURE HUYỀN THOẠI!
    diag_pts = []
    for t in range(25):
        px = round(24 - t * 0.56)
        py = 8 + t
        diag_pts.append((px, py))
    for i, (dx, dy) in enumerate(diag_pts):
        if (dx, dy) in mitre or (dx, dy) in robe:
            g[(dx, dy)] = 'W' if i % 4 == 1 else 'Z'
            if (dx - 1, dy) in mitre or (dx - 1, dy) in robe:
                g[(dx - 1, dy)] = 'R' if side == 'sun' else 'O'
            if (dx + 1, dy) in mitre or (dx + 1, dy) in robe:
                g[(dx + 1, dy)] = 'Y' if i % 2 == 0 else 'X'
    # Viên ngọc giao điểm ở ngực
    stamp(g, 18, 20, ['.ZZ.', 'ZWWZ', '.ZZ.'])

    # Dải áo choàng đứng + chân bệ bậc đá
    for y in range(24, 34):
        if (22, y) in robe:
            g[(22, y)] = 'S'
        if (25, y) in robe:
            g[(25, y)] = 'G'
    for x in range(9, 31):
        g[(x, 33)] = 'H' if x < 20 else 'M'
        g[(x, 35)] = 'G'
    stamp(g, 18, 33, ['YWWY' if side == 'sun' else 'HWWZ'])
    stone(g, mitre | robe, 14)
    return g


# ------------------------------------------------------------------ 5. MÃ (wn / bn)
def knight(side):
    """Mã Huyền Thoại:
    - Sun Knight: Chiến Mã Nhật Quang đội giáp trán vàng + bờm lửa 3 tầng rực cháy + huy hiệu vai.
    - Moon Knight: Thiên Mã Nguyệt Quang có sừng trăng bạc uốn cong trên trán + bờm tinh vân điểm sao sáng!
    """
    g = v2.load(side, 'n')
    for p in list(g):
        if p[1] >= 30 or p[0] <= 1 or p[0] >= 38 or p[1] <= 1:
            del g[p]

    # 1. Nâng cấp bờm & giáp đầu cho thật bùng nổ, huyền thoại
    if side == 'sun':
        # Vương miện tia nắng vàng trên trán chiến mã (đối xứng với sừng trăng của Moon Knight!)
        stamp(g, 11, 5, [
            'W.......',
            '.ZW.....',
            '..ZZY...',
            '...ZWW..',
            '...YY...',
        ])
        stamp(g, 30, 12, ['Z.', 'YZ', 'XY'])
        stamp(g, 31, 18, ['Z.', 'YZ', 'XY'])
        stamp(g, 16, 22, ['.Y.', 'YWY', '.Y.'])
    else:
        # Sừng trăng bạc cong nhô ra từ trán chiến mã (Thiên Mã Nguyệt Điện độc đáo!)
        stamp(g, 9, 4, [
            'W.....',
            'ZW....',
            '.ZZ...',
            '..HZZ.',
            '...HH.',
        ])
        # Điểm sao tinh tú lấp lánh dọc bờm xanh phát quang
        for sx, sy in ((27, 9), (30, 14), (28, 19), (31, 23)):
            g[(sx, sy)] = 'W'
        # Huy hiệu trăng khuyết trên giáp cổ
        stamp(g, 16, 22, ['.ZZ', 'ZW.', '.ZZ'])

    # Đôi mắt chiến mã sắc & rực sáng
    g[(16, 12)] = 'O'
    g[(17, 12)] = 'O'
    g[(16, 13)] = 'O'
    g[(17, 13)] = 'W'
    g[(18, 13)] = 'Z'
    g[(17, 14)] = 'O'
    # Viền giáp má sắc nét
    for p in ((12, 16), (13, 15), (14, 15), (15, 16)):
        if p in g:
            g[p] = 'H' if side == 'sun' else 'V'

    mask = {p for p, r in g.items() if r not in ('O', 'X', 'Y', 'Z', 'W')}
    stone(g, mask, 78)
    crack(g, 14, 24, 5, 42)

    # Bệ đá chiến mã chạm khắc liền cổ
    base_top = row_mask({30: (9, 30), 31: (8, 31)})
    base_bot = row_mask({y: (7, 32) for y in (32, 33, 34, 35)})
    shade(g, base_top)
    shade(g, base_bot)
    for x in range(7, 33):
        g[(x, 32)] = 'H' if x < 21 else 'L'
        g[(x, 35)] = 'G'
    stamp(g, 18, 33, ['YWWY' if side == 'sun' else 'HWWZ'])
    return g


# ------------------------------------------------------------------ 6. TỐT (wp / bp)
def pawn(side):
    """Tốt Huyền Thoại NHỎ GỌN (y=10..36, rộng tối đa 20px — hàng 8 quân nhẹ mắt, không lẫn Tượng!):
    - Sun Pawn: Lư Lửa Thái Dương có đôi cánh vàng nhỏ ôm ngọn lửa sống rực rỡ (nâng cấp từ ý tưởng đuốc gốc!).
    - Moon Pawn: Đèn Trăng Tinh Linh chân bạc ôm vầng trăng khuyết & ngôi sao lơ lửng (nâng cấp từ trăng mini gốc!).
    """
    g = {}
    if side == 'sun':
        # 1. Ngọn lửa Thái Dương sống động 3 lớp (y=10..20)
        stamp(g, 15, 10, [
            '....W.....',
            '...ZWZ....',
            '..YZWZY...',
            '..YWWWY...',
            '.XYWWWYX..',
            '.XYWWWYXX.',
            '..YWWWY...',
            '..XYZYX...',
            '...XXX....',
        ])
        # 2. Chén lư đá ngà chạm cánh vàng nhỏ 2 bên (y=19..25)
        cup = row_mask(hw_rows([
            (19, 20, 6, 7),
            (21, 22, 6, 5),
            (23, 24, 4, 3),
        ]))
        shade(g, cup, dither=False)
        # Hai cánh tai vàng nhỏ vểnh nhẹ 2 bên miệng lư
        for (x, y), ch in (((11, 18), 'Z'), ((12, 19), 'Y'), ((28, 18), 'Y'), ((27, 19), 'X')):
            g[(x, y)] = ch
        stamp(g, 18, 20, ['YWWY'])
    else:
        # 1. Vầng Trăng Khuyết bạc ôm ngôi sao nhỏ lơ lửng phía trên đèn (y=10..20)
        stamp(g, 14, 10, [
            '..ZZZ.......',
            '.ZWWWH......',
            'ZWW.....W...',
            'ZWW....ZWZ..',
            'ZWW.....W...',
            'ZWW.........',
            '.ZWWWH.ZZ...',
            '..ZZZZZZ....',
            '....ZZ......',
        ])
        # 2. Miệng đèn nguyệt thực chạm cánh bạc nhỏ (y=19..24)
        cup = row_mask(hw_rows([
            (19, 20, 6, 7),
            (21, 22, 6, 5),
            (23, 24, 4, 3),
        ]))
        shade(g, cup, dither=False)
        for (x, y), ch in (((11, 18), 'V'), ((12, 19), 'H'), ((28, 18), 'H'), ((27, 19), 'L')):
            g[(x, y)] = ch
        stamp(g, 18, 20, ['HWWZ'])

    # 3. Trụ chân & Bệ đền NHỎ GỌN (hw tối đa 9 = rộng 18px)
    stem = row_mask(hw_rows([
        (25, 29, 3, 4),
        (30, 31, 6, 7),
        (32, 35, 9, 9),
    ]))
    shade(g, stem, dither=False)
    for x in range(11, 29):
        g[(x, 32)] = 'H' if x < 20 else 'L'
        g[(x, 35)] = 'G'
    g[(19, 27)] = 'Z'
    g[(20, 27)] = 'Y'
    stamp(g, 19, 33, ['WW'])
    stone(g, stem, 4, density=29)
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
