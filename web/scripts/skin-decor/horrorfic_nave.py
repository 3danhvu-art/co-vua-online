"""The intact gothic nave in one-point perspective whose floor is a giant chessboard: geometry and props shared by
horrorfic_day.py, which knocks it down into the ruined cathedral. build(mode) renders the intact nave as a variant.

Light comes in through the tall side windows (moonlight at Night, dusty daylight by Day) and falls on the floor.
"""
import math
import random
from PIL import Image
from scene_px import Layer, gradient, fog, glow, hx, mix, bay

W, H = 640, 360
VX, VY, F, EYE = 320, 186, 100.0, 1.6
COLS = [1.25, 2.1, 3.2, 4.7, 6.6]
FAR = 8.6
XC, XW = 4.3, 5.3          # column line, side wall
CEIL = 10.0

PAL = {
    'night': dict(
        dark='#03050a', wall=['#07090f', '#0d111a', '#151a26', '#202736', '#2e3748', '#45516a'],
        tile_a=['#3d3c4b', '#504f5f', '#626173'], tile_b=['#04080f', '#07111e', '#0d1a2b'],
        light=(140, 190, 235), light2='#9fd4f5', glass=['#173a5c', '#2a5d8a', '#5fa3d6', '#bfe6ff'],
        cloth=['#0a1322', '#152640', '#22395c'], emblem='#8aa4c4',
        flame=['#1f4f86', '#3a8fd0', '#7bbfe8', '#e8fbff'], wax='#9aa6b4', brass=['#1e2330', '#3a4152', '#6b7489'],
        fog=(60, 85, 115), eye='#8fe8ff', web='#4a5a70',
    ),
    'day': dict(
        dark='#1a1310', wall=['#2a201b', '#4a3d33', '#6d5e50', '#958571', '#b9a98f', '#d9cbae'],
        tile_a=['#cdbd9c', '#e0d3b6', '#efe5cd'], tile_b=['#6e5d4c', '#7f6d5a', '#917e69'],
        light=(255, 240, 205), light2='#fff3d6', glass=['#5a1519', '#8e2a24', '#d0502c', '#ffcc9e'],
        cloth=['#3c0d10', '#6b1a1c', '#93302a'], emblem='#e6d8b4',
        flame=['#8e2a24', '#d0502c', '#f38b61', '#fff2d0'], wax='#efe5cd', brass=['#3a2c22', '#6e5638', '#a88a58'],
        fog=(230, 218, 196), eye='#ff5a3a', web='#8a7b68',
    ),
}


def P(X, Y, z):
    s = F / z
    return (VX + X * s, VY - (Y - EYE) * s)


def quad(L, pts, c):
    L.poly([P(*p) for p in pts], c)


def shade_fill(L, poly_layer, c_lo, c_hi, axis_fn):
    pass


def floor(L, p):
    """Chessboard floor, 1 world unit tiles, nave between the walls."""
    ta = [hx(c) for c in p['tile_a']]
    tb = [hx(c) for c in p['tile_b']]
    z_edges = [0.62]
    z = 0.62
    while z < FAR:
        z = round(z + 1.0, 3)
        z_edges.append(min(z, FAR))
    for zi in range(len(z_edges) - 1):
        z0, z1 = z_edges[zi], z_edges[zi + 1]
        for xi in range(-6, 6):
            x0, x1 = max(xi, -XW), min(xi + 1, XW)
            if x0 >= x1:
                continue
            light = (xi + zi) % 2 == 0
            ramp = ta if light else tb
            quad(L, [(x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1)], ramp[1])
    # tile grout + worn texture: darker toward the far end
    for y in range(VY + 1, H):
        z = F * EYE / (y - VY)
        for x in range(W):
            c = L.get(x, y)
            if not c[3]:
                continue
            X = (x - VX) * z / F
            fx, fz = X - math.floor(X), (z - 0.62) - math.floor(z - 0.62)
            if fx < 0.025 * z or fz < 0.02 * z:
                L.put(x, y, mix(c, hx(p['dark']), 0.45))
            elif bay(x, y) < 0.08:
                L.put(x, y, mix(c, hx(p['dark']), 0.25))
    # cracks across some tiles
    rnd = random.Random(4)
    for _ in range(10):
        X, z = rnd.uniform(-4, 4), rnd.uniform(0.8, 3.5)
        x, y = P(X, 0, z)
        for k in range(rnd.randint(8, 22)):
            c = L.get(x, y)
            if c[3]:
                L.put(x, y, mix(c, hx(p['dark']), 0.6))
            x += rnd.choice((-1, 1, 1))
            y += rnd.choice((0, 1, 0, -1))


