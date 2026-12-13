"""Background scene for the Sakura Blossom skin (pixel art, drawn at native size then scaled 3x).

One cherry tree hugs the left edge of the window: a big branch reaches across the top-left corner and
splits into two smaller branches, the trunk runs down the edge (a seamless bark tile fills any height)
and ends in roots on a grass carpet that runs along the bottom. On the right, a stone lantern and a
flowering shrub stand in the grass, with fallen petals all along it.

Files (web/public/art/skins/sakura-blossom/):
  bg-branch.png   top-left: trunk top + big branch with two smaller branches
  bg-trunk.png    seamless bark tile, repeat-y along the left edge
  bg-trunk-strip.png  one row of bark to stretch to any height (narrow screens, below the header)
  bg-roots.png    bottom-left: trunk foot with roots and a low blossoming branch
  bg-grass.png    seamless grass strip with fallen petals, repeat-x along the bottom
  bg-lantern.png  bottom-right: stone lantern and flowering shrub
  bg-blossoms.png repeating sky of drifting blossoms and petals
"""
import math, random, sys
from px import Canvas, hexc, bayer, quad_bezier

OUT = sys.argv[1] if len(sys.argv) > 1 else '../../public/art/skins/sakura-blossom'
K = 3                        # every native pixel is 3 CSS px
TRUNK_X0, TRUNK_X1 = 14, 34  # trunk spans these native columns in every trunk image

BARK = [hexc('#2e1220'), hexc('#4a1f33'), hexc('#5f2a41'), hexc('#78374f'), hexc('#95506a')]
OUTLINE = hexc('#2e1220')

# Blossom palettes, back to front: deeper pink behind, near-white in front.
TONES = [
    {'P': hexc('#e88bac'), 'D': hexc('#d06a92'), 'c': hexc('#a3325c'), 'Y': hexc('#f2b84b')},
    {'P': hexc('#f6b0c6'), 'D': hexc('#e98fae'), 'c': hexc('#c4557f'), 'Y': hexc('#ffd56f')},
    {'P': hexc('#ffe3ec'), 'D': hexc('#f8bcd0'), 'c': hexc('#e2668f'), 'Y': hexc('#ffd56f')},
]
BUD = hexc('#c4557f')
CLUSTER_EDGE = hexc('#b04a74')

# Five-petal blossoms. Top petal notched; side petals; two lower petals; gold heart.
FLOWER_L = [
    "..P.P..",
    "..PPP..",
    "PP.c.PP",
    "PPcYcPD",
    "..PcP..",
    ".PPD.DD",
    ".PD...D",
]
FLOWER_M = [
    "..P..",
    "PPcPP",
    ".cYc.",
    ".PcD.",
    "PD.DD",
]
FLOWER_S = [
    ".P.",
    "PYD",
    ".D.",
]
PETALS = [["PP", ".D"], [".P", "PD"], ["P.", "PD"], ["PPD"]]


# Short dark lenticel marks on the bark, repeating every 40 rows like the bark tile.
LENTICELS = [(6, 17, 21), (13, 26, 30), (19, 20, 23), (27, 28, 31), (33, 16, 19), (37, 23, 26)]


def bark_color(x, y=0):
    """Bark shade from the column, plus lenticels that repeat every 40 rows, so tiles line up."""
    for (ry, xa, xb) in LENTICELS:
        if y % 40 == ry and xa <= x < xb:
            return BARK[0] if x < xb - 1 else BARK[1]
        if y % 40 == ry - 1 and xa <= x < xb:
            return BARK[4]
    t = (x - TRUNK_X0) / (TRUNK_X1 - TRUNK_X0)
    if t < 0.12:
        i = 0
    elif t < 0.3:
        i = 1
    elif t < 0.62:
        i = 2 if (x % 4) else 1
    elif t < 0.85:
        i = 3 if (x % 3) else 2
    else:
        i = 4 if x % 2 else 3
    return BARK[i]


def trunk_column(cv, y0, y1):
    for y in range(y0, y1):
        for x in range(TRUNK_X0, TRUNK_X1):
            cv.put(x, y, bark_color(x, y))
        cv.put(TRUNK_X0 - 1, y, OUTLINE)
        cv.put(TRUNK_X1, y, OUTLINE)


