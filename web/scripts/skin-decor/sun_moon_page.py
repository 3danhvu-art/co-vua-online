"""Nền trang cho skin Nhật Nguyệt Thần Điện (sun-moon-goddess), một cảnh pixel 640x360 cho mỗi chế độ.

Ngày (phe Trắng, Nhật Điện): sân thượng cẩm thạch trên biển mây lúc chính ngọ. Bên trái hàng cột đền
đầu cột vàng và tượng Nữ thần Mặt Trời nâng đĩa nắng; bên phải nghi thiên cầu (armillary) bằng đồng vàng,
lư lửa thái dương và tháp tiêm bia khắc mặt trời; dưới là nền cẩm thạch khảm chỉ vàng hình mặt trời.

Đêm (phe Đen, Nguyệt Điện): đài thiên văn trên hồ gương dưới trời sao. Bên trái tháp quan sát vòm hắc diệu
có kính thiên văn và đèn trăng treo; bên phải tượng Nữ thần Mặt Trăng nâng trăng khuyết; dưới là hồ gương
in bóng trăng, bờ hắc diệu khảm bạc hình trăng khuyết và tinh thể sao.

Chi tiết dồn sang hai bên và đáy, giữa để trống vì bàn cờ che gần hết. Màu lấy từ bảng màu bàn giao
(docs/design/art/report.md, mục Sun / Moon Goddess).

    python3 web/scripts/skin-decor/sun_moon_page.py
"""
import math
import os
import random
from PIL import Image
from scene_px import Layer, gradient, fog, glow, hills, hx, mix, bay
from sun_moon_figures import outline, ellipse, person, bird, sun_statue, moon_statue, moon_house, moon_offerings

W, H = 640, 360
HERE = os.path.dirname(os.path.abspath(__file__))
SKIN = os.path.join(HERE, '..', '..', 'public', 'art', 'skins', 'sun-moon-goddess')

SUN = dict(
    ink=hx('#2e1b13'), sh0=hx('#8a5c36'), sh1=hx('#c7995e'),
    m0=hx('#ebd2a2'), m1=hx('#f7e8c6'), m2=hx('#fff8e2'),
    g0=hx('#cf7920'), g1=hx('#f5ae32'), g2=hx('#ffda64'), g3=hx('#fff9cc'),
)
MOON = dict(
    ink=hx('#060914'), sh0=hx('#0e162b'), sh1=hx('#192745'),
    o0=hx('#283d63'), o1=hx('#476999'), o2=hx('#84a7d1'),
    l0=hx('#1a4c8c'), l1=hx('#3786db'), l2=hx('#6eb9fa'), l3=hx('#e8f9ff'),
    gold=hx('#f5ae32'),
)

FLOOR = 296  # mép sau của nền sân/hồ


def paste(img, L):
    img.alpha_composite(L.img)


def prop(img, name, x, y, flip=False):
    p = Image.open(os.path.join(SKIN, 'props', name + '.png')).convert('RGBA')
    if flip:
        p = p.transpose(Image.FLIP_LEFT_RIGHT)
    img.alpha_composite(p, (int(x), int(y)))


def dither_rect(L, x0, y0, x1, y1, c_dark, c_light, t_of):
    """Tô hình chữ nhật bằng hai màu, tỉ lệ sáng theo t_of(x, y)."""
    for y in range(int(y0), int(y1)):
        for x in range(int(x0), int(x1)):
            L.put(x, y, c_light if bay(x, y) < t_of(x, y) else c_dark)


def column(L, x, top, bottom, w, pal, light_from_left=True, broken=0):
    """Cột tròn có rãnh dọc, đế và đầu cột. broken > 0: gãy ở đỉnh (răng cưa)."""
    cap_h = 7
    base_h = 6
    sx0, sx1 = x - w // 2, x + w // 2
    shaft_top = top + cap_h
    for yy in range(shaft_top, bottom - base_h):
        for xx in range(sx0, sx1):
            u = (xx - sx0) / max(1, (sx1 - sx0 - 1))
            # chiếu sáng hình trụ
            lit = (1 - u) if light_from_left else u
            lit = 0.15 + 0.85 * math.sin(math.pi * (0.25 + 0.6 * lit)) ** 2
            flute = (xx - sx0) % 4 == 3
            if flute:
                lit *= 0.55
            c = pal['m2'] if bay(xx, yy) < lit - 0.45 else pal['m1'] if bay(xx, yy) < lit else pal['m0'] if lit > 0.3 else pal['sh1']
            L.put(xx, yy, c)
    # viền
    for yy in range(shaft_top, bottom - base_h):
        L.put(sx0 - 1, yy, pal['ink'])
        L.put(sx1, yy, pal['ink'])
    # đế
    L.rect(sx0 - 3, bottom - base_h, sx1 + 3, bottom, pal['m0'])
    L.rect(sx0 - 3, bottom - base_h, sx1 + 3, bottom - base_h + 1, pal['m2'])
    L.rect(sx0 - 4, bottom - 2, sx1 + 4, bottom, pal['sh1'])
    L.rect(sx0 - 4, bottom - 1, sx1 + 4, bottom, pal['ink'])
    if broken:
        rnd = random.Random(x)
        for xx in range(sx0 - 1, sx1 + 1):
            cut = shaft_top + rnd.randint(0, broken)
            for yy in range(shaft_top - 1, cut):
                L.put(xx, yy, (0, 0, 0, 0))
            L.put(xx, cut, pal['ink'])
        return
    # đầu cột vàng (kiểu Ionic với hai cuộn)
    L.rect(sx0 - 4, top + 3, sx1 + 4, top + cap_h, pal['g1'])
    L.rect(sx0 - 4, top + 3, sx1 + 4, top + 4, pal['g2'])
    L.rect(sx0 - 4, top + cap_h - 1, sx1 + 4, top + cap_h, pal['g0'])
    L.rect(sx0 - 6, top, sx1 + 6, top + 3, pal['m1'])
    L.rect(sx0 - 6, top, sx1 + 6, top + 1, pal['m2'])
    for cx in (sx0 - 4, sx1 + 3):
        L.disc(cx, top + 5, 2.4, pal['g0'])
        L.put(cx, top + 5, pal['g3'])
    L.line(sx0 - 6, top - 1, sx1 + 5, top - 1, pal['ink'])


