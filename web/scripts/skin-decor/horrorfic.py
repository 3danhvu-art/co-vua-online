"""Page decorations for the Horrorfic Chess skin, in two modes taken from its two sides.

Day follows the white side (bone ivory, dried blood, ember fire); Night follows the black side (grave slate,
bruised violet, spectral blue fire). Both modes share one drawing and only swap palettes, so the page keeps its
layout when the player switches Day and Night.

Pieces (native pixels, shown at 2px per pixel on desktop):
  bg-gate-l / bg-gate-r  ossuary column: impaled skull on an iron spike, horned demon skull on the capital, a niche
                         stacked with skulls, an iron arm with a hanging cage and a slumped skeleton, a wall torch,
                         a plinth with a carved skull, melting candles; blood (Day) or ghost ichor (Night) dripping.
  bg-heap                heap of skulls with a great helm, a spear with an impaled skull and a torn flag, a crow.
  bg-grave               cracked cross headstone, a skeletal arm clawing out of the earth, a hanging lantern, candles.
  bg-ground              repeating strip: dead grass, half-buried skulls and ribs, roots, low fog.
  bg-web-l / bg-web-r    cobweb in the top corners with a hanging chain and hook and a spider.
  bg-stone               faint repeating flagstone tile with cracks and a carved rune.
  ui-scroll-knob         14x14 skull knob for the pixel scrollbar.
Each piece is written as <name>-day.png and <name>-night.png.
"""
import math
import random
import sys
from pathlib import Path

from PIL import ImageOps

from px import Canvas, bayer, hexc

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'public/art/skins/horrorfic-chess')

PALETTES = {
    # White side: ivory bone, old sandstone, dried blood, ember fire (from the white pieces and their ember VFX).
    'day': {
        'line': '#1a1210',
        'stone': ['#2e2420', '#4a3b33', '#6b594c', '#8f7b66', '#b4a084', '#d6c6a4'],
        'bone': ['#4a3b33', '#8a7862', '#c2b08e', '#e6d8b4', '#fff3d6'],
        'iron': ['#151214', '#2b2629', '#4a4245', '#6e6468'],
        'gore': ['#2e0c10', '#5a1519', '#8e2a24', '#b8432f'],
        'fire': ['#8e2a24', '#d0502c', '#f38b61', '#ffcc9e', '#fff2d0'],
        'eye': '#ff7a4a',
        'cloth': ['#2e0c10', '#5a1519', '#8e2a24'],
        'earth': ['#1f1714', '#3a2c25', '#5a4636', '#7d6650'],
        'grass': ['#3a2c25', '#5e4e3a', '#857152'],
        'fog': (243, 233, 214),
        'moss': '#5e5a3a',
        'tile': ['#c3b597', '#bbad8f', '#cdbfa1'],
        'crow': ['#120d0d', '#2a2224', '#4a3f44'],
        'glowing': False,
    },
    # Black side: grave slate, bruised violet, spectral blue fire (from the black pieces and their cold VFX).
    'night': {
        'line': '#04050a',
        'stone': ['#0b0c13', '#1b1a25', '#2f2c3a', '#463f52', '#625a6e', '#857b8f'],
        'bone': ['#24212c', '#4d4856', '#7d7480', '#aaa0a2', '#cfc7c2'],
        'iron': ['#07080d', '#181a24', '#2f3242', '#4d5266'],
        'gore': ['#12324a', '#1f5a80', '#3a8fc0', '#7bd0f0'],
        'fire': ['#1f4f86', '#3a8fd0', '#7bbfe8', '#bfefff', '#f0fdff'],
        'eye': '#8fe8ff',
        'cloth': ['#0c1626', '#1b2c45', '#2e4a6e'],
        'earth': ['#05060a', '#0e1018', '#1a1d29', '#2a2e3d'],
        'grass': ['#10121b', '#20242f', '#343a4a'],
        'fog': (150, 210, 240),
        'moss': '#1f3a3a',
        'tile': ['#0e131d', '#0c1019', '#121826'],
        'crow': ['#020306', '#0f1119', '#232736'],
        'glowing': True,
    },
}


class Px(Canvas):
    def blend(self, x, y, col, a):
        x, y = int(round(x)), int(round(y))
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        r, g, b, al = self.px[x, y]
        cr, cg, cb = col[:3]
        if al == 0:
            self.px[x, y] = (cr, cg, cb, int(255 * a))
        else:
            self.px[x, y] = (round(r + (cr - r) * a), round(g + (cg - g) * a), round(b + (cb - b) * a), al)

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, c)

    def line(self, x0, y0, x1, y1, c):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            self.put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c)

    def opaque(self, x, y):
        return self.get(x, y)[3] > 0


