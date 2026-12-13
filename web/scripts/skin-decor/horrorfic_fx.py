"""Sprites for the Horrorfic page ambience (web/src/ui/ambience/HorrorficAmbience.tsx), at the scene's native pixel scale.

fx-fog-night.png / fx-haze-day.png  tileable strips of ground fog and smoke haze that drift along the bottom
fx-cloud.png                        thin night cloud that slides across the moon
fx-wisp.png                         will-o'-wisp
fx-bat.png                          bat, 2 frames side by side
fx-hand.png                         bony hand that claws up out of the open grave
fx-smoke.png                        smoke puff (Day)
fx-glint.png                        cross glint (scythe)
fx-pebble.png                       falling stone chip (Day)
fx-rat.png                          rat running along the floor, 4 frames of 18x8 (3 run, 1 sniff), facing right (Day)
fx-crow.png                         crow, 6 frames of 16x12 facing right: 2 flying, idle, look back, caw, peck (Day)
fx-beams.png                        the four light shafts of the roof, alone, so they can pulse (Day)
fx-bolt.png                         2 lightning bolts of 44x150 side by side (Night)
fx-ghost.png                        pale wailing spirit, 16x24, that rises from a grave (Night)
fx-spider.png                       spider that drops on a thread from a broken ledge (Day)
"""
import math
import random
from pathlib import Path
from PIL import Image
from scene_px import Layer, bay, hx, mix

OUT = Path(__file__).resolve().parents[2] / 'public' / 'art' / 'skins' / 'horrorfic-chess'


def strip(w, h, cols, dens, seed):
    """Horizontally tileable dithered band: thick in the middle rows, wavy along x."""
    L = Layer(w, h)
    for y in range(h):
        t = y / (h - 1)
        prof = math.sin(math.pi * t) ** 1.4
        for x in range(w):
            a = 2 * math.pi * x / w
            n = (math.sin(a * 2 + seed) + 0.6 * math.sin(a * 5 + seed * 2) + 0.35 * math.sin(a * 11 + seed * 3)) / 1.95
            d = prof * dens * (0.55 + 0.45 * n)
            if bay(x, y) < d:
                L.put(x, y, cols[0] if bay(x + 1, y + 2) < d * 0.5 else cols[1])
    return L.img


def cloud():
    L = Layer(120, 18)
    c1, c2 = hx('#2a3f59'), hx('#3a5574')
    for y in range(18):
        for x in range(120):
            cx = (x - 60) / 60
            top = 9 - 6 * math.exp(-((x - 44) / 22) ** 2) - 4 * math.exp(-((x - 82) / 16) ** 2) + math.sin(x / 5) * 0.8
            if y < top:
                continue
            d = (1 - cx * cx) * (1 - (y - top) / (18 - top)) ** 0.6
            if bay(x, y) < d * 0.9:
                L.put(x, y, c2 if y < top + 2 and bay(x, y) < 0.6 else c1)
    return L.img


def wisp():
    L = Layer(11, 11)
    for y in range(11):
        for x in range(11):
            d = math.hypot(x - 5, y - 5) / 5.5
            if d < 0.25:
                L.put(x, y, hx('#e8fbff'))
            elif d < 0.55:
                L.put(x, y, hx('#8fe8ff'))
            elif d < 1 and bay(x, y) < (1 - d) * 1.1:
                L.put(x, y, hx('#3e8fb0'))
    return L.img


BAT = [
    ['#.....#.....#',
     '##...###...##',
     '.###.#o#.###.',
     '..#########..',
     '....#####....',
     '.....#.#.....',
     '.............'],
    ['.............',
     '.....#.#.....',
     '.....#o#.....',
     '...#######...',
     '.##########..',
     '##..#####..##',
     '#....#.#....#'],
]


def bat():
    img = Image.new('RGBA', (26, 7))
    for f, rows in enumerate(BAT):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch == '#':
                    img.putpixel((f * 13 + i, j), hx('#05080e'))
                elif ch == 'o':
                    img.putpixel((f * 13 + i, j), hx('#c0392b'))
    return img


HAND = [
    '.#...#......',
    '.#..##.#....',
    '.##.#..#..#.',
    '..#.#..#.##.',
    '..#.##.#.#..',
    '..##.#.###..',
    '...#######..',
    '...#######..',
    '....#####...',
    '....#####...',
    '.....###....',
    '.....###....',
    '.....##.....',
    '....###.....',
    '....###.....',
    '.....##.....',
    '.....###....',
    '....####....',
    '....###.....',
    '.....##.....',
    '....###.....',
    '....####....',
]


