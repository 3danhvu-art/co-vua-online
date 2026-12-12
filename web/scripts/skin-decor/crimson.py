"""Background decorations for the Royal Crimson skin: heraldic banners, gold corner scrolls, a damask tile."""
import sys
from px import Canvas, hexc

OUT = sys.argv[1] if len(sys.argv) > 1 else '../../public/art/skins/royal-crimson'

G_HI, G, G_D, G_DD = hexc('#f4dc8a'), hexc('#e0b040'), hexc('#b8862e'), hexc('#7a5418')
C_HI, C, C_D, C_DD = hexc('#b03659'), hexc('#8f2444'), hexc('#6e1a33'), hexc('#3e0b1c')
RUBY, PEARL, EMER = hexc('#ff6b8e'), hexc('#fff4dc'), hexc('#3fae78')

CROWN = [
    ".h.....h.....h.",
    "hgg...hgg...hgg",
    ".g.....g.....g.",
    ".gg...hgg...gg.",
    ".hgg.hgggg.ggd.",
    ".hgggggggggggd.",
    ".DDDDDDDDDDDDD.",
    ".DrDDDeDDDrDDD.",
    ".DDDDDDDDDDDDD.",
]
ROOK = [
    "g.g.g.g",
    "ggggggd",
    ".hgggd.",
    "..hgd..",
    "..hgd..",
    "..hgd..",
    ".hgggd.",
    "hggggdd",
]
FLEUR = [
    "...g...",
    "..hgg..",
    "..hgd..",
    "g..g..g",
    "gg.g.gd",
    ".hgggd.",
    "ggggggd",
    "..g.d..",
    ".gg.dd.",
]
PAL = {'h': G_HI, 'g': G, 'd': G_D, 'D': G_D, 'r': RUBY, 'e': EMER, 'p': PEARL}


