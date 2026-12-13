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
from scene_px import Layer, gradient, fog, glow, hx, mix, bay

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

def day():
    P = SUN
    img = Image.new('RGBA', (W, H))
    sky = [hx('#f2c56f'), hx('#f6d48a'), hx('#f9e1a6'), hx('#fbeac0'), hx('#fdf2d6'), hx('#fff8e2')]
    gradient(img, sky, 0, 250)
    gradient(img, [hx('#fff8e2'), hx('#fbefd2')], 250, H)

    # tia nắng toả từ mặt trời (trái trên), dải sáng mờ
    sx, sy = 252, 48
    px = img.load()
    for y in range(0, 260):
        for x in range(W):
            a = math.atan2(y - sy, x - sx)
            band = (math.sin(a * 18) + 1) / 2
            d = math.hypot(x - sx, y - sy)
            dens = band * max(0, 1 - d / 520) * 0.35
            if bay(x, y) < dens:
                px[x, y] = mix(px[x, y], P['g3'], 0.5)
    glow(img, sx, sy, 120, P['g3'], 0.9)
    glow(img, sx, sy, 70, P['m2'], 0.9)
    L = Layer(W, H)
    sun_disc(L, sx, sy, 18, P)
    paste(img, L)

    # đền xa trên mây (vòm và tháp nhỏ), màu nhạt vì xa
    far = Layer(W, H)
    farc, farl = hx('#e7c89a'), hx('#f4dfb8')
    for (x, w, h) in ((470, 60, 46), (530, 26, 70), (402, 34, 30), (205, 30, 28), (170, 22, 44)):
        far.rect(x, 232 - h, x + w, 236, farc)
        far.rect(x, 232 - h, x + 2, 236, farl)
    far.disc(500, 186, 22, farc)
    far.disc(496, 182, 16, farl)
    far.rect(497, 152, 503, 166, farc)
    far.disc(500, 150, 4, P['g2'])
    far.disc(186, 186, 10, farc)
    paste(img, far)

    # biển mây ba lớp
    cloud_bank(img, 238, hx('#fffdf4'), hx('#fbefd6'), hx('#eed7ae'), 3, puff=(12, 24))
    cloud_bank(img, 262, hx('#ffffff'), hx('#fdf4e0'), hx('#efdcb8'), 7, puff=(14, 28))
    fog(img, hx('#fff8e2'), 248, 16, 0.5, seed=4, wave=3)

    # ---- trái: hàng cột và mái gãy
    Lc = Layer(W, H)
    for x, top, w, brk in ((150, 112, 14, 0), (106, 84, 16, 0), (54, 52, 20, 0), (8, 30, 22, 0)):
        column(Lc, x, top, FLOOR + 6, w, P, light_from_left=True, broken=brk)
    # dầm ngang (entablature) nối 3 cột trong, gãy ở cột ngoài cùng
    ent = Layer(W, H)
    pts = [(0, 18), (160, 100), (160, 112), (0, 30)]
    ent.poly(pts, P['m1'])
    ent.poly([(0, 30), (160, 112), (160, 115), (0, 34)], P['sh1'])
    ent.poly([(0, 14), (162, 97), (162, 100), (0, 18)], P['m2'])
    # gãy: cắt mép phải
    for x in range(132, 166):
        for y in range(80, 120):
            if y < 95 + (x - 132) * 0.6 - (6 if (x // 3) % 2 else 0):
                ent.put(x, y, (0, 0, 0, 0))
    # khảm mặt trời nhỏ dọc dầm
    for i in range(5):
        cx = 16 + i * 26
        cy = 24 + cx * 0.513
        ent.disc(cx, cy, 2.5, P['g1'])
        ent.put(cx, cy, P['g3'])
    paste(img, Lc)
    paste(img, ent)

    # tượng Nữ thần Mặt Trời trên bệ, nâng đĩa nắng
    St = Layer(W, H)
    bx = 196
    St.rect(bx - 16, 252, bx + 16, FLOOR + 4, P['m0'])
    St.rect(bx - 16, 252, bx + 16, 255, P['m2'])
    St.rect(bx - 18, FLOOR, bx + 18, FLOOR + 5, P['sh1'])
    St.rect(bx - 10, 262, bx + 10, 266, P['g1'])
    # thân (váy dài xòe)
    St.poly([(bx - 5, 196), (bx + 5, 196), (bx + 13, 252), (bx - 13, 252)], P['m1'])
    St.poly([(bx + 2, 198), (bx + 5, 196), (bx + 13, 252), (bx + 6, 252)], P['m0'])
    for k in range(4):
        St.line(bx - 7 + k * 4, 212, bx - 10 + k * 6, 250, P['m0'])
    St.rect(bx - 6, 207, bx + 6, 209, P['g1'])  # đai vàng
    # đầu, tóc, vương miện tia nắng
    St.disc(bx, 189, 5, P['m1'])
    St.disc(bx + 1, 190, 3.5, P['m0'])
    for k in range(7):
        a = math.pi + k / 6 * math.pi
        St.line(bx + math.cos(a) * 6, 186 + math.sin(a) * 6, bx + math.cos(a) * 10, 186 + math.sin(a) * 10, P['g1'])
    # hai tay nâng đĩa nắng
    St.line(bx - 4, 200, bx - 13, 176, P['m1'], 3)
    St.line(bx + 4, 200, bx + 13, 176, P['m0'], 3)
    sun_disc(St, bx, 166, 9, P, rays=12)
    # viền tối bao tượng
    out = Layer(W, H)
    for y in range(140, H):
        for x in range(bx - 30, bx + 30):
            if not St.a(x, y) and any(St.a(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                c = St.get(x + 1, y)
                if c[3] and c[:3] in (P['g1'][:3], P['g2'][:3], P['g0'][:3], P['g3'][:3]):
                    continue
                out.put(x, y, P['sh0'])
    paste(img, out)
    paste(img, St)
    glow(img, bx, 166, 34, P['g3'], 0.55)

    # ---- phải: tháp tiêm bia, nghi thiên cầu, lư lửa
    Ob = Layer(W, H)
    ox = 600
    Ob.poly([(ox - 12, FLOOR + 2), (ox + 12, FLOOR + 2), (ox + 8, 70), (ox - 8, 70)], P['m1'])
    Ob.poly([(ox + 2, FLOOR + 2), (ox + 12, FLOOR + 2), (ox + 8, 70), (ox + 2, 70)], P['m0'])
    Ob.poly([(ox - 8, 70), (ox + 8, 70), (ox, 56)], P['g1'])
    Ob.poly([(ox, 56), (ox + 8, 70), (ox, 70)], P['g0'])
    Ob.line(ox - 12, FLOOR + 2, ox - 8, 70, P['ink'])
    Ob.line(ox + 12, FLOOR + 2, ox + 8, 70, P['ink'])
    sun_disc(Ob, ox, 120, 6, P, rays=8)
    for k in range(6):  # chữ khắc
        Ob.rect(ox - 3, 150 + k * 16, ox + 3, 152 + k * 16, P['sh1'])
        Ob.rect(ox - 1, 156 + k * 16, ox + 1, 160 + k * 16, P['sh1'])
    paste(img, Ob)

    Ar = Layer(W, H)
    ax, ay, R = 500, 214, 30
    # bệ
    Ar.rect(ax - 6, ay + R - 2, ax + 6, FLOOR - 14, P['g0'])
    Ar.rect(ax - 4, ay + R - 2, ax - 2, FLOOR - 14, P['g2'])
    Ar.rect(ax - 22, FLOOR - 14, ax + 22, FLOOR + 4, P['m0'])
    Ar.rect(ax - 22, FLOOR - 14, ax + 22, FLOOR - 11, P['m2'])
    Ar.rect(ax - 24, FLOOR, ax + 24, FLOOR + 5, P['sh1'])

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
    ring(R * 0.32, R, 0.2, P['g1'], P['g0'], 1)
    ring(R * 0.8, R * 0.8 * 0.5, -0.5, P['g2'], P['g0'], 1)
    Ar.line(ax - R - 6, ay + 14, ax + R + 6, ay - 14, P['g0'], 2)
    Ar.disc(ax, ay, 6, P['g0'])
    Ar.disc(ax, ay, 5, P['g1'])
    Ar.disc(ax - 1, ay - 1, 3, P['g2'])
    Ar.put(ax - 2, ay - 2, P['g3'])
    paste(img, Ar)
    glow(img, ax, ay, 46, P['g3'], 0.35)

    # lư lửa thái dương phía trước bên phải
    Br = Layer(W, H)
    bx2, by2 = 556, FLOOR + 18
    Br.poly([(bx2 - 16, by2 - 26), (bx2 + 16, by2 - 26), (bx2 + 9, by2 - 12), (bx2 - 9, by2 - 12)], P['g0'])
    Br.rect(bx2 - 17, by2 - 28, bx2 + 17, by2 - 25, P['g1'])
    Br.rect(bx2 - 17, by2 - 28, bx2 + 17, by2 - 27, P['g2'])
    Br.rect(bx2 - 3, by2 - 12, bx2 + 3, by2, P['g0'])
    Br.rect(bx2 - 10, by2 - 2, bx2 + 10, by2 + 2, P['g0'])
    Br.rect(bx2 - 10, by2 - 2, bx2 + 10, by2 - 1, P['g1'])
    rnd = random.Random(9)
    for k in range(60):
        fx = bx2 + rnd.gauss(0, 6)
        fy = by2 - 29 - abs(rnd.gauss(0, 9)) - (8 - abs(fx - bx2)) * 0.8
        c = P['g3'] if abs(fx - bx2) < 3 and fy > by2 - 42 else P['g2'] if abs(fx - bx2) < 6 else P['g1']
        Br.put(fx, fy, c)
        Br.put(fx, fy + 1, c)
    paste(img, Br)
    glow(img, bx2, by2 - 36, 30, P['g3'], 0.6)

    # ---- nền sân cẩm thạch khảm chỉ vàng
    F = Layer(W, H)
    for y in range(FLOOR, H):
        t = (y - FLOOR) / (H - FLOOR)
        for x in range(W):
            c = P['m1'] if bay(x, y) < 0.55 + 0.4 * t else P['m0']
            F.put(x, y, c)
    F.rect(0, FLOOR, W, FLOOR + 1, P['m2'])
    F.rect(0, FLOOR + 1, W, FLOOR + 2, P['sh1'])
    # đường khảm hội tụ về tâm (phối cảnh)
    vx, vy = 320, 150
    for k in range(-14, 15):
        x_bot = 320 + k * 58
        for y in range(FLOOR + 2, H):
            t = (y - vy) / (H - vy)
            x = vx + (x_bot - vx) * t
            F.put(x, y, P['sh1'] if k % 3 else P['g1'])
    # vòng khảm mặt trời lớn dưới chân bàn
    for k in range(720):
        a = math.radians(k / 2)
        for rx, ry, c in ((250, 34, P['g1']), (200, 26, P['g0']), (300, 44, P['sh1'])):
            x = 320 + math.cos(a) * rx
            y = H + 4 + math.sin(a) * ry
            if y >= FLOOR + 3:
                F.put(x, y, c)
    # bậc thềm trước
    F.rect(0, H - 10, W, H - 9, P['m2'])
    F.rect(0, H - 9, W, H, P['m0'])
    for x in range(0, W, 24):
        F.rect(x, H - 9, x + 1, H, P['sh1'])
    paste(img, F)

    # bóng đổ của cột lên sân (chéo về phải vì nắng ở trái)
    sh = img.load()
    for x0 in (8, 54, 106, 150, 196, 500, 600):
        for y in range(FLOOR + 3, H - 10):
            d = y - FLOOR
            for x in range(x0 + d // 2, x0 + d // 2 + 10):
                if 0 <= x < W and bay(x, y) < 0.4:
                    sh[x, y] = mix(sh[x, y], P['sh1'], 0.45)

    # di vật rơi trên sân (sprite của chính skin)
    prop(img, 'broken-astrolabe', 30, 318)
    prop(img, 'solar-halberd', 228, 308, flip=True)
    prop(img, 'golden-wing-relic', 452, 320)
    prop(img, 'broken-scepter', 596, 316)
    return img


# ------------------------------------------------------------------ Đêm

def night():
    P = MOON
    img = Image.new('RGBA', (W, H))
    sky = [hx('#04060d'), P['ink'], hx('#0a1022'), P['sh0'], hx('#132038'), P['sh1'], hx('#22345a')]
    gradient(img, sky, 0, 268)

    px = img.load()
    rnd = random.Random(21)
    # dải ngân hà chéo
    for y in range(0, 260):
        for x in range(W):
            d = abs((y - 30) - (x - 40) * 0.36) / 46
            dens = max(0, 1 - d * d) * 0.55 * (0.6 + 0.4 * math.sin(x / 23 + y / 17))
            if bay(x, y) < dens:
                px[x, y] = mix(px[x, y], P['o0'], 0.6)
            if bay(x + 1, y + 2) < dens * 0.35:
                px[x, y] = mix(px[x, y], P['o1'], 0.5)
    # sao
    for _ in range(520):
        x, y = rnd.randrange(W), rnd.randrange(250)
        px[x, y] = P['o2'] if rnd.random() < 0.7 else P['l3']
    for _ in range(26):
        x, y = rnd.randrange(8, W - 8), rnd.randrange(8, 220)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            px[x + dx, y + dy] = P['l3'] if (dx, dy) == (0, 0) else P['l2']
    # chòm sao nối mảnh (trên trái và phải, tránh giữa)
    L = Layer(W, H)
    for pts in (((150, 40), (176, 30), (206, 46), (196, 72), (226, 86)), ((410, 150), (440, 136), (468, 150), (452, 176))):
        for (a, b) in zip(pts, pts[1:]):
            n = int(math.hypot(b[0] - a[0], b[1] - a[1]))
            for i in range(0, n, 2):
                L.put(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, P['o0'])
        for p in pts:
            L.disc(p[0], p[1], 1.5, P['l3'])
    paste(img, L)

    # trăng khuyết lớn phải trên
    mx, my, mr = 524, 64, 26
    glow(img, mx, my, 110, P['l1'], 0.55)
    glow(img, mx, my, 56, P['l2'], 0.6)
    M = Layer(W, H)
    M.disc(mx, my, mr, P['l3'])
    M.disc(mx - 4, my + 3, mr - 4, hx('#cfeaff'))
    # khoét để thành trăng khuyết
    for y in range(my - mr - 2, my + mr + 3):
        for x in range(mx - mr - 2, mx + mr + 3):
            if (x - (mx + 11)) ** 2 + (y - (my - 6)) ** 2 < (mr - 3) ** 2:
                M.put(x, y, (0, 0, 0, 0))
    for (cx, cy, r) in ((mx - 14, my + 8, 3), (mx - 8, my + 16, 2), (mx - 18, my - 4, 2)):
        M.disc(cx, cy, r, P['o2'])
    paste(img, M)

    # núi xa và đền xa
    far = Layer(W, H)
    from scene_px import hills
    hills(far, 252, (10, 5), (60, 23), P['sh1'], 5)
    paste(img, far)
    far2 = Layer(W, H)
    hills(far2, 266, (6, 3), (41, 17), P['sh0'], 8)
    for (x, w, h) in ((388, 28, 26), (232, 24, 20)):
        far2.rect(x, 262 - h, x + w, 268, P['sh0'])
    far2.disc(402, 236, 13, P['sh0'])
    far2.disc(402, 223, 2, P['l2'])
    paste(img, far2)
    fog(img, P['o0'], 262, 12, 0.55, seed=2, wave=3)

    # ---- trái: tháp quan sát vòm hắc diệu, kính thiên văn, đèn trăng
    T = Layer(W, H)
    tx0, tx1 = 14, 104
    top = 112
    for y in range(top, FLOOR + 6):
        for x in range(tx0, tx1):
            u = (x - tx0) / (tx1 - tx0)
            lit = 0.2 + 0.8 * (u ** 1.5)  # trăng ở phải: mặt phải sáng
            c = P['o1'] if bay(x, y) < lit - 0.5 else P['o0'] if bay(x, y) < lit + 0.1 else P['sh1']
            T.put(x, y, c)
    for y in range(top, FLOOR + 6, 10):  # mạch đá
        T.line(tx0, y, tx1 - 1, y, P['sh0'])
        off = 0 if (y // 10) % 2 else 9
        for x in range(tx0 + off, tx1, 18):
            T.line(x, y, x, y + 9, P['sh0'])
    T.line(tx0 - 1, top, tx0 - 1, FLOOR + 6, P['ink'])
    T.line(tx1, top, tx1, FLOOR + 6, P['ink'])
    # cửa vòm phát sáng
    T.rect(46, 230, 72, FLOOR + 6, P['ink'])
    T.disc(59, 230, 13, P['ink'])
    T.rect(49, 232, 69, FLOOR + 6, P['l0'])
    T.disc(59, 232, 10, P['l0'])
    T.rect(52, 236, 66, FLOOR + 6, P['l1'])
    T.disc(59, 236, 7, P['l1'])
    T.line(59, 226, 59, FLOOR + 6, P['l2'])
    # cửa sổ tròn
    T.disc(59, 160, 8, P['ink'])
    T.disc(59, 160, 6, P['l1'])
    T.disc(57, 158, 3, P['l3'])
    # gờ và vòm
    T.rect(tx0 - 6, top - 6, tx1 + 6, top, P['o1'])
    T.rect(tx0 - 6, top - 6, tx1 + 6, top - 5, P['o2'])
    T.rect(tx0 - 6, top - 1, tx1 + 6, top, P['ink'])
    dcx, dcy, dr = (tx0 + tx1) // 2, top - 6, 44
    for y in range(int(dcy - dr), int(dcy)):
        for x in range(int(dcx - dr), int(dcx + dr)):
            if (x - dcx) ** 2 + (y - dcy) ** 2 <= dr * dr:
                u = (x - (dcx - dr)) / (2 * dr)
                c = P['o2'] if bay(x, y) < u * 0.9 - 0.25 else P['o1'] if bay(x, y) < u + 0.2 else P['o0']
                if abs(x - (dcx + 8)) < 5:  # khe mở
                    c = P['ink']
                T.put(x, y, c)
    for k in range(1, 4):  # sườn vòm
        for a in range(180, 361, 1):
            r = math.radians(a)
            x = dcx + math.cos(r) * dr * (k / 4)
            y = dcy + math.sin(r) * dr
            T.put(x, y, P['sh1'])
    # kính thiên văn đồng chĩa lên trăng
    T.line(dcx + 6, dcy - 22, dcx + 52, dcy - 56, hx('#8a5c36'), 6)
    T.line(dcx + 6, dcy - 24, dcx + 52, dcy - 58, hx('#c7995e'), 2)
    T.line(dcx + 48, dcy - 53, dcx + 56, dcy - 59, MOON['gold'], 8)
    T.disc(dcx + 8, dcy - 20, 4, hx('#cf7920'))
    paste(img, T)
    glow(img, 59, 260, 30, P['l2'], 0.5)

    # đèn trăng treo trên cột sắt cong
    Lm = Layer(W, H)
    Lm.line(140, FLOOR + 4, 140, 196, P['o0'], 3)
    Lm.line(140, 196, 160, 186, P['o0'], 2)
    Lm.line(160, 186, 166, 192, P['o0'], 1)
    Lm.rect(161, 192, 172, 206, P['o1'])
    Lm.rect(163, 194, 170, 204, P['l2'])
    Lm.rect(165, 195, 168, 201, P['l3'])
    Lm.rect(160, 191, 173, 193, P['ink'])
    Lm.rect(160, 206, 173, 208, P['ink'])
    Lm.rect(134, FLOOR, 147, FLOOR + 5, P['o1'])
    paste(img, Lm)
    glow(img, 166, 200, 28, P['l2'], 0.7)

    # ---- phải: tượng Nữ thần Mặt Trăng nâng trăng khuyết, đứng trên bệ cạnh hồ
    St = Layer(W, H)
    sx = 566
    St.rect(sx - 22, 248, sx + 22, FLOOR + 6, P['o0'])
    St.rect(sx - 22, 248, sx + 22, 251, P['o2'])
    St.rect(sx + 6, 251, sx + 22, FLOOR + 6, P['o1'])
    St.rect(sx - 12, 262, sx + 12, 265, P['l1'])
    St.poly([(sx - 7, 168), (sx + 7, 168), (sx + 18, 248), (sx - 18, 248)], P['o1'])
    St.poly([(sx, 168), (sx + 7, 168), (sx + 18, 248), (sx + 4, 248)], P['o2'])
    for k in range(5):
        St.line(sx - 10 + k * 5, 186, sx - 14 + k * 7, 246, P['o0'])
    St.rect(sx - 8, 182, sx + 8, 184, P['l2'])
    St.disc(sx, 158, 7, P['o1'])
    St.disc(sx + 2, 157, 5, P['o2'])
    # tóc dài
    St.poly([(sx - 7, 156), (sx - 3, 154), (sx - 6, 196), (sx - 11, 192)], P['o0'])
    # tay nâng
    St.line(sx - 5, 172, sx - 14, 136, P['o1'], 3)
    St.line(sx + 5, 172, sx + 14, 136, P['o2'], 3)
    # trăng khuyết trên tay
    cx, cy, r = sx, 122, 15
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r and (x - cx) ** 2 + (y - (cy - 6)) ** 2 > (r - 2) ** 2:
                St.put(x, y, P['l3'] if y > cy + 6 else P['l2'])
    # viền tối
    out = Layer(W, H)
    for y in range(100, H):
        for x in range(sx - 40, sx + 40):
            if not St.a(x, y) and any(St.a(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                out.put(x, y, P['ink'])
    paste(img, out)
    paste(img, St)
    glow(img, cx, cy + 4, 40, P['l2'], 0.6)

    # trụ đá gãy bên phải xa, kích cỡ nhỏ
    Ru = Layer(W, H)
    for (x, top_, w) in ((470, 214, 12), (622, 150, 16)):
        for y in range(top_, FLOOR + 4):
            for xx in range(x - w // 2, x + w // 2):
                u = (xx - (x - w // 2)) / w
                Ru.put(xx, y, P['o1'] if bay(xx, y) < u - 0.2 else P['o0'] if bay(xx, y) < u + 0.4 else P['sh1'])
        rr = random.Random(x)
        for xx in range(x - w // 2, x + w // 2):
            for y in range(top_, top_ + rr.randint(0, 6)):
                Ru.put(xx, y, (0, 0, 0, 0))
    paste(img, Ru)

    # ---- hồ gương và bờ hắc diệu
    F = Layer(W, H)
    for y in range(FLOOR, H):
        for x in range(W):
            F.put(x, y, P['sh0'] if bay(x, y) < 0.5 else P['ink'])
    F.rect(0, FLOOR, W, FLOOR + 2, P['o1'])
    F.rect(0, FLOOR, W, FLOOR + 1, P['o2'])
    paste(img, F)
    # mặt hồ: phản chiếu bầu trời và trăng (lật ngược, mờ, gợn sóng)
    pool_top, pool_bot = FLOOR + 6, H - 12
    src = img.copy().load()
    px = img.load()
    for y in range(pool_top, pool_bot):
        k = y - pool_top
        sy = FLOOR - 4 - k * 3
        wob = int(math.sin(y * 0.9) * 2)
        for x in range(30, W - 30):
            if sy < 0:
                c = P['sh0']
            else:
                c = src[min(W - 1, max(0, x + wob)), sy]
            c = mix(c, P['sh0'], 0.45)
            if (y + x // 7) % 5 == 0 and bay(x, y) < 0.5:
                c = mix(c, P['l1'], 0.35)
            px[x, y] = c
    # vệt trăng trên mặt hồ
    for y in range(pool_top, pool_bot):
        half = 3 + (y - pool_top) * 0.35
        for x in range(int(mx - half), int(mx + half)):
            if (y // 2) % 2 == 0 and bay(x, y) < 0.7:
                px[x, y] = P['l2'] if abs(x - mx) < half * 0.5 else P['l1']
    # gờ hồ khảm bạc hình trăng khuyết
    Ed = Layer(W, H)
    Ed.rect(0, pool_top - 2, W, pool_top, P['o0'])
    Ed.rect(0, pool_bot, W, H, P['o0'])
    Ed.rect(0, pool_bot, W, pool_bot + 1, P['o2'])
    Ed.rect(0, pool_top - 2, 30, H, P['o0'])
    Ed.rect(W - 30, pool_top - 2, W, H, P['o0'])
    for x in range(14, W, 48):
        Ed.disc(x, pool_bot + 6, 3, P['l2'])
        Ed.disc(x + 2, pool_bot + 5, 3, P['o0'])
    paste(img, Ed)

    # tinh thể sao và di vật trên bờ
    prop(img, 'star-crystal', -4, 312)
    prop(img, 'lunar-glaive', 516, 262, flip=True)
    prop(img, 'shattered-astrolabe', 150, 266)
    prop(img, 'fallen-crescent', 610, 312)
    fog(img, P['o1'], H - 30, 18, 0.35, seed=9, wave=4)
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
