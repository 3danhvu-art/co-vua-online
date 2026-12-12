"""Background decorations for the Sakura Blossom skin: a cherry tree, a hanging branch, a blossom tile."""
import math, random, sys
from px import Canvas, hexc, bayer, quad_bezier
from flower import blossom_rows

OUT = sys.argv[1] if len(sys.argv) > 1 else '../../public/art/skins/sakura-blossom'

BARK_D, BARK, BARK_L = hexc('#3b1a2b'), hexc('#6b3348'), hexc('#8c4a62')
PINK = [hexc('#ffe1ea'), hexc('#f9b9cd'), hexc('#ef97b5'), hexc('#d9729a')]
CANOPY_EDGE = hexc('#c4557f')
FLOWER = {'P': hexc('#fff4f8'), 'D': hexc('#ffc9da'), 'c': hexc('#e2668f'), 'Y': hexc('#ffd56f')}
FLOWER2 = {'P': hexc('#ffc9da'), 'D': hexc('#f29bb9'), 'c': hexc('#a3325c'), 'Y': hexc('#ffd56f')}
PETAL = {'P': hexc('#f9b9cd'), 'D': hexc('#ef97b5')}

# Five petals, each with a notch at its tip, around a gold centre.
BLOSSOM = [
    "...P.P...",
    "...PPP...",
    "PP..P..PP",
    "PPPPcPPPD",
    "..PcYcPD.",
    "..PPcPD..",
    ".PPP.DDD.",
    ".PP...DD.",
    "..P...D..",
]
BLOSSOM_S = [
    "..P.P..",
    "PP.P.PD",
    ".PPcPD.",
    ".PcYcD.",
    "..PPD..",
    ".PD.DD.",
]
PETALS = [
    ["P.P", "PPP", ".D."],
    [".PP", "PPD", "PD."],
    ["PP.", "PPD", ".DD"],
]


def outline(cv, col):
    cv.outline(col)


def bark_stroke(cv, p0, p1, p2, r0, r1, n=80):
    for t, x, y in quad_bezier(p0, p1, p2, n):
        r = r0 + (r1 - r0) * t
        for yy in range(int(y - r - 1), int(y + r + 2)):
            for xx in range(int(x - r - 1), int(x + r + 2)):
                dx = xx - x
                if dx * dx + (yy - y) ** 2 <= r * r:
                    if dx < -r * 0.35:
                        c = BARK_D
                    elif dx > r * 0.3 and (xx + yy) % 3:
                        c = BARK_L
                    else:
                        c = BARK
                    cv.put(xx, yy, c)


def cluster(cv, cx, cy, r, seed):
    rnd = random.Random(seed)
    phase = [rnd.uniform(0, 6.28) for _ in range(3)]
    for y in range(int(cy - r - 3), int(cy + r + 4)):
        for x in range(int(cx - r - 3), int(cx + r + 4)):
            dx, dy = x - cx, y - cy
            a = math.atan2(dy, dx)
            rr = r * (1 + 0.05 * math.sin(4 * a + phase[0]) + 0.04 * math.sin(7 * a + phase[1]))
            if dx * dx + dy * dy <= rr * rr:
                s = (dx * 0.6 + dy * 0.8) / max(r, 1)
                v = s + (bayer(x, y) - 0.5) * 0.3
                i = 0 if v < -0.5 else 1 if v < 0.12 else 2 if v < 0.6 else 3
                cv.put(x, y, PINK[i])


def flower(cv, x, y, small=False, alt=False, rot=None):
    if rot is None:
        rot = ((x * 37 + y * 17) % 72)
    rows = blossom_rows(9 if small else 13, rot)
    off = -2 if not small else 0
    cv.sprite(x + off, y + off, rows, FLOWER2 if alt else FLOWER)


def flowers_layer(cv, items, edge):
    """Draw blossoms on their own layer with a crisp outline, then lay it over cv."""
    fl = Canvas(cv.w, cv.h)
    for (x, y, small, alt) in items:
        flower(fl, x, y, small, alt)
    fl.outline(edge, keep_gaps=True)
    cv.img.alpha_composite(fl.img)
    cv.px = cv.img.load()