def walls(L, p):
    wc = [hx(c) for c in p['wall']]
    for side in (-1, 1):
        X = side * XW
        quad(L, [(X, 0, 0.3), (X, CEIL, 0.3), (X, CEIL, FAR), (X, 0, FAR)], wc[2])
    # far wall
    quad(L, [(-XW, 0, FAR), (XW, 0, FAR), (XW, CEIL, FAR), (-XW, CEIL, FAR)], wc[1])
    # ceiling (vault in shadow)
    quad(L, [(-XW, CEIL, 0.3), (XW, CEIL, 0.3), (XW, CEIL, FAR), (-XW, CEIL, FAR)], wc[0])
    # masonry courses on the side walls
    for y in range(H):
        for x in range(W):
            c = L.get(x, y)
            if c != wc[2]:
                continue
            side = 1 if x > VX else -1
            # depth along the wall at this pixel
            z = F * XW / max(1e-3, abs(x - VX))
            Y = EYE + (VY - y) * z / F
            if (Y * 2.2) % 1 < 0.09 * z / 2 or ((z * 1.6 + (int(Y * 2.2) % 2) * 0.5) % 1) < 0.05 * z / 2:
                L.put(x, y, wc[1])
            elif bay(x, y) < 0.1:
                L.put(x, y, wc[3] if bay(y, x) < 0.5 else wc[1])
            # darken high up (vault shadow) and far away
            if Y > 6.5 and bay(x, y) < (Y - 6.5) / 3.5:
                L.put(x, y, wc[1])


def pointed(L, X0, X1, Yb, Ys, Yt, z, c, steps=18):
    """Pointed arch opening on a plane at depth z (frontal), from Yb to springing Ys, apex Yt."""
    w = X1 - X0
    pts = [(X0, Yb), (X1, Yb), (X1, Ys)]
    for i in range(1, steps):
        a = i / steps * math.acos(0.5)
        pts.append((X0 + w * math.cos(a) * 1, Ys + w * math.sin(a)))
    pts.append(((X0 + X1) / 2, Yt))
    for i in range(steps - 1, 0, -1):
        a = i / steps * math.acos(0.5)
        pts.append((X1 - w * math.cos(a), Ys + w * math.sin(a)))
    pts.append((X0, Ys))
    L.poly([P(x, y, z) for x, y in pts], c)


