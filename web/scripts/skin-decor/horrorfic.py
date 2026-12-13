"""Page decorations for the Horrorfic Chess skin, in two modes taken from its two sides.

Day follows the white side (bone ivory, dried blood, ember): ossuary columns with blood banners and ember
braziers on pale ash ground. Night follows the black side (grave slate, spectral blue): the same columns in
slate with night-blue banners and ghost-fire braziers on dark earth. Both share one drawing; only the palette
changes, so the two modes line up when the player switches Day and Night.

Outputs, per mode (day, night): bg-pillar-l, bg-pillar-r, bg-ground, bg-skulls, bg-tomb, bg-runes, ui-scroll-knob.
"""
import math
import random
import sys
from pathlib import Path

from px import Canvas, hexc

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'public/art/skins/horrorfic-chess')

PALETTES = {
    # Colours from the white pieces (bone, wood, dried blood) and the white side's ember VFX.
    'day': {
        'line': '#2a1f1c', 'st_hi': '#f1dfad', 'st': '#cbb797', 'st_d': '#9e8a70', 'st_dd': '#6b594c',
        'bone_hi': '#fff3d6', 'bone': '#f1dfad', 'bone_d': '#cbb797', 'eye': '#141119', 'glint': '#b25543',
        'cloth_hi': '#b25543', 'cloth': '#8e3a2e', 'cloth_d': '#6b252b', 'sigil': '#f1dfad',
        'fire_hi': '#ffcc9e', 'fire': '#f38b61', 'fire_d': '#b25543', 'metal': '#3d4c57', 'metal_hi': '#7d8a92',
        'earth_hi': '#cbb797', 'earth': '#b2a183', 'earth_d': '#9e8a70', 'earth_dd': '#6b594c',
        'rune': '#dbcfb6', 'rune_hi': '#ece2cc',
    },
    # Colours from the black pieces (grave slate, bruised violet) and the black side's spectral blue VFX.
    'night': {
        'line': '#05080d', 'st_hi': '#8a7f86', 'st': '#655a61', 'st_d': '#453e46', 'st_dd': '#28232e',
        'bone_hi': '#d6cbc0', 'bone': '#b4a499', 'bone_d': '#655a61', 'eye': '#0b0e14', 'glint': '#7bbfe8',
        'cloth_hi': '#4a77af', 'cloth': '#23455e', 'cloth_d': '#1b2c45', 'sigil': '#bfefff',
        'fire_hi': '#bfefff', 'fire': '#7bbfe8', 'fire_d': '#4a77af', 'metal': '#28232e', 'metal_hi': '#655a61',
        'earth_hi': '#2c3548', 'earth': '#1d2433', 'earth_d': '#151a26', 'earth_dd': '#0b0e14',
        'rune': '#131a27', 'rune_hi': '#1a2333',
    },
}

SKULL = [
    "..bbbbbbb..",
    ".bBBBBBBBb.",
    "bBBBBBBBBBb",
    "bBBBBBBBBBd",
    "bBeeBBBeeBd",
    "bBeeBBBeeBd",
    "bBBBBeBBBBd",
    ".dBBBBBBBd.",
    "..bBtBtBd..",
    "..dbdbdbd..",
]
SMALL_SKULL = [
    ".bbbbb.",
    "bBBBBBd",
    "BeeBeeB",
    "BBBeBBd",
    ".bBtBd.",
    ".dbdbd.",
]


def colors(p):
    return {k: hexc(v) for k, v in p.items()}


def skull(cv, x, y, c, rows=SKULL, glow=False):
    pal = {'b': c['bone'], 'B': c['bone_hi'], 'd': c['bone_d'], 'e': c['glint'] if glow else c['eye'], 't': c['eye']}
    cv.sprite(x, y, rows, pal)


def flame(cv, cx, base, c, height=12, seed=0):
    rnd = random.Random(seed)
    for y in range(height):
        t = y / height
        half = max(0.5, (1 - t) ** 0.9 * 4.2 + math.sin(y * 1.7 + seed) * 0.6)
        for x in range(int(cx - half - 1), int(cx + half + 2)):
            d = abs(x - cx + math.sin(y * 0.9 + seed) * 0.8)
            if d > half:
                continue
            col = c['fire_hi'] if d < half * 0.35 and t < 0.7 else c['fire'] if d < half * 0.75 else c['fire_d']
            cv.put(x, base - y, col)
    for _ in range(3):
        cv.put(cx + rnd.randint(-4, 4), base - height - rnd.randint(1, 4), c['fire'])