def hand():
    L = Layer(12, 22)
    bone = [hx('#46536a'), hx('#6a7a92'), hx('#9aabc2')]
    pts = {(i, j) for j, r in enumerate(HAND) for i, ch in enumerate(r) if ch == '#'}
    for (i, j) in pts:
        c = bone[1]
        if (i + 1, j) not in pts:
            c = bone[2]
        elif (i - 1, j) not in pts:
            c = bone[0]
        L.put(i, j, c)
    # rags of grave cloth and moss
    for (i, j) in ((4, 14), (5, 15), (6, 16), (4, 19), (7, 17)):
        if (i, j) in pts:
            L.put(i, j, hx('#1d3330'))
    return L.img


def smoke():
    L = Layer(24, 24)
    cols = [hx('#7d7365'), hx('#a59a87'), hx('#cfc4ac')]
    blobs = ((12, 14, 8), (7, 15, 5.5), (17, 15, 5.5), (10, 9, 5.5), (15, 8, 5))
    for y in range(24):
        for x in range(24):
            d = min(math.hypot(x - bx, y - by) / r for bx, by, r in blobs)
            if d < 1 and bay(x, y) < (1 - d) * 1.6:
                c = cols[2] if (y < 12 and d < 0.75) else (cols[1] if d < 0.7 else cols[0])
                L.put(x, y, c)
    return L.img


def glint():
    L = Layer(7, 7)
    for k in range(7):
        c = hx('#e8fbff') if abs(k - 3) < 2 else hx('#8fe8ff')
        L.put(3, k, c)
        L.put(k, 3, c)
    return L.img


