"""Background decorations for the Pet Board skin: a paw-print tile, a picket fence with grass along the
bottom, a dog house with a sleepy shiba on the left and a cat asleep on a cushion on the right.
Colours come from the skin's own art (honey wood frame, sage squares, pet pieces)."""
import sys
from px import Canvas, hexc

OUT = sys.argv[1] if len(sys.argv) > 1 else '../../public/art/skins/pet-board'

INK = hexc('#282433')
W_HI, W_LT, W, W_M, W_D, W_DD = (hexc(c) for c in ('#f4d39c', '#eac189', '#d6a775', '#ad784f', '#8f603e', '#65412f'))
S_HI, S, S_D, S_DD = (hexc(c) for c in ('#a9c9b5', '#83aa96', '#658f7e', '#4e6656'))
CREAM, HONEY, HONEY_D, PINK = hexc('#fff0cb'), hexc('#efbc63'), hexc('#cf8a65'), hexc('#e87582')
G_HI, G, G_D = hexc('#c9cbd0'), hexc('#8e929b'), hexc('#696b76')
PAPER_A, PAPER_B = hexc('#e6d6b3'), hexc('#d7e0c6')


def ellipse(cv, cx, cy, rx, ry, c):
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                cv.put(x, y, c)


def rect(cv, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            cv.put(x, y, c)


PAW = ["..o.o..",
       "o.o.o.o",
       "o.....o",
       "..ooo..",
       ".ooooo.",
       ".ooooo.",
       "..ooo.."]
BONE = ["o...o", "ooooo", "o...o"]
FISH = ["..o..o", ".ooooo", "oo.ooo", ".ooooo", "..o..o"]


def tile():
    """80x80 repeating tile: two trails of prints (a dog's and a cat's) crossing, with a bone and a fish."""
    cv = Canvas(80, 80)
    dog = [(6, 66), (16, 54), (10, 40), (20, 28), (14, 14), (24, 2)]
    cat = [(46, 72), (58, 62), (50, 48), (62, 38), (54, 24), (66, 14)]
    for x, y in dog:
        cv.sprite(x, y, PAW, {'o': PAPER_A})
    for x, y in cat:
        cv.sprite(x, y, PAW[:1] and [r[1:6] for r in PAW], {'o': PAPER_B})
    cv.sprite(34, 44, BONE, {'o': PAPER_A})
    cv.sprite(30, 8, FISH, {'o': PAPER_B})
    cv.sprite(72, 50, BONE, {'o': PAPER_A})
    return cv


def fence():
    """80x34 strip, repeats across the bottom: pickets with two rails, grass and a few flowers."""
    cv = Canvas(80, 34)
    for x0 in range(1, 80, 10):
        # picket with a pointed top
        for y in range(3, 30):
            half = 3 if y >= 6 else (y - 3)
            for x in range(x0 + 3 - half, x0 + 4 + half):
                cv.put(x, y, W)
            cv.put(x0 + 3 - half, y, W_HI)
            cv.put(x0 + 3 + half, y, W_M)
        for y in (12, 21):
            cv.put(x0 + 3, y, W_D)
    for y0 in (11, 20):
        rect(cv, 0, y0, 79, y0 + 2, W_M)
        rect(cv, 0, y0, 79, y0, W_LT)
    cv.outline(INK)
    # grass over the fence foot
    for x in range(80):
        top = 27 + (x * 7 % 5 == 0) * -2 + (x % 9 == 4) * -3
        for y in range(top, 34):
            cv.put(x, y, S if y > top else S_HI)
        if x % 9 == 4:
            cv.put(x, top - 1, S_D)
    for x, c in ((8, PINK), (31, HONEY), (57, CREAM), (72, PINK)):
        cv.put(x, 25, c); cv.put(x - 1, 26, c); cv.put(x + 1, 26, c); cv.put(x, 27, c); cv.put(x, 26, HONEY_D)
    for x in range(80):
        cv.put(x, 33, S_DD)
    return cv


SHIBA = ["..i........i..",
         ".iHi......iHi.",
         ".iHHi....iHHi.",
         "iHHHHiiiiHHHHi",
         "iHHHHHHHHHHHHi",
         "iHHiiHHHHiiHHi",
         "iHCCCCHHCCCCHi",
         "iCCCCCiiCCCCCi",
         "iCCCCCCCCCCCCi",
         ".iCCCCCCCCCCi.",
         "..iiiiiiiiii.."]


def dog_house():
    """60x56: a wooden dog house with a sage roof, a shiba resting its head in the doorway, a bowl and a bone."""
    cv = Canvas(60, 56)
    # walls
    rect(cv, 6, 22, 42, 52, W)
    for y in range(24, 53, 5):
        rect(cv, 6, y, 42, y, W_M)
    rect(cv, 6, 22, 7, 52, W_HI)
    rect(cv, 41, 22, 42, 52, W_M)
    # roof: two sloped boards meeting at the ridge
    for y in range(4, 25):
        half = (y - 4) * 1.15 + 2
        for x in range(int(24 - half), int(24 + half) + 1):
            cv.put(x, y, S if (x + y) % 6 else S_D)
        cv.put(int(24 - half), y, S_HI)
    for y in range(4, 25):
        half = (y - 4) * 1.15 + 2
        cv.put(int(24 + half), y, S_DD)
    rect(cv, 2, 24, 46, 25, S_DD)
    # name plate
    rect(cv, 19, 26, 29, 29, W_HI)
    cv.sprite(22, 27, BONE[:2], {'o': W_D})
    # doorway: dark arch
    for y in range(32, 53):
        half = 8 if y > 36 else 8 - (37 - y) * 1.2
        for x in range(int(24 - half), int(24 + half) + 1):
            cv.put(x, y, W_DD)
    # shiba head resting on its paws at the doorway
    cv.sprite(17, 40, SHIBA, {'i': INK, 'H': HONEY, 'C': CREAM})
    for x in (21, 22, 26, 27):
        cv.put(x, 45, INK)
    cv.put(24, 47, INK)
    cv.put(19, 46, PINK); cv.put(29, 46, PINK)
    rect(cv, 16, 50, 21, 52, CREAM); rect(cv, 27, 50, 32, 52, CREAM)
    # bowl with a bone beside the house
    ellipse(cv, 51, 50, 6, 3, PINK)
    rect(cv, 45, 49, 57, 50, hexc('#c95f6c'))
    ellipse(cv, 51, 48, 5, 1.2, HONEY_D)
    cv.sprite(46, 42, ["oo.....oo", "ooooooooo", "oo.....oo"], {'o': CREAM})
    cv.outline(INK)
    return cv


def cat_bed():
    """54x38: a round sage cushion with a grey cat curled up asleep and a ball of yarn."""
    cv = Canvas(54, 38)
    ellipse(cv, 24, 28, 22, 8, S_D)
    ellipse(cv, 24, 26, 20, 6.5, S)
    ellipse(cv, 24, 25, 16, 4, S_HI)
    # body
    ellipse(cv, 26, 19, 12, 7, G)
    ellipse(cv, 26, 17, 10, 4.5, G_HI)
    for x in (22, 27, 32):
        rect(cv, x, 13, x + 1, 13, G_D)
    # tail curling round the front
    for x in range(12, 37):
        cv.put(x, 25, G); cv.put(x, 26, G_D)
    rect(cv, 36, 23, 38, 25, G_D)
    # head on the left, resting on the cushion
    ellipse(cv, 13, 19, 6.5, 5.5, G)
    ellipse(cv, 13, 18, 5, 3.5, G_HI)
    cv.sprite(7, 9, ["o........o", "oo......oo", "ooo....ooo", "oooo..oooo"], {'o': G})
    cv.put(8, 11, PINK); cv.put(9, 12, PINK); cv.put(16, 11, PINK); cv.put(15, 12, PINK)
    for x in (10, 11, 15, 16):
        cv.put(x, 19, INK)
    cv.put(13, 21, PINK)
    # paws under the chin
    rect(cv, 9, 23, 12, 24, CREAM); rect(cv, 15, 23, 18, 24, CREAM)
    # yarn ball with a loose thread
    cv.disc(47, 30, 4.5, PINK)
    for i in range(-3, 4):
        cv.put(47 + i, 30 - i // 2, hexc('#c95f6c'))
    cv.put(45, 27, CREAM); cv.put(46, 26, CREAM)
    cv.outline(INK)
    # zzz above the cat
    for x0, y0 in ((20, 4), (26, 0)):
        cv.sprite(x0, y0, ["oooo", "..o.", ".o..", "oooo"], {'o': S_DD})
    return cv


def mote():
    """7x7 paw print for the shop intro: falls like confetti."""
    cv = Canvas(7, 7)
    cv.sprite(0, 0, PAW, {'o': S_D})
    return cv


if __name__ == '__main__':
    mote().scaled(3).save(f'{OUT}/fx-paw.png', optimize=True)
    tile().scaled(3).save(f'{OUT}/bg-paws.png', optimize=True)
    fence().scaled(3).save(f'{OUT}/bg-fence.png', optimize=True)
    dog_house().scaled(4).save(f'{OUT}/bg-doghouse.png', optimize=True)
    cat_bed().scaled(4).save(f'{OUT}/bg-catbed.png', optimize=True)