def pal(p):
    out = {}
    for k, v in p.items():
        if isinstance(v, list):
            out[k] = [hexc(c) for c in v]
        elif isinstance(v, str):
            out[k] = hexc(v)
        else:
            out[k] = v
    return out


# ---------- shared sprites ----------

SKULL = [
    "....hhhhh....",
    "..hhBBBBBhh..",
    ".hBBBBBBBBBm.",
    ".hBBBBBBBBBm.",
    "hBBBBBBBBBBBm",
    "hBmeeeBeeemBm",
    "hBeeEeBeEeeBm",
    "hBmeeemeeemBm",
    ".mBBBBnBBBBm.",
    "..mBBnnnBBm..",
    "..smtTtTtms..",
    "...mtmtmtm...",
]
SKULL_S = [
    "..hhhhh..",
    ".hBBBBBm.",
    "hBBBBBBBm",
    "hBeeBeeBm",
    "hBeEBEeBm",
    ".mBBnBBm.",
    "..mtttm..",
    "..m.m.m..",
]
DEMON = [  # horned skull for the capital
    "hh...............hh",
    ".hh.............hm.",
    ".hBh...........hBm.",
    "..hBh..hhhhh..hBm..",
    "..hBBhhBBBBBhhBBm..",
    "...mBBBBBBBBBBBm...",
    "...hBBBBBBBBBBBm...",
    "..hBBmeeeBeeemBBm..",
    "..hBBeeEeBeEeeBBm..",
    "..hBBmeeemeeemBBm..",
    "...mBBBBBnBBBBBm...",
    "....mBBBnnnBBBm....",
    "....smtTtTtTtms....",
    ".....tmtmtmtmt.....",
    "......t.....t......",
]


def skull(cv, x0, y0, c, rows=SKULL, dim=0, glow=False):
    b = c['bone']
    tone = {'h': b[4 - dim], 'B': b[3 - dim], 'm': b[2 - dim], 's': b[1], 'e': c['line'], 'n': c['line'],
            't': b[3 - dim], 'T': b[4 - dim], 'E': c['eye'] if glow else c['line']}
    cv.sprite(x0, y0, rows, tone)


def glow(cv, cx, cy, r, col, strength=0.55, clip=True):
    """Dithered light falling on opaque pixels (or into the air when clip is False)."""
    for y in range(int(cy - r), int(cy + r + 1)):
        for x in range(int(cx - r), int(cx + r + 1)):
            d = math.hypot(x - cx, y - cy) / r
            if d >= 1:
                continue
            a = (1 - d) ** 1.6 * strength
            if clip and not cv.opaque(x, y):
                continue
            if not clip and cv.opaque(x, y):
                continue
            if a > bayer(x, y) * 0.9:
                cv.blend(x, y, col, min(0.85, a + 0.15))


def flame(cv, cx, base, c, h=14, w=4.5, seed=0):
    f = c['fire']
    for y in range(h):
        t = y / h
        half = max(0.6, (1 - t) ** 0.8 * w + math.sin(y * 1.3 + seed) * 0.7)
        off = math.sin(y * 0.7 + seed) * 1.2 * t
        for x in range(int(cx - half - 2), int(cx + half + 3)):
            d = abs(x - cx - off) / half
            if d > 1:
                continue
            core = d < 0.35 and t < 0.65
            col = f[4] if core and t < 0.4 else f[3] if core else f[2] if d < 0.7 else f[1]
            cv.put(x, base - y, col)
    rnd = random.Random(seed)
    for _ in range(4):
        cv.put(cx + rnd.randint(-5, 5), base - h - rnd.randint(1, 7), f[2] if rnd.random() < 0.5 else f[1])


def drip(cv, x, y0, length, c):
    g = c['gore']
    for i in range(length):
        cv.put(x, y0 + i, g[2] if i < length - 2 else g[1])
        if i < length * 0.4:
            cv.put(x + 1, y0 + i, g[1])
    cv.put(x, y0 + length, g[3] if c['glowing'] else g[2])
    cv.put(x, y0 + length + 1, g[2] if c['glowing'] else g[1])


def crack(cv, x, y, n, c, rnd):
    s = c['stone']
    for _ in range(n):
        if cv.opaque(x, y):
            cv.put(x, y, s[0])
            if cv.opaque(x + 1, y) and rnd.random() < 0.3:
                cv.put(x + 1, y, s[4])
        x += rnd.choice((-1, 0, 1))
        y += 1 if rnd.random() < 0.7 else 0