def pebble():
    L = Layer(4, 4)
    for (x, y) in ((1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (3, 1), (0, 2), (1, 2), (2, 2), (3, 2), (1, 3), (2, 3)):
        L.put(x, y, hx('#4a3f35'))
    L.put(1, 0, hx('#968a76')); L.put(1, 1, hx('#6d6152'))
    return L.img


def frames(rows_list, w, h, pal):
    img = Image.new('RGBA', (w * len(rows_list), h))
    for f, rows in enumerate(rows_list):
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch in pal:
                    img.putpixel((f * w + i, j), pal[ch])
    return img


RAT = [
    ['..................',
     '......#####.......',
     '....#########.#...',
     '...###########a#..',
     '..##########bbo##n',
     '.#.##########b##..',
     '#.....#...#.#.....',
     '.....#...#...#....'],
    ['..................',
     '......#####.......',
     '....#########.#...',
     '...###########a#..',
     '..##########bbo##n',
     '##.##########b##..',
     '......#.#..##.....',
     '......#.#...#.....'],
    ['..................',
     '.....######.......',
     '...##########.#...',
     '..############a#..',
     '.###########bbo##n',
     '#..##########b##..',
     '.....##....#.#....',
     '....#.......#.#...'],
    ['...............#..',
     '..............a#..',
     '......#####..#o##n',
     '....#########b#...',
     '...############...',
     '..#############...',
     '.#.....#...#.#....',
     '#.....##..##.##...'],
]

CROW = [
    # flying, wings up
    ['..#.........#...',
     '..##.......##...',
     '...##.....##....',
     '...###...###....',
     '....###.####....',
     '.....######.##..',
     '...##########o#>',
     '.##########.....',
     '#####...........',
     '..#.............',
     '................',
     '................'],
    # flying, wings down
    ['................',
     '................',
     '................',
     '.............##.',
     '.....#######o#>.',
     '..#############.',
     '.######.####....',
     '#####..###......',
     '..#....##.......',
     '......##........',
     '......#.........',
     '................'],
    # perched, idle
    ['................',
     '.........###....',
     '........####o#>.',
     '........#####...',
     '.......######...',
     '.....########...',
     '...##########...',
     '..##########....',
     '.#########......',
     '#..######.......',
     '.....l..l.......',
     '....ll.ll.......'],
    # perched, looking back
    ['................',
     '....###.........',
     '..<#o####.......',
     '....#####.......',
     '.....######.....',
     '.....########...',
     '...##########...',
     '..##########....',
     '.#########......',
     '#..######.......',
     '.....l..l.......',
     '....ll.ll.......'],
    # perched, caw (head up, beak open)
    ['...........>....',
     '.........##.....',
     '........###o#...',
     '........####>>..',
     '.......######...',
     '.....########...',
     '...##########...',
     '..##########....',
     '.#########......',
     '#..######.......',
     '.....l..l.......',
     '....ll.ll.......'],
    # perched, peck (head down)
    ['................',
     '................',
     '................',
     '.......####.....',
     '.....#########..',
     '...######.###o#.',
     '..##########..#>',
     '.##########.....',
     '#########.......',
     '...######.......',
     '.....l..l.......',
     '....ll.ll.......'],
]

SPIDER = [
    '#.#.#.#',
    '.##o##.',
    '#.###.#',
    '.#####.',
    '#.###.#',
    '..#.#..',
]

GHOST = [
    '......ffff......',
    '....ffwwwwff....',
    '...fwwwwwwwwf...',
    '..fwwwwwwwwwwf..',
    '..fwkkwwwwkkwf..',
    '.fwkkkwwwwkkkwf.',
    '.fwwkkwwwwkkwwf.',
    '.fwwwwwwwwwwwwf.',
    '.fwwwwwkkwwwwwf.',
    '.fwwwwkkkkwwwwf.',
    'ffwwwwkkkkwwwwff',
    'mwfwwwkkkkwwwfwm',
    'm.fwwwwkkwwwwf.m',
    'm.fwwwwkkwwwwf.m',
    '..fmwwwwwwwwmf..',
    '..fmwwwwwwwwmf..',
    '..fmmwwwwwwmmf..',
    '...fmmwwwwmmf...',
    '...fmmmwwmmmf...',
    '....fmmmmmmf....',
    '....fm.mm.mf....',
    '.....m.mm.m.....',
    '.......m........',
    '........m.......',
]


def rat():
    return frames(RAT, 18, 8, {'#': hx('#2e2620'), 'b': hx('#4d4036'), 'o': hx('#c0392b'), 'a': hx('#8a6f62'),
                               'n': hx('#b07c74')})


def crow():
    return frames(CROW, 16, 12, {'#': hx('#120f0f'), 'o': hx('#c0392b'), '>': hx('#4a4038'), '<': hx('#4a4038'),
                                 'l': hx('#3a332d')})


def spider():
    return frames([SPIDER], 7, 6, {'#': hx('#120f0f'), 'o': hx('#c0392b')})


def ghost():
    return frames([GHOST], 16, 24, {'f': hx('#6fb8cf', 120), 'w': hx('#cff4ff', 200), 'm': hx('#8fd6ea', 140),
                                    'k': hx('#0a1420', 230)})


def beams():
    """Only the four light shafts of horrorfic_day.sunbeams, warmer and denser, so CSS can make them breathe."""
    L = Layer(640, 360)
    R = Layer(640, 360)
    for (x0, w0, x1, w1) in ((60, 30, 170, 60), (150, 18, 250, 40), (440, 26, 520, 56), (560, 20, 640, 50)):
        R.poly([(x0, 0), (x0 + w0, 0), (x1 + w1, 360), (x1, 360)], (255, 0, 0, 255))
    for y in range(360):
        for x in range(640):
            if R.a(x, y):
                d = 0.42 * (1 - y / 360) ** 0.7 + 0.06
                if bay(x, y) < d:
                    L.put(x, y, hx('#fff1c8', 150) if bay(x + 2, y + 1) < d * 0.45 else hx('#f6d79a', 110))
    return L.img


def bolt():
    img = Image.new('RGBA', (88, 150))
    for f, seed in enumerate((5, 11)):
        rnd = random.Random(seed)
        core, glow = hx('#f4fbff'), hx('#8fe8ff', 170)

        def zig(x, y, steps, dx_range, L):
            pts = [(x, y)]
            for _ in range(steps):
                x += rnd.randint(*dx_range)
                y += rnd.randint(6, 12)
                pts.append((x, y))
            return pts

        L = Layer(44, 150)
        main = [(min(38, max(6, x)), y) for x, y in zig(22, 0, 14, (-4, 4), L)]
        branches = [zig(*main[i], 4, (-6, 2) if i % 2 else (-2, 6), L) for i in (3, 6, 9)]
        for fill, extra in ((glow, 2), (core, 0)):
            for pts, wid in [(main, 2)] + [(b, 1) for b in branches]:
                for (a, b) in zip(pts, pts[1:]):
                    L.d.line([a, b], fill=fill, width=wid + extra, joint='curve')
                    r = (wid + extra) / 2
                    L.d.ellipse([b[0] - r, b[1] - r, b[0] + r, b[1] + r], fill=fill)
        img.alpha_composite(L.img, (f * 44, 0))
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    strip(320, 28, [hx('#3c556f'), hx('#2b3f57')], 0.62, 1.3).save(OUT / 'fx-fog-night.png')
    strip(320, 30, [hx('#e6dcc4'), hx('#cfc4ac')], 0.55, 2.1).save(OUT / 'fx-haze-day.png')
    cloud().save(OUT / 'fx-cloud.png')
    wisp().save(OUT / 'fx-wisp.png')
    bat().save(OUT / 'fx-bat.png')
    hand().save(OUT / 'fx-hand.png')
    smoke().save(OUT / 'fx-smoke.png')
    glint().save(OUT / 'fx-glint.png')
    pebble().save(OUT / 'fx-pebble.png')
    rat().save(OUT / 'fx-rat.png')
    crow().save(OUT / 'fx-crow.png')
    beams().save(OUT / 'fx-beams.png')
    bolt().save(OUT / 'fx-bolt.png')
    ghost().save(OUT / 'fx-ghost.png')
    spider().save(OUT / 'fx-spider.png')
    print('wrote', OUT)


if __name__ == '__main__':
    main()