def sun_disc(L, cx, cy, r, pal, rays=16):
    for k in range(rays):
        a = k / rays * 2 * math.pi + 0.1
        long = r * (1.9 if k % 2 == 0 else 1.5)
        for s in range(int(r + 2), int(long)):
            x = cx + math.cos(a) * s
            y = cy + math.sin(a) * s
            c = pal['g2'] if s < r * 1.45 else pal['g1']
            L.put(x, y, c)
            if k % 2 == 0 and s < r * 1.6:
                L.put(x + math.cos(a + 1.57), y + math.sin(a + 1.57), pal['g1'])
    L.disc(cx, cy, r + 1, pal['g0'])
    L.disc(cx, cy, r, pal['g1'])
    L.disc(cx - r * 0.2, cy - r * 0.2, r * 0.72, pal['g2'])
    L.disc(cx - r * 0.3, cy - r * 0.3, r * 0.35, pal['g3'])


def cloud_bank(img, base, color_hi, color_mid, color_lo, seed, x0=0, x1=W, puff=(10, 22)):
    L = Layer(W, H)
    rnd = random.Random(seed)
    x = x0 - 10
    while x < x1 + 10:
        r = rnd.randint(*puff)
        cy = base - rnd.randint(0, r // 2)
        L.disc(x, cy, r, color_mid)
        x += r * rnd.uniform(0.9, 1.4)
    # bóng dưới và sáng trên
    out = Layer(W, H)
    for y in range(H):
        for xx in range(W):
            if not L.a(xx, y):
                continue
            up = not L.a(xx, y - 2)
            down = y > base - 3
            c = color_mid
            if up:
                c = color_hi
            elif down and bay(xx, y) < 0.6:
                c = color_lo
            out.put(xx, y, c)
    for xx in range(W):
        for y in range(base, H):
            if out.a(xx, base - 1):
                out.put(xx, y, color_lo)
    img.alpha_composite(out.img)


# ------------------------------------------------------------------ Ngày

RED = hx('#c2451e')
RED_D = hx('#8f2d14')


def bunting(L, x0, y0, x1, y1, sag, cols, ink):
    """Dây cờ đuôi nheo căng giữa hai điểm."""
    n = int(abs(x1 - x0))
    pts = []
    for i in range(n + 1):
        u = i / n
        x = x0 + (x1 - x0) * u
        y = y0 + (y1 - y0) * u + math.sin(u * math.pi) * sag
        pts.append((x, y))
        L.put(x, y, ink)
    for k, i in enumerate(range(4, n - 2, 11)):
        x, y = pts[i]
        c = cols[k % len(cols)]
        L.poly([(x - 3, y + 1), (x + 3, y + 1), (x, y + 8)], c)
        L.put(x, y + 2, mix(c, (255, 255, 255, 255), 0.4))


def banner(L, x, y0, y1, w, P):
    """Phướn đỏ viền vàng treo dọc, đuôi nheo, giữa có mặt trời."""
    L.rect(x - 1, y0 - 2, x + w + 1, y0, P['g0'])
    L.rect(x, y0, x + w, y1, RED)
    L.rect(x + w - 3, y0, x + w, y1, RED_D)
    L.poly([(x, y1), (x + w, y1), (x + w, y1 + 7), (x + w / 2, y1 + 2), (x, y1 + 7)], RED)
    for yy in range(y0, y1):
        L.put(x + 1, yy, P['g1'])
        L.put(x + w - 2, yy, P['g0'])
    cy = (y0 + y1) // 2 - 6
    L.disc(x + w / 2, cy, 3.5, P['g1'])
    L.disc(x + w / 2 - 0.5, cy - 0.5, 2, P['g2'])
    for k in range(8):
        a = k / 8 * 2 * math.pi
        L.put(x + w / 2 + math.cos(a) * 5, cy + math.sin(a) * 5, P['g2'])


def flame(L, cx, base, h, w, P, seed):
    rnd = random.Random(seed)
    for _ in range(int(h * w * 1.6)):
        u = rnd.random()
        y = base - u * h
        half = w * (1 - u) ** 0.8 * (0.6 + 0.4 * math.sin(u * 7 + seed))
        x = cx + rnd.uniform(-half, half) + math.sin(u * 5 + seed) * 2 * u
        c = P['g3'] if abs(x - cx) < half * 0.35 and u < 0.6 else P['g2'] if abs(x - cx) < half * 0.7 else P['g1'] if u < 0.85 else RED
        L.put(x, y, c)


def brazier(img, cx, base, P, size=1.0, seed=1):
    B = Layer(W, H)
    r = int(16 * size)
    B.poly([(cx - r, base - 22 * size), (cx + r, base - 22 * size), (cx + r * 0.55, base - 10 * size), (cx - r * 0.55, base - 10 * size)], P['g0'])
    B.rect(cx - r - 1, base - 24 * size, cx + r + 1, base - 21 * size, P['g1'])
    B.rect(cx - r - 1, base - 24 * size, cx + r + 1, base - 23 * size, P['g2'])
    B.rect(cx - 3, base - 10 * size, cx + 3, base, P['g0'])
    B.rect(cx - 2, base - 10 * size, cx - 1, base, P['g1'])
    B.rect(cx - 9 * size, base - 3, cx + 9 * size, base + 1, P['g0'])
    img.alpha_composite(B.img)
    F = Layer(W, H)
    flame(F, cx, base - 24 * size, 30 * size, 11 * size, P, seed)
    glow(img, cx, base - 36 * size, 40 * size, P['g3'], 0.75)
    img.alpha_composite(F.img)


def day():
    P = SUN
    img = Image.new('RGBA', (W, H))
    sky = [hx('#e9932c'), P['g1'], hx('#f8c45a'), P['g2'], hx('#fde8a8'), hx('#fff3cf'), P['m2']]
    gradient(img, sky, 0, 250)
    gradient(img, [P['m2'], hx('#fbefd2')], 250, H)

    # tia thần quang toả mạnh từ mặt trời giữa trời
    sx, sy = 330, 46
    px = img.load()
    for y in range(0, 262):
        for x in range(W):
            a = math.atan2(y - sy, x - sx)
            band = max(0.0, math.sin(a * 14 + 0.3)) ** 2
            d = math.hypot(x - sx, y - sy)
            dens = band * max(0, 1 - d / 620) * 0.8
            if bay(x, y) < dens:
                px[x, y] = mix(px[x, y], P['g3'], 0.55)
    glow(img, sx, sy, 150, P['g3'], 0.8)
    glow(img, sx, sy, 80, P['m2'], 0.95)
    L = Layer(W, H)
    sun_disc(L, sx, sy, 24, P, rays=24)
    paste(img, L)

    # thành vàng xa trên biển mây: mái vòm, tháp nhọn
    city = Layer(W, H)
    rnd = random.Random(12)
    cfar, clit = hx('#e9bf7a'), hx('#f6d9a0')
    x = -6
    while x < W + 10:
        kind = rnd.random()
        w = rnd.randint(14, 30)
        h = rnd.randint(18, 46)
        base = 240
        city.rect(x, base - h, x + w, base, cfar)
        city.rect(x, base - h, x + 2, base, clit)
        if kind < 0.45:
            city.disc(x + w / 2, base - h, w / 2 - 1, cfar)
            city.disc(x + w / 2 - 2, base - h - 2, w / 3, clit)
            city.rect(x + w / 2 - 1, base - h - w / 2 - 8, x + w / 2 + 1, base - h - w / 2 + 1, cfar)
            city.put(x + w / 2, base - h - w / 2 - 9, P['g2'])
        elif kind < 0.75:
            city.poly([(x, base - h), (x + w, base - h), (x + w / 2, base - h - 16)], cfar)
            city.put(x + w / 2, base - h - 16, P['g2'])
        for k in range(rnd.randint(1, 3)):
            wy = base - h + 6 + k * 9
            if wy < base - 4:
                city.rect(x + w / 2 - 1, wy, x + w / 2 + 1, wy + 4, hx('#d6a35c'))
        x += w + rnd.randint(-4, 8)
    paste(img, city)
    cloud_bank(img, 240, hx('#fffdf4'), hx('#fbefd6'), hx('#eed7ae'), 3, puff=(12, 24))
    cloud_bank(img, 264, hx('#ffffff'), hx('#fdf4e0'), hx('#efdcb8'), 7, puff=(14, 28))
    fog(img, hx('#fff8e2'), 250, 16, 0.45, seed=4, wave=3)

    # dây cờ đuôi nheo hai góc trên
    Bt = Layer(W, H)
    flags = [RED, P['g2'], P['m2'], P['g1']]
    # hai dây liền, buộc từ đỉnh trán tường điện thờ sang đỉnh tháp tiêm bia, võng xuống dưới mặt trời
    bunting(Bt, 50, 55, 620, 62, 62, flags, P['sh0'])
    bunting(Bt, 104, 87, 614, 120, 46, flags, P['sh0'])

    # đàn chim câu bay ngang trời
    Bd = Layer(W, H)
    rnd = random.Random(31)
    for (fx0, fy0, n) in ((40, 150, 7), (210, 100, 6), (470, 120, 8), (560, 172, 5), (300, 140, 4), (150, 70, 4)):
        for i in range(n):
            bird(Bd, fx0 + i * 7 + rnd.randint(-2, 2), fy0 - abs(i - n // 2) * 3 + rnd.randint(-1, 1), (255, 255, 255, 255), rnd.randint(0, 1))
    paste(img, Bd)

    # ---- trái: điện thờ có trán tường, phướn đỏ
    Lc = Layer(W, H)
    for x in (10, 46, 82):
        column(Lc, x, 100, FLOOR + 6, 18, P, light_from_left=False)
    ent = Layer(W, H)
    ent.rect(-6, 86, 104, 100, P['m1'])
    ent.rect(-6, 86, 104, 88, P['m2'])
    ent.rect(-6, 92, 104, 95, P['g1'])
    for x in range(-4, 104, 8):
        ent.rect(x, 92, x + 3, 95, P['g2'])
    ent.rect(-6, 99, 104, 100, P['sh1'])
    ent.poly([(-6, 86), (106, 86), (50, 54)], P['m1'])
    ent.poly([(4, 84), (96, 84), (50, 60)], P['m0'])
    sun_disc(ent, 50, 75, 6, P, rays=10)
    ent.line(-6, 86, 50, 54, P['m2'])
    ent.line(50, 54, 106, 86, P['sh1'])
    paste(img, Lc)
    img.alpha_composite(outline(ent, P['ink']).img)
    paste(img, ent)
    Bn = Layer(W, H)
    banner(Bn, 22, 101, 176, 14, P)
    banner(Bn, 58, 101, 176, 14, P)
    paste(img, Bn)

    # ---- phải: bệ cao có bậc thang, nghi thiên cầu, lửa lớn, tháp tiêm bia
    plat_y = 266
    T = Layer(W, H)
    T.rect(452, plat_y, W, FLOOR + 4, P['m0'])
    T.rect(452, plat_y, W, plat_y + 2, P['m2'])
    T.rect(452, plat_y + 6, W, plat_y + 9, P['g1'])
    for k in range(6):  # bậc thang
        sy0 = plat_y + k * 5
        T.rect(410 + k * 7, sy0, 452, sy0 + 5, P['m1'])
        T.rect(410 + k * 7, sy0, 452, sy0 + 1, P['m2'])
    for x in range(470, W, 26):
        T.rect(x, plat_y + 12, x + 14, FLOOR, P['m1'])
        T.rect(x, plat_y + 12, x + 1, FLOOR, P['sh1'])
    img.alpha_composite(outline(T, P['sh0']).img)
    paste(img, T)

    Ob = Layer(W, H)
    ox = 620
    Ob.poly([(ox - 13, plat_y + 1), (ox + 13, plat_y + 1), (ox + 8, 70), (ox - 8, 70)], P['m1'])
    Ob.poly([(ox + 2, plat_y + 1), (ox + 13, plat_y + 1), (ox + 8, 70), (ox + 2, 70)], P['m0'])
    Ob.poly([(ox - 8, 70), (ox + 8, 70), (ox, 52)], P['g1'])
    Ob.poly([(ox, 52), (ox + 8, 70), (ox, 70)], P['g0'])
    sun_disc(Ob, ox, 112, 6, P, rays=8)
    for k in range(6):
        Ob.rect(ox - 3, 140 + k * 18, ox + 3, 142 + k * 18, P['sh1'])
        Ob.rect(ox - 1, 146 + k * 18, ox + 1, 151 + k * 18, P['g0'])
    img.alpha_composite(outline(Ob, P['ink']).img)
    paste(img, Ob)
    paste(img, Bt)  # dây cờ vẽ sau điện thờ và tháp để nút buộc nằm trên hai đầu
    Kn = Layer(W, H)
    for (kx, ky) in ((50, 55), (104, 87), (620, 62), (614, 120)):
        Kn.disc(kx, ky, 1.5, P['g0'])
    paste(img, Kn)

    Ar = Layer(W, H)
    ax, ay, R = 545, 208, 34
    Ar.rect(ax - 6, ay + R - 2, ax + 6, plat_y - 12, P['g0'])
    Ar.rect(ax - 4, ay + R - 2, ax - 2, plat_y - 12, P['g2'])
    Ar.rect(ax - 20, plat_y - 12, ax + 20, plat_y + 1, P['m0'])
    Ar.rect(ax - 20, plat_y - 12, ax + 20, plat_y - 9, P['g1'])

    def ring(rx, ry, tilt, c, c_back, w=1):
        for k in range(360):
            a = math.radians(k)
            x = math.cos(a) * rx
            y = math.sin(a) * ry
            xr = x * math.cos(tilt) - y * math.sin(tilt)
            yr = x * math.sin(tilt) + y * math.cos(tilt)
            col = c if math.sin(a) > -0.2 else c_back
            for t in range(w):
                Ar.put(ax + xr, ay + yr + t, col)

    ring(R, R, 0, P['g1'], P['g0'], 2)
    ring(R, R * 0.32, 0.45, P['g2'], P['g0'], 2)
    ring(R * 0.32, R, 0.2, P['g1'], P['g0'], 2)
    ring(R * 0.8, R * 0.4, -0.5, P['g2'], P['g0'], 1)
    Ar.line(ax - R - 8, ay + 16, ax + R + 8, ay - 16, P['g0'], 2)
    Ar.disc(ax, ay, 7, P['g0'])
    Ar.disc(ax, ay, 6, P['g1'])
    Ar.disc(ax - 1, ay - 1, 4, P['g2'])
    Ar.put(ax - 2, ay - 2, P['g3'])
    paste(img, Ar)
    glow(img, ax, ay, 50, P['g3'], 0.45)

    brazier(img, 474, plat_y, P, size=1.25, seed=3)
    brazier(img, 600, plat_y, P, size=0.9, seed=7)

    # ---- nền sân cẩm thạch khảm chỉ vàng
    Fl = Layer(W, H)
    for y in range(FLOOR, H):
        t = (y - FLOOR) / (H - FLOOR)
        for x in range(W):
            Fl.put(x, y, P['m1'] if bay(x, y) < 0.55 + 0.4 * t else P['m0'])
    Fl.rect(0, FLOOR, W, FLOOR + 1, P['m2'])
    Fl.rect(0, FLOOR + 1, W, FLOOR + 2, P['sh1'])
    vx, vy = 320, 150
    for k in range(-14, 15):
        x_bot = 320 + k * 58
        for y in range(FLOOR + 2, H):
            t = (y - vy) / (H - vy)
            Fl.put(vx + (x_bot - vx) * t, y, P['sh1'] if k % 3 else P['g1'])
    for k in range(720):
        a = math.radians(k / 2)
        for rx, ry, c in ((250, 34, P['g1']), (200, 26, P['g0']), (300, 44, P['sh1'])):
            x = 320 + math.cos(a) * rx
            y = H + 4 + math.sin(a) * ry
            if y >= FLOOR + 3:
                Fl.put(x, y, c)
    Fl.rect(0, H - 10, W, H - 9, P['m2'])
    Fl.rect(0, H - 9, W, H, P['m0'])
    for x in range(0, W, 24):
        Fl.rect(x, H - 9, x + 1, H, P['sh1'])
    paste(img, Fl)
    sh = img.load()
    for x0 in (10, 46, 82):
        for y in range(FLOOR + 3, H - 10):
            d = y - FLOOR
            for x in range(x0 + d // 2, x0 + d // 2 + 10):
                if 0 <= x < W and bay(x, y) < 0.4:
                    sh[x, y] = mix(sh[x, y], P['sh1'], 0.45)

    # ---- tượng Nhật thần (to, phía trước hàng cột)
    tx, ty = sun_statue(img, 150, FLOOR + 6, P)
    glow(img, tx, ty, 46, P['g3'], 0.7)
    brazier(img, 214, FLOOR + 12, P, size=0.8, seed=11)
    brazier(img, 86, FLOOR + 12, P, size=0.8, seed=13)

    # ---- người hành hương: quỳ trước tượng, đi lại, cầm phướn
    Pp = Layer(W, H)
    skin, hair = hx('#c7995e'), P['sh0']
    robes = [(P['m2'], P['g1']), (RED, P['g2']), (P['g1'], P['m2']), (hx('#e8a54a'), RED), (P['m2'], RED)]
    for i, x in enumerate((176, 188, 124)):
        person(Pp, x, 322 + (i == 2) * 4, *robes[i % 5], skin, hair, kneel=True, face=-1 if x > 150 else 1)
    walkers = [(30, 342, 1, 'banner'), (58, 334, 1, None), (250, 346, 1, 'basket'), (286, 354, -1, None), (352, 338, -1, None),
               (392, 350, 1, 'banner'), (430, 330, -1, None), (588, 342, -1, None), (612, 332, -1, 'basket'),
               (432, 282, 1, None), (500, plat_y, 1, None), (566, plat_y, -1, None), (522, 318, 1, None)]
    for i, (x, y, f, c) in enumerate(walkers):
        person(Pp, x, y, *robes[(i + 1) % 5], skin, hair, face=f, carry=c)
    paste(img, Pp)

    # bụi nắng lấp lánh
    rnd = random.Random(44)
    px = img.load()
    for _ in range(140):
        x = rnd.randrange(W)
        y = rnd.randrange(40, 300)
        if 170 < x < 470 and rnd.random() < 0.6:
            continue
        px[x, y] = P['g3']
        if rnd.random() < 0.3:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                px[x + dx, y + dy] = mix(px[x + dx, y + dy], P['g3'], 0.6)

    prop(img, 'broken-astrolabe', 4, 324)
    prop(img, 'golden-wing-relic', 456, 318)
    return img


# ------------------------------------------------------------------ Đêm

VIOLET = hx('#9b8cf0')
VIOLET_L = hx('#cfc7ff')


def glow_flower(L, x, y, c, ch):
    L.line(x, y, x, y - 4, hx('#1d4a5a'))
    L.put(x - 1, y - 2, hx('#1d4a5a'))
    L.put(x, y - 5, c)
    L.put(x - 1, y - 5, c)
    L.put(x + 1, y - 5, c)
    L.put(x, y - 6, ch)



def far_mountains(img, P):
    """Ba lớp núi xa sau hồ. Lớp xa nhất nhạt và có tuyết trên đỉnh (bên phải trăng sáng hơn), lớp giữa có vách đá,
    lớp gần là đồi thấp làm nền cho chùa và làng."""
    W, H = img.width, img.height
    rnd = random.Random(31)
    ranges = [
        # (đáy, [(x đỉnh, độ cao, nửa bề rộng)], màu thân, màu sườn sáng, có tuyết)
        (262, [(-10, 62, 70), (70, 48, 52), (150, 70, 64), (250, 54, 58), (330, 66, 60), (420, 58, 56), (500, 74, 62),
               (600, 60, 60), (660, 50, 50)], mix(P['sh1'], P['o0'], 0.35), mix(P['sh1'], P['l1'], 0.3), True),
        (266, [(30, 34, 46), (120, 42, 50), (215, 30, 44), (300, 40, 46), (390, 36, 50), (470, 44, 48), (560, 32, 44),
               (640, 38, 50)], P['sh1'], mix(P['sh1'], P['l1'], 0.18), False),
        (270, [(0, 14, 60), (110, 18, 70), (230, 12, 60), (305, 24, 48), (420, 16, 70), (520, 12, 60), (620, 18, 60)],
         P['sh0'], mix(P['sh0'], P['sh1'], 0.5), False),
    ]
    for (base, peaks, body, lit, snow) in ranges:
        L = Layer(W, H)
        top = [base] * W
        for x in range(W):
            h = 0
            for (px_, ph, hw) in peaks:
                d = abs(x - px_) / hw
                if d < 1:
                    h = max(h, ph * (1 - d) ** 1.15 + math.sin(x * 0.37 + px_) * 1.2 * (1 - d))
            top[x] = int(base - h)
        bottom = H if base >= 270 else base + 6  # lớp gần nhất phủ xuống tận mặt đất
        for x in range(W):
            for y in range(top[x], bottom):
                L.put(x, y, body)
        for (px_, ph, hw) in peaks:  # sườn phải bắt sáng, gờ đá chéo
            for x in range(px_, px_ + hw):
                if 0 <= x < W:
                    u = (x - px_) / hw
                    for y in range(top[x], min(base, top[x] + int(ph * 0.55 * (1 - u)) + 2)):
                        if bay(x, y) < 0.55 * (1 - u):
                            L.put(x, y, lit)
            if snow and ph > 50:
                for x in range(px_ - 7, px_ + 8):
                    if 0 <= x < W:
                        for y in range(top[x], top[x] + 4 + rnd.randint(0, 2)):
                            if bay(x, y) < 0.8 - abs(x - px_) / 10:
                                L.put(x, y, mix(P['l2'], P['l3'], 0.4) if x >= px_ else P['l1'])
        img.alpha_composite(L.img)
        fog(img, P['o0'], base - 4, 6, 0.32, seed=base, wave=2)


def far_village(img, P):
    """Chùa tháp năm tầng trên đồi bên trái hồ, làng mái cong giữa hai đồi và vài nhà bên phải; mọi thứ là bóng
    tối xanh, chỉ cửa sổ 1 px hắt đèn ấm và đèn đỉnh tháp."""
    W, H = img.width, img.height
    ink = P['sh0']
    edge = mix(P['sh0'], P['l1'], 0.22)
    warm = (hx('#ffcf6b'), hx('#ff9a4a'))
    L = Layer(W, H)
    lights = []
    # chùa tháp: thân thu nhỏ dần, mái cong vểnh hai đầu
    tx, ty = 302, 252
    for k in range(5):
        w = 11 - k * 1.6
        y0 = ty - k * 7
        L.rect(tx - w * 0.55, y0 - 5, tx + w * 0.55 + 1, y0, ink)
        L.rect(tx - w - 2, y0 - 6, tx + w + 3, y0 - 5, ink)
        L.put(tx - w - 3, y0 - 7, ink); L.put(tx + w + 3, y0 - 7, ink)
        L.line(tx - w - 2, y0 - 6, tx + w + 2, y0 - 6, edge)
        if k < 4:
            L.put(tx, y0 - 3, warm[k % 2]); lights.append((tx, y0 - 3))
    L.line(tx + 0.5, ty - 41, tx + 0.5, ty - 48, ink)
    L.put(tx, ty - 49, hx('#fff1b8')); lights.append((tx, ty - 49))
    # làng: nhà mái cong cao thấp xen kẽ
    houses = [(372, 262, 14, 8), (388, 258, 12, 9), (402, 263, 16, 7), (420, 259, 12, 9), (434, 262, 14, 8),
              (452, 257, 12, 10), (466, 262, 12, 7), (600, 262, 14, 8), (618, 259, 12, 9), (632, 263, 12, 7)]
    for i, (hx_, hy, w, h) in enumerate(houses):
        L.rect(hx_, hy - h, hx_ + w, 268, ink)
        L.rect(hx_ - 2, hy - h - 2, hx_ + w + 2, hy - h, ink)
        L.poly([(hx_ + 1, hy - h - 2), (hx_ + w - 1, hy - h - 2), (hx_ + w * 0.5, hy - h - 6)], ink)
        L.put(hx_ - 3, hy - h - 3, ink); L.put(hx_ + w + 2, hy - h - 3, ink)
        L.line(hx_ - 2, hy - h - 2, hx_ + w + 1, hy - h - 2, edge)
        for j in range(1 + (w > 13)):
            wx = hx_ + 3 + j * 6 + (i % 2)
            if (i + j) % 3 != 2:
                L.put(wx, hy - h + 3, warm[(i + j) % 2])
                lights.append((wx, hy - h + 3))
    # cầu đá nhỏ và vài cây thông giữa làng
    for x in range(476, 506):
        L.put(x, 266 - int(4 * math.sin((x - 476) / 30 * math.pi)), ink)
    for (cx_, cy_) in ((364, 266), (446, 265), (490, 264), (592, 265)):
        L.poly([(cx_ - 4, cy_), (cx_ + 4, cy_), (cx_, cy_ - 12)], ink)
    img.alpha_composite(L.img)
    for (x, y) in lights:
        glow(img, x, y, 3, warm[0], 0.35)


def night():
    P = MOON
    img = Image.new('RGBA', (W, H))
    sky = [hx('#04060d'), P['ink'], hx('#0a1022'), P['sh0'], hx('#132038'), P['sh1'], hx('#22345a')]
    gradient(img, sky, 0, 268)

    px = img.load()
    rnd = random.Random(21)
    for y in range(0, 260):
        for x in range(W):
            d = abs((y - 20) - (x - 120) * 0.30) / 44
            dens = max(0, 1 - d * d) * 0.55 * (0.6 + 0.4 * math.sin(x / 23 + y / 17))
            if bay(x, y) < dens:
                px[x, y] = mix(px[x, y], P['o0'], 0.6)
            if bay(x + 1, y + 2) < dens * 0.35:
                px[x, y] = mix(px[x, y], hx('#3b3f86'), 0.5)
    for _ in range(560):
        x, y = rnd.randrange(W), rnd.randrange(250)
        px[x, y] = P['o2'] if rnd.random() < 0.7 else P['l3']
    for _ in range(28):
        x, y = rnd.randrange(8, W - 8), rnd.randrange(8, 220)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            px[x + dx, y + dy] = P['l3'] if (dx, dy) == (0, 0) else P['l2']
    L = Layer(W, H)
    for pts in (((260, 40), (286, 30), (316, 46), (306, 72), (336, 86)),):
        for (a, b) in zip(pts, pts[1:]):
            n = int(math.hypot(b[0] - a[0], b[1] - a[1]))
            for i in range(0, n, 2):
                L.put(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, P['o0'])
        for p in pts:
            L.disc(p[0], p[1], 1.5, P['l3'])
    paste(img, L)

    # trăng khuyết trên trời
    mx, my, mr = 438, 52, 22
    glow(img, mx, my, 96, P['l1'], 0.5)
    glow(img, mx, my, 48, P['l2'], 0.55)
    M = Layer(W, H)
    M.disc(mx, my, mr, P['l3'])
    M.disc(mx - 4, my + 3, mr - 4, hx('#cfeaff'))
    for y in range(my - mr - 2, my + mr + 3):
        for x in range(mx - mr - 2, mx + mr + 3):
            if (x - (mx + 10)) ** 2 + (y - (my - 5)) ** 2 < (mr - 3) ** 2:
                M.put(x, y, (0, 0, 0, 0))
    for (cx, cy, r) in ((mx - 12, my + 7, 3), (mx - 7, my + 14, 2), (mx - 16, my - 4, 2)):
        M.disc(cx, cy, r, P['o2'])
    paste(img, M)

    # dãy núi xa nhiều lớp: lớp xa nhất mờ, đỉnh nhọn có tuyết bắt ánh trăng; lớp gần tối hơn
    far_mountains(img, P)
    # chùa tháp nhiều tầng trên đồi và làng mái cong cửa sổ hắt đèn ấm ở xa
    far_village(img, P)
    fog(img, P['o0'], 264, 12, 0.55, seed=2, wave=3)

    # cột sáng từ trời rọi xuống tượng
    scx = 562
    px = img.load()
    for y in range(0, 300):
        for x in range(scx - 22, scx + 23):
            d = abs(x - scx) / 22
            dens = (1 - d) ** 1.4 * 0.75 * (0.55 + 0.45 * y / 300)
            if bay(x, y) < dens:
                px[x, y] = mix(px[x, y], P['l2'] if d < 0.35 else P['l1'], 0.45)

    # ---- cây trăng phía sau ngôi nhà: thân xoắn, tán lá tím lam nhiều chùm, hoa rủ phát sáng
    Tr = Layer(W, H)
    rnd = random.Random(8)
    bark, bark_l = hx('#1a2440'), hx('#2c3a62')
    Tr.poly([(168, FLOOR + 3), (196, FLOOR + 3), (188, 250), (184, 200), (176, 200), (176, 250)], bark)
    limbs = [((180, 210), (150, 150), 6), ((150, 150), (110, 100), 4), ((182, 200), (220, 140), 4), ((150, 150), (176, 96), 3),
             ((110, 100), (60, 78), 3), ((110, 100), (120, 60), 2), ((220, 140), (236, 110), 2), ((60, 78), (20, 70), 2)]
    for (a0, b0, w0) in limbs:
        Tr.line(a0[0], a0[1], b0[0], b0[1], bark, w0)
        Tr.line(a0[0] - 1, a0[1], b0[0] - 1, b0[1], bark_l, 1)
    img.alpha_composite(outline(Tr, P['ink']).img)
    paste(img, Tr)
    Fo = Layer(W, H)
    leaf = [hx('#1c2558'), hx('#27347a'), hx('#3a4aa6'), hx('#5868cc')]
    blobs = [(150, 62, 40, 30), (80, 54, 44, 26), (24, 58, 34, 26), (212, 100, 30, 22), (120, 96, 30, 18), (176, 30, 30, 20), (40, 96, 26, 14)]
    for (bx, by, rx, ry) in blobs:
        for _ in range(int(rx * ry / 5)):
            ang = rnd.random() * 2 * math.pi
            rr = math.sqrt(rnd.random())
            x = bx + math.cos(ang) * rx * rr
            y = by + math.sin(ang) * ry * rr
            r = rnd.uniform(2.5, 5)
            hgt = (y - (by - ry)) / (2 * ry)  # 0 trên, 1 dưới
            lit = (1 - hgt) * 0.7 + (bx - x) / rx * 0.2 + rnd.uniform(-0.15, 0.15)
            c = leaf[3] if lit > 0.75 else leaf[2] if lit > 0.45 else leaf[1] if lit > 0.15 else leaf[0]
            Fo.disc(x, y, r, c)
    img.alpha_composite(outline(Fo, P['ink']).img)
    paste(img, Fo)
    Wis = Layer(W, H)
    for k in range(18):  # chùm hoa rủ hình nón ngược
        x = rnd.randint(4, 236)
        top = rnd.randint(70, 118)
        ln = rnd.randint(9, 20)
        for t in range(ln):
            half = max(0, 2.5 * (1 - t / ln))
            for dx in range(int(-half), int(half) + 1):
                c = VIOLET_L if (t + dx) % 3 == 0 else VIOLET
                if t > ln - 3:
                    c = P['l2']
                Wis.put(x + dx + math.sin(t / 3), top + t, c)
    paste(img, Wis)
    for k in range(12):
        glow(img, rnd.randint(10, 230), rnd.randint(84, 128), 12, VIOLET, 0.35)

    # ---- mặt đất cỏ
    Gd = Layer(W, H)
    for y in range(FLOOR, H):
        for x in range(W):
            Gd.put(x, y, hx('#132c46') if bay(x, y) < 0.5 - (y - FLOOR) / 140 else hx('#0c1e33'))
    for x in range(W):  # ngọn cỏ mép trên
        h = 1 + int(2 * (math.sin(x * 1.7) + 1) / 2)
        for t in range(h):
            Gd.put(x, FLOOR - t, hx('#1f4466'))
    paste(img, Gd)

    # hồ gương nhỏ giữa sân (phần lớn nằm sau bàn cờ)
    pcx, pcy, prx, pry = 330, 320, 150, 18
    src = img.copy().load()
    px = img.load()
    for y in range(pcy - pry, pcy + pry + 1):
        for x in range(pcx - prx, pcx + prx + 1):
            if ((x - pcx) / prx) ** 2 + ((y - pcy) / pry) ** 2 > 1:
                continue
            sy = max(0, 2 * (pcy - pry) - y - 40)
            wob = int(math.sin(y * 0.9) * 2)
            c = mix(src[min(W - 1, max(0, x + wob)), sy], P['sh0'], 0.4)
            if (y + x // 7) % 5 == 0 and bay(x, y) < 0.5:
                c = mix(c, P['l1'], 0.35)
            px[x, y] = c
    Rim = Layer(W, H)
    for k in range(720):
        a = math.radians(k / 2)
        Rim.put(pcx + math.cos(a) * (prx + 1), pcy + math.sin(a) * (pry + 1), P['o1'] if math.sin(a) > 0 else P['o2'])
    paste(img, Rim)

    # ---- ngôi nhà hình trăng khuyết của Nguyệt thần
    (door_x, door_y), lamps, wins = moon_house(img, FLOOR + 4, P)
    glow(img, door_x, door_y - 24, 40, hx('#ffda64'), 0.55)
    for (gx, gy) in lamps + wins:
        glow(img, gx, gy, 18, hx('#ffda64'), 0.5)
    # vệt sáng ấm từ cửa đổ ra đất
    px = img.load()
    for y in range(door_y + 2, door_y + 24):
        half = 12 + (y - door_y) * 0.9
        for x in range(int(door_x - half), int(door_x + half)):
            if bay(x, y) < 0.45 * (1 - (y - door_y) / 24):
                px[x, y] = mix(px[x, y], hx('#ffda64'), 0.4)

    # ---- đường đá bước từ cửa nhà tới chân tượng (để nhân vật đi lại)
    St = Layer(W, H)
    path = []
    for i in range(0, 61):
        u = i / 60
        if u < 0.18:
            t = u / 0.18
            x = door_x + t * 30
            y = door_y + 4 + t * 36
        elif u < 0.82:
            t = (u - 0.18) / 0.64
            x = door_x + 30 + t * (560 - 40 - door_x - 30)
            y = door_y + 40 + math.sin(t * math.pi) * 6
        else:
            t = (u - 0.82) / 0.18
            x = 520 + t * 40
            y = door_y + 40 - t * 34
        path.append((x, y))
    for i, (x, y) in enumerate(path[::2]):
        ellipse(St, x, y, 6, 2.5, P['o1'])
        ellipse(St, x - 1, y - 1, 4, 1.4, P['o2'])
    img.alpha_composite(outline(St, P['ink']).img)
    paste(img, St)

    # ---- tượng Nguyệt thần
    mcx, mcy, bowl_y = moon_statue(img, scx, FLOOR + 8, P)

    # đèn đá ven đường, ngọn lửa lam
    Lp = Layer(W, H)
    for lx in (168, 486):
        ly = door_y + 36
        Lp.rect(lx - 2, ly - 16, lx + 2, ly, P['o0'])
        Lp.rect(lx - 4, ly - 20, lx + 4, ly - 16, P['o1'])
        Lp.rect(lx - 5, ly - 22, lx + 5, ly - 20, P['o2'])
        Lp.rect(lx - 2, ly - 19, lx + 2, ly - 17, P['l3'])
    img.alpha_composite(outline(Lp, P['ink']).img)
    paste(img, Lp)
    for lx in (168, 486):
        glow(img, lx, door_y + 18, 18, P['l2'], 0.7)

    # hoa phát sáng, đom đóm
    Fw = Layer(W, H)
    rnd = random.Random(17)
    spots = [(0, 140), (150, 230), (440, 640)]
    for _ in range(90):
        a, b = spots[rnd.randrange(3)]
        x = rnd.randint(a, b)
        y = rnd.randint(FLOOR + 4, H - 2)
        if ((x - pcx) / (prx + 4)) ** 2 + ((y - pcy) / (pry + 4)) ** 2 <= 1:
            continue
        if 540 <= x <= 612 and y <= 334:  # chừa chỗ bàn thờ và hoa dâng
            continue
        c, ch = rnd.choice(((P['l2'], P['l3']), (VIOLET, VIOLET_L), (P['l1'], P['l2'])))
        glow_flower(Fw, x, y, c, ch)
    paste(img, Fw)
    px = img.load()
    for _ in range(46):
        x = rnd.randrange(4, W - 4)
        y = rnd.randrange(150, 352)
        if 200 < x < 440 and rnd.random() < 0.7:
            continue
        warm = rnd.random() < 0.3
        c = hx('#ffe9a0') if warm else P['l3']
        glow(img, x, y, 5, c, 0.8)
        px[x, y] = c

    prop(img, 'star-crystal', 596, 318)
    prop(img, 'fallen-crescent', 506, 322)
    moon_offerings(img, scx, FLOOR + 8, P)
    fog(img, P['o1'], H - 26, 16, 0.3, seed=9, wave=4)
    return img


KNOBS = {
    # Mặt trời nhỏ vàng, viền nâu đất (nổi trên con trượt cẩm thạch).
    'day': (['...o...',
             '.o.y.o.',
             '..yGy..',
             'oyGWGyo',
             '..yGy..',
             '.o.y.o.',
             '...o...'],
            {'o': '#8a5c36', 'y': '#cf7920', 'G': '#f5ae32', 'W': '#fff9cc'}),
    # Trăng khuyết bạc lam, viền hắc diệu.
    'night': (['..ooo..',
               '.oLLo..',
               'oLl.o..',
               'oLl....',
               'oLlo.o.',
               '.oLLLo.',
               '..ooo..'],
              {'o': '#060914', 'L': '#e8f9ff', 'l': '#6eb9fa'}),
}


def knob(mode):
    rows, pal = KNOBS[mode]
    im = Image.new('RGBA', (7, 7))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in pal:
                im.putpixel((x, y), hx(pal[ch]))
    return im.resize((14, 14), Image.NEAREST)


if __name__ == '__main__':
    out = os.path.normpath(SKIN)
    for mode in KNOBS:
        knob(mode).save(os.path.join(out, f'ui-scroll-knob-{mode}.png'))
    day().save(os.path.join(out, 'bg-scene-day.png'), optimize=True)
    night().save(os.path.join(out, 'bg-scene-night.png'), optimize=True)
    print('ok', out)