def side_window(L, side, z0, z1, p, Lshaft):
    """Tall pointed lancet on a side wall between two columns, plus its shaft of light onto the floor."""
    X = side * XW
    g = [hx(c) for c in p['glass']]
    Yb, Ys = 2.6, 6.2
    zm = (z0 + z1) / 2
    # outline points on the wall plane
    pts = []
    n = 14
    pts.append((z0, Yb)); pts.append((z1, Yb)); pts.append((z1, Ys))
    half = (z1 - z0) / 2
    for i in range(1, n + 1):
        t = i / n
        pts.append((z1 - half * t, Ys + 1.6 * math.sin(t * math.pi / 2) ** 0.8))
    for i in range(n - 1, 0, -1):
        t = i / n
        pts.append((z0 + half * t, Ys + 1.6 * math.sin(t * math.pi / 2) ** 0.8))
    pts.append((z0, Ys))
    # deep reveal: slightly bigger dark shape
    rev = [(z0 - 0.12 if k in (0, len(pts) - 1) else z, y) for k, (z, y) in enumerate(pts)]
    L.poly([P(X, y + (0.15 if y > Ys else 0), z) for z, y in rev], hx(p['wall'][0]))
    L.poly([P(X, y, z) for z, y in pts], g[1])
    # glass: diamond leading + light gradient, broken panes
    xs = [P(X, y, z)[0] for z, y in pts]
    ys = [P(X, y, z)[1] for z, y in pts]
    bx0, bx1, by0, by1 = int(min(xs)), int(max(xs)) + 1, int(min(ys)), int(max(ys)) + 1
    rnd = random.Random(int(z0 * 100) + side)
    for y in range(by0, by1):
        for x in range(bx0, bx1):
            if L.get(x, y) != g[1]:
                continue
            t = (y - by0) / max(1, by1 - by0)
            col = g[3] if bay(x, y) < 0.55 - t * 0.6 else (g[2] if bay(x, y) < 0.9 - t * 0.6 else g[1])
            if (x + y) % 5 == 0 or (x - y) % 5 == 0:
                col = g[0]
            L.put(x, y, col)
    # mullion
    zc = zm
    a, b = P(X, Yb, zc), P(X, Ys + 1.5, zc)
    L.line(a[0], a[1], b[0], b[1], hx(p['wall'][1]), max(1, int(F / zc * 0.07)))
    # light shaft onto the floor: window shape pushed inward along the light direction
    lc = p['light']
    k = 0.55   # how far the light travels inward per unit of height
    shaft = [P(X - side * k * y, 0, z) for z, y in pts if y <= Yb + 0.01] + []
    s0 = [P(X - side * k * Yb, 0, z0), P(X - side * k * Yb, 0, z1),
          P(X - side * k * (Ys + 1.6), 0, z1), P(X - side * k * (Ys + 1.6), 0, z0)]
    Lshaft.poly(s0, (*lc, 255))
    beam = [P(X, Yb, z0), P(X, Yb, z1), P(X - side * k * Yb, 0, z1), P(X - side * k * (Ys + 1.6), 0, z1),
            P(X - side * k * (Ys + 1.6), 0, z0), P(X, Ys + 1.6, z0)]
    return beam


def column(L, side, z, p, rnd):
    wc = [hx(c) for c in p['wall']]
    X = side * XC
    s = F / z
    hw = 0.42
    xa = P(X - hw, 0, z)[0]
    xb = P(X + hw, 0, z)[0]
    yb = P(X, 0, z)[1]
    ytop = P(X, 7.0, z)[1]
    # shaft with clustered half-columns: three bands of shade
    L.rect(xa, ytop, xb + 1, yb + 1, wc[3])
    width = xb - xa
    for x in range(int(xa), int(xb) + 1):
        f = (x - xa) / max(1, width)
        lit_side = f < 0.5 if side > 0 else f > 0.5      # the inner face catches the light
        band = abs(math.sin(f * math.pi * 3))
        if band < 0.25:
            col = wc[1]
        elif lit_side:
            col = wc[4] if band > 0.8 else wc[3]
        else:
            col = wc[2]
        L.d.line((x, int(ytop), x, int(yb)), fill=col)
        if lit_side and band > 0.9 and width > 6:
            for y in range(int(ytop), int(yb) + 1):
                if bay(x, y) < 0.5:
                    L.put(x, y, wc[5])
    # base and capital
    bh = max(2, int(0.5 * s))
    L.rect(xa - 0.12 * s, yb - bh, xb + 0.12 * s + 1, yb + 1, wc[3])
    L.rect(xa - 0.12 * s, yb - bh, xb + 0.12 * s + 1, yb - bh + max(1, s * 0.06), wc[4])
    cy = P(X, 6.6, z)[1]
    L.rect(xa - 0.15 * s, cy, xb + 0.15 * s + 1, cy + max(2, 0.35 * s), wc[3])
    L.rect(xa - 0.15 * s, cy, xb + 0.15 * s + 1, cy + max(1, 0.08 * s), wc[4])
    # cracks
    for _ in range(int(s / 12)):
        x, y = rnd.uniform(xa, xb), rnd.uniform(cy, yb - bh)
        for k in range(int(s / 3)):
            L.put(x, y, wc[1])
            x += rnd.choice((-1, 0, 1)); y += 1
    return xa, xb, yb


