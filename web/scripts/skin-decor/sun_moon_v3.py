"""Sun / Moon Goddess, vòng 1b: vẽ lại bộ quân (học từ Horrorfic: nhân vật, ô khắc, vết nứt phát sáng, bề mặt đá).

Hậu, Tượng, Xe, Tốt vẽ mới theo khối; Vua, Mã giữ dáng v2 rồi thêm lớp chi tiết. Hai phe cùng dáng thân,
khác huy hiệu/đỉnh (Sun: tia nắng, Moon: lưỡi liềm). Ghi ra docs/design/art/skins/sun-moon-goddess/v3/.

    cd web/scripts/skin-decor && python3 sun_moon_v3.py
"""
import math
import os
import random
from PIL import Image
import sun_moon as v2

OUT = os.path.join(v2.SRC, 'v3')
HEX, NEW, CODE = v2.HEX, v2.NEW, v2.CODE
CX = 19.5


def hsh(x, y, n=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (n * 83492791)) & 0xffff


def row_mask(rows):
    return {(x, y) for y, (a, b) in rows.items() for x in range(a, b + 1)}


def hw_rows(spec):
    """spec: [(y0, y1, hw0, hw1)] nội suy nửa bề rộng, đối xứng quanh 19.5."""
    rows = {}
    for y0, y1, h0, h1 in spec:
        for y in range(y0, y1 + 1):
            t = 0 if y1 == y0 else (y - y0) / (y1 - y0)
            hw = round(h0 + (h1 - h0) * t)
            rows[y] = (20 - hw, 19 + hw)
    return rows


def ellipse(cx, cy, rx, ry):
    return {(x, y) for y in range(int(cy - ry) - 1, int(cy + ry) + 2) for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1}


def shade(grid, mask, dither=True):
    """Ánh sáng trái-trên: H mép trên, L trái, M giữa, S phải, G mép dưới; chấm xen kẽ ở ranh giới + vân đá."""
    xs = [p[0] for p in mask]
    ys = [p[1] for p in mask]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    hw, hh = max(1, (x1 - x0) / 2), max(1, (y1 - y0) / 2)
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    for (x, y) in mask:
        if (x, y - 1) not in mask:
            role = 'H'
        elif (x, y + 1) not in mask:
            role = 'G'
        else:
            v = -((x - mx) / hw) * .75 - ((y - my) / hh) * .25
            role = 'L' if v > .42 else 'M' if v > -.18 else 'S'
            if dither:
                for thr, a, b in ((.42, 'L', 'M'), (-.18, 'M', 'S')):
                    if abs(v - thr) < .07 and (x + y) % 2 == 0:
                        role = b if role == a else a
        if (x - 1, y) not in mask and role in 'MS':
            role = 'L'
        if (x + 1, y) not in mask and role in 'ML':
            role = 'S'
        grid[(x, y)] = role


def stone(grid, mask, seed):
    """Vân đá: lốm đốm tối/sáng thưa, như bề mặt Horrorfic."""
    for (x, y) in mask:
        r, h = grid.get((x, y)), hsh(x, y, seed) % 23
        if r == 'M' and h == 0:
            grid[(x, y)] = 'S'
        elif r == 'M' and h == 1:
            grid[(x, y)] = 'L'
        elif r == 'S' and h == 2:
            grid[(x, y)] = 'G'
        elif r == 'L' and h == 3:
            grid[(x, y)] = 'H'


def outline(grid):
    add = []
    for (x, y) in grid:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in grid and 0 <= q[0] < 40 and 0 <= q[1] < 40:
                add.append(q)
    for q in add:
        grid[q] = 'O'


def stamp(grid, x0, y0, art, over=True):
    for j, line in enumerate(art):
        for i, ch in enumerate(line):
            if ch not in '. ':
                if over or (x0 + i, y0 + j) not in grid:
                    grid[(x0 + i, y0 + j)] = ch


def crack(grid, x, y, n, seed, drift=.5):
    """Vết nứt phát sáng: bước ngẫu nhiên đi xuống, chỉ vẽ lên thân đá; đầu mút sáng nhất."""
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


def base(grid, side):
    """Đế chung: bệ 2 tầng + dải khắc ở giữa (viên ngọc + 2 chấm)."""
    b = row_mask({y: (6, 33) for y in (32, 33, 34, 35)})
    n = row_mask({30: (9, 30), 31: (9, 30)})
    shade(grid, n)
    shade(grid, b)
    for x in range(6, 34):
        grid[(x, 32)] = 'H'
    stamp(grid, 12, 34, ['Y'])
    stamp(grid, 27, 34, ['Y'])
    stamp(grid, 18, 34, ['VZZV'])
    stone(grid, b, 5)
    return b | n


# ---------------------------------------------------------------- quân vẽ mới
SUN8 = ['.Y.ZZ.Y.', '..ZWWZ..', '.ZWWWWZ.', 'ZWWWWWWZ', 'ZWWWWWWZ', '.ZWWWWZ.', '..ZWWZ..', '.Y.ZZ.Y.']
MOON8 = ['..ZZZ...', '.ZWWW...', 'ZWW.....', 'ZWW..Y..', 'ZWW.....', 'ZWWW....', '.ZWWWZZ.', '..ZZZZ..']


