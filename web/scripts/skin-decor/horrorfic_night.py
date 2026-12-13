"""Đêm (phe đen): Nghĩa địa dưới trăng. One 640x360 panorama painted back to front: sky and moon, castle on the far
hill, chapel hill, then the graveyard (fence, graves, open grave, hooded figure, dead tree with a lantern, ruined church
wall). Detail sits on the left, right and bottom; the middle stays quiet because the board covers it.
build('night') is the one the site uses; build('day') is kept as a variant."""
import math
import random
import sys
from PIL import Image
from scene_px import Layer, gradient, fog, glow, tree, hills, hx, mix, bay

W, H = 640, 360

PAL = {
    'night': dict(
        sky=['#03060b', '#060d18', '#0a1626', '#102135', '#172c44', '#1f3852'],
        moon=['#e4ecef', '#b9c7d1', '#8d9db0', '#62748a'], halo='#3a5574', cloud='#2a3f59', cloud2='#14243a',
        far='#1a2b42', far_rim='#2e4562', win='#e3b265',
        fog1=(70, 100, 135), fog2=(45, 68, 96), fog3=(60, 85, 115),
        mid='#0d1828', mid_rim='#2a4060', chapel_win='#e3b265',
        near='#04080e', near2='#0b1320', near_rim='#3b5472',
        stone=['#0d121c', '#1b2230', '#2c3546', '#46536a', '#6a7a92'],
        iron=['#020409', '#0f1520', '#26344a'],
        path=['#0e1520', '#162030'], grass='#16243a',
        wisp='#8fe8ff', lantern='#8fe8ff', crow=None, moss='#1d3330', reaper='#05090f', eye='#8fe8ff',
    ),
    'day': dict(
        sky=['#5b554d', '#6f685d', '#857d6f', '#9c9382', '#b2a893', '#c7bca4'],
        moon=['#e49a82', '#cf7c63', '#b45e4a', '#954636'], halo='#c99a84', cloud='#a9a08d', cloud2='#7a7264',
        far='#9a8f7c', far_rim='#b5aa94', win=None,
        fog1=(214, 204, 184), fog2=(196, 186, 166), fog3=(222, 212, 192),
        mid='#6a5f50', mid_rim='#8f8370', chapel_win=None,
        near='#1f1915', near2='#2f2620', near_rim='#7d6f5d',
        stone=['#2a221d', '#4a3f35', '#6d6152', '#968a76', '#bdb19a'],
        iron=['#120e0d', '#2a2422', '#524844'],
        path=['#4a3e33', '#5b4d3f'], grass='#3e3529',
        wisp=None, lantern=None, crow='#141010', moss='#4f5236', reaper='#1a1411', eye='#c0392b',
    ),
}

MOON = (498, 64, 23)


def sky(img, p):
    stops = [hx(c) for c in p['sky']]
    gradient(img, stops, 0, 250)
    L = img.load()
    for y in range(250, H):
        for x in range(W):
            L[x, y] = stops[-1]


def moon(img, p, mode):
    mx, my, r = MOON
    glow(img, mx, my, r * 4.2, hx(p['halo']), 0.55)
    glow(img, mx, my, r * 2.0, hx(p['halo']), 0.7)
    L = Layer(W, H)
    c = [hx(x) for x in p['moon']]
    L.disc(mx, my, r, c[0])
    if mode == 'night':
        # terminator shading on the lower left, craters
        for y in range(my - r, my + r + 1):
            for x in range(mx - r, mx + r + 1):
                if not L.a(x, y):
                    continue
                d = ((x - mx) + (y - my) * 0.6) / r
                if d < -0.55 and bay(x, y) < 0.9:
                    L.put(x, y, c[2])
                elif d < -0.25 and bay(x, y) < 0.5:
                    L.put(x, y, c[1])
        for (cx, cy, cr) in ((-7, -6, 4), (6, 3, 5), (-2, 10, 3), (9, -10, 2.5), (-12, 4, 2.5), (2, -2, 2)):
            for y in range(int(my + cy - cr), int(my + cy + cr) + 1):
                for x in range(int(mx + cx - cr), int(mx + cx + cr) + 1):
                    if (x - mx - cx) ** 2 + (y - my - cy) ** 2 <= cr * cr and L.a(x, y):
                        L.put(x, y, c[2] if (x - mx - cx) + (y - my - cy) < 0 else c[1])
    else:
        for y in range(my - r, my + r + 1):
            for x in range(mx - r, mx + r + 1):
                if L.a(x, y) and math.hypot(x - mx, y - my) > r - 3 and bay(x, y) < 0.5:
                    L.put(x, y, c[2])
    img.alpha_composite(L.img)