def arch_rib(L, z, p):
    """Transverse pointed arch across the nave at depth z, springing from the capitals."""
    wc = [hx(c) for c in p['wall']]
    Ys, span = 7.0, XC
    th = 0.45
    pts_o, pts_i = [], []
    for i in range(0, 41):
        t = i / 40
        # left half then right half of a two-centred arch
        if t <= 0.5:
            a = t * 2 * math.radians(60)
            xo = -span + (2 * span) * (1 - math.cos(a))
            yo = Ys + 2 * span * math.sin(a) * 0.55
        else:
            a = (1 - t) * 2 * math.radians(60)
            xo = span - (2 * span) * (1 - math.cos(a))
            yo = Ys + 2 * span * math.sin(a) * 0.55
        pts_o.append(P(xo, yo + th, z))
        pts_i.append(P(xo * 0.93, yo - th * 0.3, z))
    L.poly(pts_o + pts_i[::-1], wc[3])
    L.d.line(pts_i, fill=wc[1], width=1)
    L.d.line(pts_o, fill=wc[4], width=1)


def banner(L, side, z, p, rnd, emblem=True):
    cl = [hx(c) for c in p['cloth']]
    X = side * (XC - 0.5)
    x0, y0 = P(X - 0.42, 6.2, z)
    x1, y1 = P(X + 0.42, 2.6, z)
    rod_y = y0
    L.line(x0 - 3, rod_y, x1 + 3, rod_y, hx(p['brass'][2]), 1)
    pts = [(x0, y0), (x1, y0)]
    n = 6
    for i in range(n + 1):
        t = 1 - i / n
        xx = x0 + (x1 - x0) * t
        yy = y1 - (8 if i % 2 else 0) * (F / z) / 40 - rnd.uniform(0, 6) * (F / z) / 40
        pts.append((xx, yy))
    L.poly(pts, cl[1])
    for y in range(int(y0), int(y1) + 1):
        for x in range(int(x0), int(x1) + 1):
            if L.get(x, y) == cl[1]:
                f = (x - x0) / max(1, x1 - x0)
                if f < 0.18 or f > 0.85:
                    L.put(x, y, cl[0])
                elif 0.35 < f < 0.5 and bay(x, y) < 0.5:
                    L.put(x, y, cl[2])
    if emblem:
        # a pale chess king on the banner
        cx = (x0 + x1) / 2
        cy = y0 + (y1 - y0) * 0.38
        sc = max(1, int((x1 - x0) / 10))
        king = ['  #  ', ' ### ', '  #  ', ' ### ', ' ### ', '  #  ', ' ### ', '#####']
        e = hx(p['emblem'])
        for j, r in enumerate(king):
            for i, ch in enumerate(r):
                if ch == '#':
                    L.rect(cx + (i - 2.5) * sc, cy + j * sc, cx + (i - 1.5) * sc, cy + (j + 1) * sc, e)
    # torn holes
    for _ in range(3):
        hx_, hy = rnd.uniform(x0 + 2, x1 - 2), rnd.uniform(y0 + (y1 - y0) * 0.6, y1)
        L.rect(hx_, hy, hx_ + 2, hy + 2, (0, 0, 0, 0))


def candelabra(L, side, z, p, flames):
    br = [hx(c) for c in p['brass']]
    X = side * (XC - 0.9)
    bx, by = P(X, 0, z)
    tx, ty = P(X, 1.9, z)
    s = F / z
    L.line(bx, by, tx, ty, br[1], max(1, int(s * 0.05)))
    L.poly([(bx - s * 0.18, by), (bx, by - s * 0.2), (bx + s * 0.18, by)], br[1])
    arm = s * 0.32
    L.line(tx - arm, ty, tx + arm, ty, br[1], max(1, int(s * 0.04)))
    for dx in (-arm, 0, arm):
        cy = ty - (s * 0.12 if dx == 0 else 0)
        L.line(tx + dx, ty, tx + dx, cy - s * 0.02, br[1], 1)
        L.rect(tx + dx - max(1, s * 0.03), cy - s * 0.18, tx + dx + max(1, s * 0.03) + 1, cy, hx(p['wax']))
        flames.append((tx + dx, cy - s * 0.18, max(2, s * 0.1)))


