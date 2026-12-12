"""Background decorations for the Royal Crimson skin: heraldic banners, gold corner scrolls at the top,
a palace frieze along the bottom with a crown on a cushion and a treasure chest, and a damask tile."""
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



INK = hexc('#11050a')


def coin(cv, x, y, r=2.2):
    cv.disc(x, y, r, G)
    cv.disc(x - 0.6, y - 0.6, r * 0.45, G_HI)
    cv.put(x + r * 0.5, y + r * 0.5, G_D)


def frieze():
    """Palace wainscot for the bottom edge: gold rails, arches with a fleur-de-lis, ruby studs (32x18, repeats across)."""
    W, H = 32, 18
    cv = Canvas(W, H)
    for x in range(W):
        for y in range(H):
            cv.put(x, y, C_DD)
        cv.put(x, 0, G_HI)
        cv.put(x, 1, G)
        cv.put(x, 2, G_DD)
        if x % 4 == 1:
            cv.put(x, 3, G_D)
        cv.put(x, H - 3, G_DD)
        cv.put(x, H - 2, G)
        cv.put(x, H - 1, G_D)
    import math
    for i in range(80):
        a = math.pi * i / 79
        x, y = 16 + 11 * math.cos(a), 15 - 10 * math.sin(a)
        cv.put(x, y, G_D)
    for y in range(5, 15):
        cv.put(4, y, G_DD)
        cv.put(28, y, G_DD)
    soft = dict(PAL)
    cv.sprite(13, 6, FLEUR, soft)
    for sx in (0, 31):
        cv.put(sx, 8, RUBY)
        cv.put(sx, 7, G)
        cv.put(sx, 9, G_D)
    return cv


def crown_cushion():
    """A royal crown resting on a velvet cushion with gold tassels, a few coins beside it (48x42)."""
    W, H = 48, 42
    cv = Canvas(W, H)
    # Cushion: soft rounded slab, darker underside, seam highlight.
    for y in range(22, 36):
        for x in range(4, 44):
            dx = min(x - 4, 43 - x)
            dy = min(y - 22, 35 - y)
            if dx + dy < 3:
                continue
            c = C_HI if y < 25 else C if y < 31 else C_D
            if y == 28 and x % 3 == 0:
                c = C_HI
            cv.put(x, y, c)
    for y in range(31, 36):
        cv.put(5, y, C_DD)
        cv.put(42, y, C_DD)
    # Gold piping along the cushion's seam.
    for x in range(7, 41):
        cv.put(x, 27, G_D if x % 2 else G)
    # Tassels at the four corners.
    for tx, ty in ((4, 24), (43, 24), (5, 34), (42, 34)):
        cv.disc(tx, ty, 1.5, G)
        for k in range(1, 4):
            cv.put(tx - 1, ty + 1 + k, G_D)
            cv.put(tx, ty + 1 + k, G)
            cv.put(tx + 1, ty + 1 + k, G_D)
    # Crown: velvet cap, five slim gold points tipped with pearls, a jewelled band.
    for y in range(7, 18):
        for x in range(14, 34):
            d = ((x - 24) / 10) ** 2 + ((y - 17) / 10) ** 2
            if d <= 1:
                cv.put(x, y, C if (x + y) % 4 else C_HI)
    pts = [(12, 6), (18, 3), (24, 1), (30, 3), (36, 6)]
    for px_, py_ in pts:
        for y in range(py_ + 2, 18):
            half = 0.5 + (y - py_) * 0.2
            for x in range(int(round(px_ - half)), int(round(px_ + half)) + 1):
                cv.put(x, y, G_HI if x < px_ else G if x == px_ else G_D)
        cv.disc(px_, py_, 1.5, PEARL)
        cv.put(px_ - 1, py_ - 1, hexc('#ffffff'))
    # Gold arches from point to point over the velvet.
    import math
    for a_, b_ in zip(pts, pts[1:]):
        for i in range(12):
            t = i / 11
            x = a_[0] + (b_[0] - a_[0]) * t
            y = 14 - math.sin(math.pi * t) * 3
            cv.put(x, y, G_D)
    for y in range(17, 23):
        for x in range(11, 38):
            c = G_HI if y == 17 else G_DD if y == 22 else G
            cv.put(x, y, c)
    for jx, jc in ((15, EMER), (20, RUBY), (24, hexc('#5b8cff')), (28, RUBY), (33, EMER)):
        cv.disc(jx, 19.5, 1.3, jc)
        cv.put(jx - 1, 19, PEARL)
    # Coins on the floor in front.
    for (x, y) in ((8, 37), (12, 38), (40, 37)):
        coin(cv, x, y, 1.8)
    cv.outline(INK)
    return cv


