"""Sun / Moon Goddess, vòng 1 (nháp để chủ dự án duyệt).

Đọc 12 sprite demo cũ (docs/design/art/skins/sun-moon-goddess/old/), đổi sang "vai màu" (outline, bóng, thân,
sáng...), sửa dáng (Xe có 3 lỗ châu mai, bỏ pixel rời), rồi tô lại bằng bảng màu mới tách phe rõ hơn.
Ghi ra docs/design/art/skins/sun-moon-goddess/v2/ (chưa đưa vào web/public cho tới khi chủ dự án duyệt).

    cd web/scripts/skin-decor && python3 sun_moon.py
"""
import math
import os
import random
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, 'docs/design/art/skins/sun-moon-goddess')
OLD, OUT = os.path.join(SRC, 'old'), os.path.join(SRC, 'v2')

# Vai màu: O viền, G tối sâu, S bóng, M thân, L sáng, H sáng mạnh, V điểm sáng, X/Y/Z lõi (tối/vừa/sáng), W lõi nóng nhất.
OLD_ROLES = {
    'sun': dict(zip('OGSMLHVXYZW', '342623 613b2a 965b3d bc885b e5c99b f5dfb0 fff1cf aa462c ef782d ffae47 fff0ac'.split())),
    'moon': dict(zip('OGSMLHVXYZW', '151c2b 263650 365173 526d91 779cb7 a4c2d5 d8e9e9 245378 348fbe 6ac9eb dafaff'.split())),
}
# Sun: ngà cẩm thạch + vàng nhật kim (không cam đỏ của Lava). Moon: đá hắc diệu xanh chàm + bạc + lam (không cyan của Ice).
NEW = {
    'sun': dict(zip('OGSMLHVXYZW', '2b1912 8a5a35 c29659 e3c48f f2dfb2 fff5d8 fffbe8 c4701f f0a630 ffcb4a fff4b0'.split())),
    'moon': dict(zip('OGSMLHVXYZW', '070b16 10172a 1a2745 2c4166 4a6fa0 87a9d0 d2e6fa 1c4f90 3a8fe0 5aa8f0 dff4ff'.split())),
}
CODE = {'sun': 'w', 'moon': 'b'}
HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def load(side, piece):
    inv = {HEX(v): k for k, v in OLD_ROLES[side].items()}
    im = Image.open(os.path.join(OLD, f'{side}-{piece}.png')).convert('RGBA')
    grid = {}
    for y in range(40):
        for x in range(40):
            r, g, b, a = im.getpixel((x, y))
            if a >= 128:
                grid[(x, y)] = inv[(r, g, b)] if (r, g, b) in inv else min(inv.items(), key=lambda kv: sum((p - q) ** 2 for p, q in zip(kv[0], (r, g, b))))[1]
    return grid


def render(side, grid):
    im = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    for (x, y), role in grid.items():
        im.putpixel((x, y), HEX(NEW[side][role]) + (255,))
    return im


def drop_specks(grid, min_size=8):
    """Bỏ cụm pixel rời nhỏ (tàn lửa, chấm sao): để dành cho lớp VFX idle."""
    seen, comps = set(), []
    for p in grid:
        if p in seen:
            continue
        stack, comp = [p], []
        seen.add(p)
        while stack:
            cx, cy = stack.pop()
            comp.append((cx, cy))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (cx + dx, cy + dy)
                    if q in grid and q not in seen:
                        seen.add(q)
                        stack.append(q)
        comps.append(comp)
    for comp in comps:
        if len(comp) < min_size:
            for p in comp:
                del grid[p]


def paint_mask(grid, mask):
    """Tô khối bằng ánh sáng từ trái-trên (H trên, L trái, S phải, G dưới, M giữa) rồi bao viền O."""
    for (x, y) in mask:
        if (x, y - 1) not in mask:
            role = 'H'
        elif (x - 1, y) not in mask:
            role = 'L'
        elif (x + 1, y) not in mask:
            role = 'S'
        elif (x, y + 1) not in mask:
            role = 'G'
        else:
            role = 'M'
        grid[(x, y)] = role
    for (x, y) in mask:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in mask and q not in grid:
                grid[q] = 'O'