def emblem(grid, side, x, y):
    stamp(grid, x, y, SUN8 if side == 'sun' else MOON8)


def rook(side):
    g = {}
    mer = set()
    for x0 in (7, 17, 27):
        mer |= row_mask({y: (x0, x0 + 5) for y in range(3, 8)})
    body = hw_rows([(8, 9, 14, 14), (10, 25, 11, 11), (26, 29, 12, 12)])
    body_m = row_mask(body)
    for m in (mer, body_m):
        shade(g, m)
    for x in range(6, 34):
        g[(x, 8)] = 'H'
    # ô khắc hình vòm chứa huy hiệu
    arch = hw_rows([(13, 13, 3, 3), (14, 14, 4, 4), (15, 15, 5, 5), (16, 27, 6, 6)])
    for p in row_mask(arch):
        g[p] = 'G'
    for (x, y) in row_mask(arch):
        if (x, y - 1) not in row_mask(arch):
            g[(x, y)] = 'O'
    for y in range(16, 28):
        g[(14, y)] = 'S'
        g[(25, y)] = 'S'
    emblem(g, side, 16, 17)
    # gạch xếp ở thân
    for y in (11, 12):
        for x in (10, 12, 14, 26, 28, 30):
            if (x + y) % 2 == 0 and g.get((x, y)) in ('M', 'L'):
                g[(x, y)] = 'S'
    stone(g, body_m | mer, 11)
    crack(g, 10, 13, 12, 3)
    crack(g, 29, 20, 9, 8)
    crack(g, 11, 28, 2, 9, .0)
    base(g, side)
    return g


def pawn(side):
    g = {}
    ped = hw_rows([(25, 25, 6, 6), (26, 29, 7, 9)])
    sh = hw_rows([(21, 24, 7, 9)])
    head = ellipse(CX, 15.5, 6.5, 6.5)
    for m in (row_mask(ped), row_mask(sh), head):
        shade(g, m)
    # mặt trùm: khe tối + đôi mắt phát sáng
    for p in ellipse(CX, 16.5, 3.4, 3.8):
        g[p] = 'G'
    for x in (17, 22):
        g[(x, 16)] = 'W'
        g[(x, 17)] = 'Z'
    # ngọc trán + ấn đeo ngực
    stamp(g, 19, 10, ['ZZ', 'WW'])
    stamp(g, 18, 22, ['YZZY'])
    stone(g, head | row_mask(ped) | row_mask(sh), 4)
    # vầng hào quang phía sau đầu
    halo = {}
    if side == 'sun':
        for k in range(10):
            a = k * math.pi / 5 + math.pi / 10
            for r in (9.2, 10.2, 11.2):
                x, y = round(CX + r * math.cos(a)), round(15.5 + r * math.sin(a))
                if (x, y) not in g and 0 <= y < 21:
                    halo[(x, y)] = 'Z' if r < 11 else 'Y'
    else:
        for r in (9, 9.8, 10.6):
            t = 0.9
            while t < 2 * math.pi - 0.6:
                x, y = round(CX + r * math.cos(t)), round(15.5 + r * math.sin(t))
                if (x, y) not in g and abs(t - math.pi * 1.5) > 0.0:
                    halo[(x, y)] = 'L' if r < 10 else 'Z'
                t += 0.04
        # Moon: liềm hở về phía phải-dưới
        halo = {p: v for p, v in halo.items() if not (p[0] > CX + 3 and p[1] > 13)}
        halo[(30, 6)] = 'W'
    g.update({p: v for p, v in halo.items() if p not in g})
    base(g, side)
    return g


def bishop(side):
    g = {}
    spec = [(4, 4, 1, 1), (5, 5, 2, 2), (6, 6, 3, 3), (7, 8, 4, 4), (9, 16, 5, 5), (17, 18, 6, 6), (19, 20, 9, 10), (21, 29, 10, 12)]
    body = row_mask(hw_rows(spec))
    shade(g, body)
    # khe mặt tối + mắt
    for p in ellipse(CX, 12.5, 3.2, 4):
        if p in body:
            g[p] = 'G'
    for x in (17, 22):
        g[(x, 12)] = 'W'
        g[(x, 13)] = 'Z'
    # ấn trán + dây thắt
    stamp(g, 18, 6, ['.ZZ.'.replace('.', ''), ])
    stamp(g, 19, 7, ['ZZ'])
    for y in (19, 20):
        for x in range(13, 27):
            if (x, y) in g and g[(x, y)] != 'O':
                g[(x, y)] = 'S' if y == 20 else 'L'
    stamp(g, 18, 19, ['YZZY'])
    # nếp áo choàng
    for x in (14, 17, 22, 25):
        for y in range(23, 30):
            if g.get((x, y)) in ('M', 'L') and (x + y) % 3 != 0:
                g[(x, y)] = 'S'
    # huy hiệu ngực
    emblem(g, side, 16, 22)
    stone(g, body, 14)
    # hào quang sau đầu
    if side == 'sun':
        for k in range(12):
            a = k * math.pi / 6
            for r in (7.4, 8.4):
                x, y = round(CX + r * math.cos(a) * 1.15), round(11 + r * math.sin(a))
                if (x, y) not in g and 0 <= y < 40:
                    g[(x, y)] = 'Y' if r > 8 else 'Z'
    else:
        for r in (8.2, 9.2, 10.2):
            t = 2.2
            while t < 2 * math.pi + 0.6:
                x, y = round(CX + r * math.cos(t)), round(11 + r * math.sin(t))
                if (x, y) not in g:
                    g[(x, y)] = 'Z' if r > 9 else 'L'
                t += 0.035
        g[(30, 3)] = 'W'
    base(g, side)
    return g