def treasure_chest():
    """An open chest of gold coins with a goblet and a string of pearls (56x44)."""
    W, H = 56, 44
    cv = Canvas(W, H)
    x0, x1, yt, yb = 8, 47, 22, 40
    # Lid tipped back: we see its dark lining framed by gold, narrower at the top.
    for y in range(4, 20):
        k = (19 - y) * 0.3
        for x in range(int(x0 + 1 + k), int(x1 - 1 - k) + 1):
            edge = x <= x0 + 2 + k or x >= x1 - 2 - k or y <= 5
            c = G if edge else (C_DD if (x + y) % 6 else C_D)
            cv.put(x, y, c)
        cv.put(x0 + 1 + k, y, G_D)
        cv.put(x1 - 1 - k, y, G_DD)
    for x in range(int(x0 + 6), int(x1 - 5)):
        cv.put(x, 4, G_HI)
    for y in range(7, 19):
        cv.put(28, y, G_D)
    # Heap of coins spilling over the rim.
    import random
    rnd = random.Random(7)
    for _ in range(46):
        cx = rnd.uniform(x0 + 2, x1 - 2)
        top = 18 + abs(cx - 28) * 0.18
        cy = rnd.uniform(top, 24)
        coin(cv, cx, cy, rnd.choice((1.6, 2.0, 2.3)))
    # Goblet standing in the coins: wide bowl, slim stem, round foot.
    gx = 39
    for y in range(9, 15):
        half = 3.6 - (y - 9) ** 1.6 * 0.22
        for x in range(int(round(gx - half)), int(round(gx + half)) + 1):
            cv.put(x, y, G_HI if x < gx - 1 else G if x <= gx + 1 else G_D)
    for x in range(gx - 3, gx + 4):
        cv.put(x, 9, G_HI)
    cv.disc(gx, 11.5, 0.9, RUBY)
    for y in range(15, 19):
        cv.put(gx, y, G)
        cv.put(gx + 1, y, G_D)
    for x in range(gx - 2, gx + 4):
        cv.put(x, 19, G)
    # Body of the chest.
    for y in range(yt, yb + 1):
        for x in range(x0, x1 + 1):
            c = C if y < yb - 4 else C_D
            if x in (x0, x1) or y in (yt, yb):
                c = G_D
            cv.put(x, y, c)
    for x in range(x0, x1 + 1):
        cv.put(x, yt, G_HI)
        cv.put(x, yt + 1, G)
    for bx in (x0 + 7, x1 - 7):
        for y in range(yt, yb + 1):
            cv.put(bx, y, G)
            cv.put(bx + 1, y, G_D)
    # Lock plate with a keyhole.
    mx = (x0 + x1) // 2
    for y in range(yt + 2, yt + 10):
        for x in range(mx - 3, mx + 4):
            cv.put(x, y, G if x < mx + 2 else G_D)
    cv.put(mx, yt + 5, INK)
    cv.put(mx, yt + 6, INK)
    cv.put(mx, yt + 7, INK)
    cv.put(mx - 2, yt + 3, G_HI)
    # Pearl string draped over the front.
    for i in range(18):
        x = x0 + 3 + i * 1.3
        y = yt + 2 + (i * (17 - i)) * 0.06
        cv.disc(x, y, 0.8, PEARL)
    # Spilled coins and a ruby on the floor.
    for (x, y) in ((4, 41), (50, 40), (53, 42), (2, 42.5)):
        coin(cv, x, y, 1.8)
    cv.disc(51, 36, 1.4, RUBY)
    cv.put(50, 35, PEARL)
    cv.outline(INK)
    return cv


def fx_glint():
    """7x7 four-point star for the gold sparkles (web/src/ui/ambience)."""
    cv = Canvas(7, 7)
    cv.sprite(0, 0, ["...h...",
                     "...h...",
                     "..hgh..",
                     "hhgWghh",
                     "..hgh..",
                     "...h...",
                     "...h..."], {'h': G_HI, 'g': G, 'W': PEARL})
    return cv


if __name__ == '__main__':
    fx_glint().scaled(3).save(f'{OUT}/fx-glint.png', optimize=True)
    from PIL import ImageOps
    b, c, t = banner(), corner(), tile()
    b.scaled(4).save(f'{OUT}/bg-banner.png', optimize=True)
    t.scaled(3).save(f'{OUT}/bg-damask.png', optimize=True)
    # The corner scroll is drawn for bottom-left; flip it so it sits in the top corners.
    tl = ImageOps.flip(c.scaled(3))
    tl.save(f'{OUT}/bg-corner-tl.png', optimize=True)
    ImageOps.mirror(tl).save(f'{OUT}/bg-corner-tr.png', optimize=True)
    frieze().scaled(3).save(f'{OUT}/bg-frieze.png', optimize=True)
    crown_cushion().scaled(4).save(f'{OUT}/bg-crown.png', optimize=True)
    treasure_chest().scaled(4).save(f'{OUT}/bg-chest.png', optimize=True)