def clouds(img, p, seed):
    rnd = random.Random(seed)
    px = img.load()
    bands = [(52, 3, 0.55, 40, 620, p['cloud']), (78, 2, 0.5, 300, 640, p['cloud']), (36, 2, 0.35, 0, 260, p['cloud2']),
             (112, 4, 0.5, 0, 640, p['cloud2']), (140, 3, 0.45, 120, 560, p['cloud2']), (92, 2, 0.4, 420, 640, p['cloud'])]
    for (yc, hh, s, x0, x1, col) in bands:
        col = hx(col)
        ph = rnd.random() * 6
        for x in range(x0, x1):
            edge = min(x - x0, x1 - x) / 60
            dens = s * min(1, edge)
            yy = yc + math.sin(x / 41 + ph) * 3 + math.sin(x / 9 + ph) * 0.8
            for y in range(int(yy - hh - 2), int(yy + hh + 3)):
                d = abs(y - yy) / (hh + 0.5)
                if d < 1 and bay(x, y) < dens * (1 - d):
                    px[x, y] = mix(px[x, y], col, 0.6)


def castle(L, x0, base, c, win):
    """Castle silhouette on the far hill, towers with steep roofs."""
    rnd = random.Random(7)
    parts = [  # (x, width, height, roof)
        (x0, 10, 34, 18), (x0 + 9, 26, 22, 0), (x0 + 22, 9, 46, 22), (x0 + 30, 22, 26, 0),
        (x0 + 50, 8, 38, 16), (x0 + 57, 16, 18, 0), (x0 + 70, 7, 28, 12), (x0 - 10, 12, 16, 0),
    ]
    for (x, w, h, roof) in parts:
        top = base - h
        L.rect(x, top, x + w, base + 30, c)
        if roof:
            L.poly([(x - 1, top), (x + w / 2, top - roof), (x + w, top)], c)
            L.line(x + w / 2, top - roof, x + w / 2, top - roof - 4, c)
        else:
            for cx in range(x, x + w, 3):
                L.rect(cx, top - 2, cx + 2, top, c)
        if win:
            for k in range(rnd.choice((0, 1, 1, 2))):
                wx = x + 2 + rnd.randrange(max(1, w - 4))
                wy = top + 4 + rnd.randrange(max(1, h - 10))
                L.put(wx, wy, hx(win))
                if rnd.random() < 0.5:
                    L.put(wx, wy + 1, hx(win))
    # bridge arches to the right
    for i in range(3):
        bx = x0 + 78 + i * 12
        L.rect(bx, base - 10, bx + 12, base + 30, c)


def chapel(L, x, base, c, win, cross_c):
    L.rect(x, base - 16, x + 34, base + 20, c)
    L.poly([(x - 2, base - 16), (x + 17, base - 30), (x + 36, base - 16)], c)
    # steeple
    L.rect(x + 25, base - 40, x + 33, base - 14, c)
    L.poly([(x + 24, base - 40), (x + 29, base - 62), (x + 34, base - 40)], c)
    L.line(x + 29, base - 62, x + 29, base - 70, cross_c)
    L.line(x + 26, base - 67, x + 32, base - 67, cross_c)
    if win:
        w = hx(win)
        for (wx, wy) in ((x + 8, base - 10), (x + 16, base - 12), (x + 28, base - 32)):
            L.rect(wx, wy, wx + 2, wy + 5, w)
            L.put(wx, wy - 1, mix(w, hx('#000000'), 0.3)) if False else None
    # leaning grave crosses around
    for gx in (x - 14, x - 8, x + 42, x + 50, x + 58):
        L.line(gx, base - 6, gx, base + 2, c)
        L.line(gx - 2, base - 4, gx + 2, base - 4, c)