def rook_merlons(grid):
    """Xe: thay đỉnh cột phẳng bằng 3 lỗ châu mai (rộng 6, khe 4), phần còn lại giữ nguyên."""
    for y in range(2, 9):
        for x in range(0, 40):
            grid.pop((x, y), None)
    mask = set()
    for x0 in (8, 18, 28):
        for y in range(3, 6):
            mask.update((x, y) for x in range(x0, x0 + 6))
    mask.update((x, y) for y in range(6, 9) for x in range(8, 34))
    paint_mask(grid, mask)


def rim_light(grid):
    """Moon: viền sáng 1px ở mép trái-trên của thân để nổi trên ô tối."""
    out = []
    for (x, y), role in grid.items():
        if role in ('M', 'S') and (grid.get((x, y - 1)) == 'O' or grid.get((x - 1, y)) == 'O'):
            out.append((x, y))
    for p in out:
        grid[p] = 'L'


def build_pieces():
    os.makedirs(OUT, exist_ok=True)
    for side in ('sun', 'moon'):
        for piece in 'kqrbnp':
            grid = load(side, piece)
            if piece == 'r':
                rook_merlons(grid)
            if piece == 'p':
                drop_specks(grid)
            if side == 'moon':
                rim_light(grid)
            render(side, grid).save(os.path.join(OUT, f'{CODE[side]}{piece}.png'))


def build_board():
    """Mặt bàn nháp 320x320: ô sáng đá xám-tím ấm, ô tối đá phiến đêm; vòng thiên cầu khắc chìm ở tâm."""
    rnd = random.Random(23078)
    im = Image.new('RGBA', (320, 320))
    px = im.load()
    light, dark = HEX('706b7d'), HEX('1b2136')
    for by in range(8):
        for bx in range(8):
            even = (bx + by) % 2 == 0
            base = light if even else dark
            hi = tuple(min(255, c + 12) for c in base)
            lo = tuple(max(0, c - 14) for c in base)
            for y in range(40):
                for x in range(40):
                    c = base
                    if y == 0 and 0 < x < 39:
                        c = hi
                    if (y == 39 and x > 0) or (x == 39 and y > 0):
                        c = lo
                    px[bx * 40 + x, by * 40 + y] = c + (255,)
    for _ in range(600):
        x, y = rnd.randrange(320), rnd.randrange(320)
        k = rnd.choice((-1, 1)) * rnd.randrange(5, 10)
        for i in range(rnd.randrange(1, 4)):
            if x + i < 320:
                r, g, b, _ = px[x + i, y]
                px[x + i, y] = (max(0, min(255, r + k)), max(0, min(255, g + k)), max(0, min(255, b + k)), 255)

    def blend(x, y, col, a):
        if 0 <= x < 320 and 0 <= y < 320:
            r, g, b, _ = px[x, y]
            px[x, y] = tuple(int(o + (n - o) * a) for o, n in zip((r, g, b), col)) + (255,)

    cx = cy = 159.5

    def ring(radius, col, a, t0=0.0, t1=2 * math.pi):
        t = t0
        while t <= t1:
            blend(round(cx + radius * math.cos(t)), round(cy + radius * math.sin(t)), col, a)
            t += 0.003

    gold, silver, ink = HEX('e8c27a'), HEX('a9c8e6'), HEX('0d1020')
    for r in (91, 78, 37, 21):
        ring(r, ink, .45)
    ring(90, gold, .5, 0, math.pi)          # nửa dưới (Trắng, Sun)
    ring(90, silver, .5, math.pi, 2 * math.pi)  # nửa trên (Đen, Moon)
    ring(36, gold, .45, 0, math.pi)
    ring(36, silver, .45, math.pi, 2 * math.pi)
    for i in range(32):
        a = i * math.pi / 16
        r0 = 84 if i % 4 else 78
        col = silver if i >= 16 else gold
        n = 90 - r0
        for s in range(n):
            blend(round(cx + (r0 + s) * math.cos(a)), round(cy + (r0 + s) * math.sin(a)), col, .4)
    im.save(os.path.join(OUT, 'board-draft.png'))


if __name__ == '__main__':
    build_pieces()
    build_board()
    print('ok ->', OUT)