def stone_block(cv, x0, y0, x1, y1, c, rnd, light=0):
    """A stone block: lit top-left edge, shadowed bottom-right, grain speckle."""
    s = c['stone']
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if y == y0 or x == x0:
                col = s[4 + light]
            elif y == y1 or x == x1:
                col = s[1]
            elif y == y1 - 1 or x == x1 - 1:
                col = s[2]
            else:
                col = s[3]
                n = rnd.random()
                if n < 0.08:
                    col = s[2]
                elif n < 0.12:
                    col = s[4]
            cv.put(x, y, col)


def chain(cv, x, y0, y1, c):
    i = c['iron']
    for y in range(y0, y1 + 1):
        k = (y - y0) % 4
        if k in (0, 2):
            cv.put(x, y, i[3] if k == 0 else i[2])
        else:
            cv.put(x - 1, y, i[2])
            cv.put(x + 1, y, i[1])


def crow(cv, x, y, c, flip=False):
    rows = [
        "....kk.....",
        "...kKkk....",
        "..ekKkkb...",
        "...kKkk....",
        "...kkkkk...",
        "..kkKKkkk..",
        ".kkKKKKkkk.",
        "kkKKKkkkkkk",
        "...kkkkk.kk",
        "....l.l....",
        "...ll.ll...",
    ]
    if flip:
        rows = [r[::-1] for r in rows]
    k = c['crow']
    cv.sprite(x, y, rows, {'k': k[1], 'K': k[2], 'e': c['eye'], 'b': c['iron'][3], 'l': c['iron'][2]})