def banner():
    W, H = 36, 104
    cv = Canvas(W, H)
    left, right, top, bottom, notch = 5, 30, 8, 92, 82
    mid = (left + right) / 2
    # Velvet cloth with soft vertical folds and a swallowtail cut.
    for y in range(top, bottom + 1):
        for x in range(left, right + 1):
            cut = y > notch and abs(x - mid) < (y - notch) * 1.25
            if cut:
                continue
            f = (x - left) % 8
            c = C_HI if f == 1 else C_D if f in (5, 6) else C
            if y < top + 3:
                c = C_D
            cv.put(x, y, c)
    # Gold border just inside the edge, following the swallowtail.
    inner = Canvas(W, H)
    for y in range(H):
        for x in range(W):
            if cv.px[x, y][3]:
                edge = any(cv.get(x + dx, y + dy)[3] == 0 for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2) if abs(dx) + abs(dy) <= 2)
                if edge:
                    near = any(cv.get(x + dx, y + dy)[3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                    inner.put(x, y, G_D if near else G)
    cv.img.alpha_composite(inner.img)
    cv.px = cv.img.load()
    # Crest: crown over a shield with a gold rook, the king's tower of chess.
    cv.sprite(int(mid) - 7, 15, CROWN, PAL)
    sx0, sy0, sw, sh = int(mid) - 8, 26, 17, 20
    for y in range(sh):
        half = sw / 2 if y < sh - 7 else sw / 2 - (y - (sh - 7)) * 1.2
        for x in range(sw):
            dx = x - (sw - 1) / 2
            if abs(dx) <= half:
                border = abs(dx) > half - 1.2 or y == 0 or y == sh - 1
                field = C_DD if dx < 0 else C_D
                cv.put(sx0 + x, sy0 + y, G if border else field)
    cv.sprite(int(mid) - 3, sy0 + 5, ROOK, PAL)
    # A band of fleurs-de-lis and a chevron row: the house pattern.
    for fx in (int(mid) - 10, int(mid) + 4):
        cv.sprite(fx, 52, FLEUR, PAL)
    for x in range(left + 3, right - 2):
        y = 63 + abs((x % 6) - 3)
        cv.put(x, y, G)
        cv.put(x, y + 1, G_D)
    cv.sprite(int(mid) - 3, 69, FLEUR, PAL)
    # Rod with round finials, and the cords that hold the banner.
    for x in range(1, W - 1):
        cv.put(x, 3, G_HI)
        cv.put(x, 4, G)
        cv.put(x, 5, G_DD)
    for fx in (2, W - 3):
        cv.disc(fx, 4, 2.4, G)
        cv.put(fx - 1, 3, G_HI)
        cv.put(fx, 4, RUBY)
    for y in (6, 7):
        cv.put(left + 2, y, G_D)
        cv.put(right - 2, y, G_D)
    # Tassels under the two tails.
    for tx in (left + 3, right - 3):
        ty = bottom + 1
        for y in range(ty, ty + 3):
            cv.put(tx, y, G_D)
        cv.disc(tx, ty + 4, 1.4, G)
        for y in range(ty + 5, ty + 10):
            for x in (tx - 1, tx, tx + 1):
                if (x + y) % 2 == 0 or x == tx:
                    cv.put(x, y, G if y < ty + 8 else G_D)
    cv.outline(hexc('#11050a'))
    return cv


def corner():
    """Gold scrollwork for a bottom-left corner; mirrored for the right."""
    W, H = 44, 44
    cv = Canvas(W, H)
    import math
    # Two curling scrolls from the corner, with a crown-jewel rosette.
    def curl(cx, cy, r0, turns, start, sign):
        n = 160
        for i in range(n):
            t = i / n
            a = start + sign * t * turns * 2 * math.pi
            r = r0 * (1 - t * 0.8)
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            cv.put(x, y, G)
            cv.put(x + 0.6, y + 0.6, G_D)
    # L-shaped rail along the two edges
    for i in range(4, W):
        cv.put(i, H - 3, G_D); cv.put(i, H - 2, G)
        cv.put(2, H - 1 - i, G); cv.put(1, H - 1 - i, G_D)
    curl(14, H - 14, 9, 1.4, math.pi * 0.75, 1)
    curl(30, H - 8, 5, 1.2, math.pi, 1)
    curl(8, H - 30, 5, 1.2, math.pi * 0.5, -1)
    cv.disc(7, H - 7, 3.2, G)
    cv.disc(7, H - 7, 1.6, RUBY)
    cv.put(6, H - 8, G_HI)
    for (x, y) in ((22, H - 4), (38, H - 5), (4, H - 22), (4, H - 38)):
        cv.disc(x, y, 1.2, G_HI)
    cv.outline(hexc('#11050a'))
    return cv


def tile():
    """Damask: a faint gold lozenge lattice with a fleur-de-lis in every lozenge (32x32 native)."""
    cv = Canvas(32, 32)
    line = hexc('#e0b040', 30)
    for i in range(32):
        cv.put(i, (16 - i) % 32, line)
        cv.put(i, (16 + i) % 32, line)
    soft = {k: (v[0], v[1], v[2], 44) for k, v in PAL.items()}
    cv.sprite(13, 12, FLEUR, soft)
    for k in ('g',):
        pass
    for (x, y) in ((0, 0), (31, 0), (0, 31), (31, 31)):
        cv.put(x, y, hexc('#e0b040', 60))
    return cv


if __name__ == '__main__':
    b, c, t = banner(), corner(), tile()
    b.scaled(4).save(f'{OUT}/bg-banner.png', optimize=True)
    c.scaled(3).save(f'{OUT}/bg-corner.png', optimize=True)
    t.scaled(3).save(f'{OUT}/bg-damask.png', optimize=True)
    from PIL import Image
    from PIL import ImageOps
    ImageOps.mirror(Image.open(f'{OUT}/bg-corner.png')).save(f'{OUT}/bg-corner-r.png', optimize=True)