def flame(L, x, y, h, p):
    fl = [hx(c) for c in p['flame']]
    h = int(max(2, h))
    for k in range(h):
        w = max(0, int((1 - k / h) * h * 0.35))
        for dx in range(-w, w + 1):
            c = fl[3] if (k < h * 0.4 and abs(dx) <= w * 0.4) else (fl[2] if abs(dx) < w else fl[1])
            L.put(x + dx, y - k, c)
    L.put(x, y - h, fl[0])


def sarcophagus(L, x, ytop, w, p, eyes):
    """Stone coffin in the near left corner, lid pushed aside: a bony hand and two eyes in the gap."""
    wc = [hx(c) for c in p['wall']]
    bone = hx(p['emblem'])
    T = Layer(W, H)
    # body
    T.rect(x, ytop + 10, x + w, H, wc[3])
    T.rect(x, ytop + 10, x + 4, H, wc[2])
    T.rect(x + w - 3, ytop + 10, x + w, H, wc[4])
    T.rect(x - 2, ytop + 8, x + w + 2, ytop + 12, wc[4])          # top moulding
    T.rect(x - 2, ytop + 12, x + w + 2, ytop + 13, wc[1])
    # carved arched niches with a carved cross in the middle one
    n = 3
    pw = (w - 16) / n
    for k in range(n):
        nx0 = x + 8 + k * pw + 3
        nx1 = x + 8 + (k + 1) * pw - 3
        T.rect(nx0, ytop + 24, nx1, H - 4, wc[2])
        T.poly([(nx0, ytop + 24), ((nx0 + nx1) / 2, ytop + 17), (nx1, ytop + 24)], wc[2])
        T.line(nx0, ytop + 24, (nx0 + nx1) / 2, ytop + 17, wc[1])
        T.line(nx0, ytop + 24, nx0, H, wc[1])
        if k == 1:
            cx = (nx0 + nx1) / 2
            T.rect(cx - 1, ytop + 22, cx + 1, ytop + 36, wc[4])
            T.rect(cx - 4, ytop + 26, cx + 4, ytop + 28, wc[4])
    # the gap under the lid (dark), on the left half
    T.rect(x + 2, ytop + 4, x + w * 0.62, ytop + 9, hx(p['dark']))
    # lid: slid right and tilted down toward the floor at its far end
    lid_top = [(x + 18, ytop + 2), (x + w + 30, ytop - 6), (x + w + 34, ytop + 2), (x + 22, ytop + 8)]
    T.poly([(x + 18, ytop - 2), (x + w + 30, ytop - 12), (x + w + 34, ytop - 4), (x + w + 34, ytop + 2),
            (x + 22, ytop + 8), (x + 18, ytop + 4)], wc[3])
    T.poly([(x + 18, ytop - 2), (x + w + 30, ytop - 12), (x + w + 33, ytop - 8), (x + 21, ytop + 2)], wc[4])
    # effigy sword carved on the lid
    T.line(x + 34, ytop - 2, x + w + 16, ytop - 8, wc[2])
    T.line(x + 44, ytop - 7, x + 45, ytop + 1, wc[2])
    T.line(x + 35, ytop - 1, x + w + 16, ytop - 7, wc[5])
    # bony fingers curling over the rim
    for k, fx in enumerate((x + 30, x + 34, x + 38, x + 42)):
        ln = (4, 6, 6, 5)[k]
        for j in range(ln):
            T.put(fx, ytop + 6 + j, bone)
        T.put(fx, ytop + 5, bone)
        T.put(fx + 1, ytop + 5 + ln, bone)
    T.rect(x + 29, ytop + 4, x + 44, ytop + 6, bone)
    if eyes:
        e = hx(eyes)
        for ex in (x + 12, x + 19):
            T.rect(ex, ytop + 6, ex + 2, ytop + 7, e)
    # outline
    out = []
    for yy in range(T.h):
        for xx in range(T.w):
            if not T.a(xx, yy):
                for dx, dy in ((1, 0), (-1, 0), (0, -1), (0, 1)):
                    if T.a(xx + dx, yy + dy):
                        out.append((xx, yy))
                        break
    for xx, yy in out:
        T.put(xx, yy, hx(p['dark']))
    L.img.alpha_composite(T.img)
    return eyes and [(x + 13, ytop + 6.5), (x + 20, ytop + 6.5)]


