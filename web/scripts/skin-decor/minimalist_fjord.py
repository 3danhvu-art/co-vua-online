"""Skin Minimalist, cảnh "Vịnh băng góc cạnh" (fjord), vẽ thành SVG vector phẳng cho trang web.

Núi là lưới tam giác (Delaunay) có mô hình độ cao: sống núi nhô về phía người xem, mỗi mặt tam giác lấy
sáng theo pháp tuyến với một nguồn sáng rồi gắn vào thang 5 tông (tuyết ở mặt trên và mặt thoải, đá ở
vách dốc), giống cách bộ quân tô 2-3 tông theo đường chéo. Cảnh 1440 x 900, mặt nước ở y = 705.

Ra web/public/art/skins/minimalist/scene/:
  fjord-{day,night}.svg               cảnh tĩnh đầy đủ (nền trang, cũng là bản khi giảm chuyển động)
  fjord-{day,night}-{sky,far,near,head}.svg   các lớp để hoạt ảnh thị sai (parallax) theo con trỏ
  fjord-{day,night}-boat.svg, fjord-{day,night}-floe.svg, fjord-cloud.svg, fjord-gull.svg, fjord-aurora.svg

Cần numpy và scipy:  python3 web/scripts/skin-decor/minimalist_fjord.py
"""
import math, os, random
import numpy as np
from scipy.spatial import Delaunay

OUT = os.path.join(os.path.dirname(__file__), '../../public/art/skins/minimalist/scene/')
W, H, WL = 1440, 900, 705

PAL = {
    'day': dict(
        sky=['#f5f1e9', '#f1ebe1', '#ede5d8', '#e8dfd0', '#e3d8c7', '#ddd1be'],
        snow=['#8b9fb4', '#a7b8ca', '#c6d2df', '#e1e8f0', '#f8fafc'],
        rock=['#3a4f64', '#4a6178', '#5b748c', '#7089a1', '#88a3ba'],
        haze='#e3d8c7', water=['#cdbfa8', '#c3b49c'], shimmer='#ffffff', shimmer_a=0.35,
        refl=0.34, light=(0.62, 0.55, 0.56)),
    'night': dict(
        sky=['#0b1119', '#0e151f', '#111a26', '#141f2d', '#172434', '#1a293a'],
        snow=['#2a3a4e', '#3a4f68', '#4d6683', '#62809f', '#7d9cbb'],
        rock=['#0d131b', '#121b25', '#182330', '#1f2c3b', '#273748'],
        haze='#172434', water=['#0f1720', '#0c131b'], shimmer='#7aa6cc', shimmer_a=0.27,
        refl=0.5, light=(-0.35, 0.62, 0.70)),
}


