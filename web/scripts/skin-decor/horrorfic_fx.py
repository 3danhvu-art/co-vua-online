"""Sprites for the Horrorfic page ambience (web/src/ui/ambience/HorrorficAmbience.tsx), at the scene's native pixel scale.

fx-fog-night.png / fx-haze-day.png  tileable strips of ground fog and smoke haze that drift along the bottom
fx-cloud.png                        thin night cloud that slides across the moon
fx-wisp.png                         will-o'-wisp
fx-bat.png                          bat, 2 frames side by side
fx-hand.png                         bony hand that claws up out of the open grave
fx-smoke.png                        smoke puff (Day)
fx-glint.png                        cross glint (scythe)
fx-pebble.png                       falling stone chip (Day)
"""
import math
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
    print('wrote', OUT)


if __name__ == '__main__':
    main()