def ghost(img, X, z, p, mode):
    """A veiled figure standing between the columns; pale and glowing at Night, a smoky shadow by Day."""
    s = F / z
    fx, fy = P(X, 0, z)
    h = 1.75 * s
    px = img.load()
    col = (190, 230, 255) if mode == 'night' else (24, 14, 12)
    strength = 0.55 if mode == 'night' else 0.7
    G = Layer(W, H)
    for j in range(int(h)):
        t = j / h                  # 0 at the head, 1 at the hem
        y = fy - h + j
        if t < 0.13:
            hw = math.sqrt(max(0, 1 - ((t - 0.07) / 0.07) ** 2)) * 0.13 * s
        else:
            hw = (0.12 + 0.28 * (t - 0.13) ** 0.8) * s
        sway = math.sin(t * 5) * 0.03 * s * t
        for x in range(int(fx - hw + sway), int(fx + hw + sway) + 1):
            # tattered hem
            if t > 0.9 and (x * 7 % 5) < 2 and t > 0.9 + 0.1 * ((x * 13) % 7) / 7:
                continue
            G.put(x, y, (255, 0, 0, 255))
    for y in range(H):
        for x in range(W):
            if not G.a(x, y):
                continue
            edge = not (G.a(x - 1, y) and G.a(x + 1, y) and G.a(x, y - 1))
            t = (y - (fy - h)) / h
            if mode == 'night':
                a = 0.75 if edge else (0.55 - 0.35 * t if bay(x, y) > 0.25 else 0.7)
            else:
                a = 0.85 if edge else (0.78 - 0.3 * t if bay(x, y) > 0.2 else 0.6)
            if t > 0.8 and bay(x, y) < (t - 0.8) * 4:
                continue
            px[x, y] = mix(px[x, y], (*col, 255), a)
    # face hollow and eyes
    ey = fy - h + 0.07 * s
    eye = hx(p['eye'])
    hole = (10, 14, 22, 255) if mode == 'night' else (12, 6, 5, 255)
    for dx in (-0.045, 0.045):
        ex = fx + dx * s
        for yy in range(int(ey - 1), int(ey + 2)):
            for xx in range(int(ex - 1), int(ex + 1)):
                px[xx, yy] = hole
        if mode == 'day':
            px[int(ex), int(ey)] = eye
    if mode == 'night':
        glow(img, fx, fy - h * 0.5, h * 0.8, (*col, 255), 0.25)


def trail(img, p, mode):
    """Blood dragged up the aisle (Day) or glowing footprints walking to the altar (Night)."""
    px = img.load()
    if mode == 'day':
        c = hx('#5a1519')
        for y in range(VY + 30, H):
            z = F * EYE / (y - VY)
            Xc = 0.35 + math.sin(z * 1.3) * 0.25
            hw = 0.16 + 0.05 * math.sin(z * 4)
            for x in range(W):
                X = (x - VX) * z / F
                d = abs(X - Xc) / hw
                if d < 1 and bay(x, y) < (1 - d) * 1.3 - 0.1 * (z > 4):
                    px[x, y] = mix(px[x, y], c, 0.55 + 0.3 * (1 - d))
        # spatters
        rnd = random.Random(2)
        for _ in range(26):
            X, z = rnd.uniform(-0.6, 1.4), rnd.uniform(0.7, 3.5)
            x, y = P(X, 0, z)
            r = max(1, int(3 / z))
            for yy in range(int(y - r), int(y + r) + 1):
                for xx in range(int(x - r * 1.6), int(x + r * 1.6) + 1):
                    if 0 <= xx < W and 0 <= yy < H and ((xx - x) / 1.6) ** 2 + (yy - y) ** 2 <= r * r:
                        px[xx, yy] = mix(px[xx, yy], c, 0.7)
    else:
        c = (143, 232, 255, 255)
        z = 0.75
        k = 0
        while z < 6.5:
            X = -0.55 + (0.28 if k % 2 else 0) + math.sin(z) * 0.15
            x, y = P(X, 0, z)
            s = F / z
            fw, fl = max(1, 0.09 * s), max(1, 0.06 * s)
            for yy in range(int(y - fl), int(y + fl) + 1):
                for xx in range(int(x - fw), int(x + fw) + 1):
                    if 0 <= xx < W and 0 <= yy < H and ((xx - x) / fw) ** 2 + ((yy - y) / fl) ** 2 <= 1:
                        px[xx, yy] = mix(px[xx, yy], c, 0.7 if bay(xx, yy) < 0.7 else 0.3)
            glow(img, x, y, max(4, 0.4 * s), c, 0.35)
            z += 0.42 + z * 0.08
            k += 1