def hx(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def lerp(a, b, t):
    a, b = hx(a), hx(b)
    return '#%02x%02x%02x' % tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def f(v):
    s = ('%.1f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def pts(p):
    return ' '.join(f'{f(x)},{f(y)}' for x, y in p)


def poly(p, fill, extra=''):
    return f'<polygon points="{pts(p)}" fill="{fill}"{extra}/>'


# ------------------------------------------------------------------ hình học
def resample(line, step):
    out = []
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for i in range(n):
            out.append((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n))
    out.append(line[-1])
    return out


def seg_dist(p, a, b):
    (ax, ay), (bx, by), (px, py) = a, b, p
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy or 1e-9
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def line_dist(p, line):
    return min(seg_dist(p, a, b) for a, b in zip(line, line[1:]))


def inside(p, pg):
    x, y = p
    c = False
    for (x0, y0), (x1, y1) in zip(pg, pg[1:] + pg[:1]):
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
            c = not c
    return c


class Mountain:
    """top: đường đỉnh từ chân trái tới chân phải. ridges: các sống núi từ đỉnh đi xuống."""

    def __init__(self, top, ridges, seed, spacing, snow, depth, shelf=None, capsnow=True):
        rnd = random.Random(seed)
        self.poly = top + [(top[-1][0], WL + 2), (top[0][0], WL + 2)]
        self.peak = min(y for _, y in top)
        p = list(resample(top, spacing * 0.8))
        rid = set()
        for r in ridges:
            for q in resample(r, spacing * 0.9)[1:]:
                p.append(q)
                rid.add(len(p) - 1)
        for x in np.arange(top[0][0], top[-1][0] + 1, spacing * 1.4):
            p.append((x, WL + 2))
        xs = [x for x, _ in self.poly]
        for _ in range(6000):
            q = (rnd.uniform(min(xs), max(xs)), rnd.uniform(self.peak, WL))
            if inside(q, self.poly) and min(math.hypot(q[0] - a, q[1] - b) for a, b in p) >= spacing:
                p.append(q)

        def z(q, is_ridge):
            v = depth * min(line_dist(q, top), 140) ** 0.9
            v += max(0, 70 - min((line_dist(q, r) for r in ridges), default=999)) * 1.1
            return v + (18 if is_ridge else 0) + rnd.uniform(-6, 6)

        self.pts = np.array(p)
        self.z = np.array([z(q, i in rid) for i, q in enumerate(p)])
        self.tris = [s for s in Delaunay(self.pts).simplices if inside(tuple(self.pts[s].mean(axis=0)), self.poly)]
        self.noise = [rnd.uniform(-0.05, 0.05) for _ in self.tris]
        self.snow, self.shelf, self.capsnow = snow, shelf, capsnow

    def facets(self, pal):
        L = np.array(pal['light'])
        L = L / np.linalg.norm(L)
        Ht = WL - self.peak
        out = []
        for k, s in enumerate(self.tris):
            P = [(self.pts[i][0], -self.pts[i][1], self.z[i]) for i in s]
            n = np.cross(np.subtract(P[1], P[0]), np.subtract(P[2], P[0]))
            n = n / (np.linalg.norm(n) or 1)
            if n[2] < 0:
                n = -n
            lam = float(np.dot(n, L)) + self.noise[k]
            cx, cy = self.pts[s].mean(axis=0)
            hf = (WL - cy) / Ht
            snowy = hf > (1 - self.snow) + 0.08 * math.sin(cx * 0.045) or (self.capsnow and n[1] > 0.45 and hf > 0.35)
            if self.shelf and self.shelf[0] < cx < self.shelf[1] and cy < self.shelf[2] + 40:
                snowy = True
            ramp = pal['snow'] if snowy else pal['rock']
            idx = 0 if lam < 0.05 else 1 if lam < 0.30 else 2 if lam < 0.52 else 3 if lam < 0.72 else 4
            out.append(([tuple(self.pts[i]) for i in s], ramp[idx]))
        return out


def facets_svg(facets, haze=None):
    """Gộp các mặt cùng màu vào một path; viền cùng màu 0.7 để không hở khe giữa hai tam giác."""
    by = {}
    for p, c in facets:
        if haze:
            c = lerp(c, haze[0], haze[1])
        by.setdefault(c, []).append('M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in p) + 'Z')
    return ''.join(f'<path fill="{c}" stroke="{c}" stroke-width="0.7" stroke-linejoin="round" d="{"".join(d)}"/>'
                   for c, d in by.items())


def world():
    far1 = Mountain([(-40, WL), (60, 520), (150, 470), (230, 540), (330, 455), (430, 530), (520, 480), (620, 545),
                     (720, 470), (820, 520), (930, 450), (1030, 540), (1130, 470), (1250, 520), (1350, 460), (1480, WL)],
                    [], seed=11, spacing=40, snow=0.55, depth=0.35)
    far2 = Mountain([(-40, WL), (80, 600), (200, 560), (300, 610), (420, 575), (560, 620), (700, 570), (840, 615),
                     (980, 565), (1110, 610), (1240, 570), (1380, 600), (1480, WL)],
                    [], seed=12, spacing=36, snow=0.35, depth=0.4)
    left = Mountain([(-60, WL), (-40, 260), (40, 190), (120, 120), (170, 175), (230, 205), (300, 300), (345, 360),
                     (370, 455), (420, 520), (470, WL)],
                    [[(120, 120), (150, 300), (210, 470), (250, WL)], [(120, 120), (60, 320), (40, WL)],
                     [(300, 300), (300, 480), (330, WL)]],
                    seed=3, spacing=30, snow=0.46, depth=0.6)
    right = Mountain([(980, WL), (1020, 600), (1060, 520), (1105, 472), (1250, 470), (1300, 330), (1340, 230), (1390, 170),
                      (1430, 210), (1500, 260), (1500, WL)],
                     [[(1390, 170), (1360, 380), (1330, 560), (1310, WL)], [(1340, 230), (1270, 470)],
                      [(1105, 472), (1090, 600), (1100, WL)]],
                     seed=5, spacing=30, snow=0.5, depth=0.6, shelf=(1105, 1250, 472))
    head = Mountain([(150, WL), (175, 660), (205, 626), (232, 614), (318, 612), (352, 628), (392, 662), (428, WL)],
                    [[(232, 614), (250, 670), (262, WL)], [(318, 612), (340, 680), (350, WL)]],
                    seed=8, spacing=24, snow=0.14, depth=0.35, capsnow=False)
    return dict(far1=far1, far2=far2, left=left, right=right, head=head)


# ------------------------------------------------------------------ vật thể (mặt sáng bên phải, mặt tối bên trái)
def pine(x, y, h, night):
    lit, sh = ('#3e6a5c', '#284a40') if not night else ('#1d3330', '#132422')
    w = h * 0.46
    s = [f'<rect x="{f(x - 1.5)}" y="{f(y - h * 0.18)}" width="3" height="{f(h * 0.18)}" fill="#3b2f2a"/>']
    for i in range(3):
        top = y - h + i * h * 0.26
        bot = y - h * 0.18 - (2 - i) * h * 0.22
        ww = w * (0.55 + i * 0.22)
        s.append(poly([(x, top), (x - ww, bot), (x, bot)], sh))
        s.append(poly([(x, top), (x, bot), (x + ww, bot)], lit))
    return ''.join(s)


def cabin(x, y, night):
    wall_l, wall_s = ('#c2453c', '#93302b') if not night else ('#6e2a28', '#4a1d1c')
    roof_l, roof_s = ('#3a4450', '#232a33') if not night else ('#1d242c', '#12171d')
    trim = '#f4efe6' if not night else '#9aa6b2'
    win = '#2d3640' if not night else '#f6d98b'
    s = [
        f'<rect x="{x - 10}" y="{y - 50}" width="6" height="14" fill="{roof_s}"/>',
        poly([(x - 30, y), (x - 30, y - 22), (x, y - 22), (x, y)], wall_s),
        poly([(x, y), (x, y - 22), (x + 14, y - 40), (x + 28, y - 22), (x + 28, y)], wall_l),
        poly([(x - 34, y - 21), (x - 16, y - 42), (x + 14, y - 42), (x - 2, y - 21)], roof_l),
        poly([(x - 2, y - 21), (x + 14, y - 42), (x + 16, y - 40), (x + 1, y - 21)], roof_s),
        f'<polyline points="{pts([(x, y - 22), (x + 14, y - 40), (x + 28, y - 22)])}" fill="none" stroke="{trim}" stroke-width="1.6"/>',
        poly([(x - 31, y - 24), (x - 16, y - 42), (x + 12, y - 42), (x - 2, y - 25)], '#f8fafc' if not night else '#4f6a88'),
    ]
    for wx in (x + 5, x + 18):
        s.append(f'<rect x="{wx - 1}" y="{y - 17}" width="8" height="8" fill="{trim}"/>')
        s.append(f'<rect x="{wx}" y="{y - 16}" width="6" height="6" fill="{win}"/>')
    s.append(f'<rect x="{x - 22}" y="{y - 15}" width="8" height="15" fill="{trim}"/>')
    s.append(f'<rect x="{x - 21}" y="{y - 14}" width="6" height="14" fill="#4a3a32"/>')
    if night:
        s.append(poly([(x + 4, y), (x + 26, y), (x + 40, y + 14), (x - 2, y + 14)], '#f6d98b', ' opacity="0.16"'))
    return ''.join(s)


def lighthouse(x, y, night):
    white_l, white_s = ('#fbfaf6', '#d5dbe3') if not night else ('#9aa6b2', '#6b7785')
    red_l, red_s = ('#e53935', '#b02a27') if not night else ('#9c2a28', '#6c1d1c')
    dark = '#1f2630' if not night else '#0c1116'
    hb, ht, h, n = 17, 12, 104, 6
    s = []
    for i in range(n):
        y0, y1 = y - h * i / n, y - h * (i + 1) / n
        w0, w1 = hb + (ht - hb) * i / n, hb + (ht - hb) * (i + 1) / n
        lit, sh = (red_l, red_s) if i % 2 else (white_l, white_s)
        s.append(poly([(x - w0, y0), (x - w1, y1), (x, y1), (x, y0)], sh))
        s.append(poly([(x, y0), (x, y1), (x + w1, y1), (x + w0, y0)], lit))
    top = y - h
    s.append(f'<rect x="{x - 17}" y="{top - 4}" width="34" height="4" fill="{dark}"/>')
    rail = f'M{x - 17} {top - 9}H{x + 17}' + ''.join(f'M{x + k} {top - 9}V{top - 4}' for k in range(-16, 17, 4))
    s.append(f'<path d="{rail}" stroke="{dark}" stroke-width="1.2" fill="none"/>')
    s.append(f'<rect x="{x - 9}" y="{top - 22}" width="18" height="18" fill="{"#ffe7a3" if not night else "#ff7d7d"}"/>')
    s.append(f'<path d="M{x - 3} {top - 22}V{top - 4}M{x + 3} {top - 22}V{top - 4}" stroke="{dark}" stroke-width="1"/>')
    s.append(poly([(x - 12, top - 22), (x, top - 34), (x + 12, top - 22)], red_s))
    s.append(poly([(x, top - 34), (x + 12, top - 22), (x, top - 22)], red_l))
    s.append(f'<path d="M{x} {top - 34}V{top - 42}" stroke="{dark}" stroke-width="1.4"/>')
    h0 = x + 30
    s.append(poly([(h0, y), (h0, y - 16), (h0 + 30, y - 16), (h0 + 30, y)], white_l))
    s.append(poly([(h0 - 3, y - 15), (h0 + 15, y - 30), (h0 + 33, y - 15)], red_l))
    s.append(poly([(h0 - 3, y - 15), (h0 + 15, y - 30), (h0 + 15, y - 15)], red_s))
    s.append(f'<rect x="{h0 + 19}" y="{y - 11}" width="6" height="6" fill="{"#2d3640" if not night else "#f6d98b"}"/>')
    return ''.join(s)


def boat(night):
    """Thuyền buồm đỏ, khung 60 x 70, mặt nước ở y = 64 (gốc toạ độ = tâm thân thuyền tại (30, 64))."""
    hull_l, hull_s = ('#2f3a46', '#1f2630') if not night else ('#1b232c', '#11171d')
    sail_l, sail_s = ('#e53935', '#b02a27') if not night else ('#8e2a28', '#5c1b1a')
    X = lambda v: 30 + v
    Y = lambda v: 64 + v
    s = [poly([(X(-26), Y(-6)), (X(26), Y(-6)), (X(18), Y(4)), (X(-20), Y(4))], hull_s),
         poly([(X(0), Y(-6)), (X(26), Y(-6)), (X(18), Y(4)), (X(0), Y(4))], hull_l),
         f'<path d="M{X(0)} {Y(-6)}V{Y(-58)}" stroke="{hull_s}" stroke-width="1.6"/>',
         poly([(X(1), Y(-56)), (X(1), Y(-9)), (X(24), Y(-9))], sail_l),
         poly([(X(-1), Y(-48)), (X(-1), Y(-9)), (X(-18), Y(-9))], sail_s)]
    if night:
        s.append(f'<circle cx="{X(-19)}" cy="{Y(-10)}" r="3" fill="#f6d98b"/>')
    return svg(60, 70, ''.join(s))


def floe(night):
    """Tảng băng trôi, khung 100 x 50, mép nước ở y = 46."""
    c = PAL['night' if night else 'day']['snow']
    w, X, Y = 52, (lambda v: 50 + v), (lambda v: 46 + v)
    s = [poly([(X(-w), Y(0)), (X(-w * .55), Y(-w * .38)), (X(-w * .05), Y(-w * .46)), (X(0), Y(0))], c[3]),
         poly([(X(-w * .05), Y(-w * .46)), (X(w * .5), Y(-w * .3)), (X(w * .9), Y(0)), (X(0), Y(0))], c[1]),
         poly([(X(-w * .55), Y(-w * .38)), (X(-w * .3), Y(-w * .5)), (X(-w * .05), Y(-w * .46))], c[4]),
         f'<rect x="{f(X(-w))}" y="{Y(0)}" width="{f(w * 1.9)}" height="2" fill="{c[0]}"/>']
    return svg(100, 50, ''.join(s))


def cloud():
    """Mây cắt mặt, khung 200 x 40, tâm đáy ở (100, 32)."""
    w, X, Y = 96, (lambda v: 100 + v), (lambda v: 32 + v)
    top = [(-w, 0), (-w * .7, -10), (-w * .45, -16), (-w * .1, -26), (w * .25, -18), (w * .55, -22), (w * .85, -9), (w, 0)]
    s = [poly([(X(a), Y(b)) for a, b in top], '#ffffff', ' opacity="0.85"'),
         poly([(X(-w), Y(0)), (X(w), Y(0)), (X(w * .8), Y(6)), (X(-w * .85), Y(6))], '#e6ddd0', ' opacity="0.86"'),
         poly([(X(-w * .45), Y(-16)), (X(-w * .1), Y(-26)), (X(-w * .05), Y(0)), (X(-w * .5), Y(0))], '#f1ece4', ' opacity="0.86"')]
    return svg(200, 40, ''.join(s))


def gull():
    """Hải âu: hai cánh, khung 24 x 12; CSS vỗ cánh bằng scaleY."""
    return svg(24, 12, '<path d="M2 4 Q7 3 12 9 Q17 3 22 4" fill="none" stroke="#2f3a46" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')


def aurora_svg():
    """Cực quang: bốn dải mờ có tia rèm dọc, khung 1440 x 420 (đặt ở y = 40). Màu cố định của cảnh."""
    s = ['<defs><filter id="b" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="10"/></filter></defs><g filter="url(#b)">']
    for k, (col, a, yb, amp) in enumerate((('#5fb3a8', .47, 110, 55), ('#7aa6cc', .43, 175, 45), ('#8f86d9', .27, 75, 35), ('#5fb3a8', .24, 230, 30))):
        top, bot = [], []
        for xi in range(-40, 1481, 20):
            ph = xi / 1440 * math.pi * 2.2 + k * 1.3
            y = yb + math.sin(ph) * amp + math.sin(ph * 2.3) * 12
            top.append((xi, y))
            bot.append((xi, y + 60 + 26 * math.sin(ph * .7)))
        s.append(poly(top + bot[::-1], col, f' opacity="{a}"'))
        rays = ''.join(f'M{xi} {f(yb + math.sin(xi / 1440 * math.pi * 2.2 + k * 1.3) * amp - 40)}v90' for xi in range(0, 1440, 26))
        s.append(f'<path d="{rays}" stroke="{col}" stroke-width="3" opacity="{round(a / 3, 3)}"/>')
    s.append('</g>')
    return svg(1440, 420, ''.join(s))


def svg(w, h, body, extra=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {w} {h}" width="{w}" height="{h}"{extra}>{body}</svg>\n'


# ------------------------------------------------------------------ lớp cảnh
def sky(mode):
    pal = PAL[mode]
    n = len(pal['sky'])
    s = [f'<rect x="0" y="{f(WL * i / n)}" width="{W}" height="{f(WL / n + 1)}" fill="{c}"/>' for i, c in enumerate(pal['sky'])]
    s.append(f'<rect x="0" y="{WL}" width="{W}" height="{H - WL}" fill="{pal["water"][0]}"/>')
    if mode == 'night':
        rnd = random.Random(7)
        st = []
        for _ in range(140):
            x, y = rnd.uniform(0, W), rnd.uniform(0, 560)
            r = 1.1 if rnd.random() < .85 else 1.9
            st.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" opacity="{round(rnd.uniform(.35, .9), 2)}"/>')
        s.append(f'<g fill="#ebe6dc">{"".join(st)}</g>')
        for i in range(10):
            s.append(f'<rect x="0" y="{WL + 6 + i * 16}" width="{W}" height="2" fill="#5fb3a8" opacity="{round((18 - i) / 255, 3)}"/>')
    else:
        cx, cy, r = 1185, 150, 50
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r + 52}" fill="#e53935" opacity="0.1"/>')
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r + 28}" fill="#e53935" opacity="0.18"/>')
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#e53935"/>')
    return ''.join(s)


def ripple_mask(mid):
    """Mặt nạ làm vỡ bóng phản chiếu thành từng vệt ngang như gợn sóng."""
    g = []
    for i in range(48):
        y = WL + i * 4.2
        for x in range(-1, 9):
            xs = x * 220 + (i * 71) % 140 + (i * 37) % 60
            g.append(f'M{f(xs)} {f(y)}h{50 + (i * 37) % 90}v1.8h-{50 + (i * 37) % 90}Z')
    return (f'<mask id="{mid}" maskUnits="userSpaceOnUse" x="-100" y="{WL}" width="{W + 200}" height="{H - WL}">'
            f'<rect x="-100" y="{WL}" width="{W + 200}" height="{H - WL}" fill="#fff"/><path fill="#000" d="{"".join(g)}"/></mask>')


def land_layer(mode, body, key):
    """Một lớp đất liền kèm bóng phản chiếu (lật qua mặt nước, nhoè, vỡ theo gợn sóng)."""
    pal = PAL[mode]
    return (f'<defs><filter id="bl{key}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.2"/></filter>'
            f'{ripple_mask("rp" + key)}<clipPath id="cw{key}"><rect x="-100" y="{WL}" width="{W + 200}" height="{H - WL}"/></clipPath></defs>'
            f'<g clip-path="url(#cw{key})"><g mask="url(#rp{key})"><g opacity="{pal["refl"]}" filter="url(#bl{key})">'
            f'<use xlink:href="#land{key}" href="#land{key}" transform="translate(0 {2 * WL}) scale(1 -1)"/></g></g></g>'
            f'<g id="land{key}">{body}</g>')


def layers(mode, w):
    pal = PAL[mode]
    night = mode == 'night'
    far = facets_svg(w['far1'].facets(pal), (pal['haze'], 0.62 if not night else 0.55)) + \
        facets_svg(w['far2'].facets(pal), (pal['haze'], 0.36 if not night else 0.3))
    near = facets_svg(w['left'].facets(pal)) + facets_svg(w['right'].facets(pal))
    for x, y, h in ((1120, 474, 26), (1236, 474, 30), (1246, 476, 20), (1012, 708, 26), (1034, 708, 34), (1056, 708, 22),
                    (10, 708, 28), (34, 708, 36), (58, 708, 24), (440, 708, 26), (462, 708, 32)):
        near += pine(x, y, h, night)
    near += cabin(1170, 472, night)
    head = facets_svg(w['head'].facets(pal)) + lighthouse(262, 614, night)
    return dict(sky=sky(mode), far=land_layer(mode, far, 'f'), near=land_layer(mode, near, 'n'), head=land_layer(mode, head, 'h'))


def statics(mode):
    """Những thứ chỉ có ở cảnh tĩnh: vệt sáng trên nước, cột nắng đỏ, mây, thuyền, băng trôi, hải âu."""
    pal = PAL[mode]
    night = mode == 'night'
    s = []
    for i in range(18):
        y = WL + 8 + i * 11
        for x in range(-1, 7):
            xs = x * 260 + (i * 53) % 160 + 30
            s.append(f'<rect x="{xs}" y="{y}" width="{30 + (i * 29) % 60}" height="1.4" fill="{pal["shimmer"]}" opacity="{pal["shimmer_a"]}"/>')
    if not night:
        for i in range(9):
            w_ = 70 - i * 6
            s.append(f'<rect x="{f(1185 - w_ / 2)}" y="{WL + 10 + i * 18}" width="{w_}" height="3" fill="#e53935" opacity="{round((130 - i * 12) / 255 * .8, 3)}"/>')
    return ''.join(s)


def shimmer(mode):
    """Vệt sáng trên mặt nước, ô lặp ngang 520 x 200 (đặt ở y = 705); CSS trượt chậm theo chiều ngang."""
    pal = PAL[mode]
    d = []
    for i in range(18):
        y = 8 + i * 11
        for x in range(0, 2):
            xs = x * 260 + (i * 53) % 160
            d.append(f'M{xs} {y}h{30 + (i * 29) % 60}v1.4h-{30 + (i * 29) % 60}Z')
    return svg(520, 200, f'<path d="{"".join(d)}" fill="{pal["shimmer"]}" opacity="{pal["shimmer_a"]}"/>')


def glitter():
    """Cột nắng đỏ lấp lánh dưới mặt trời, khung 70 x 170 (tâm x = 35)."""
    b = ''.join(f'<rect x="{f(35 - (70 - i * 6) / 2)}" y="{i * 18}" width="{70 - i * 6}" height="3" opacity="{round((130 - i * 12) / 255 * .8, 3)}"/>'
                for i in range(9))
    return svg(70, 170, f'<g fill="#e53935">{b}</g>')


def main():
    os.makedirs(OUT, exist_ok=True)
    w = world()
    open(OUT + 'fjord-cloud.svg', 'w').write(cloud())
    open(OUT + 'fjord-gull.svg', 'w').write(gull())
    open(OUT + 'fjord-glitter.svg', 'w').write(glitter())
    aur = aurora_svg()
    open(OUT + 'fjord-aurora.svg', 'w').write(aur)
    for mode in ('day', 'night'):
        night = mode == 'night'
        L = layers(mode, w)
        for k, body in L.items():
            open(OUT + f'fjord-{mode}-{k}.svg', 'w').write(svg(W, H, body, ' preserveAspectRatio="xMidYMax slice"'))
        b, fl = boat(night), floe(night)
        open(OUT + f'fjord-{mode}-boat.svg', 'w').write(b)
        open(OUT + f'fjord-{mode}-floe.svg', 'w').write(fl)
        open(OUT + f'fjord-{mode}-shimmer.svg', 'w').write(shimmer(mode))
        # cảnh tĩnh: ghép nội dung các lớp vào một tệp (ảnh nền trang không tải được tệp ngoài)
        inner = lambda s_: s_.split('>', 1)[1].rsplit('</svg>', 1)[0]
        parts = [L['sky']]
        if night:
            parts.append(f'<g transform="translate(0 40)">{inner(aur)}</g>')
        else:
            for x, y, cw in ((160, 95, 90), (360, 165, 60), (930, 110, 70), (1300, 300, 55)):
                s = cw / 96
                parts.append(f'<g transform="translate({x - 100 * s:.1f} {y - 32 * s:.1f}) scale({s:.3f})">{inner(cloud())}</g>')
        parts += [L['far'], L['near'], L['head'], statics(mode)]
        parts.append(f'<g transform="translate(90 728)">{inner(b)}</g>')
        for x, y, fw in ((340, 840, 30), (1075, 820, 26), (1335, 865, 38), (1180, 760, 16)):
            s = fw / 52
            parts.append(f'<g transform="translate({x - 50 * s:.1f} {y - 46 * s:.1f}) scale({s:.3f})">{inner(fl)}</g>')
        if not night:
            for x, y in ((250, 250), (280, 232), (302, 262), (1100, 330), (1125, 316)):
                parts.append(f'<g transform="translate({x - 12} {y - 6})">{inner(gull())}</g>')
        open(OUT + f'fjord-{mode}.svg', 'w').write(svg(W, H, ''.join(parts), ' preserveAspectRatio="xMidYMax slice"'))
    print('ok')


if __name__ == '__main__':
    main()