def tomb(L, x, y, kind, s, st, outline, lean=0):
    """Tombstone standing on ground line y; st = stone ramp dark..light; light from the right."""
    h = int(s * 1.5)
    w = s
    if kind == 'round':
        pts = []
        for i in range(0, 181, 15):
            a = math.radians(i)
            pts.append((x + w / 2 + math.cos(a) * w / 2, y - h + w / 2 - math.sin(a) * w / 2))
        pts = [(x + w, y)] + pts + [(x, y)]
    elif kind == 'cross':
        t = max(2, s // 4)
        cx = x + w / 2
        pts = [(cx - t / 2, y), (cx - t / 2, y - h + w * 0.55), (x, y - h + w * 0.55), (x, y - h + w * 0.55 - t),
               (cx - t / 2, y - h + w * 0.55 - t), (cx - t / 2, y - h), (cx + t / 2, y - h),
               (cx + t / 2, y - h + w * 0.55 - t), (x + w, y - h + w * 0.55 - t), (x + w, y - h + w * 0.55),
               (cx + t / 2, y - h + w * 0.55), (cx + t / 2, y)]
    elif kind == 'obelisk':
        h = int(s * 2.6)
        pts = [(x, y), (x + 2, y - h + 6), (x + w / 2, y - h), (x + w - 2, y - h + 6), (x + w, y)]
    else:  # broken slab
        pts = [(x, y), (x, y - h * 0.8), (x + w * 0.3, y - h * 0.7), (x + w * 0.55, y - h * 0.9),
               (x + w * 0.7, y - h * 0.62), (x + w, y - h * 0.7), (x + w, y)]
    if lean:
        pts = [(px + (y - py) * lean, py) for px, py in pts]
    T = Layer(L.w, L.h)
    T.poly(pts, st[2])
    # shading: left dark, right lit, top highlight
    xs = [p[0] for p in pts]
    left, right = min(xs), max(xs)
    for yy in range(int(y - h - 2), int(y + 1)):
        for xx in range(int(left) - 1, int(right) + 2):
            if not T.a(xx, yy):
                continue
            f = (xx - left) / max(1, right - left)
            if f < 0.28:
                T.put(xx, yy, st[1])
            elif f > 0.72 and bay(xx, yy) < 0.7:
                T.put(xx, yy, st[3])
    T.rim(st[4], light_x=MOON[0], side=True)
    if kind in ('round', 'slab') and s >= 9:
        # carved lines
        ly = int(y - h * 0.55)
        for k in range(2):
            for xx in range(int(x + 3), int(x + w - 3)):
                if T.a(xx, ly + k * 3) and bay(xx, ly) < 0.85:
                    T.put(xx, ly + k * 3, st[1])
    # cracks
    rnd = random.Random(x * 7 + y)
    if s >= 8:
        cx, cy = x + w * rnd.uniform(0.3, 0.7), y - h * 0.8
        for _ in range(int(h * 0.4)):
            if T.a(cx, cy):
                T.put(cx, cy, st[0])
            cx += rnd.choice((-1, 0, 1))
            cy += 1
    # outline
    T2 = Layer(L.w, L.h)
    T2.img.alpha_composite(T.img)
    for yy in range(T.h):
        for xx in range(T.w):
            if not T.a(xx, yy):
                for dx, dy in ((1, 0), (-1, 0), (0, -1)):
                    if T.a(xx + dx, yy + dy):
                        T2.put(xx, yy, outline)
                        break
    L.img.alpha_composite(T2.img)


def fence(L, x0, x1, y, iron, rnd):
    for x in range(x0, x1, 5):
        bend = rnd.random() < 0.12
        top = y - 26 + rnd.randint(-1, 1)
        if bend:
            L.line(x, y, x + 3, top + 4, iron[0], 2)
            continue
        L.line(x, y, x, top, iron[0], 1)
        L.put(x, top - 1, iron[0])
        L.put(x - 1, top, iron[0]); L.put(x + 1, top, iron[0])
        L.put(x, top - 2, iron[2])
    for ry in (y - 20, y - 6):
        L.line(x0 - 1, ry, x1, ry + rnd.choice((0, 0, 1)), iron[0])
    # stone posts at both ends
    for px in (x0 - 5, x1):
        L.rect(px, y - 32, px + 6, y + 2, iron[1])
        L.rect(px - 1, y - 34, px + 7, y - 31, iron[2])


def arch(L, x, base, st, outline, rnd):
    """Ruined gothic arch in the right foreground, light from the left/top."""
    T = Layer(L.w, L.h)
    # pillar
    T.rect(x, base - 190, x + 16, base + 10, st[2])
    T.rect(x - 3, base - 12, x + 19, base + 10, st[2])           # plinth
    T.rect(x - 2, base - 194, x + 18, base - 188, st[3])         # capital
    # arch springs from the capital toward the right and breaks off
    for i in range(0, 70):
        t = i / 70
        ax = x + 8 + 70 * (1 - math.cos(t * 1.15)) * 0.9
        ay = base - 192 - 60 * math.sin(t * 1.15)
        T.rect(ax - 7, ay - 5, ax + 7, ay + 5, st[2])
    # broken jagged end
    for k in range(12):
        T.rect(x + 60 + k * 2, base - 260 + rnd.randint(-6, 6), x + 62 + k * 2, base - 240 + rnd.randint(-4, 8), (0, 0, 0, 0))
    # second pillar at the far right edge, broken lower
    T.rect(x + 50, base - 120 + 8, x + 70, base + 10, st[2])
    for k in range(10):
        T.rect(x + 50 + k * 2, base - 116 + rnd.randint(-8, 4), x + 52 + k * 2, base - 110, (0, 0, 0, 0))
    # masonry: block joints
    for yy in range(T.h):
        for xx in range(T.w):
            if T.a(xx, yy) and T.get(xx, yy) == st[2]:
                row = (yy - base) // 7
                if (yy - base) % 7 == 0 or (xx + (row % 2) * 6) % 12 == 0:
                    T.put(xx, yy, st[1])
                elif bay(xx, yy) < 0.18:
                    T.put(xx, yy, st[1])
    # shading: right side of each pillar darker (light from the moon side, upper left of the arch)
    for yy in range(T.h):
        for xx in range(T.w):
            if T.a(xx, yy) and (xx - x) % 70 > 11 and xx < x + 20 and bay(xx, yy) < 0.6:
                T.put(xx, yy, st[0])
    T.rim(st[4], light_x=x - 100)
    # hanging ivy
    for vx in range(x + 18, x + 70, 4):
        top = base - 196 - 40 * math.sin(min(1, (vx - x) / 70) * 1.15)
        ln = rnd.randint(8, 34)
        for k in range(ln):
            T.put(vx + int(math.sin(k / 3 + vx) * 1), top + k, outline)
            if rnd.random() < 0.3:
                T.put(vx + 1, top + k, outline)
    L.img.alpha_composite(T.img)


def thick_rim(L, c, light_x):
    """Rim light only where the shape is at least 2px thick, so thin twigs stay dark."""
    add = []
    for y in range(L.h):
        for x in range(L.w):
            if not L.a(x, y):
                continue
            if not L.a(x, y - 1) and L.a(x, y + 1) and L.a(x, y + 2):
                add.append((x, y))
            else:
                dx = 1 if light_x > x else -1
                if not L.a(x + dx, y) and L.a(x - dx, y) and L.a(x - 2 * dx, y) and bay(x, y) < 0.6:
                    add.append((x, y))
    for x, y in add:
        L.px[x, y] = c


def ruin(L, x0, base, st, outline, sky_gap, rnd):
    """Broken wall of a gothic church with a tall pointed window (tracery), right foreground."""
    T = Layer(L.w, L.h)
    x1 = L.w + 2
    # wall with a broken, stepped top
    top = {}
    for x in range(x0, x1):
        t = (x - x0) / (x1 - x0)
        y = base - 150 - 70 * t + (8 if (x // 5) % 3 == 0 else 0) + rnd.randint(0, 3)
        if x - x0 < 8:
            y = base - 150 + (8 - (x - x0)) * 6
        top[x] = int(y)
        T.d.line((x, top[x], x, L.h), fill=st[2])
    # buttress on the left side
    T.poly([(x0 - 14, base + 10), (x0 - 4, base - 70), (x0 + 2, base - 70), (x0 + 2, base + 10)], st[2])
    # masonry
    for y in range(T.h):
        for x in range(T.w):
            if T.a(x, y):
                row = (base - y) // 8
                if (base - y) % 8 == 0 or (x + (row % 2) * 7) % 14 == 0:
                    T.put(x, y, st[1])
                elif bay(x, y) < 0.12:
                    T.put(x, y, st[3])
    # window opening: pointed arch, cut through to show the sky
    wx0, wx1, wy_top, wy_bot = x0 + 22, x0 + 54, base - 150, base - 52
    cx = (wx0 + wx1) / 2
    r = (wx1 - wx0)
    hole = Layer(L.w, L.h)
    for y in range(wy_top, wy_bot):
        for x in range(wx0, wx1):
            spring = wy_top + r * 0.85
            if y >= spring:
                inside = True
            else:
                # two arcs centred on the opposite jambs
                inside = (x - wx1) ** 2 + (y - spring) ** 2 <= r * r and (x - wx0) ** 2 + (y - spring) ** 2 <= r * r
            if inside:
                hole.put(x, y, (255, 0, 0, 255))
    # frame (deep reveal) around the hole
    for y in range(T.h):
        for x in range(T.w):
            if hole.a(x, y):
                continue
            near_hole = any(hole.a(x + dx, y + dy) for dx in (-3, -2, -1, 0, 1, 2, 3) for dy in (-3, 0, 3))
            if near_hole and T.a(x, y):
                T.put(x, y, st[3] if x < cx else st[1])
    for y in range(T.h):
        for x in range(T.w):
            if hole.a(x, y):
                T.put(x, y, (0, 0, 0, 0))
    # tracery: mullion and a broken quatrefoil, cast from the same stone
    T.rect(cx - 1, wy_top + 24, cx + 2, wy_bot, st[2])
    T.rect(cx - 1, wy_top + 24, cx + 2, wy_bot, st[2])
    for a in range(0, 360, 8):
        for rr in (6,):
            for (ox, oy) in ((0, -5), (0, 5), (-5, 0), (5, 0)):
                px = cx + ox + math.cos(math.radians(a)) * 4
                py = wy_top + 22 + oy + math.sin(math.radians(a)) * 4
                if not (ox == 5 and a < 180):  # one lobe broken away
                    T.put(px, py, st[2])
    # sill and broken glass shards
    T.rect(wx0 - 4, wy_bot, wx1 + 4, wy_bot + 4, st[3])
    for (gx, gy) in ((wx0 + 2, wy_bot - 6), (wx1 - 5, wy_bot - 9), (wx0 + 4, wy_top + 40)):
        for k in range(4):
            T.put(gx + k % 2, gy + k, sky_gap)
    thick_rim(T, st[4], 300)
    # dark ivy pouring over the broken top
    for vx in range(x0 + 4, x1, 3):
        ln = rnd.randint(6, 40) if rnd.random() < 0.7 else 0
        for k in range(ln):
            xx = vx + int(math.sin(k / 4 + vx) * 1.2)
            T.put(xx, top.get(vx, base) - 1 + k, outline)
            if rnd.random() < 0.35:
                T.put(xx + rnd.choice((-1, 1)), top.get(vx, base) + k, outline)
    # rubble at the foot
    for k in range(14):
        bx = x0 - 20 + rnd.randint(0, 70)
        by = base + rnd.randint(-2, 6)
        s = rnd.randint(2, 5)
        T.rect(bx, by - s, bx + s + 2, by, st[2])
        T.put(bx + s + 1, by - s, st[4])
    L.img.alpha_composite(T.img)


def reaper(L, x, y, body, rim, eye):
    """Hooded figure standing at the cemetery gate, scythe raised; (x, y) = top-left, light from the right."""
    rows = [
        '      ####      ',
        '     ######     ',
        '    ########    ',
        '    ##o##o##    ',
        '    ########    ',
        '     ######     ',
        '    ########    ',
        '   ##########   ',
        '   ##########   ',
        '  ############  ',
        '  ###########   ',
        '  ############  ',
        '  ############  ',
        '  #############  ',
        ' ############## ',
        ' ############## ',
        ' ############## ',
        ' ############### ',
        '################',
        '################',
        '################',
        '################',
        '#################',
        '## ## ###### ## #',
    ]
    pts = set()
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch in '#o':
                pts.add((i, j))
                L.put(x + i, y + j, body)
    for (i, j) in pts:
        if (i + 1, j) not in pts and (i - 1, j) in pts and j < 20:
            L.put(x + i, y + j, rim)
        if (i, j - 1) not in pts and (i, j + 1) in pts:
            L.put(x + i, y + j, rim)
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == 'o':
                L.put(x + i, y + j, eye if eye else body)
    # scythe: shaft from the hand to above the hood, blade curving left
    L.line(x + 13, y + 22, x + 19, y - 8, body)
    L.line(x + 14, y + 22, x + 20, y - 8, rim)
    blade = [(20, -8), (18, -9), (16, -10), (14, -10), (12, -10), (10, -9), (8, -8), (6, -6), (5, -4),
             (7, -6), (9, -7), (11, -8), (13, -8), (15, -8)]
    for (bx, by) in blade:
        L.put(x + bx, y + by, rim)
    L.put(x + 4, y - 3, rim)

def grass(L, tops, c, rnd, h=3):
    for x, y in tops.items():
        if rnd.random() < 0.6:
            hh = rnd.randint(1, h)
            lean = rnd.choice((-1, 0, 0, 1))
            for k in range(hh):
                L.put(x + (lean if k == hh - 1 else 0), y - 1 - k, c)


def crow(L, x, y, c, flip=False):
    """Perched crow; (x, y) is where its feet touch the perch."""
    rows = ['     ## ', '    ####', ' ###### ', '####### ', '  ####  ', '   # #  ']
    y -= len(rows) - 1
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != ' ':
                L.put(x + (7 - i if flip else i), y + j, c)


def flying(L, x, y, c, s=1):
    rows = ['##   ##', '  # #  ', '   #   '] if s == 1 else ['###     ###', '   ## ##   ', '    ###    ', '     #     ']
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == '#':
                L.put(x + i - len(r) // 2, y + j, c)


def build(mode):
    p = PAL[mode]
    img = Image.new('RGBA', (W, H))
    sky(img, p)
    clouds(img, p, 3)
    moon(img, p, mode)
    clouds_front = Image.new('RGBA', (W, H))
    rnd = random.Random(11)

    # far: ridge + castle on the left
    F = Layer(W, H)
    far = hx(p['far'])
    hills(F, 214, (10, 5, 2), (70, 23, 7), far, 1)
    castle(F, 128, 180, far, p['win'])
    F.rect(100, 180, 236, 220, far)
    hills(F, 198, (8, 3), (40, 11), far, 5, 90, 250)
    F.rim(hx(p['far_rim']), light_x=MOON[0], side=False)
    img.alpha_composite(F.img)
    fog(img, p['fog1'], 214, 9, 0.75, seed=1, wave=3)
    fog(img, p['fog1'], 200, 5, 0.35, seed=2, wave=2)

    # mid: rolling hill, chapel under the moon, dead trees
    M = Layer(W, H)
    mid = hx(p['mid'])
    tops = hills(M, 246, (7, 4, 1.5), (90, 31, 9), mid, 4)
    chapel(M, 452, 236, mid, p['chapel_win'], mid)
    M.rect(440, 236, 500, 250, mid)
    for tx, ln, ang in ((240, 34, 1.75), (402, 28, 1.45), (560, 40, 1.6), (180, 24, 1.5), (612, 30, 1.7)):
        tree(M, tx, tops[tx] + 2, ln, ang, 3, mid, random.Random(tx), 0, 5)
    M.rim(hx(p['mid_rim']), light_x=MOON[0])
    if p['chapel_win']:
        for (wx, wy) in ((460, 226), (468, 224), (480, 204)):
            M.rect(wx, wy, wx + 2, wy + 5, hx(p['chapel_win']))
            glow(M.img, wx + 1, wy + 2, 7, hx(p['chapel_win']), 0.0)
    img.alpha_composite(M.img)
    if p['chapel_win']:
        for (wx, wy) in ((460, 226), (468, 224), (480, 204)):
            glow(img, wx + 1, wy + 2, 9, hx(p['chapel_win']), 0.35)
    fog(img, p['fog2'], 262, 10, 0.7, seed=3, wave=4)

    # near ground and graveyard
    N = Layer(W, H)
    near = hx(p['near'])
    gtops = hills(N, 300, (4, 2, 1), (110, 37, 13), near, 9)
    st = [hx(c) for c in p['stone']]
    iron = [hx(c) for c in p['iron']]
    # path from the bottom centre up into the fog
    PL = Layer(W, H)
    pts_l, pts_r = [], []
    for y in range(H, 296, -1):
        t = (H - y) / (H - 296)
        cx = 320 + math.sin(t * 2.4) * 22 * t
        wdt = 46 * (1 - t) + 6
        pts_l.append((cx - wdt, y)); pts_r.append((cx + wdt, y))
    PL.poly(pts_l + pts_r[::-1], hx(p['path'][0]))
    for y in range(296, H):
        for x in range(W):
            if PL.a(x, y) and bay(x, y) < 0.35 + (y - 296) / 200:
                PL.put(x, y, hx(p['path'][1]))
    # fence behind the graves, with a gate gap at the path
    fence_l = Layer(W, H)
    fence(fence_l, 150, 262, 304, iron, rnd)
    fence(fence_l, 384, 496, 304, iron, rnd)
    fence_l.rim(iron[2], light_x=MOON[0], up=False)
    N.img.alpha_composite(fence_l.img)
    N.img.alpha_composite(PL.img)
    grass(N, gtops, hx(p['grass']), rnd)
    # tombstones (back row smaller), scattered and leaning
    graves = [
        (78, 306, 'round', 10, 0.05), (112, 309, 'cross', 12, -0.08), (150, 314, 'slab', 9, 0.1),
        (196, 312, 'obelisk', 8, 0), (232, 318, 'round', 12, -0.06),
        (408, 316, 'round', 11, 0.04), (446, 311, 'cross', 13, 0.1), (480, 318, 'slab', 10, -0.1),
        (520, 309, 'obelisk', 9, 0), (546, 314, 'round', 9, 0.12),
        (60, 338, 'cross', 18, -0.06), (168, 344, 'round', 18, 0.06), (250, 352, 'slab', 14, -0.04),
        (372, 352, 'round', 15, 0.05), (462, 344, 'cross', 19, 0.08), (520, 350, 'round', 16, -0.05),
        (100, 368, 'round', 24, -0.07), (414, 370, 'slab', 22, 0.05),
    ]
    graves.sort(key=lambda g: g[1])
    for (gx, gy, kind, s, lean) in graves:
        tomb(N, gx, gy, kind, s, st, near, lean)
        # mound in front
        for k in range(-s // 2 - 2, s + s // 2 + 2):
            hgt = max(0, int(2.5 - abs(k - s / 2) / (s * 0.45)))
            for j in range(hgt):
                N.put(gx + k, gy + j - 1 + 1, hx(p['near2']))
    # freshly dug open grave with its dirt pile and a shovel
    gx0, gy0 = 196, 330
    N.poly([(gx0 - 2, gy0 - 1), (gx0 + 32, gy0 - 1), (gx0 + 36, gy0 + 11), (gx0, gy0 + 11)], hx(p['path'][1]))
    N.poly([(gx0, gy0), (gx0 + 30, gy0), (gx0 + 34, gy0 + 9), (gx0 + 2, gy0 + 9)], hx('#000000'))
    N.poly([(gx0 + 1, gy0 + 1), (gx0 + 29, gy0 + 1), (gx0 + 30, gy0 + 3), (gx0 + 1, gy0 + 3)], hx(p['near2']))
    N.poly([(gx0 + 34, gy0 + 9), (gx0 + 40, gy0 - 2), (gx0 + 50, gy0 - 5), (gx0 + 58, gy0 + 1), (gx0 + 64, gy0 + 9)],
           hx(p['path'][0]))
    for k in range(40):
        N.put(gx0 + 38 + (k * 7) % 24, gy0 - 2 + (k * 5) % 10, hx(p['path'][1]))
    N.line(gx0 + 52, gy0 - 4, gx0 + 47, gy0 - 22, iron[2], 1)
    N.line(gx0 + 45, gy0 - 22, gx0 + 49, gy0 - 22, iron[2], 1)
    N.poly([(gx0 + 51, gy0 - 5), (gx0 + 56, gy0 - 4), (gx0 + 56, gy0 + 3), (gx0 + 52, gy0 + 4)], iron[2])
    # big dead tree, left foreground
    T = Layer(W, H)
    trnd = random.Random(21)
    # gnarled trunk: tapering, leaning, with a knot hollow
    pts_l, pts_r = [], []
    for y in range(358, 186, -2):
        t = (358 - y) / 172
        cx = 24 + 10 * math.sin(t * 2.6) - 4 * t
        w = 22 * (1 - t) + 6 + (6 if y > 344 else 0) * (y - 344) / 14
        pts_l.append((cx - w / 2, y)); pts_r.append((cx + w / 2, y))
    T.poly(pts_l + pts_r[::-1], near)
    top_x, top_y = 24 + 10 * math.sin(2.6) - 4, 188
    tree(T, top_x, top_y + 2, 62, 1.95, 5, near, random.Random(3), 1, 7)
    tree(T, top_x, top_y + 2, 54, 1.35, 5, near, random.Random(8), 1, 7)
    tree(T, top_x - 2, 236, 40, 2.6, 4, near, random.Random(12), 2, 7)
    # roots
    for (ang, ln) in ((3.05, 26), (0.1, 30), (2.75, 18), (0.45, 16)):
        tree(T, 24, 354, ln, ang, 5, near, random.Random(int(ang * 10)), 4, 6)
    # branch that holds the lantern, reaching right
    for k in range(0, 80):
        t = k / 80
        x = 30 + 62 * t
        y = 262 - 88 * t + 30 * t * (1 - t)
        T.line(x, y, x + 1, y, near, 4 if t < 0.3 else (3 if t < 0.7 else 2))
    tree(T, 92, 174, 14, 0.9, 1, near, random.Random(40), 4, 6)
    thick_rim(T, hx(p['near_rim']), MOON[0])
    # bark lines
    for y in range(240, 356):
        for x in range(10, 50):
            if T.a(x, y) and (x * 3 + y // 5) % 9 == 0 and bay(x, y) < 0.5:
                T.put(x, y, hx(p['near2']))
    N.img.alpha_composite(T.img)
    # hanging lantern on a branch
    lx, ly = 88, 190  # hangs from the lantern branch
    N.line(lx, ly - 13, lx, ly, iron[1])
    N.rect(lx - 4, ly, lx + 5, ly + 12, iron[1])
    N.poly([(lx - 5, ly), (lx + 0.5, ly - 4), (lx + 5, ly)], iron[2])
    N.rect(lx - 5, ly + 11, lx + 6, ly + 13, iron[2])
    N.rect(lx - 3, ly + 2, lx + 4, ly + 10, hx(p['lantern']) if p['lantern'] else iron[0])
    N.line(lx + 0.5, ly + 2, lx + 0.5, ly + 9, iron[1])
    # ruined arch, right foreground
    # foreground weeds along the bottom edge
    wr = random.Random(33)
    for x in range(0, W):
        if wr.random() < 0.5:
            hh = wr.randint(2, 6) + (wr.randint(4, 12) if (x < 150 or x > 470) and wr.random() < 0.25 else 0)
            lean = wr.uniform(-0.4, 0.4)
            for k in range(hh):
                N.put(x + lean * k, H - 1 - k, near)
    ruin(N, 566, 352, st, near, hx(p['sky'][3]), random.Random(5))
    N.rim(hx(p['near_rim']), light_x=MOON[0], up=False, side=False)
    img.alpha_composite(N.img)
    if p['lantern']:
        glow(img, lx + 0.5, ly + 6, 26, hx(p['lantern']), 0.6)
        Lf = Layer(W, H)
        Lf.rect(lx - 3, ly + 2, lx + 4, ly + 10, hx(p['lantern']))
        Lf.rect(lx - 1, ly + 4, lx + 2, ly + 8, hx('#f0fdff'))
        Lf.line(lx + 0.5, ly + 2, lx + 0.5, ly + 9, hx(p['iron'][1]))
        img.alpha_composite(Lf.img)
    # ground fog through the graves
    fog(img, p['fog3'], 326, 12, 0.42, seed=7, wave=5)
    fog(img, p['fog3'], 352, 10, 0.3, seed=8, wave=5)
    # will-o-wisps (night) / crows (day)
    X = Layer(W, H)
    reaper(X, 112, 282, hx(p['reaper']), hx(p['near_rim']), hx(p['eye']) if p['eye'] else None)
    if p['wisp']:
        for (wx, wy) in ((132, 296), (214, 286), (430, 292), (530, 296), (300, 330), (600, 330)):
            glow(img, wx, wy, 8, hx(p['wisp']), 0.55)
            X.put(wx, wy, hx('#e8fbff')); X.put(wx + 1, wy, hx(p['wisp'])); X.put(wx, wy + 1, hx(p['wisp']))
    if p['crow']:
        cc = hx(p['crow'])
        crow(X, 144, 269, cc); crow(X, 258, 269, cc, True); crow(X, 449, 291, cc, True)
        crow(X, 52, 203, cc)
        for (fx, fy, s) in ((420, 40, 1), (440, 52, 1), (402, 58, 1), (456, 34, 1), (380, 46, 1), (520, 30, 2), (546, 44, 1)):
            flying(X, fx, fy, cc, s)
    img.alpha_composite(X.img)
    # vignette into the page colour at the very top so the top bar blends
    return img