def pillar(c, flip=False):
    """Ossuary column: skull capital, two skull niches, banner on the inner side, brazier at the foot."""
    W, H = 44, 140
    cv = Canvas(W, H)
    x0, x1 = 9, 28  # shaft
    # Plinth steps.
    for y in range(126, 140):
        inset = 0 if y >= 133 else 2
        for x in range(4 + inset, 34 - inset):
            cv.put(x, y, c['st_hi'] if y in (126, 133) else c['st_d'] if (x + y) % 9 == 0 else c['st'])
    # Shaft of stone blocks with offset joints.
    for y in range(32, 126):
        row = (y - 32) // 9
        for x in range(x0, x1 + 1):
            joint = (y - 32) % 9 == 0 or (x - x0 + (4 if row % 2 else 0)) % 10 == 0
            col = c['st_dd'] if joint else c['st_hi'] if x == x0 + 1 else c['st_d'] if x >= x1 - 2 else c['st']
            cv.put(x, y, col)
    # Cracks.
    for x, y in ((14, 70), (15, 71), (15, 72), (16, 73), (21, 104), (22, 105), (22, 106), (23, 107), (12, 44), (13, 45)):
        cv.put(x, y, c['st_dd'])
    # Niches with small skulls.
    for ny in (48, 84):
        for y in range(ny, ny + 12):
            for x in range(x0 + 4, x1 - 3):
                arch = y < ny + 3 and abs(x - (x0 + x1) / 2) > (y - ny) * 2 + 3
                if not arch:
                    cv.put(x, y, c['eye'])
        skull(cv, (x0 + x1) // 2 - 3, ny + 5, c, SMALL_SKULL, glow=False)
    # Capital slab and big skull on top.
    for y in range(24, 32):
        for x in range(5, 33):
            cv.put(x, y, c['st_hi'] if y == 24 else c['st_dd'] if y == 31 else c['st'] if x % 6 else c['st_d'])
    skull(cv, 13, 12, c, glow=True)
    # Cracked crown of spikes, echoing the king piece.
    for i, h in enumerate((5, 8, 6, 9, 5)):
        sx = 13 + i * 2 + (1 if i > 2 else 0)
        for y in range(12 - h, 12):
            cv.put(sx, y, c['metal_hi'] if y == 12 - h else c['metal'])
    # Banner from the capital on the inner side, with a tattered hem and a bone sigil.
    bx0, bx1 = 30, 41
    for y in range(32, 98):
        for x in range(bx0, bx1 + 1):
            hem = 90 + ((x * 7) % 5) + (3 if x % 3 == 0 else 0)
            if y > hem:
                continue
            col = c['cloth_hi'] if x == bx0 + 1 else c['cloth_d'] if x >= bx1 - 1 or (x - bx0) % 5 == 4 else c['cloth']
            cv.put(x, y, col)
    for x in range(bx0 - 1, bx1 + 2):
        cv.put(x, 32, c['metal_hi'])
    sig = ["..s..", ".s.s.", "sssss", ".s.s.", "..s..", ".s.s.", "s...s"]
    cv.sprite(bx0 + 3, 50, sig, {'s': c['sigil']})
    # Brazier on the plinth in front of the column.
    for y in range(116, 126):
        half = 3 + (y - 116) // 3 if y < 120 else 6 - (y - 120) // 2
        for x in range(19 - half, 19 + half + 1):
            cv.put(x, y, c['metal_hi'] if y == 116 else c['metal'])
    flame(cv, 19, 115, c, height=13, seed=3)
    cv.outline(c['line'])
    img = cv.img
    if flip:
        from PIL import ImageOps
        img = ImageOps.mirror(img)
    return img


def ground(c):
    """Repeating strip of earth with bones and pebbles; top edge uneven, fades into the page."""
    W, H = 64, 26
    cv = Canvas(W, H)
    rnd = random.Random(7)
    top = [6 + round(2 * math.sin(x / 64 * 2 * math.pi * 2) + math.sin(x / 64 * 2 * math.pi * 5)) for x in range(W)]
    for x in range(W):
        for y in range(top[x], H):
            d = y - top[x]
            col = c['earth_hi'] if d == 0 else c['earth'] if d < 6 else c['earth_d'] if d < 14 else c['earth_dd']
            cv.put(x, y, col)
    for _ in range(18):
        x, y = rnd.randrange(W), rnd.randrange(10, H)
        cv.put(x, y, c['earth_dd'] if (x + y) % 2 else c['earth_hi'])
    # Bones lying in the earth.
    for bx, by, ln in ((6, 13, 9), (38, 17, 7), (52, 11, 6)):
        for i in range(ln):
            cv.put(bx + i, by, c['bone'])
            cv.put(bx + i, by + 1, c['bone_d'])
        for ex in (bx - 1, bx + ln):
            cv.put(ex, by - 1, c['bone_hi'])
            cv.put(ex, by + 2, c['bone_d'])
    skull(cv, 22, 11, c, SMALL_SKULL)
    return cv.img


def skull_pile(c):
    """A heap of skulls with a planted sword and a torn rag, for the bottom left corner."""
    W, H = 52, 44
    cv = Canvas(W, H)
    # Sword planted in the heap.
    for y in range(2, 30):
        cv.put(28, y, c['metal_hi'])
        cv.put(29, y, c['metal'])
    for x in range(23, 35):
        cv.put(x, 8, c['metal'])
    for y in range(0, 8):
        cv.put(28, y, c['cloth_d'])
    for y in range(9, 24):
        for x in range(30, 36 - (y % 4 == 0)):
            cv.put(x, y, c['cloth'] if x < 34 else c['cloth_d'])
    # Heap: skulls in three rows.
    for x0, y0 in ((2, 33), (13, 34), (24, 33), (35, 34), (8, 24), (19, 25), (30, 24), (15, 15)):
        skull(cv, x0, y0, c, SKULL if (x0 + y0) % 3 else SKULL, glow=(x0, y0) == (15, 15))
    cv.outline(c['line'])
    return cv.img


def tomb(c):
    """A leaning headstone with a carved sigil and a planted axe, for the bottom right corner."""
    W, H = 46, 50
    cv = Canvas(W, H)
    for y in range(6, 46):
        for x in range(6, 30):
            arch = y < 14 and (x - 18) ** 2 + (y - 14) ** 2 > 12 ** 2
            if arch:
                continue
            col = c['st_hi'] if x == 7 else c['st_d'] if x > 26 else c['st']
            if (x * 3 + y * 5) % 23 == 0:
                col = c['st_dd']
            cv.put(x + (46 - y) // 12, y, col)
    sig = ["...s...", "..s.s..", ".sssss.", "s..s..s", "...s...", "..s.s..", ".s...s."]
    cv.sprite(15, 20, sig, {'s': c['glint']})
    for x, y in ((12, 33), (13, 34), (13, 35), (14, 36), (24, 15), (23, 16)):
        cv.put(x, y, c['st_dd'])
    # Axe planted beside it.
    for y in range(18, 46):
        cv.put(37, y, c['earth_dd'] if c['earth_dd'] != c['line'] else c['st_d'])
        cv.put(38, y, c['bone_d'])
    for y in range(16, 26):
        for x in range(38, 38 + 6 - abs(y - 21) // 2):
            cv.put(x, y, c['metal_hi'] if x == 38 + 5 - abs(y - 21) // 2 else c['metal'])
    # Earth mound.
    for y in range(44, 50):
        for x in range(1, 45):
            if abs(x - 22) < 24 - (y - 44) * 0 and (y > 45 or abs(x - 22) < 20):
                cv.put(x, y, c['earth'] if y < 47 else c['earth_d'])
    cv.outline(c['line'])
    return cv.img


def runes(c):
    """Faint repeating tile: hairline cracks and a broken rune ring like the engraving under the board."""
    W = H = 40
    cv = Canvas(W, H)
    for t in range(0, 110):
        a = t / 110 * math.pi * 1.3 + 0.4
        cv.put(20 + math.cos(a) * 13, 20 + math.sin(a) * 13, c['rune'])
    for x, y in ((18, 18), (19, 18), (20, 19), (20, 20), (21, 21), (22, 21), (19, 21), (20, 22)):
        cv.put(x, y, c['rune'])
    for x, y in ((2, 34), (3, 33), (4, 33), (5, 32), (6, 32), (33, 5), (34, 6), (35, 6), (36, 7), (30, 34), (31, 35)):
        cv.put(x, y, c['rune'])
    for x, y in ((10, 6), (28, 28), (6, 22)):
        cv.put(x, y, c['rune_hi'])
    return cv.img


def knob(c):
    """14x14 scrollbar knob: a small skull with glowing eyes."""
    cv = Canvas(14, 14)
    rows = [
        "...bbbbbb...",
        "..bBBBBBBb..",
        ".bBBBBBBBBd.",
        ".bBeeBBeeBd.",
        ".bBeeBBeeBd.",
        ".bBBBeeBBBd.",
        "..dBBBBBBd..",
        "...bBtBtd...",
        "...dbdbdd...",
    ]
    cv.sprite(1, 2, rows, {'b': c['bone'], 'B': c['bone_hi'], 'd': c['bone_d'], 'e': c['glint'], 't': c['eye']})
    cv.outline(c['line'])
    return cv.img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for mode, pal in PALETTES.items():
        c = colors(pal)
        pillar(c).save(OUT / f'bg-pillar-l-{mode}.png')
        pillar(c, flip=True).save(OUT / f'bg-pillar-r-{mode}.png')
        ground(c).save(OUT / f'bg-ground-{mode}.png')
        skull_pile(c).save(OUT / f'bg-skulls-{mode}.png')
        tomb(c).save(OUT / f'bg-tomb-{mode}.png')
        runes(c).save(OUT / f'bg-runes-{mode}.png')
        knob(c).save(OUT / f'ui-scroll-knob-{mode}.png')
    print('wrote', OUT)


if __name__ == '__main__':
    main()
