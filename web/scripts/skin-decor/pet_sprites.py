"""Full-body sprites for the Pet Board room animals (web/src/ui/ambience). Each animal keeps the face of its own
piece (AI 3, web/public/art/skins/pet-board/pieces), read at native size (the pieces are drawn in 2px blocks),
and gets a body, legs and tail drawn here in the same palette. Bodies walk to the right; CSS flips them.

One sheet per animal, frames side by side, saved at 4x (one art pixel = 4px, like the room art):
  cat-white, cat-grey, shiba: 4 walk frames, then 2 sitting frames (tail flick)
  hamster: 4 scurry frames, then 2 sitting frames (whiskers)
  frog, bunny: 2 hop frames (crouch, leap)
"""
import sys
from PIL import Image
from px import Canvas, hexc

OUT = sys.argv[1] if len(sys.argv) > 1 else '../../public/art/skins/pet-board'
PIECES = '../../public/art/skins/pet-board/pieces/'
INK = hexc('#282433')
K = 4


def head(name):
    big = Image.open(PIECES + name + '.png').convert('RGBA')
    return big.resize((20, 20), Image.NEAREST)


def rect(cv, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            cv.put(x, y, c)


def ellipse(cv, cx, cy, rx, ry, c):
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                cv.put(x, y, c)


def finish(cv, face, at):
    cv.outline(INK)
    cv.img.alpha_composite(face, at)
    return cv.img


# Leg offsets per walk frame: (back pair dx, front pair dx, which leg of each pair is lifted)
STRIDE = [(-1, 1, 0), (0, 0, 1), (1, -1, 1), (0, 0, 0)]


def walker(face, body, dark, light, tail, w=30, h=30):
    """Side-walking quadruped: face on the right, body to the left, tail behind. tail(cv, frame) draws the tail."""
    frames = []
    for f, (db, df, lift) in enumerate(STRIDE):
        cv = Canvas(w, h)
        bob = 1 if f in (1, 3) else 0
        tail(cv, f, bob)
        top = 15 + bob
        rect(cv, 3, top, 22, top + 8, body)
        rect(cv, 3, top + 7, 22, top + 8, dark)
        rect(cv, 9, top + 6, 20, top + 6, light)
        for base, d in ((5, db), (16, df)):
            for i, x in enumerate((base + d, base + 3 - d)):
                up = 1 if i == lift else 0
                rect(cv, x, top + 9, x + 1, 27 - up, dark if i == 0 else body)
                rect(cv, x, 27 - up, x + 1, 27 - up, light)
        frames.append(finish(cv, face, (10, -1 + bob)))
    return frames


def sitter(face, body, dark, light, tail, w=30, h=30):
    """Facing the viewer, paws together, tail curled by the right side; two frames flick the tail tip."""
    frames = []
    for f in range(2):
        cv = Canvas(w, h)
        tail(cv, f)
        ellipse(cv, 15, 22, 9, 5.5, body)
        rect(cv, 9, 25, 21, 27, body)
        rect(cv, 10, 26, 12, 27, light)
        rect(cv, 18, 26, 20, 27, light)
        rect(cv, 13, 26, 17, 27, dark)
        rect(cv, 12, 20, 18, 24, light)
        frames.append(finish(cv, face, (5, 0)))
    return frames


def cat(piece, body, dark, light):
    face = head(piece)

    def walk_tail(cv, f, bob):
        sway = (0, 1, 0, -1)[f]
        pts = [(3, 16), (2, 15), (1, 14), (1, 13), (1, 12), (1, 11), (1 + sway, 10), (1 + sway, 9), (2 + sway, 8), (3 + sway, 7)]
        for x, y in pts:
            rect(cv, x, y + bob, x + 1, y + bob + 1, body)
        rect(cv, 3 + sway, 7 + bob, 4 + sway, 8 + bob, dark)

    def sit_tail(cv, f):
        tip = (0, -2)[f]
        for x, y in [(22, 26), (23, 25), (24, 24), (25, 22), (25, 20 + tip // 2), (25 + (f and 1), 18 + tip)]:
            rect(cv, x, y, x + 1, y + 1, body)
        rect(cv, 25 + (f and 1), 17 + tip, 26 + (f and 1), 18 + tip, dark)

    return walker(face, body, dark, light, walk_tail) + sitter(face, body, dark, light, sit_tail)


def shiba():
    body, dark, light = hexc('#b49071'), hexc('#80624f'), hexc('#fff1d5')
    face = head('wr')

    def walk_tail(cv, f, bob):
        # curled tail over the back, bouncing with the step
        up = (0, 1, 0, 1)[f]
        ellipse(cv, 5, 12 + bob - up, 3.2, 3, body)
        ellipse(cv, 5, 12 + bob - up, 1.4, 1.2, light)

    def sit_tail(cv, f):
        wag = (0, 1)[f]
        ellipse(cv, 23 + wag, 19, 3.2, 3, body)
        ellipse(cv, 23 + wag, 19, 1.4, 1.2, light)

    return walker(face, body, dark, light, walk_tail) + sitter(face, body, dark, light, sit_tail)


def hamster():
    body, dark, light = hexc('#cf8a65'), hexc('#96534e'), hexc('#fff0cb')
    face = head('wp')
    frames = []
    for f in range(4):
        cv = Canvas(28, 24)
        bob = (0, 1, 0, 1)[f]
        ellipse(cv, 11, 16 + bob, 10, 5.5, body)
        ellipse(cv, 12, 18 + bob, 7, 3, light)
        rect(cv, 0, 15 + bob, 1, 16 + bob, light)
        for i, x in enumerate((4, 8, 14, 18)):
            up = 1 if (i + f) % 2 else 0
            rect(cv, x + (1 if f in (0, 2) and i % 2 else 0), 21 - up, x + 1, 22 - up, dark if up else light)
        frames.append(finish(cv, face, (8, -1 + bob)))
    for f in range(2):
        cv = Canvas(28, 24)
        ellipse(cv, 14, 17, 9, 5.5, body)
        ellipse(cv, 14, 18, 6, 3.5, light)
        rect(cv, 9, 21, 11, 22, light)
        rect(cv, 17, 21, 19, 22, light)
        rect(cv, 12, 15 + f, 13, 16 + f, dark)
        rect(cv, 15, 15 + f, 16, 16 + f, dark)
        frames.append(finish(cv, face, (4, -1)))
    return frames


def frog():
    body, dark, light = hexc('#6c9c7d'), hexc('#356b66'), hexc('#f2efb0')
    face = head('wk')
    out = []
    # crouch: legs folded wide under the body
    cv = Canvas(26, 30)
    ellipse(cv, 13, 23, 8, 4.5, body)
    ellipse(cv, 13, 24, 4, 2.5, light)
    for cx in (5, 21):
        ellipse(cv, cx, 25, 3, 2.5, dark)
        rect(cv, cx - 3, 27, cx + 3, 27, body)
    out.append(finish(cv, face, (3, 6)))
    # leap: body stretched, hind legs trailing back and down
    cv = Canvas(26, 30)
    ellipse(cv, 14, 16, 8, 4.5, body)
    ellipse(cv, 15, 17, 4, 2.5, light)
    for i in range(6):
        rect(cv, 6 - i // 2, 19 + i, 8 - i // 2, 19 + i, dark)
    rect(cv, 2, 25, 6, 25, body)
    rect(cv, 20, 19, 22, 22, dark)
    out.append(finish(cv, face, (6, -1)))
    return out


def bunny():
    body, dark, light = hexc('#e8acb7'), hexc('#cd91a0'), hexc('#f8d5d6')
    face = head('wq')
    out = []
    # crouch: round body, big hind foot, fluffy tail
    cv = Canvas(30, 30)
    ellipse(cv, 12, 22, 9, 5.5, body)
    ellipse(cv, 3, 20, 2.5, 2.5, hexc('#fff4df'))
    rect(cv, 5, 26, 12, 27, dark)
    rect(cv, 4, 27, 12, 27, light)
    rect(cv, 17, 25, 19, 27, body)
    out.append(finish(cv, face, (9, 2)))
    # leap: stretched, hind legs pushed back, front paws reaching
    cv = Canvas(30, 30)
    ellipse(cv, 14, 17, 10, 4.5, body)
    ellipse(cv, 4, 15, 2.5, 2.5, hexc('#fff4df'))
    for i in range(5):
        rect(cv, 3 - i, 20 + i, 6 - i, 20 + i, dark)
    rect(cv, 22, 20, 24, 23, body)
    out.append(finish(cv, face, (10, -2)))
    return out


def bird():
    """Perched bird for the window sill (static, 24x28): round body, folded wing, tail feathers, feet."""
    body, dark, light = hexc('#d2ae59'), hexc('#966452'), hexc('#fff4bd')
    cv = Canvas(24, 28)
    rect(cv, 18, 17, 22, 19, hexc('#efbc63'))
    rect(cv, 20, 19, 23, 20, hexc('#efbc63'))
    ellipse(cv, 12, 20, 8, 5, body)
    ellipse(cv, 10, 21, 4.5, 3, light)
    ellipse(cv, 15, 19, 4, 2.5, hexc('#efbc63'))
    for x in (9, 14):
        rect(cv, x, 25, x, 26, hexc('#eb895d'))
        rect(cv, x - 1, 26, x + 1, 26, hexc('#eb895d'))
    return finish(cv, head('wn'), (1, 1))


SHEETS = {
    'cat-white': lambda: cat('wb', hexc('#e3e0d7'), hexc('#b1b1ac'), hexc('#fffaf0')),
    'cat-grey': lambda: cat('bb', hexc('#717981'), hexc('#505862'), hexc('#a0a5a9')),
    'shiba': shiba,
    'hamster': hamster,
    'frog': frog,
    'bunny': bunny,
}


def sheet(frames):
    w, h = frames[0].size
    out = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        out.alpha_composite(fr, (i * w, 0))
    return out.resize((out.width * K, out.height * K), Image.NEAREST)


if __name__ == '__main__':
    for name, make in SHEETS.items():
        img = sheet(make())
        img.save(f'{OUT}/fx-pet-{name}.png')
        print(name, img.size)
