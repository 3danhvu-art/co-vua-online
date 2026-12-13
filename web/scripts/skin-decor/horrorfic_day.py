"""Ngày (phe trắng): Thánh đường sụp đổ. The nave of scene_b after the roof fell in: open ashen sky, broken walls,
snapped columns, rubble, a fallen column drum, smouldering embers and smoke. Detail is kept to the sides and the
bottom; the middle is left quiet because the board covers it."""
import math
import random
from PIL import Image
from scene_px import Layer, gradient, fog, glow, hx, mix, bay
import horrorfic_nave as B
import horrorfic_bones as bones
from horrorfic_nave import P, W, H, VX, VY, F, COLS, FAR, XC, XW, CEIL

PAL = dict(B.PAL['day'])
PAL.update(
    sky=['#6f675b', '#81786a', '#958b7b', '#aaa08c', '#bfb49d', '#d2c7ae', '#e0d6bd'],
    smoke=['#5d5448', '#7d7365', '#a59a87', '#cfc4ac', '#e6dcc4'],
    ember=['#8e2a24', '#d0502c', '#f38b61', '#fff2d0'],
)


def wall_top(side, z):
    """Height of the broken wall top at depth z (world units)."""
    if side < 0:
        segs = [(0.0, 11), (1.75, 8.6), (2.7, 5.4), (3.9, 9.0), (5.2, 4.2), (6.4, 6.8), (FAR + 1, 6.8)]
    else:
        segs = [(0.0, 11), (1.6, 6.2), (2.55, 9.2), (3.7, 4.8), (5.0, 7.6), (6.3, 3.8), (FAR + 1, 3.8)]
    h = segs[0][1]
    for z0, hh in segs:
        if z >= z0:
            h = hh
    # jagged: block steps
    j = math.sin(z * 37 + side) * 0.35 + (0.4 if int(z * 9 + side * 3) % 3 == 0 else 0)
    return h + j


def mask_poly(side):
    X = side * XW
    zs = [0.3 + i * 0.04 for i in range(int((FAR - 0.3) / 0.04) + 1)]
    top = [P(X, wall_top(side, z), z) for z in zs]
    return top + [P(X, 0, FAR), P(X, 0, 0.3)]


def far_mask():
    pts = []
    for i in range(0, 41):
        X = -XW + i * (2 * XW / 40)
        Y = 3.2 + 2.2 * abs(math.sin(X * 0.9 + 1)) + (0.5 if i % 3 == 0 else 0)
        pts.append(P(X, Y, FAR))
    return pts + [P(XW, 0, FAR), P(-XW, 0, FAR)]


def cap_edges(L, c, c2):
    """Light the broken top edges so the wall thickness shows."""
    add, add2 = [], []
    for y in range(L.h):
        for x in range(L.w):
            if L.a(x, y) and not L.a(x, y - 1):
                add.append((x, y))
                if L.a(x, y + 1):
                    add2.append((x, y + 1))
    for x, y in add2:
        L.px[x, y] = c2
    for x, y in add:
        L.px[x, y] = c


def broken_column(L, side, z, p, rnd, top_y=None):
    """Column; top_y=None keeps it whole up to the capital, otherwise it snaps at that height."""
    wc = [hx(c) for c in p['wall']]
    if top_y is None:
        return B.column(L, side, z, p, rnd)
    X = side * XC
    s = F / z
    T = Layer(W, H)
    B.column(T, side, z, p, rnd)
    # cut the top off with a jagged break
    xa = P(X - 0.42, 0, z)[0] - 0.15 * s
    xb = P(X + 0.42, 0, z)[0] + 0.15 * s
    br = P(X, top_y, z)[1]
    for x in range(int(xa) - 1, int(xb) + 2):
        f = (x - xa) / max(1, xb - xa)
        cut = br + (math.sin(f * 9 + z) * 0.12 + (0.18 if f > 0.6 else -0.05)) * s
        for y in range(0, int(cut)):
            T.put(x, y, (0, 0, 0, 0))
        if T.a(x, int(cut)):
            T.put(x, int(cut), wc[4])
            T.put(x, int(cut) + 1, wc[4] if bay(x, int(cut)) < 0.5 else wc[3])
    L.img.alpha_composite(T.img)
    return xa, xb, P(X, 0, z)[1]