def queen(side):
    g = {}
    body = row_mask(hw_rows([(13, 14, 7, 7), (15, 20, 8, 9), (21, 29, 10, 12)]))
    shade(g, body)
    # ô khắc vòm chứa nữ thần phát sáng (đầu, hào quang, tay giang, váy loe)
    niche = hw_rows([(15, 15, 3, 3), (16, 16, 4, 4), (17, 27, 5, 5)])
    nm = row_mask(niche)
    for p in nm:
        g[p] = 'G'
    for y in range(17, 28):
        g[(14, y)] = 'S'
        g[(25, y)] = 'S'
    stamp(g, 18, 16, ['.ZZ.', 'ZWWZ', 'ZWWZ', '.ZZ.'])
    stamp(g, 16, 21, ['YYYYYYYY'])
    stamp(g, 17, 22, ['ZYYYYZ', '.ZYYZ.', '.ZYYZ.', 'ZYYYYZ', 'ZYYYYZ', 'YYYYYY'])
    if side == 'sun':
        crown = row_mask({y: (6, 33) for y in (10, 11, 12)})
        for cx0, apex in ((19, 2), (13, 5), (25, 5), (7, 8), (31, 8)):
            for y in range(apex, 10):
                hw = (y - apex) // 2
                crown |= {(x, y) for x in range(cx0 - hw, cx0 + 1 + hw + (0 if cx0 in (19, 25, 31) else 0))}
        crown = {(x, y) for (x, y) in crown if 0 <= x < 40}
        shade(g, crown)
        for p in ((19, 2), (20, 2), (13, 5), (14, 5), (25, 5), (26, 5), (7, 8), (8, 8), (31, 8), (32, 8)):
            if p in crown:
                g[p] = 'W'
    else:
        def horn(flip):
            o = ellipse(12.5, 9.5, 7.5, 8) - ellipse(15, 7, 6.5, 7)
            o = {p for p in o if p[1] <= 12}
            return {(39 - x, y) for x, y in o} if flip else o
        crown = row_mask({y: (6, 33) for y in (10, 11, 12)}) | horn(0) | horn(1)
        shade(g, crown)
        stamp(g, 18, 3, ['.ZZ.', 'ZWWZ', 'ZWWZ', '.ZZ.'])
        crown |= row_mask({y: (18, 21) for y in range(3, 7)})
    stone(g, body | crown, 21)
    crack(g, 8, 20, 9, 31)
    crack(g, 31, 22, 7, 17)
    base(g, side)
    return g


# ---------------------------------------------------------------- Vua / Mã: giữ dáng v2, thêm chi tiết
def finish(g, side, piece):
    mask = {p for p, r in g.items() if r not in 'O'}
    stone(g, mask, ord(piece))
    base_rows = row_mask({y: (6, 33) for y in (32, 33, 34, 35)}) | row_mask({30: (9, 30), 31: (9, 30)})
    stamp(g, 12, 34, ['Y'])
    stamp(g, 27, 34, ['Y'])
    stamp(g, 18, 34, ['VZZV'])
    if piece == 'k':
        crack(g, 10, 22, 8, 5)
        crack(g, 28, 24, 7, 6)
    if piece == 'n':
        crack(g, 22, 10, 8, 41)
        crack(g, 14, 22, 6, 42)


def load_old(side, piece):
    g = v2.load(side, piece)
    return g


def build():
    os.makedirs(OUT, exist_ok=True)
    for side in ('sun', 'moon'):
        for piece in 'kqrbnp':
            if piece == 'k' or piece == 'n':
                g = load_old(side, piece)
                for p in list(g):
                    if p[1] >= 30:
                        del g[p]
                base(g, side)
                finish(g, side, piece)
            else:
                g = {'q': queen, 'r': rook, 'b': bishop, 'p': pawn}[piece](side)
                outline(g)
            if side == 'moon':
                v2.rim_light(g)
            v2.render(side, g).save(os.path.join(OUT, f'{CODE[side]}{piece}.png'))
    print('ok ->', OUT)


if __name__ == '__main__':
    build()