def tree():
    W, H = 110, 160
    bark = Canvas(W, H)
    # Trunk leans right as it rises, then splits.
    bark_stroke(bark, (14, 172), (12, 120), (30, 78), 8, 4.5)
    bark_stroke(bark, (30, 80), (40, 62), (66, 50), 4, 1.6)      # main limb to the right
    bark_stroke(bark, (28, 84), (22, 60), (34, 34), 3.6, 1.4)    # limb up
    bark_stroke(bark, (40, 64), (70, 62), (92, 70), 2.4, 1.0)    # long low limb
    bark_stroke(bark, (17, 118), (34, 104), (58, 104), 2.6, 1.0) # low side branch
    bark_stroke(bark, (32, 56), (44, 36), (58, 24), 2.0, 1.0)
    outline(bark, BARK_D)

    can = Canvas(W, H)
    blobs = [
        (36, 22, 13), (60, 18, 12), (20, 40, 11), (78, 34, 12), (50, 40, 14),
        (92, 58, 9), (68, 60, 11), (60, 100, 9), (44, 100, 7), (14, 62, 8), (98, 74, 6),
        (46, 10, 9), (28, 32, 10), (66, 30, 11), (88, 44, 9), (34, 56, 7), (80, 70, 7), (52, 94, 6),
    ]
    for k, (cx, cy, r) in enumerate(blobs):
        cluster(can, cx, cy, r, k)
    outline(can, CANOPY_EDGE)

    cv = Canvas(W, H)
    cv.img.alpha_composite(bark.img)
    cv.img.alpha_composite(can.img)
    cv.px = cv.img.load()

    rnd = random.Random(7)
    spots = [(30, 10), (52, 6), (70, 22), (86, 30), (12, 32), (42, 30), (62, 44), (84, 56),
             (98, 66), (74, 66), (56, 94), (40, 96), (8, 56), (24, 50), (48, 18), (66, 8),
             (36, 46), (54, 30), (90, 44), (64, 104), (20, 64), (78, 40)]
    flowers_layer(cv, [(x - 4, y - 4, i % 4 == 3, i % 3 == 1) for i, (x, y) in enumerate(spots)], CANOPY_EDGE)
    # Blossoms drifting down to the right of the trunk, and a few on the ground.
    drift = [(70, 122), (90, 104), (58, 140), (84, 138), (100, 120), (40, 128)]
    flowers_layer(cv, [(x, y, True, True) for i, (x, y) in enumerate(drift) if i % 2 == 0], CANOPY_EDGE)
    for i, (x, y) in enumerate(drift):
        if i % 2:
            cv.sprite(x, y, PETALS[i % 3], PETAL)
    return cv


def branch():
    """A blossoming branch that reaches in from the top-right corner."""
    W, H = 120, 70
    bark = Canvas(W, H)
    bark_stroke(bark, (126, -4), (96, 10), (60, 14), 4.5, 2.0)
    bark_stroke(bark, (62, 14), (40, 16), (18, 28), 2.2, 1.0)
    bark_stroke(bark, (90, 8), (84, 26), (72, 40), 2.2, 1.0)
    bark_stroke(bark, (70, 13), (60, 26), (44, 34), 1.8, 1.0)
    outline(bark, BARK_D)
    can = Canvas(W, H)
    for k, (cx, cy, r) in enumerate([(104, 14, 9), (78, 18, 8), (52, 20, 8), (24, 30, 7), (72, 42, 7), (44, 36, 6)]):
        cluster(can, cx, cy, r, 20 + k)
    outline(can, CANOPY_EDGE)
    cv = Canvas(W, H)
    cv.img.alpha_composite(bark.img)
    cv.img.alpha_composite(can.img)
    cv.px = cv.img.load()
    flowers_layer(cv, [(x - 4, y - 4, i % 4 == 3, i % 3 == 1) for i, (x, y) in
                       enumerate([(100, 8), (82, 12), (58, 14), (28, 24), (70, 38), (46, 32), (16, 30), (94, 24), (112, 22)])], CANOPY_EDGE)
    drift = [(30, 50), (60, 58), (12, 44), (86, 52)]
    flowers_layer(cv, [(x, y, True, True) for i, (x, y) in enumerate(drift) if i % 2 == 0], CANOPY_EDGE)
    for i, (x, y) in enumerate(drift):
        if i % 2:
            cv.sprite(x, y, PETALS[i % 3], PETAL)
    return cv


def tile():
    """Repeating sky of drifting blossoms and petals (60x60 native)."""
    cv = Canvas(60, 60)
    soft = {'P': hexc('#f9c4d5'), 'D': hexc('#f3abc2'), 'c': hexc('#e98aac'), 'Y': hexc('#ffe39a')}
    pale = {'P': hexc('#f7d0dd'), 'D': hexc('#f3bfd0')}
    cv.sprite(6, 5, blossom_rows(9, 0), soft)
    cv.sprite(36, 30, blossom_rows(9, 36), soft)
    cv.sprite(44, 6, PETALS[0], pale)
    cv.sprite(18, 40, PETALS[1], pale)
    cv.sprite(28, 18, PETALS[2], pale)
    cv.sprite(52, 50, PETALS[0], pale)
    return cv


def main():
    t, b, ti = tree(), branch(), tile()
    t.scaled(3).save(f'{OUT}/bg-tree.png', optimize=True)
    b.scaled(3).save(f'{OUT}/bg-branch.png', optimize=True)
    ti.scaled(4).save(f'{OUT}/bg-blossoms.png', optimize=True)
    mirrored(f'{OUT}/bg-tree.png', f'{OUT}/bg-tree-r.png')

def mirrored(path_in, path_out):
    from PIL import Image, ImageOps
    ImageOps.mirror(Image.open(path_in)).save(path_out, optimize=True)


if __name__ == '__main__':
    main()