def skeleton_slumped(cv, x0, y0, c):
    """Skeleton sitting slumped in a cage, about 16x26."""
    b = c['bone']
    skull(cv, x0 + 2, y0, c, SKULL_S, dim=1)
    for i in range(10):
        cv.put(x0 + 6, y0 + 8 + i, b[2])
    for r in range(4):
        y = y0 + 9 + r * 2
        for dx in range(1, 5 - r // 2):
            cv.put(x0 + 6 - dx, y + (dx > 2), b[3])
            cv.put(x0 + 6 + dx, y + (dx > 2), b[2])
    cv.line(x0 + 2, y0 + 9, x0 + 0, y0 + 18, b[3])
    cv.line(x0 + 10, y0 + 9, x0 + 13, y0 + 17, b[2])
    for k in range(3):
        cv.put(x0 + k - 1, y0 + 19 + (k % 2), b[2])
        cv.put(x0 + 13 + k, y0 + 18 + (k % 2), b[1])
    cv.rect(x0 + 4, y0 + 18, x0 + 9, y0 + 19, b[2])
    cv.line(x0 + 4, y0 + 20, x0 + 1, y0 + 24, b[3])
    cv.line(x0 + 9, y0 + 20, x0 + 13, y0 + 24, b[2])
    cv.line(x0 + 1, y0 + 24, x0 + 5, y0 + 25, b[2])
    cv.line(x0 + 13, y0 + 24, x0 + 9, y0 + 25, b[1])


# ---------- pieces ----------

def gate(c):
    W, H = 86, 300
    cv = Px(W, H)
    rnd = random.Random(11)
    s, i, b = c['stone'], c['iron'], c['bone']
    X0, X1 = 8, 55  # shaft

    y = 74
    row = 0
    while y < 268:
        h = 11
        x = X0 - (8 if row % 2 else 0)
        while x <= X1:
            stone_block(cv, max(X0, x), y, min(X1, x + 15), min(267, y + h), c, rnd, light=1 if x < X0 + 10 else 0)
            x += 16
        y += h + 1
        row += 1
    for yy in range(74, 268):  # right side falls into shadow
        for xx in range(X1 - 9, X1 + 1):
            if cv.opaque(xx, yy) and bayer(xx, yy) < (xx - (X1 - 9)) / 12:
                cv.blend(xx, yy, s[0], 0.45)
    for _ in range(140):
        xx, yy = rnd.randint(X0, X1), rnd.randint(74, 267)
        if rnd.random() < 0.5:
            cv.put(xx, yy, c['moss'])
    for _ in range(9):
        crack(cv, rnd.randint(X0 + 3, X1 - 3), rnd.randint(78, 240), rnd.randint(6, 18), c, rnd)

    # Ossuary niche: pointed arch recess stacked with skulls.
    nx0, nx1, ny0, ny1 = 15, 48, 88, 158
    cx = (nx0 + nx1) / 2
    for yy in range(ny0 - 6, ny1 + 1):
        for xx in range(nx0 - 3, nx1 + 4):
            top = ny0 + abs(xx - cx) ** 1.35 * 0.55 - 6
            if yy < top:
                continue
            edge = xx < nx0 or xx > nx1 or yy < top + 3
            cv.put(xx, yy, s[4] if edge and xx <= cx else s[2] if edge else s[0])
    for r, yy in enumerate(range(ny0 + 4, ny1 - 6, 11)):
        for k in range(3):
            xx = nx0 + 1 + k * 11 + (2 if r % 2 else 0)
            if xx + 12 > nx1 + 1:
                continue
            skull(cv, xx, yy, c, SKULL, dim=1 if (r + k) % 3 == 0 or r == 0 else 0 if k != 2 else 1, glow=(r == 2 and k == 1) or (r == 4 and k == 0))
    for yy in range(ny0 - 6, ny0 + 14):  # the arch throws shadow on the top row
        for xx in range(nx0, nx1 + 1):
            if cv.get(xx, yy)[:3] != c['stone'][0][:3] and bayer(xx, yy) < (ny0 + 14 - yy) / 22:
                cv.blend(xx, yy, c['stone'][0], 0.5)
    for xx in range(nx0, nx1 + 1):  # sill
        cv.put(xx, ny1 + 1, s[5])
        cv.put(xx, ny1 + 2, s[3])
        cv.put(xx, ny1 + 3, s[1])
    for dx, ln in ((nx0 + 5, 14), (nx0 + 16, 22), (nx0 + 27, 9)):
        drip(cv, dx, ny1 + 3, ln, c)

    # Capital: wide slab with dentils, demon skull above, iron spike with an impaled skull.
    for yy in range(62, 74):
        for xx in range(X0 - 5, X1 + 6):
            if yy in (62, 63):
                col = s[5] if xx < X1 else s[3]
            elif yy == 73:
                col = s[0]
            elif yy > 68 and (xx - X0) % 6 in (4, 5):
                col = s[1]
            else:
                col = s[3] if xx < X1 - 4 else s[2]
            cv.put(xx, yy, col)
    for xx in range(X0 - 2, X1 + 3):
        cv.put(xx, 61, s[2])
    cv.sprite(X0 + 14, 46, DEMON, {'h': b[4], 'B': b[3], 'm': b[1], 's': b[1], 'e': c['line'], 'n': c['line'],
                                   't': b[3], 'T': b[4], 'E': c['eye']})
    sx = X0 + 23
    for yy in range(4, 50):
        cv.put(sx, yy, i[3] if yy < 10 else i[2])
        cv.put(sx + 1, yy, i[1])
    cv.put(sx, 2, i[3])
    cv.put(sx, 3, i[3])
    skull(cv, sx - 6, 18, c, SKULL, dim=0, glow=True)
    for yy in range(18, 22):
        cv.put(sx, yy, i[3])
    drip(cv, sx - 2, 30, 7, c)
    drip(cv, sx + 3, 30, 11, c)

    # Iron arm with a hanging cage on the inner side.
    ay = 96
    for xx in range(X1 + 1, W - 3):
        cv.put(xx, ay, i[3])
        cv.put(xx, ay + 1, i[2])
        cv.put(xx, ay + 2, i[1])
    for k in range(10):
        cv.put(X1 + 1 + k, ay + 13 - k, i[2])
        cv.put(X1 + 2 + k, ay + 13 - k, i[1])
    cv.put(W - 4, ay - 1, i[3])
    cv.put(W - 4, ay - 2, i[3])
    crow(cv, W - 18, ay - 11, c, flip=True)
    hx = W - 12
    chain(cv, hx, ay + 3, ay + 18, c)
    cx0, cx1, cy0, cy1 = hx - 11, hx + 9, ay + 19, ay + 62
    for xx in range(cx0, cx1 + 1):
        dy = int(((xx - hx + 1) / 10.5) ** 2 * 6)
        cv.put(xx, cy0 + dy, i[3])
        cv.put(xx, cy0 + dy + 1, i[1])
    skeleton_slumped(cv, cx0 + 3, cy0 + 12, c)
    for xx in range(cx0, cx1 + 1, 4):
        top = cy0 + int(((xx - hx + 1) / 10.5) ** 2 * 6)
        for yy in range(top, cy1):
            cv.put(xx, yy, i[3] if xx < hx else i[2])
    for yy in (cy0 + 16, cy1 - 1):
        for xx in range(cx0, cx1 + 1):
            cv.put(xx, yy, i[2])
    for xx in range(cx0, cx1 + 1):
        cv.put(xx, cy1, i[1])
        cv.put(xx, cy1 + 1, i[0])
    drip(cv, hx - 3, cy1 + 2, 9, c)
    drip(cv, hx + 4, cy1 + 2, 5, c)
    for k in range(7):  # cobweb in the corner of the arm and the shaft
        if k % 2 == 0:
            cv.put(X1 + 1, ay + 3 + k, b[1])
        cv.put(X1 + 1 + k, ay + 3 + (6 - k) // 2 + 3, b[1])

    # Wall torch: bracket, cup, big flame.
    tx, ty = X0 + 24, 206
    cv.rect(tx - 2, ty, tx + 2, ty + 12, i[2])
    cv.rect(tx - 5, ty - 3, tx + 5, ty, i[3])
    cv.rect(tx - 4, ty + 1, tx + 4, ty + 2, i[1])
    for xx in range(tx - 6, tx + 7):
        cv.put(xx, ty - 4, i[3])

    # Plinth with a carved skull relief, bones and candles.
    for yy in range(268, 300):
        inset = 0 if yy > 276 else 3
        for xx in range(X0 - 7 + inset, X1 + 8 - inset):
            if yy in (268, 277):
                col = s[5]
            elif yy in (276, 299):
                col = s[0]
            else:
                col = s[3] if xx < X1 else s[2]
                if rnd.random() < 0.07:
                    col = s[2]
            cv.put(xx, yy, col)
    for xx in range(X0 + 15, X0 + 34):
        cv.put(xx, 280, s[1])
    skull(cv, X0 + 18, 281, c, SKULL, dim=1)
    for k, (bx, bh) in enumerate(((X0 - 3, 10), (X0 + 3, 7), (X1 - 1, 12), (X1 + 4, 6))):
        cv.rect(bx, 268 - bh, bx + 2, 267, b[3] if k % 2 else b[4])
        cv.put(bx + 2, 268 - bh + 3, b[2])
        cv.put(bx + 1, 268 - bh - 1, i[0])
        for d in range(2):
            cv.put(bx - 1, 268 - bh + 2 + d * 3, b[3])

    glow(cv, tx, ty - 12, 46, c['fire'][2], 0.55)
    glow(cv, X0 + 2, 255, 22, c['fire'][2], 0.35)
    glow(cv, X1 + 2, 252, 22, c['fire'][2], 0.35)
    glow(cv, sx, 24, 16, c['eye'], 0.3)
    flame(cv, tx, ty - 5, c, h=18, w=5, seed=2)
    for k, (bx, bh) in enumerate(((X0 - 3, 10), (X0 + 3, 7), (X1 - 1, 12), (X1 + 4, 6))):
        flame(cv, bx + 1, 268 - bh - 2, c, h=5, w=1.4, seed=k + 5)
    cv.outline(c['line'])
    glow(cv, tx, ty - 12, 30, c['fire'][2], 0.22, clip=False)
    return cv.img


def heap(c):
    W, H = 132, 104
    cv = Px(W, H)
    rnd = random.Random(5)
    b, i = c['bone'], c['iron']
    sx = 30
    for yy in range(4, 70):
        cv.put(sx, yy, c['earth'][3])
        cv.put(sx + 1, yy, c['earth'][2])
    for k in range(6):
        cv.line(sx - 2 + k // 3, 4 - k, sx + 3 - k // 3, 4 - k, i[3] if k < 3 else i[2])
    for yy in range(8, 30):
        for xx in range(sx + 2, sx + 22):
            hem = 26 + ((xx * 5) % 7) - (4 if xx % 4 == 0 else 0)
            if yy > hem or (xx > sx + 14 and (yy * 3 + xx) % 11 == 0):
                continue
            ccol = c['cloth'][1] if (xx - sx) % 5 else c['cloth'][0]
            if xx == sx + 2:
                ccol = c['cloth'][2]
            cv.put(xx, yy + int(math.sin(xx * 0.35) * 1.5), ccol)
    skull(cv, sx - 5, 34, c, SKULL, glow=True)
    drip(cv, sx - 1, 46, 8, c)

    e = c['earth']
    for yy in range(80, H):
        for xx in range(0, W):
            top = 84 + ((xx - 64) / 66) ** 2 * 16
            if yy < top:
                continue
            d = yy - top
            cv.put(xx, yy, e[3] if d < 1 else e[2] if d < 5 else e[1] if d < 11 else e[0])
    rows = [(52, 2, 30, 96), (62, 1, 16, 112), (74, 0, 4, 120), (84, 0, 6, 122)]
    for yy, dim, xa, xb in rows:
        x = xa + rnd.randint(0, 4)
        while x < xb - 6:
            skull(cv, x, yy + rnd.randint(-2, 2), c, SKULL if rnd.random() < 0.75 else SKULL_S, dim=dim,
                  glow=rnd.random() < 0.08)
            x += 11 + rnd.randint(0, 3)
        for _ in range(3):
            bx = rnd.randint(xa + 4, xb - 16)
            by = yy + rnd.randint(4, 9)
            ln = rnd.randint(8, 14)
            for k in range(ln):
                cv.put(bx + k, by - k // 3, b[3 - dim])
                cv.put(bx + k, by - k // 3 + 1, b[1])
            cv.put(bx - 1, by - 1, b[4 - dim])
            cv.put(bx + ln, by - ln // 3 - 1, b[4 - dim])
    hx, hy = 92, 48
    for yy in range(hy, hy + 22):
        for xx in range(hx, hx + 22):
            dx = (xx - hx - 10.5) / 11
            dy = (yy - hy - 9) / 12
            if dx * dx + max(dy, 0) ** 2 * 0.3 + min(dy, 0) ** 2 > 1:
                continue
            col = i[3] if xx < hx + 7 else i[2] if xx < hx + 16 else i[1]
            if yy == hy + 9 and hx + 3 < xx < hx + 19:
                col = c['line']
            if yy == hy + 10 and hx + 3 < xx < hx + 19:
                col = c['eye'] if xx in (hx + 7, hx + 14) else i[0]
            if xx == hx + 11 and yy > hy + 12:
                col = i[0]
            cv.put(xx, yy, col)
    for k in range(4):
        cv.put(hx + 4 + k * 4, hy + 14, i[3])
    cv.put(hx + 16, hy + 4, i[0])
    cv.put(hx + 17, hy + 5, i[0])
    crow(cv, hx + 6, hy - 11, c)
    glow(cv, sx, 40, 26, c['eye'], 0.25)
    cv.outline(c['line'])
    return cv.img


def grave(c):
    W, H = 124, 112
    cv = Px(W, H)
    rnd = random.Random(9)
    s, b, i = c['stone'], c['bone'], c['iron']
    gx = 52
    for yy in range(4, 94):
        for xx in range(gx - 28, gx + 29):
            dx = xx - gx
            vert = abs(dx) <= 8
            arm = 22 <= yy <= 36 and abs(dx) <= 26
            ring = 10 <= math.hypot(dx, yy - 29) <= 15 and yy < 46
            base = yy >= 78 and abs(dx) <= 18
            if not (vert or arm or ring or base):
                continue
            if yy < 6 and abs(dx) > 6:
                continue
            light = dx < -3
            col = s[4] if light else s[3] if dx < 4 else s[2]
            if rnd.random() < 0.09:
                col = s[2] if light else s[1]
            cv.put(xx + (94 - yy) // 30, yy, col)
    for yy in range(23, 36):  # carved recess with a skull whose eyes burn
        for xx in range(gx - 5, gx + 9):
            if math.hypot(xx - gx - 2, yy - 29) < 6.5:
                cv.put(xx, yy, s[1])
    skull(cv, gx - 2, 24, c, SKULL_S, dim=1, glow=True)
    for xx in range(gx - 13, gx + 14):
        if xx % 3:
            cv.put(xx, 84, s[1])
            cv.put(xx, 87, s[1])
    for _ in range(4):
        crack(cv, gx + rnd.randint(-6, 6), rnd.randint(36, 70), rnd.randint(10, 20), c, rnd)
    for yy in range(21, 27, 2):
        cv.put(gx + 24 + (yy - 21) // 2, yy, c['line'])
    crow(cv, gx - 27, 11, c)
    drip(cv, gx - 4, 48, 14, c)
    drip(cv, gx + 2, 50, 8, c)

    e = c['earth']
    for yy in range(88, H):
        for xx in range(4, W - 4):
            top = 90 + abs(xx - 66) ** 2 / 260
            if yy < top:
                continue
            d = yy - top
            col = e[3] if d < 1 else e[2] if d < 6 else e[1] if d < 14 else e[0]
            if rnd.random() < 0.08:
                col = e[3] if col != e[3] else e[2]
            cv.put(xx, yy, col)
    ax, ay = 96, 92
    for k in range(18):
        cv.put(ax + k // 4, ay - k, b[3])
        cv.put(ax + 1 + k // 4, ay - k, b[2])
    wx, wy = ax + 4, ay - 18
    for f, (fx, fy) in enumerate(((-5, -6), (-2, -9), (1, -10), (4, -8), (6, -3))):
        cv.line(wx, wy, wx + fx, wy + fy, b[4] if f < 3 else b[3])
        cv.put(wx + fx + (1 if fx > 0 else -1 if fx < 0 else 0), wy + fy + 1, b[2])
    cv.rect(wx - 2, wy - 1, wx + 2, wy + 1, b[3])
    for xx in range(ax - 6, ax + 10):
        cv.put(xx, ay + rnd.randint(-1, 1), e[3])
    px_ = 12
    for yy in range(30, 100):
        cv.put(px_ + (yy - 30) // 24, yy, e[3])
        cv.put(px_ + 1 + (yy - 30) // 24, yy, e[2])
    cv.line(px_, 30, px_ + 14, 28, e[3])
    lx = px_ + 13
    chain(cv, lx, 29, 36, c)
    cv.rect(lx - 4, 37, lx + 4, 38, i[3])
    for yy in range(39, 51):
        for xx in range(lx - 3, lx + 4):
            edge = xx in (lx - 3, lx + 3) or yy in (39, 50)
            cv.put(xx, yy, i[2] if edge else c['fire'][3] if abs(xx - lx) < 2 and 42 < yy < 48 else c['fire'][2])
    cv.rect(lx - 4, 51, lx + 4, 52, i[3])
    for k, (cxx, ch) in enumerate(((gx - 22, 9), (gx - 15, 6), (gx + 20, 11), (gx + 27, 7))):
        base = 92
        cv.rect(cxx, base - ch, cxx + 2, base, b[3] if k % 2 else b[4])
        cv.put(cxx - 1, base - ch + 2, b[3])
        cv.put(cxx + 1, base - ch - 1, i[0])
    glow(cv, lx, 45, 34, c['fire'][2], 0.5)
    glow(cv, gx, 86, 30, c['fire'][2], 0.22)
    glow(cv, gx + 2, 29, 12, c['eye'], 0.35)
    for k, (cxx, ch) in enumerate(((gx - 22, 9), (gx - 15, 6), (gx + 20, 11), (gx + 27, 7))):
        flame(cv, cxx + 1, 92 - ch - 2, c, h=5, w=1.4, seed=k + 9)
    cv.outline(c['line'])
    glow(cv, lx, 45, 16, c['fire'][2], 0.25, clip=False)
    return cv.img


def ground(c):
    W, H = 128, 44
    cv = Px(W, H)
    rnd = random.Random(3)
    e, g, b = c['earth'], c['grass'], c['bone']

    def top_at(x):
        return 12 + round(2.2 * math.sin(x / W * math.tau * 2) + 1.3 * math.sin(x / W * math.tau * 5 + 1))

    for x in range(W):
        t = top_at(x)
        for y in range(t, H):
            d = y - t
            col = e[3] if d == 0 else e[2] if d < 7 else e[1] if d < 18 else e[0]
            if 1 < d < 18 and bayer(x, y) < 0.12:
                col = e[3] if d < 7 else e[2]
            cv.put(x, y, col)
    for _ in range(30):
        x, y = rnd.randrange(W), rnd.randrange(18, H)
        cv.put(x, y, e[3])
        cv.put((x + 1) % W, y, e[2])
    for rx in (20, 77, 110):
        x, y = rx, top_at(rx) + 3
        for _ in range(16):
            cv.put(x % W, y, e[0])
            x += rnd.choice((-1, 1, 1))
            y += 1 if rnd.random() < 0.6 else 0
    skull(cv, 40, top_at(46) - 4, c, SKULL_S, dim=1)
    rx, ry = 92, top_at(96) + 1
    for k in range(5):
        for yy in range(ry - 6 + abs(k - 2), ry + 1):
            cv.put(rx + k * 2, yy, b[2] if k % 2 else b[3])
    cv.line(rx - 2, ry - 1, rx + 10, ry - 1, b[2])
    for bx, by, ln in ((6, 24, 10), (60, 30, 8), (118, 22, 7)):
        for k in range(ln):
            cv.put((bx + k) % W, by, b[2])
            cv.put((bx + k) % W, by + 1, b[1])
        cv.put(bx - 1, by - 1, b[3])
        cv.put((bx + ln) % W, by - 1, b[3])
    for x in range(0, W, 2):
        if rnd.random() < 0.6:
            h = rnd.randint(2, 7)
            lean = rnd.choice((-1, 0, 1))
            for k in range(h):
                cv.put((x + (k * lean) // 3) % W, top_at(x) - 1 - k, g[2] if k > h - 3 else g[1])
    for y in range(0, 22):
        for x in range(W):
            a = (1 - abs(y - 13) / 10) * (0.5 + 0.5 * math.sin(x / W * math.tau * 3 + y * 0.3))
            if a > bayer(x, y) * 1.4 + 0.15:
                cv.blend(x, y, c['fog'], 0.28 if cv.opaque(x, y) else 0.22)
    return cv.img


def web(c):
    W, H = 60, 60
    cv = Px(W, H)
    b, i = c['bone'], c['iron']
    col = b[2]
    for ang in (5, 22, 40, 58, 76, 88):
        a = math.radians(ang)
        for r in range(0, 56):
            x, y = r * math.cos(a), r * math.sin(a)
            if r < 20 or r % 2 == 0:
                cv.put(x, y, col)
    for rr in (10, 19, 28, 38, 48):
        for t in range(0, 90, 2):
            a = math.radians(t)
            sag = math.sin(math.radians((t % 18) * 10)) * 2
            cv.put((rr - sag) * math.cos(a), (rr - sag) * math.sin(a), b[1] if rr > 30 else col)
    chain(cv, 44, 0, 34, c)
    for x, y, k in ((44, 35, 3), (45, 36, 3), (45, 37, 2), (44, 38, 2), (43, 37, 2), (42, 36, 3)):
        cv.put(x, y, i[k])
    for y in range(18, 40):
        cv.put(24, y, b[1])
    sp = [
        "k..k.k..k",
        ".k.kkk.k.",
        "..kKKKk..",
        "kkkKeKkkk",
        "..kkkkk..",
        ".k.kkk.k.",
        "k...k...k",
    ]
    cv.sprite(20, 40, sp, {'k': c['crow'][1], 'K': c['crow'][2], 'e': c['eye']})
    cv.outline(c['line'], keep_gaps=True)
    return cv.img


def stone_tile(c):
    W = H = 48
    cv = Px(W, H)
    t = c['tile']
    rnd = random.Random(4)
    cv.rect(0, 0, W - 1, H - 1, t[0])
    for y in range(H):
        for x in range(W):
            if bayer(x, y) < 0.08 and rnd.random() < 0.5:
                cv.put(x, y, t[1])
    for x in range(W):
        cv.put(x, 0, t[1])
        cv.put(x, 24, t[1])
        cv.put(x, 1, t[2])
        cv.put(x, 25, t[2])
    for y in range(24):
        cv.put(0, y, t[1])
    for y in range(24, 48):
        cv.put(24, y, t[1])
    x, y = 10, 4
    for _ in range(14):
        cv.put(x, y, t[1])
        x += rnd.choice((0, 1))
        y += 1
    rune = ["..k..", ".k.k.", "kkkkk", "..k..", ".k.k."]
    cv.sprite(32, 8, rune, {'k': t[1]})
    return cv.img


def knob(c):
    cv = Px(14, 14)
    skull(cv, 0, 1, c, SKULL, glow=True)
    cv.outline(c['line'])
    return cv.img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in list(OUT.glob('bg-*-day.png')) + list(OUT.glob('bg-*-night.png')):
        old.unlink()
    for mode, p in PALETTES.items():
        c = pal(p)
        g = gate(c)
        g.save(OUT / f'bg-gate-l-{mode}.png')
        ImageOps.mirror(g).save(OUT / f'bg-gate-r-{mode}.png')
        heap(c).save(OUT / f'bg-heap-{mode}.png')
        grave(c).save(OUT / f'bg-grave-{mode}.png')
        ground(c).save(OUT / f'bg-ground-{mode}.png')
        w = web(c)
        w.save(OUT / f'bg-web-l-{mode}.png')
        ImageOps.mirror(w).save(OUT / f'bg-web-r-{mode}.png')
        stone_tile(c).save(OUT / f'bg-stone-{mode}.png')
        knob(c).save(OUT / f'ui-scroll-knob-{mode}.png')
    print('wrote', OUT)


if __name__ == '__main__':
    main()