def ribs(L, p):
    wc = [hx(c) for c in p['wall']]
    for i in range(len(COLS) - 1):
        za, zb = COLS[i], COLS[i + 1]
        zm = (za + zb) / 2
        top = P(0, CEIL - 0.3, zm)
        for side in (-1, 1):
            for z in (za, zb):
                a = P(side * XC, 7.0, z)
                L.line(a[0], a[1], top[0], top[1], wc[2], max(1, int(F / zm * 0.08)))
    ridge = [P(0, CEIL - 0.3, z) for z in (0.5, FAR)]
    L.line(ridge[0][0], ridge[0][1], ridge[1][0], ridge[1][1], wc[2], 2)
    # bosses where the ribs meet
    for i in range(len(COLS) - 1):
        zm = (COLS[i] + COLS[i + 1]) / 2
        bx, by = P(0, CEIL - 0.3, zm)
        L.disc(bx, by, max(2, F / zm * 0.15), wc[3])


def vignette(img, p, k):
    px = img.load()
    d0 = hx(p['dark'])
    for y in range(H):
        for x in range(W):
            d = math.hypot((x - W / 2) / (W / 2), (y - H * 0.55) / (H * 0.62))
            t = (d - 0.72) * k
            if t > 0 and bay(x, y) < t:
                px[x, y] = mix(px[x, y], d0, 0.5)

def cobweb(L, corner, p):
    c = hx(p['web'])
    if corner == 'l':
        ox, oy, sx = 0, 0, 1
    else:
        ox, oy, sx = W - 1, 0, -1
    for a in range(0, 91, 15):
        r = 70
        ex = ox + sx * math.cos(math.radians(a)) * r
        ey = oy + math.sin(math.radians(a)) * r
        L.line(ox, oy, ex, ey, c)
    for rr in (14, 26, 40, 56):
        prev = None
        for a in range(0, 91, 15):
            sag = 3 if 0 < a < 90 else 0
            ex = ox + sx * math.cos(math.radians(a)) * rr
            ey = oy + math.sin(math.radians(a)) * rr
            if prev:
                mx, my = (prev[0] + ex) / 2, (prev[1] + ey) / 2 + sag * 0.6
                L.line(prev[0], prev[1], mx, my, c)
                L.line(mx, my, ex, ey, c)
            prev = (ex, ey)