def block(L, x, y, w, h, wc, out):
    """One stone block: lit top, dark right side, outline."""
    L.rect(x - 1, y - 1, x + w + 1, y + h + 1, out)
    L.rect(x, y, x + w, y + h, wc[3])
    L.rect(x, y, x + w, y + max(1, h // 3), wc[4])
    L.rect(x + w - max(1, w // 4), y + max(1, h // 3), x + w, y + h, wc[2])


def rubble(L, cx, cy, size, p, rnd, n=None):
    """Pile of fallen masonry, centred at (cx, cy) on the floor, `size` px wide."""
    wc = [hx(c) for c in p['wall']]
    out = hx(p['dark'])
    n = n or int(size * 0.9)
    size = float(size)
    pieces = []
    for _ in range(n):
        u = rnd.uniform(-1, 1)
        hgt = (1 - abs(u)) * size * 0.45
        v = rnd.random() ** 0.7 * hgt
        bw = rnd.randint(int(max(2, size // 14)), int(max(3, size // 6)))
        bh = max(2, int(bw * rnd.uniform(0.45, 0.8)))
        pieces.append((cy - v, cx + u * size / 2, bw, bh))
    pieces.sort()
    for (y, x, bw, bh) in pieces:
        block(L, x - bw / 2, y - bh, bw, bh, wc, out)
    # dust and grit at the foot
    for k in range(int(size * 1.5)):
        gx = cx + rnd.uniform(-0.6, 0.6) * size
        gy = cy + rnd.uniform(-2, 3)
        L.put(gx, gy, wc[rnd.choice((1, 2, 4))])


def drum(L, x0, y0, length, r, ang, p, rnd):
    """A fallen fluted column drum lying on the floor; the clean end faces the viewer."""
    wc = [hx(c) for c in p['wall']]
    out = hx(p['dark'])
    ca, sa = math.cos(ang), math.sin(ang)
    T = Layer(W, H)
    pad = length + r * 2
    for y in range(int(y0 - pad), int(y0 + pad)):
        for x in range(int(x0 - pad), int(x0 + pad)):
            dx, dy = x - x0, y - y0
            u = dx * ca + dy * sa
            v = -dx * sa + dy * ca
            jag = (math.sin(v * 1.7) * 2 + (2 if int(v) % 4 == 0 else 0))
            if jag < u <= length and abs(v) <= r:
                t = (v + r) / (2 * r)            # 0 = top edge, 1 = bottom
                if t < 0.18:
                    c = wc[4]
                elif t < 0.55:
                    c = wc[3]
                elif t < 0.82:
                    c = wc[2]
                else:
                    c = wc[1]
                if int((v + r) * 1.1) % 4 == 0:  # flutes
                    c = wc[max(1, [wc.index(c)][0] - 1)] if c in wc else c
                T.put(x, y, c)
            el = ((u - length) / (r * 0.42)) ** 2 + (v / r) ** 2
            if u > length - 0.5 and el <= 1:
                ring = el > 0.72
                T.put(x, y, wc[2] if ring else (wc[4] if bay(x, y) < 0.7 else wc[5]))
                if not ring and (int(math.degrees(math.atan2(v, (u - length) * 2.4))) % 30) < 6 and el > 0.3:
                    T.put(x, y, wc[3])
    # outline
    add = []
    for y in range(T.h):
        for x in range(T.w):
            if not T.a(x, y) and any(T.a(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                add.append((x, y))
    for x, y in add:
        T.put(x, y, out)
    L.img.alpha_composite(T.img)


def plume(img, x, y, height, drift, p, seed):
    """Smoke rising from embers, widening and thinning as it climbs, drifting sideways."""
    sm = [hx(c) for c in p['smoke']]
    px = img.load()
    rnd = random.Random(seed)
    ph = rnd.random() * 6
    for j in range(int(height)):
        t = j / height
        cy = y - j
        cx = x + drift * t ** 1.4 + math.sin(t * 9 + ph) * (2 + 6 * t)
        r = 3 + 22 * t
        for xx in range(int(cx - r - 1), int(cx + r + 2)):
            if not (0 <= xx < W and 0 <= cy < H):
                continue
            d = abs(xx - cx) / r
            if d > 1:
                continue
            dens = (1 - d * d) * (1.0 - 0.8 * t)
            if bay(xx, int(cy)) < dens:
                tone = sm[1] if t < 0.25 else (sm[2] if t < 0.55 else sm[3])
                if d > 0.7:
                    tone = sm[min(4, sm.index(tone) + 1)]
                px[xx, int(cy)] = mix(px[xx, int(cy)], tone, 0.7 if t < 0.4 else 0.55)


def embers(img, pts, p):
    e = [hx(c) for c in p['ember']]
    for (x, y) in pts:
        glow(img, x, y, 10, e[2], 0.55)
    L = Layer(W, H)
    for (x, y) in pts:
        L.put(x, y, e[3]); L.put(x + 1, y, e[2]); L.put(x - 1, y + 1, e[1]); L.put(x + 2, y + 1, e[1])
        L.put(x, y - 1, e[2])
    img.alpha_composite(L.img)


def sunbeams(img, p):
    """Dusty light falling through the open roof from the upper left."""
    px = img.load()
    lc = p['light']
    R = Layer(W, H)
    for (x0, w0, x1, w1) in ((60, 30, 170, 60), (150, 18, 250, 40), (440, 26, 520, 56), (560, 20, 640, 50)):
        R.poly([(x0, 0), (x0 + w0, 0), (x1 + w1, H), (x1, H)], (255, 0, 0, 255))
    for y in range(H):
        for x in range(W):
            if R.a(x, y) and bay(x, y) < 0.2 + 0.12 * (1 - y / H):
                px[x, y] = mix(px[x, y], (*lc, 255), 0.5)


def fallen_banner(L, pts, p):
    cl = [hx(c) for c in p['cloth']]
    L.poly(pts, cl[1])
    xs = [q[0] for q in pts]; ys = [q[1] for q in pts]
    for y in range(int(min(ys)), int(max(ys)) + 1):
        for x in range(int(min(xs)), int(max(xs)) + 1):
            if L.get(x, y) == cl[1]:
                if bay(x, y) < 0.3:
                    L.put(x, y, cl[0])
                elif (x + y * 2) % 11 == 0:
                    L.put(x, y, cl[2])


def build():
    p = PAL
    img = Image.new('RGBA', (W, H))
    gradient(img, [hx(c) for c in p['sky']], 0, VY + 10)
    sk = img.load()
    for y in range(VY + 10, H):
        for x in range(W):
            sk[x, y] = hx(p['sky'][-1])
    # ash clouds drifting over the open roof
    sm = [hx(c) for c in p['smoke']]
    rnd = random.Random(3)
    for (yc, hh, s, col) in ((22, 6, 0.6, sm[1]), (48, 4, 0.5, sm[2]), (74, 5, 0.45, sm[2]), (100, 3, 0.4, sm[3])):
        ph = rnd.random() * 6
        for x in range(W):
            yy = yc + math.sin(x / 47 + ph) * 5 + math.sin(x / 13 + ph) * 1.5
            for y in range(int(yy - hh - 2), int(yy + hh + 3)):
                d = abs(y - yy) / (hh + 0.5)
                if 0 <= y < H and d < 1 and bay(x, y) < s * (1 - d) * (0.6 + 0.4 * math.sin(x / 31 + ph)):
                    sk[x, y] = mix(sk[x, y], col, 0.6)

    # structure: walls with windows, then cut to the broken outline
    Wl = Layer(W, H)
    B.walls(Wl, p)
    shaft = Layer(W, H)
    for side in (-1, 1):
        for i in range(len(COLS) - 1):
            B.side_window(Wl, side, COLS[i] + 0.12, COLS[i + 1] - 0.12, p, shaft)
    M = Layer(W, H)
    for side in (-1, 1):
        M.poly(mask_poly(side), (255, 0, 0, 255))
    M.poly(far_mask(), (255, 0, 0, 255))
    wpx, mpx = Wl.img.load(), M.img.load()
    for y in range(H):
        for x in range(W):
            if not mpx[x, y][3] and y < VY + 30:
                wpx[x, y] = (0, 0, 0, 0)
    # the glass is gone: windows are open to the sky; the stone jambs catch the light
    g = [hx(c) for c in p['glass']]
    gone = set()
    for y in range(H):
        for x in range(W):
            if wpx[x, y] in g:
                wpx[x, y] = (0, 0, 0, 0)
                gone.add((x, y))
    wcl = [hx(c) for c in p['wall']]
    for (x, y) in gone:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in gone and 0 <= q[0] < W and 0 <= q[1] < H and wpx[q][3]:
                wpx[q] = wcl[4] if dx > 0 or dy > 0 else wcl[1]
    wc = [hx(c) for c in p['wall']]
    cap_edges(Wl, wc[4], wc[3])
    img.alpha_composite(Wl.img)
    # floor in front of everything at ground level
    Fl = Layer(W, H)
    B.floor(Fl, p)
    img.alpha_composite(Fl.img)
    # light patches and smoke haze low over the floor
    lc = p['light']
    ipx = img.load()
    spx = shaft.img.load()
    for y in range(H):
        for x in range(W):
            if spx[x, y][3] and bay(x, y) < 0.4:
                ipx[x, y] = mix(ipx[x, y], (*lc, 255), 0.35)

    # columns: some whole, some snapped
    S = Layer(W, H)
    crnd = random.Random(9)
    breaks = {(-1, 1.25): None, (-1, 2.1): 4.6, (-1, 3.2): None, (-1, 4.7): 2.6, (-1, 6.6): 5.4,
              (1, 1.25): 5.8, (1, 2.1): None, (1, 3.2): 2.2, (1, 4.7): None, (1, 6.6): 3.0}
    for z in reversed(COLS):
        for side in (-1, 1):
            broken_column(S, side, z, p, crnd, breaks[(side, z)])
    for (side, z) in ((-1, 3.2), (1, 2.1), (1, 4.7)):
        B.banner(S, side, z - 0.05, p, crnd, emblem=True)
    flames = []
    for (side, z) in ((-1, 2.7), (1, 2.7), (1, 5.6)):
        B.candelabra(S, side, z, p, flames)
    img.alpha_composite(S.img)
    for (x, y, h) in flames:
        glow(img, x, y - h / 2, h * 4, hx(p['flame'][2]), 0.5)
    FL = Layer(W, H)
    for (x, y, h) in flames:
        B.flame(FL, x, y, h, p)
    img.alpha_composite(FL.img)

    # rubble at the snapped columns and along the walls
    R = Layer(W, H)
    rr = random.Random(17)
    for (side, z), b in breaks.items():
        if b is not None:
            x, y = P(side * (XC - 0.3), 0, z + 0.25)
            rubble(R, x, y, max(14, F / z * 1.6), p, rr)
    for (X, z, sz) in ((-4.8, 1.4, 70), (4.9, 3.0, 40), (-4.9, 5.4, 24), (4.6, 1.0, 90)):
        x, y = P(X, 0, z)
        rubble(R, x, y, sz, p, rr)
    img.alpha_composite(R.img)
    B.trail(img, p, 'day')
    B.ghost(img, -3.55, 2.0, p, 'day')

    # haze: smoke lying in the nave, thicker far away
    fog(img, p['fog'], VY + 6, 16, 0.85, seed=2, wave=4)
    fog(img, p['fog'], VY + 40, 14, 0.35, seed=3, wave=6)
    fog(img, (200, 190, 172), 128, 22, 0.35, seed=5, wave=8)
    sunbeams(img, p)
    # drifting smoke haze, heavier on the sides than in the middle
    hp_ = img.load()
    sm3 = hx(p['smoke'][3])
    for y in range(40, H):
        for x in range(W):
            side = min(1, abs(x - VX) / 260) ** 1.5
            n = (math.sin(x / 23 + y / 41) + math.sin(x / 9 - y / 17) * 0.5 + math.sin((x + y) / 53) * 0.8) / 2.3
            dens = max(0, n - 0.2) * 0.6 * side
            if bay(x, y) < dens:
                hp_[x, y] = mix(hp_[x, y], sm3, 0.5)

    # a long-dead skeleton slumped beside the shadow figure
    bones.skeleton(img, 104, 284, 1.4)

    # foreground: coffin left, fallen drum and a heap of stone right, a fallen banner, embers and smoke
    N = Layer(W, H)
    B.sarcophagus(N, 16, 314, 92, p, p['eye'])
    rubble(N, 150, 362, 70, p, random.Random(23))
    drum(N, 468, 330, 120, 15, -0.2, p, random.Random(5))
    rubble(N, 600, 362, 110, p, random.Random(29))
    rubble(N, 430, 364, 50, p, random.Random(31))
    img.alpha_composite(N.img)
    ember_pts = [(150, 336), (168, 342), (600, 318), (616, 330), (586, 336), (434, 350), (84, 262), (566, 262),
                 (40, 300), (520, 300)]
    for i, (x, y) in enumerate(ember_pts):
        plume(img, x, y, rnd.randint(110, 220), rnd.choice((-40, 30, 60)), p, i)
    embers(img, ember_pts, p)
    B.vignette(img, p, 1.5)
    return img

