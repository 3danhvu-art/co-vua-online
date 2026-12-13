"""Day scene: a skeleton slumped against a broken block beside the shadow figure, long dead, moss growing on it."""
import math
import random
from scene_px import Layer, bay, mix

OUT = (34, 24, 16, 255)
HOLE = (16, 10, 7, 255)
BONE = [(122, 108, 86, 255), (168, 154, 126, 255), (206, 194, 164, 255), (228, 219, 194, 255)]
MOSS = [(58, 62, 36, 255), (80, 88, 48, 255), (104, 112, 62, 255), (128, 134, 82, 255)]


def outline(L):
    px = L.px
    add = []
    for y in range(L.h):
        for x in range(L.w):
            if px[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if L.a(x + dx, y + dy):
                    add.append((x, y)); break
    for x, y in add:
        px[x, y] = OUT


def bone(L, a, b, w, col=None):
    L.line(a[0], a[1], b[0], b[1], col or BONE[2], w)


def part(img, draw):
    L = Layer(img.width, img.height)
    draw(L)
    # shade: pixels whose upper-left neighbour is empty catch the light from the high windows
    px = L.px
    for y in range(L.h):
        for x in range(L.w):
            c = px[x, y]
            if c[3] and c in (BONE[2],):
                if not L.a(x - 1, y - 1) or not L.a(x, y - 1):
                    px[x, y] = BONE[3]
                elif not L.a(x + 1, y + 1) or not L.a(x, y + 1):
                    px[x, y] = BONE[1]
    outline(L)
    img.alpha_composite(L.img)


def skeleton(img, cx0, fy0, k=1.0, rnd=None):
    rnd = rnd or random.Random(7)
    X = lambda d: int(round(cx0 + d * k))
    Y = lambda d: int(round(fy0 + d * k))
    cx, fy = cx0, fy0
    Z = lambda n: max(1, int(round(n * k)))
    # broken stone block it leans against
    def block(L):
        L.poly([(X(-17), Y(-1)), (X(-16), Y(-30)), (X(-9), Y(-34)), (X(13), Y(-33)), (X(16), Y(-26)), (X(15), Y(-1))], (116, 104, 86, 255))
        for y in range(Y(-34), fy):
            for x in range(X(-17), X(17)):
                if L.a(x, y):
                    t = (y - (Y(-34))) / 34
                    c = (140, 127, 106, 255) if (not L.a(x, y - 2) and bay(x, y) < 0.8) else (116, 104, 86, 255)
                    if t > 0.55 and bay(x, y) < (t - 0.55) * 1.6:
                        c = (88, 78, 64, 255)
                    L.put(x, y, c)
        L.line(X(-6), Y(-32), X(-2), Y(-22), (88, 78, 64, 255))
        L.line(X(-2), Y(-22), X(-5), Y(-14), (88, 78, 64, 255))
        outline(L)
    B = Layer(img.width, img.height); block(B); img.alpha_composite(B.img)

    # spine and ribcage, sagging forward
    def torso(L):
        bone(L, (X(0), Y(-7)), (X(1), Y(-27)), Z(2), BONE[1])
        for i, y in enumerate(range(Y(-26), Y(-14), Z(3))):
            hw = 7 - abs(i - 1.2) * 0.9
            L.line(X(-hw), y + Z(1), X(0), y - Z(1), BONE[2], Z(2))
            L.line(X(1), y - Z(1), X(1 + hw), y + Z(1), BONE[2], Z(2))
        # collarbones
        bone(L, (X(-9), Y(-27)), (X(10), Y(-27)), Z(2))
    part(img, torso)

    def pelvis(L):
        L.poly([(X(-7), Y(-9)), (X(8), Y(-9)), (X(6), Y(-3)), (X(-5), Y(-3))], BONE[2])
        L.put(X(-3), Y(-6), HOLE); L.put(X(4), Y(-6), HOLE)
    part(img, pelvis)

    # legs: left knee drawn up, right leg slid out along the floor
    def legs(L):
        bone(L, (X(-4), Y(-5)), (X(-11), Y(-17)), Z(3))
        bone(L, (X(-11), Y(-17)), (X(-13), Y(-1)), Z(2))
        L.rect(X(-17), Y(-2), X(-11), fy, BONE[2])
        bone(L, (X(5), Y(-5)), (X(16), Y(-1)), Z(3))
        bone(L, (X(16), Y(-1)), (X(28), Y(1)), Z(2))
        L.rect(X(28), Y(-3), X(31), Y(2), BONE[2])
        L.disc(X(-11), Y(-17), 2 * k, BONE[3])
        L.disc(X(16), Y(-1), 1.6 * k, BONE[3])
    part(img, legs)

    # arms: left forearm resting on the knee and hanging, right arm fallen to the floor
    def arms(L):
        bone(L, (X(-9), Y(-26)), (X(-12), Y(-15)), Z(2))
        bone(L, (X(-12), Y(-15)), (X(-6), Y(-10)), Z(2))
        for j in range(3):
            L.rect(X(-5 + j), Y(-9 + j % 2), X(-4 + j), Y(-8 + j % 2), BONE[2]); L.rect(X(-5 + j), Y(-8 + j), X(-4 + j), Y(-7 + j), BONE[1])
        bone(L, (X(10), Y(-26)), (X(13), Y(-14)), Z(2))
        bone(L, (X(13), Y(-14)), (X(12), Y(-3)), Z(2))
        for j in range(4):
            L.rect(X(10 + j), Y(-1 + j % 2), X(11 + j), Y(j % 2), BONE[2])
    part(img, arms)

    # skull hung forward onto the chest, tipped to one side
    def skull(L):
        hx_, hy = X(4), Y(-24)
        L.disc(hx_, hy, 5.5 * k, BONE[2])
        L.rect(X(1), Y(-21), X(8), Y(-17), BONE[2])  # face turned down
        # sockets low on the face, half hidden: only the brow shows
        L.rect(X(1), Y(-21), X(3), Y(-19), HOLE)
        L.rect(X(5), Y(-22), X(7), Y(-20), HOLE)
        L.rect(X(4), Y(-19), X(5), Y(-18), HOLE)
        for j in range(-2, 4):
            L.rect(X(4 + j), Y(-17), X(5 + j), Y(-16), OUT if j % 2 else BONE[1])
        # crack across the crown
        L.line(X(2), Y(-28), X(3), Y(-26), BONE[1]); L.line(X(3), Y(-26), X(3), Y(-25), BONE[1])
    part(img, skull)

    # age: stains and grime on the bones
    px = img.load()
    for y in range(Y(-34), Y(4)):
        for x in range(X(-18), X(33)):
            c = px[x, y]
            if c in BONE[1:]:
                n = math.sin(x * 0.9 + y * 0.4) + math.sin(x * 0.31 - y * 0.77) + math.sin((x + 2 * y) * 0.21)
                if n > 0.9 and bay(x, y) < 0.6:
                    px[x, y] = BONE[BONE.index(c) - 1]
    # an old cobweb from the block's top corner to the shoulder
    for t in range(0, 21):
        f = t / 20
        x = X(-15) + (X(-9) - X(-15)) * f
        y = Y(-31) + (Y(-26) - Y(-31)) * f + math.sin(f * math.pi) * 2 * k
        if bay(int(x), int(y)) < 0.7:
            px[int(x), int(y)] = mix(px[int(x), int(y)], (230, 224, 210, 255), 0.6)
    for t in range(0, 13):
        f = t / 12
        x, y = X(-15) + 3 * k * f, Y(-31) + 7 * k * f
        if bay(int(x), int(y)) < 0.6:
            px[int(x), int(y)] = mix(px[int(x), int(y)], (230, 224, 210, 255), 0.5)
    # moss: on the crown, the shoulders, the knee, the block and the floor round it
    px = img.load()
    spots = [(X(3), Y(-29), 3.5), (X(-9), Y(-28), 3), (X(10), Y(-28), 2.5), (X(-11), Y(-18), 3),
             (X(-12), Y(-33), 5), (X(9), Y(-33), 4), (X(-16), Y(-12), 4), (X(-4), fy, 6), (X(20), Y(1), 5),
             (X(14), Y(-20), 3)]
    for (mx, my, r) in spots:
        r = r * k
        for y in range(int(my - r), int(my + r + 1)):
            for x in range(int(mx - r * 1.4), int(mx + r * 1.4 + 1)):
                d = ((x - mx) / (r * 1.4)) ** 2 + ((y - my) / r) ** 2
                if d > 1 or px[x, y][:3] == HOLE[:3]:
                    continue
                if bay(x, y) < 0.95 - d + rnd.random() * 0.25 - 0.1:
                    ci = 3 if y < my - r * 0.3 else (2 if d < 0.4 else 1)
                    if d > 0.75:
                        ci = 0
                    px[x, y] = MOSS[ci]
    # a few hanging strands from the jaw and the ribs
    for (sx, sy, n) in ((X(2), Y(-20), 3), (X(-3), Y(-15), 2), (X(6), Y(-16), 2)):
        for j in range(Z(n)):
            px[sx, sy + j] = MOSS[1 if j < Z(n) - 1 else 0]

