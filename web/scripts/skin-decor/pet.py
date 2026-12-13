"""Background decorations for the Pet Board skin: a cosy pet playroom. Striped peach wallpaper with paws and
bones, a wooden wainscot and plank floor with a round rug; portraits of the frog king and bunny queen and a cat
tower on the left; a window with pink curtains and the bird on the sill, a hamster, a toy basket and the shiba on
a cushion on the right. The bird and the portraits use the skin's own pieces (AI 3), one art pixel = 4px.
The cats, the hamster and the shiba are not baked in: they are full-body sprites (pet_sprites.py) placed and
moved by web/src/ui/ambience so they can walk around the room.
The older yard set (paw tile, fence, dog house, cat bed) is kept for the shop intro motes.
Colours come from the skin's own art (honey wood frame, sage squares, pet pieces)."""
import math
import sys
from PIL import Image
from px import Canvas, hexc
import pet_sprites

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


PEACH, PEACH_D, MOTIF, MOTIF_2 = hexc('#f6e3cf'), hexc('#ecd0b6'), hexc('#e9c3a8'), hexc('#dccdb4')
SKY, SKY_D, SUN, LEAF, BERRY, BERRY_D = (hexc(c) for c in ('#bfe3ea', '#8cc3d0', '#f6c945', '#7fae6b', '#d0566a', '#a8364a'))
PIECES = '../../public/art/skins/pet-board/pieces/'


def piece(name, k=2):
    img = Image.open(PIECES + name + '.png').convert('RGBA')
    return img.resize((img.width * k, img.height * k), Image.NEAREST)


def wallpaper():
    """48x48 repeating tile: two peach stripes, a paw, a bone and a fish."""
    cv = Canvas(48, 48)
    rect(cv, 0, 0, 47, 47, PEACH)
    rect(cv, 0, 0, 7, 47, PEACH_D)
    rect(cv, 24, 0, 31, 47, PEACH_D)
    for x, y in ((13, 8), (37, 32)):
        cv.sprite(x, y, [r[1:6] for r in PAW], {'o': MOTIF})
    cv.sprite(12, 34, BONE, {'o': MOTIF})
    cv.sprite(35, 10, FISH, {'o': MOTIF_2})
    return cv


def wainscot():
    """48x46 strip, repeats across the bottom: chair rail, raised wooden panels, skirting and floor planks."""
    w = 48
    cv = Canvas(w, 46)
    rect(cv, 0, 0, w - 1, 3, W_D)
    rect(cv, 0, 1, w - 1, 1, W_LT)
    rect(cv, 0, 4, w - 1, 33, W)
    for x0 in range(2, w, 16):
        rect(cv, x0, 8, x0 + 11, 29, W_LT)
        rect(cv, x0, 8, x0 + 11, 8, W_M)
        rect(cv, x0, 8, x0, 29, W_M)
        rect(cv, x0 + 11, 9, x0 + 11, 29, W_HI)
        rect(cv, x0 + 1, 29, x0 + 11, 29, W_HI)
    rect(cv, 0, 30, w - 1, 33, W_M)
    rect(cv, 0, 34, w - 1, 35, W_DD)
    rect(cv, 0, 36, w - 1, 45, W_D)
    for y in (38, 41, 44):
        rect(cv, 0, y, w - 1, y, W_DD)
    for x, y in ((5, 37), (21, 40), (37, 37), (13, 43), (29, 43), (45, 40)):
        cv.put(x, y, W_DD)
        cv.put(x, y + 1, W_DD)
    return cv


def window():
    """56x62: a window onto a sunny garden, pink curtains tied back, a plant on the sill (the bird is pasted on)."""
    cv = Canvas(56, 62)
    rect(cv, 8, 4, 47, 46, SKY)
    for x in range(8, 48):
        for y in range(35, 47):
            if (x + y) % 9 == 0:
                cv.put(x, y, SKY_D)
    for cx, cy, r in ((20, 14, 4), (25, 12, 5), (30, 14, 4)):
        cv.disc(cx, cy, r, CREAM)
    cv.disc(40, 10, 4, SUN)
    for x in range(8, 48):
        y = 40 - int(3 * math.sin(x / 7))
        rect(cv, x, y, x, 46, S)
        cv.put(x, y, S_D)
    rect(cv, 27, 4, 28, 46, CREAM)
    rect(cv, 8, 24, 47, 25, CREAM)
    rect(cv, 6, 2, 49, 3, CREAM)
    rect(cv, 6, 2, 7, 47, CREAM)
    rect(cv, 48, 2, 49, 47, CREAM)
    rect(cv, 3, 47, 52, 50, W_LT)
    rect(cv, 3, 50, 52, 50, W_D)
    rect(cv, 0, 0, 55, 2, BERRY)
    for side in (0, 1):
        for y in range(2, 56):
            w = 7 - (3 if 26 < y < 32 else 0)
            if y > 40:
                w += (y - 40) // 4
            for i in range(max(w, 3)):
                cv.put(i if side == 0 else 55 - i, y, PINK if i % 3 else BERRY)
        rect(cv, 0 if side == 0 else 51, 28, 4 if side == 0 else 55, 29, HONEY)
    rect(cv, 34, 40, 41, 46, HONEY_D)
    rect(cv, 34, 40, 41, 40, HONEY)
    for x, y in ((36, 36), (37, 34), (39, 35), (38, 38), (35, 38), (40, 37), (37, 32)):
        cv.disc(x, y, 1.6, LEAF)
    cv.outline(INK)
    cv.img.alpha_composite(pet_sprites.bird(), (27, 20))
    return cv.scaled(4)