def build(mode):
    p = PAL[mode]
    img = Image.new('RGBA', (W, H), hx(p['dark']))
    B = Layer(W, H)
    walls(B, p)
    ribs(B, p)
    floor(B, p)
    shaft_floor = Layer(W, H)
    beams = []
    for side in (-1, 1):
        for i in range(len(COLS) - 1):
            beams.append((side, side_window(B, side, COLS[i] + 0.12, COLS[i + 1] - 0.12, p, shaft_floor)))
    # far wall: rose window and altar
    wc = [hx(c) for c in p['wall']]
    g = [hx(c) for c in p['glass']]
    rx, ry = P(0, 6.4, FAR)
    rr = 1.5 * F / FAR
    B.disc(rx, ry, rr + 2, wc[0])
    B.disc(rx, ry, rr, g[2])
    for a in range(0, 360, 30):
        B.line(rx, ry, rx + math.cos(math.radians(a)) * rr, ry + math.sin(math.radians(a)) * rr, g[0])
    B.disc(rx, ry, rr * 0.3, g[3])
    pointed(B, -0.7, 0.7, 0, 3.4, 5.0, FAR - 0.01, wc[0])
    ax0, ay0 = P(-1.4, 1.1, FAR - 0.6)
    ax1, ay1 = P(1.4, 0, FAR - 0.6)
    B.rect(ax0, ay0, ax1, ay1, wc[3])
    B.rect(ax0, ay0, ax1, ay0 + 2, wc[4])
    img.alpha_composite(B.img)
    # light pools on the floor
    lc = p['light']
    pxs = img.load()
    for y in range(H):
        for x in range(W):
            if shaft_floor.a(x, y) and bay(x, y) < 0.55:
                pxs[x, y] = mix(pxs[x, y], (*lc, 255), 0.4)
    # god rays (dithered beams) from the windows
    R = Layer(W, H)
    for side, beam in beams:
        R.poly(beam, (*lc, 255))
    for y in range(H):
        for x in range(W):
            if R.a(x, y) and bay(x, y) < 0.16:
                pxs[x, y] = mix(pxs[x, y], (*lc, 255), 0.35)
    # columns, arches, banners, candelabras: far to near
    S = Layer(W, H)
    flames = []
    rnd = random.Random(9)
    for z in reversed(COLS):
        if z < 6:
            arch_rib(S, z, p)
        for side in (-1, 1):
            column(S, side, z, p, rnd)
    for i, z in enumerate(COLS[1:4]):
        for side in (-1, 1):
            banner(S, side, z - 0.05, p, rnd, emblem=True)
    for z in (1.7, 2.7, 4.0, 5.6):
        for side in (-1, 1):
            candelabra(S, side, z, p, flames)
    img.alpha_composite(S.img)
    trail(img, p, mode)
    ghost(img, -3.35, 2.45, p, mode)
    for (x, y, h) in flames:
        glow(img, x, y - h / 2, h * 4, hx(p['flame'][2]), 0.5)
    FL = Layer(W, H)
    for (x, y, h) in flames:
        flame(FL, x, y, h, p)
    img.alpha_composite(FL.img)
    # floor fog, thicker far away
    fog(img, p['fog'], VY + 18, 14, 0.8, seed=2, wave=3)
    fog(img, p['fog'], VY + 44, 16, 0.3, seed=3, wave=5)
    fog(img, p['fog'], H - 10, 14, 0.35, seed=4, wave=6)
    # near foreground: coffin (left), candles on the floor (right)
    N = Layer(W, H)
    eyes = sarcophagus(N, 16, 314, 92, p, p['eye'])
    fl2 = []
    for (cx, cy, hh) in ((548, 350, 16), (560, 346, 10), (572, 352, 13), (536, 354, 8), (586, 349, 7)):
        N.rect(cx - 2, cy - hh, cx + 3, cy, hx(p['wax']))
        N.rect(cx - 2, cy - hh, cx - 1, cy, mix(hx(p['wax']), hx(p['dark']), 0.3))
        # drips
        N.put(cx + 2, cy - hh + 2, hx(p['wax'])); N.put(cx + 3, cy - hh + 3, hx(p['wax']))
        fl2.append((cx + 0.5, cy - hh - 1, 6))
    N.poly([(528, 356), (600, 356), (606, 360), (522, 360)], mix(hx(p['wax']), hx(p['dark']), 0.4))
    cobweb(N, 'l', p)
    cobweb(N, 'r', p)
    img.alpha_composite(N.img)
    if eyes and mode == 'night':
        for (ex, ey) in eyes:
            glow(img, ex, ey, 6, hx(p['eye']), 0.6)
    for (x, y, h) in fl2:
        glow(img, x, y - 2, 24, hx(p['flame'][2]), 0.45)
    FL = Layer(W, H)
    for (x, y, h) in fl2:
        flame(FL, x, y, h, p)
    img.alpha_composite(FL.img)
    vignette(img, p, 1.6 if mode == 'day' else 1.2)
    return img