def limb(cv, p0, p1, p2, r0, r1, n=120):
    """A tapering branch: dark underside, light top edge, outline added later."""
    for t, x, y in quad_bezier(p0, p1, p2, n):
        r = r0 + (r1 - r0) * t
        for yy in range(int(y - r - 1), int(y + r + 2)):
            for xx in range(int(x - r - 1), int(x + r + 2)):
                dy = yy - y
                if (xx - x) ** 2 + dy * dy <= r * r:
                    if dy > r * 0.35:
                        c = BARK[1]
                    elif dy < -r * 0.45:
                        c = BARK[4] if (xx + yy) % 3 else BARK[3]
                    else:
                        c = BARK[2] if (xx * 3 + yy) % 7 else BARK[3]
                    cv.put(xx, yy, c)


def cluster(cv, cx, cy, rx, ry, n, seed, hang=0.35):
    """A blossom cluster: many small flowers in three depths and a few buds, hanging a little below its centre."""
    rnd = random.Random(seed)
    layer = Canvas(cv.w, cv.h)
    for depth in range(3):
        count = int(n * (0.45, 0.35, 0.2)[depth])
        spread = (1.0, 0.85, 0.6)[depth]
        for _ in range(count):
            a = rnd.uniform(0, 2 * math.pi)
            d = math.sqrt(rnd.random()) * spread
            x = cx + math.cos(a) * rx * d
            y = cy + math.sin(a) * ry * d + abs(math.sin(a)) * ry * hang * d
            if depth == 2:                       # front flowers lean to the light (up-left)
                x -= rx * 0.15
                y -= ry * 0.15
            spr = FLOWER_L if (depth == 2 and rnd.random() < 0.7) or rnd.random() < 0.25 else FLOWER_M
            if depth == 0 and rnd.random() < 0.4:
                spr = FLOWER_S
            layer.sprite(int(x) - len(spr[0]) // 2, int(y) - len(spr) // 2, spr, TONES[depth])
    for _ in range(max(2, n // 6)):
        a = rnd.uniform(0, 2 * math.pi)
        layer.put(cx + math.cos(a) * rx * 1.05, cy + math.sin(a) * ry * 1.05 + ry * 0.3, BUD)
    layer.outline(CLUSTER_EDGE, keep_gaps=True)
    cv.img.alpha_composite(layer.img)
    cv.px = cv.img.load()


def petals(cv, spots, tone=1, seed=0):
    rnd = random.Random(seed)
    for (x, y) in spots:
        cv.sprite(x, y, PETALS[rnd.randrange(len(PETALS))], TONES[tone])


def finish(cv):
    cv.outline(OUTLINE, keep_gaps=True)


def branch_tl():
    """Top-left: the big branch leaves the trunk sideways and splits into two smaller ones.

    The upper fork runs nearly level so it passes under the site logo (about native x 106-173, y 9-20)
    and over the top of the side panel; the lower fork dips down in the margin beside the panel."""
    W, H = 200, 84
    wood = Canvas(W, H)
    trunk_column(wood, 0, H)
    limb(wood, (30, 30), (52, 26), (74, 29), 7.2, 5.0)        # the big branch
    limb(wood, (72, 29), (122, 33), (190, 21), 4.6, 1.0)      # upper fork, nearly level with a gentle sag
    limb(wood, (72, 30), (86, 46), (98, 70), 4.2, 1.6)        # lower fork, dipping down
    limb(wood, (50, 27), (54, 16), (64, 6), 2.6, 1.0)         # twig up into the corner
    limb(wood, (120, 25), (128, 30), (134, 36), 1.4, 0.8)
    limb(wood, (166, 24), (174, 28), (180, 34), 1.4, 0.8)
    limb(wood, (88, 50), (80, 58), (76, 66), 1.4, 0.8)
    trunk_column(wood, 0, H)                                  # repaint so the joint reads as one piece
    finish(wood)
    cv = wood
    for i, (x, y, rx, ry, n, hang) in enumerate([
        (62, 10, 13, 8, 32, 0.3), (46, 22, 12, 8, 28, 0.3), (78, 24, 12, 7, 28, 0.6),
        (104, 30, 12, 6, 26, 0.7), (136, 33, 12, 6, 26, 0.7), (168, 31, 11, 6, 24, 0.7), (188, 25, 8, 6, 18, 0.6),
        (96, 62, 10, 9, 26, 0.4), (78, 66, 8, 7, 18, 0.4), (38, 44, 8, 7, 18, 0.4),
    ]):
        cluster(cv, x, y, rx, ry, n, 100 + i, hang)
    petals(cv, [(60, 78), (116, 46), (150, 50), (184, 44), (44, 70)], 1, 3)
    return cv


def trunk_strip():
    """One row of bark, for stretching to any height (used where the tree must start below the header)."""
    cv = Canvas(48, 1)
    for x in range(TRUNK_X0, TRUNK_X1):
        cv.put(x, 0, bark_color(x, 1))
    cv.put(TRUNK_X0 - 1, 0, OUTLINE)
    cv.put(TRUNK_X1, 0, OUTLINE)
    return cv


def trunk_tile():
    cv = Canvas(48, 40)
    trunk_column(cv, 0, 40)
    return cv


def roots():
    """Trunk foot (the bark tile shows above it) flaring into roots that grip the grass."""
    W, H = 120, 112
    wood = Canvas(W, H)
    trunk_column(wood, 64, 100)
    for y in range(84, 104):
        u = (y - 84) / 20
        for x in range(int(TRUNK_X0 - 9 * u ** 2.2), int(TRUNK_X1 + 15 * u ** 2.2)):
            if x < TRUNK_X0 or x >= TRUNK_X1:
                left = x < TRUNK_X0
                c = BARK[0] if left else (BARK[3] if (x - TRUNK_X1) % 5 == 1 else BARK[2])
                if y > 100:
                    c = BARK[1]
            else:
                c = bark_color(x, y)
            wood.put(x, y, c)
    limb(wood, (TRUNK_X0 + 2, 100), (4, 101), (-6, 107), 4.6, 2.2)        # root into the window edge
    limb(wood, (TRUNK_X1 - 2, 100), (48, 99), (66, 105), 4.8, 1.6)        # long root to the right
    limb(wood, (TRUNK_X1 - 8, 104), (62, 108), (98, 111), 3.2, 1.0)
    limb(wood, (24, 103), (27, 108), (31, 113), 3.4, 2.0)                 # root diving into the ground
    limb(wood, (56, 103), (64, 99), (72, 98), 1.6, 0.8)                   # little root knob
    # A low branch reaches right with a few clusters.
    limb(wood, (32, 40), (60, 30), (96, 22), 3.6, 1.2)
    limb(wood, (60, 32), (72, 44), (84, 50), 1.8, 1.0)
    finish(wood)
    for x in range(TRUNK_X0 - 1, TRUNK_X1 + 1):   # open top: the bark tile continues the trunk upward
        wood.px[x, 63] = (0, 0, 0, 0)
    cv = wood
    # grass blades in front of the roots so the tree stands in the grass, not on it
    for x in range(-2, 104, 2):
        h = 2 + (x * 5) % 4
        for k in range(h):
            cv.put(x + (k if x % 4 else -k) // 3, H - 1 - k, GRASS[4] if k == h - 1 else GRASS[3])
    for i, (x, y, rx, ry, n) in enumerate([(62, 24, 12, 8, 30), (92, 18, 12, 8, 28), (82, 48, 10, 7, 22), (44, 30, 8, 7, 16)]):
        cluster(cv, x, y, rx, ry, n, 300 + i)
    petals(cv, [(70, 70), (96, 62), (104, 84), (58, 88), (84, 96)], 1, 5)
    return cv


GRASS = [hexc('#2f6b47'), hexc('#3f8a5c'), hexc('#5aa874'), hexc('#7cc490'), hexc('#a6dfb2')]


def grass_tile():
    W, H = 80, 32
    cv = Canvas(W, H)
    top = [8 + int(2 * math.sin(2 * math.pi * x / W * 2) + 1.2 * math.sin(2 * math.pi * x / W * 5)) for x in range(W)]
    for x in range(W):
        for y in range(top[x], H):
            d = y - top[x]
            v = d / (H - top[x]) + (bayer(x, y) - 0.5) * 0.35
            c = GRASS[3] if v < 0.12 else GRASS[2] if v < 0.45 else GRASS[1] if v < 0.8 else GRASS[0]
            cv.put(x, y, c)
    # blades above the sward, placed periodically so the strip repeats without a seam
    for x in range(0, W, 3):
        h = 2 + (x * 7) % 5
        lean = (1 if (x // 3) % 2 else -1)
        for k in range(h):
            cv.put((x + (k * lean) // 3) % W, top[x] - 1 - k, GRASS[4] if k == h - 1 else GRASS[3])
    # fallen petals and a few whole blossoms on the grass
    for (x, y) in [(5, 14), (19, 20), (31, 12), (44, 24), (57, 15), (70, 22), (12, 27), (38, 18), (64, 28), (76, 12)]:
        cv.sprite(x % (W - 3), y, PETALS[(x + y) % len(PETALS)], TONES[2 if (x + y) % 3 else 1])
    for (x, y) in [(24, 16), (60, 20)]:
        cv.sprite(x, y, FLOWER_M, TONES[2])
    return cv


STONE = [hexc('#3e3640'), hexc('#5d5462'), hexc('#7f7685'), hexc('#a49ba8'), hexc('#c9c1cb')]
GLOW = [hexc('#ffd56f'), hexc('#fff0a8'), hexc('#f2a64b')]


def lantern():
    """Stone lantern (toro) with a lit window, beside a flowering shrub, standing in the grass."""
    W, H = 70, 92
    cv = Canvas(W, H)

    def slab(x0, x1, y0, y1):
        for y in range(y0, y1):
            for x in range(x0, x1):
                t = (x - x0) / max(x1 - x0 - 1, 1)
                c = STONE[3] if t < 0.25 else STONE[2] if t < 0.7 else STONE[1]
                if y == y0:
                    c = STONE[4] if t < 0.7 else STONE[3]
                if y == y1 - 1:
                    c = STONE[1]
                cv.put(x, y, c)

    cx = 44
    # roof: wide sloped cap with upturned ends and a finial
    cv.disc(cx, 12, 2.2, STONE[3])
    cv.put(cx - 1, 11, STONE[4])
    for i, y in enumerate(range(15, 23)):
        half = 5 + i * 1.7
        for x in range(int(cx - half), int(cx + half) + 1):
            t = (x - (cx - half)) / (2 * half)
            cv.put(x, y, STONE[4] if (y == 15 or t < 0.3) else STONE[3] if t < 0.7 else STONE[2])
    cv.put(cx - 19, 21, STONE[3]); cv.put(cx + 19, 21, STONE[2])
    cv.put(cx - 20, 20, STONE[3]); cv.put(cx + 20, 20, STONE[2])
    slab(cx - 17, cx + 18, 23, 26)
    # fire box with a warm window
    slab(cx - 10, cx + 11, 26, 40)
    for y in range(29, 37):
        for x in range(cx - 5, cx + 6):
            cv.put(x, y, GLOW[1] if abs(x - cx) < 3 and 31 <= y <= 34 else GLOW[0])
    for y in range(29, 37):
        cv.put(cx, y, STONE[1])
    slab(cx - 14, cx + 15, 40, 44)
    slab(cx - 5, cx + 6, 44, 64)                 # post
    for y in (50, 57):
        for x in range(cx - 5, cx + 6):
            cv.put(x, y, STONE[1])
    slab(cx - 12, cx + 13, 64, 68)
    slab(cx - 16, cx + 17, 68, 78)               # base stone
    finish(cv)
    # soft glow around the window
    for y in range(24, 44):
        for x in range(cx - 15, cx + 16):
            if cv.get(x, y)[3] == 0 and (x - cx) ** 2 / 225 + (y - 33) ** 2 / 110 < 1 and bayer(x, y) < 0.3:
                cv.put(x, y, hexc('#fff0a8', 140))
    # flowering shrub in front, at the lantern's left foot
    bush = Canvas(W, H)
    for (x, y, r) in [(14, 74, 10), (24, 78, 9), (8, 82, 8), (30, 84, 7)]:
        for yy in range(int(y - r), int(y + r) + 1):
            for xx in range(int(x - r), int(x + r) + 1):
                if (xx - x) ** 2 + (yy - y) ** 2 <= r * r:
                    v = ((xx - x) * 0.5 + (yy - y) * 0.8) / r + (bayer(xx, yy) - 0.5) * 0.4
                    bush.put(xx, yy, GRASS[3] if v < -0.3 else GRASS[2] if v < 0.3 else GRASS[1])
    bush.outline(GRASS[0])
    cv.img.alpha_composite(bush.img)
    cv.px = cv.img.load()
    for i, (x, y, rx, ry, n) in enumerate([(14, 70, 8, 5, 14), (26, 76, 7, 5, 12), (8, 80, 5, 4, 8)]):
        cluster(cv, x, y, rx, ry, n, 500 + i, hang=0)
    # petals resting on the stone and drifting past
    petals(cv, [(26, 22), (58, 20), (60, 40), (4, 52), (64, 66)], 2, 9)
    return cv


def sky_tile():
    """Repeating sky of drifting blossoms and petals (60x60 native)."""
    cv = Canvas(60, 60)
    soft = {'P': hexc('#f9c4d5'), 'D': hexc('#f1a8c0'), 'c': hexc('#e98aac'), 'Y': hexc('#ffe39a')}
    pale = {'P': hexc('#f7d0dd'), 'D': hexc('#f1bdcf')}
    cv.sprite(6, 5, FLOWER_M, soft)
    cv.sprite(36, 31, FLOWER_M, soft)
    for i, (x, y) in enumerate([(44, 8), (20, 42), (28, 18), (52, 50), (10, 28)]):
        cv.sprite(x, y, PETALS[i % len(PETALS)], pale)
    return cv


# ---- Wind effects (web/src/ui/ambience): sprites that fall or sway when a gust blows. ----
FX_PETALS = [
    ["..PP", ".PPD", "PPD.", "D..."],
    ["PP..", "PPD.", ".DD."],
    [".PP.", "PPPD", ".DD."],
]


def fx_petal(i):
    cv = Canvas(4, 4)
    cv.sprite(0, 0, FX_PETALS[i], TONES[0 if i == 1 else 1])
    return cv


def fx_blossom():
    cv = Canvas(9, 9)
    cv.sprite(1, 1, FLOWER_L, TONES[1])
    cv.outline(CLUSTER_EDGE, keep_gaps=True)
    return cv


def fx_grass():
    """Tall blades that stand on the sward of bg-grass.png and lean when the wind blows. Same 80px period.
    Row 13 is the blade foot; it sits on the sward, so the strip is placed with its bottom 19 native px
    above the bottom of the grass strip."""
    W, H = 80, 14
    cv = Canvas(W, H)
    for x in range(1, W, 4):
        h = 6 + (x * 5) % 7
        lean = 1 if (x // 4) % 2 else -1
        for k in range(h):
            c = GRASS[4] if k >= h - 2 else GRASS[3] if k >= h // 2 else GRASS[2]
            cx = (x + (k * lean) // 4) % W
            cv.put(cx, H - 1 - k, c)
            if k < h // 2:
                cv.put((cx + 1) % W, H - 1 - k, GRASS[1])
    return cv


def main(out=OUT):
    branch_tl().scaled(K).save(f'{out}/bg-branch.png', optimize=True)
    trunk_tile().scaled(K).save(f'{out}/bg-trunk.png', optimize=True)
    trunk_strip().scaled(K).save(f'{out}/bg-trunk-strip.png', optimize=True)
    roots().scaled(K).save(f'{out}/bg-roots.png', optimize=True)
    grass_tile().scaled(K).save(f'{out}/bg-grass.png', optimize=True)
    lantern().scaled(4).save(f'{out}/bg-lantern.png', optimize=True)
    sky_tile().scaled(4).save(f'{out}/bg-blossoms.png', optimize=True)
    for i in range(len(FX_PETALS)):
        fx_petal(i).scaled(K).save(f'{out}/fx-petal-{i + 1}.png', optimize=True)
    fx_blossom().scaled(K).save(f'{out}/fx-blossom.png', optimize=True)
    fx_grass().scaled(K).save(f'{out}/fx-grass.png', optimize=True)


if __name__ == '__main__':
    main(OUT)