def frame():
    """30x34 honey picture frame on a nail."""
    cv = Canvas(30, 34)
    rect(cv, 0, 4, 29, 33, W_LT)
    rect(cv, 2, 6, 27, 31, W_M)
    rect(cv, 3, 7, 26, 30, hexc('#fff3d6'))
    cv.put(14, 0, INK)
    cv.put(15, 0, INK)
    for i in range(4):
        cv.put(13 - i, 1 + i, W_DD)
        cv.put(16 + i, 1 + i, W_DD)
    cv.outline(INK)
    return cv


def portraits():
    """Two portraits, the frog king and the bunny queen, hung at different heights (264x216 at 4x)."""
    out = Image.new('RGBA', (264, 216), (0, 0, 0, 0))
    for name, (x, y) in (('wk', (0, 0)), ('wq', (136, 72))):
        f = frame().scaled(4)
        f.alpha_composite(piece(name), (20, 32))
        out.alpha_composite(f, (x, y))
    return out


def cat_tower():
    """52x118: a two-level cat tower with rope posts and a cubby (the white cat sits on top, drawn by the ambience layer)."""
    cv = Canvas(52, 118)
    rect(cv, 2, 110, 49, 117, W_D)
    rect(cv, 2, 110, 49, 111, W_LT)
    for x0 in (10, 36):
        for y in range(40, 110):
            rect(cv, x0, y, x0 + 5, y, hexc('#e3cf9f') if (y // 2) % 2 else hexc('#c9b07c'))
    for y0 in (34, 72):
        rect(cv, 0, y0, 51, y0 + 5, S)
        rect(cv, 0, y0, 51, y0, S_HI)
        rect(cv, 0, y0 + 5, 51, y0 + 5, S_D)
    rect(cv, 4, 78, 47, 106, S)
    rect(cv, 4, 78, 4, 106, S_HI)
    rect(cv, 47, 78, 47, 106, S_D)
    ellipse(cv, 26, 94, 11, 10, S_DD)
    for y in range(78, 92):
        cv.put(46, y, INK)
    cv.disc(46, 94, 2.5, BERRY)
    cv.outline(INK)
    return cv.scaled(4)


def play_corner():
    """96x34: a basket of toys and a honey cushion for the shiba (384x136 at 4x); the pets come from the ambience layer."""
    cv = Canvas(96, 34)
    # basket
    rect(cv, 20, 20, 49, 33, W_M)
    for y in range(21, 33, 3):
        rect(cv, 20, y, 49, y, W_D)
    for x in range(22, 49, 4):
        rect(cv, x, 20, x, 33, W_LT)
    cv.disc(28, 18, 4, BERRY)
    cv.put(27, 16, PINK)
    cv.sprite(36, 14, ["o.....o", "ooooooo", "o.....o"], {'o': CREAM})
    cv.disc(44, 18, 3, SUN)
    # cushion
    ellipse(cv, 75, 27, 19, 5.5, HONEY_D)
    ellipse(cv, 75, 26, 17, 4.5, HONEY)
    ellipse(cv, 75, 25, 12, 2.5, hexc('#f7d58f'))
    cv.outline(INK)
    return cv.scaled(4)


def rug():
    """150x14 oval sage rug with cream stripes."""
    w = 150
    cv = Canvas(w, 14)
    ellipse(cv, w / 2, 7, w / 2 - 1, 6, S_D)
    ellipse(cv, w / 2, 7, w / 2 - 4, 4.5, S)
    ellipse(cv, w / 2, 7, w / 2 - 12, 2.5, S_HI)
    for x in range(8, w - 8, 6):
        for y in range(3, 12):
            if cv.get(x, y) == S:
                cv.put(x, y, CREAM)
    cv.outline(INK)
    return cv


def tag():
    """6x6 round honey name tag with a hole, hung on the collar strip of every panel."""
    cv = Canvas(6, 6)
    cv.sprite(0, 0, [".oooo.", "oooooo", "oo..oo", "oo..oo", "oooooo", ".oooo."], {'o': HONEY})
    cv.put(1, 1, hexc('#f7d58f'))
    cv.put(2, 2, HONEY_D)
    cv.put(3, 2, HONEY_D)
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
    wallpaper().scaled(4).save(f'{OUT}/bg-wallpaper.png', optimize=True)
    wainscot().scaled(4).save(f'{OUT}/bg-wainscot.png', optimize=True)
    window().save(f'{OUT}/bg-window.png', optimize=True)
    portraits().save(f'{OUT}/bg-portraits.png', optimize=True)
    cat_tower().save(f'{OUT}/bg-cattower.png', optimize=True)
    play_corner().save(f'{OUT}/bg-playcorner.png', optimize=True)
    rug().scaled(4).save(f'{OUT}/bg-rug.png', optimize=True)
    tag().scaled(3).save(f'{OUT}/ui-tag.png', optimize=True)
