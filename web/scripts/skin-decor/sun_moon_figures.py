"""Hình lớn cho nền trang Sun & Moon: hai tượng nữ thần, ngôi nhà nhỏ của Nguyệt thần, người hành hương, chim.

Tượng là thiết kế riêng của WeirdChess, vẽ pixel tay bằng hình học:
- Tượng Nhật thần: nữ thần đứng trên bệ ba tầng, đôi cánh vàng xoè, hai tay nâng đĩa mặt trời, quầng tia sau đầu.
- Tượng Nguyệt thần: trụ hắc diệu chân ba sừng, chén đá loe miệng ôm ngọn lửa trăng, trên là vầng trăng khuyết
  hình nôi, nữ thần quỳ trong lòng trăng chắp tay cầu nguyện, tóc dài buông qua mép trăng.
"""
import math
import random
from scene_px import Layer, hx, mix, bay, glow


def outline(L, c, keep=None):
    """Viền 1 điểm ảnh quanh phần đã vẽ của một lớp (4 hướng)."""
    out = Layer(L.w, L.h)
    for y in range(L.h):
        for x in range(L.w):
            if L.a(x, y):
                continue
            if L.a(x + 1, y) or L.a(x - 1, y) or L.a(x, y + 1) or L.a(x, y - 1):
                out.put(x, y, c)
    return out


def ellipse(L, cx, cy, rx, ry, c):
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            if ((x - cx + 0.5) / rx) ** 2 + ((y - cy + 0.5) / ry) ** 2 <= 1:
                L.put(x, y, c)


def shade_x(L, x0, x1, y0, y1, cols, light=0.25):
    """Tô lại phần đã vẽ trong khung theo độ sáng hình trụ (sáng ở phía `light`, 0 là trái, 1 là phải)."""
    n = len(cols) - 1
    for y in range(y0, y1):
        for x in range(x0, x1):
            if not L.a(x, y):
                continue
            u = (x - x0) / max(1, x1 - x0 - 1)
            t = 1 - min(1, abs(u - light) * 1.6)
            t = max(0, min(0.999, t)) * n
            i = int(t)
            f = t - i
            L.put(x, y, cols[min(n, i + 1)] if bay(x, y) < f else cols[i])


# ------------------------------------------------------------------ người và chim

def person(L, x, y, robe, trim, skin, hair, kneel=False, face=1, carry=None, ink=None):
    """Người hành hương nhỏ, chân ở (x, y). Cao 13 điểm ảnh khi đứng, 9 khi quỳ. face: 1 nhìn phải, -1 nhìn trái."""
    ink = ink or hx('#2e1b13')
    P = Layer(L.w, L.h)
    if kneel:
        P.rect(x - 3, y - 5, x + 3, y, robe)        # thân quỳ
        P.rect(x - 3 + (2 if face > 0 else -1), y - 2, x + 3 + (2 if face > 0 else -1), y, robe)
        P.rect(x - 2, y - 5, x + 2, y - 4, trim)
        P.disc(x + face, y - 7, 2, skin)
        P.rect(x - 1, y - 9, x + 2, y - 7, hair)
        P.put(x + 2 * face, y - 5, skin)              # tay chắp
    else:
        P.poly([(x - 2, y - 9), (x + 2, y - 9), (x + 3, y), (x - 3, y)], robe)
        P.rect(x - 2, y - 6, x + 3, y - 5, trim)
        P.line(x - 3, y - 1, x + 3, y - 1, trim)
        P.disc(x + 0.5, y - 11, 2, skin)
        P.rect(x - 1, y - 13, x + 2, y - 11, hair)
        P.put(x - face, y - 11, hair)
        P.put(x + 3 * face, y - 7, skin)
        if carry == 'banner':
            P.line(x + 3 * face, y - 20, x + 3 * face, y - 1, ink)
            P.rect(x + 3 * face + (1 if face > 0 else -6), y - 20, x + 3 * face + (6 if face > 0 else -1), y - 13, trim)
            P.put(x + 3 * face + (3 if face > 0 else -3), y - 17, hx('#fff9cc'))
        if carry == 'basket':
            P.rect(x + 2 * face - 1, y - 9, x + 2 * face + 3, y - 6, hx('#cf7920'))
    L.img.alpha_composite(outline(P, ink).img)
    L.img.alpha_composite(P.img)


def bird(L, x, y, c, flap=0):
    """Chim câu nhỏ 5 điểm ảnh, cánh lên (flap 0) hoặc xuống (1)."""
    if flap == 0:
        for p in ((-2, -1), (-1, 0), (0, 0), (1, 0), (2, -1)):
            L.put(x + p[0], y + p[1], c)
    else:
        for p in ((-2, 1), (-1, 0), (0, 0), (1, 0), (2, 1)):
            L.put(x + p[0], y + p[1], c)


# ------------------------------------------------------------------ tượng Nhật thần

def sun_statue(img, cx, ground, P):
    """Tượng Nhật thần cao khoảng 170 điểm ảnh, chân bệ ở (cx, ground)."""
    S = Layer(img.width, img.height)
    marble = [P['sh1'], P['m0'], P['m1'], P['m2']]
    gold = [P['g0'], P['g1'], P['g2'], P['g3']]

    # ---- bệ ba tầng
    S.rect(cx - 34, ground - 9, cx + 34, ground, P['m0'])
    S.rect(cx - 30, ground - 13, cx + 30, ground - 9, P['g1'])
    S.rect(cx - 26, ground - 44, cx + 26, ground - 13, P['m1'])
    S.rect(cx - 30, ground - 50, cx + 30, ground - 44, P['g1'])
    S.rect(cx - 32, ground - 53, cx + 32, ground - 50, P['m2'])
    shade_x(S, cx - 34, cx + 35, ground - 53, ground, marble, light=0.3)
    for (y0, y1) in ((ground - 13, ground - 9), (ground - 50, ground - 44)):
        for y in range(y0, y1):
            for x in range(cx - 32, cx + 32):
                if S.a(x, y):
                    u = (x - cx + 32) / 64
                    S.put(x, y, gold[2] if y == y0 else gold[1] if u < 0.6 else gold[0])
    # phù điêu mặt trời trên thân bệ
    ec = ground - 29
    for k in range(12):
        a = k / 12 * 2 * math.pi
        S.line(cx + math.cos(a) * 6, ec + math.sin(a) * 6, cx + math.cos(a) * 11, ec + math.sin(a) * 11, gold[1])
    S.disc(cx, ec, 6, gold[0])
    S.disc(cx, ec, 5, gold[1])
    S.disc(cx - 1, ec - 1, 3, gold[2])
    for dx in (-21, 21):
        S.rect(cx + dx - 1, ground - 42, cx + dx + 1, ground - 15, P['g1'])
    top = ground - 53

    # ---- đôi cánh xoè (vẽ trước thân): khung cánh, ba lớp lông, lông chính toả xuống
    W = Layer(img.width, img.height)
    sh_y = top - 62  # vai
    shape = [(0, 0), (10, -16), (24, -32), (40, -44), (56, -50), (52, -40), (50, -28), (46, -14), (40, -2), (32, 10), (22, 18), (12, 16), (4, 8)]
    for side in (-1, 1):
        pts = [(cx + side * (3 + px), sh_y + 6 + py) for px, py in shape]
        W.poly(pts, gold[1])
        # lông chính: dải toả từ gốc cánh ra mép ngoài, xen màu
        for k in range(9):
            u = k / 8
            ex, ey = shape[4 + int(u * 7.99)] if k < 8 else shape[11]
            tx = cx + side * (3 + ex)
            ty = sh_y + 6 + ey
            W.line(cx + side * (8 + u * 6), sh_y + 2 + u * 4, tx, ty, gold[0])
        # mép lông chính răng cưa
        for k in range(len(shape) - 5):
            (ax, ay), (bx, by) = shape[4 + k], shape[5 + k]
            for t in range(0, 8, 3):
                u = t / 8
                W.disc(cx + side * (3 + ax + (bx - ax) * u), sh_y + 6 + ay + (by - ay) * u + 1, 2, gold[1])
        # lớp lông phủ (sáng hơn) ở nửa trên cánh
        cov = [(0, 0), (10, -16), (24, -32), (40, -44), (38, -34), (30, -22), (20, -10), (10, 0)]
        W.poly([(cx + side * (3 + px), sh_y + 6 + py) for px, py in cov], gold[2])
        cov2 = [(0, 0), (10, -16), (22, -28), (18, -18), (10, -8)]
        W.poly([(cx + side * (3 + px), sh_y + 6 + py) for px, py in cov2], gold[3])
        # vảy lông nhỏ trên lớp phủ
        for k in range(6):
            u = k / 5
            W.put(cx + side * (3 + 8 + u * 26), sh_y + 6 - 8 - u * 24, gold[1])
            W.put(cx + side * (3 + 12 + u * 24), sh_y + 6 - 4 - u * 22, gold[1])
    img.alpha_composite(outline(W, P['g0']).img)
    img.alpha_composite(W.img)

    # ---- thân: váy dài xoè, dải lụa
    B = Layer(img.width, img.height)
    B.poly([(cx - 6, sh_y + 2), (cx + 6, sh_y + 2), (cx + 9, sh_y + 22), (cx + 17, top), (cx - 17, top), (cx - 9, sh_y + 22)], P['m1'])
    shade_x(B, cx - 17, cx + 18, sh_y, top + 1, marble, light=0.3)
    for k in range(-3, 4):  # nếp váy
        B.line(cx + k * 2, sh_y + 26, cx + k * 4.6, top - 1, P['m0'] if k > 0 else P['sh1'])
    B.rect(cx - 8, sh_y + 18, cx + 9, sh_y + 21, gold[1])     # đai
    B.rect(cx - 8, sh_y + 18, cx + 9, sh_y + 19, gold[2])
    B.line(cx + 2, sh_y + 21, cx + 6, top - 6, gold[1])       # dải lụa buông
    B.line(cx + 3, sh_y + 21, cx + 8, top - 10, gold[0])
    B.line(cx - 5, sh_y + 3, cx + 5, sh_y + 3, gold[2])  # cổ áo
    # tay nâng
    for sd, c in ((-1, P['m0']), (1, P['sh1'])):
        B.line(cx + sd * 6, sh_y + 3, cx + sd * 15, sh_y - 12, c, 4)
        B.line(cx + sd * 15, sh_y - 12, cx + sd * 8, sh_y - 30, c, 3)
        B.line(cx + sd * 14, sh_y - 12, cx + sd * 8, sh_y - 29, P['m2'] if sd < 0 else P['m0'])
    for sd in (-1, 1):
        B.rect(cx + sd * 13 - 1, sh_y - 9, cx + sd * 13 + 2, sh_y - 7, gold[1])  # vòng tay
    # đầu và tóc: búi tóc, hai lọn buông xuống vai
    hy = sh_y - 7
    B.rect(cx - 2, sh_y - 4, cx + 3, sh_y + 4, P['m0'])   # cổ
    B.rect(cx - 7, sh_y + 1, cx + 8, sh_y + 5, P['m1'])   # vai
    for side in (-1, 1):
        B.line(cx + side * 4, hy - 1, cx + side * 6, sh_y + 6, P['m0'], 2)
    B.disc(cx, hy, 5, P['m2'])
    B.disc(cx, hy - 2, 5, P['m0'])
    B.rect(cx - 5, hy - 2, cx + 6, hy - 1, P['m0'])
    B.disc(cx, hy - 7, 2.5, P['m0'])
    # vương miện: vòng vàng liền khối có ba mũi tia
    for x in range(cx - 6, cx + 7):
        for y in range(hy - 10, hy - 2):
            d = math.hypot(x - cx, (y - (hy - 2)) * 1.2)
            if 5 <= d <= 7 and y <= hy - 3:
                B.put(x, y, gold[2] if x < cx + 2 else gold[1])
    for dx, h in ((-4, 3), (0, 5), (4, 3)):
        B.line(cx + dx, hy - 9, cx + dx, hy - 9 - h, gold[2])
    img.alpha_composite(outline(B, P['ink']).img)
    img.alpha_composite(B.img)

    # ---- quầng tia và đĩa mặt trời trên tay
    H = Layer(img.width, img.height)
    sx, sy = cx, sh_y - 40
    for k in range(20):
        a = k / 20 * 2 * math.pi
        L1 = 14 if k % 2 == 0 else 11
        H.line(sx + math.cos(a) * 9, sy + math.sin(a) * 9, sx + math.cos(a) * L1, sy + math.sin(a) * L1, gold[2] if k % 2 == 0 else gold[1])
    H.disc(sx, sy, 9, gold[0])
    H.disc(sx, sy, 8, gold[1])
    H.disc(sx - 1, sy - 1, 6, gold[2])
    H.disc(sx - 2, sy - 2, 3, gold[3])
    img.alpha_composite(H.img)

    # ---- bệ đỡ: viền mực
    img.alpha_composite(outline(S, P['ink']).img)
    img.alpha_composite(S.img)
    return sx, sy


# ------------------------------------------------------------------ tượng Nguyệt thần

def crack(L, x, y, length, ang, c, rnd, branch=True):
    """Vết nứt gấp khúc."""
    for _ in range(length):
        L.put(x, y, c)
        ang += rnd.uniform(-0.6, 0.6)
        x += math.cos(ang)
        y += math.sin(ang)
        if branch and rnd.random() < 0.08:
            crack(L, x, y, length // 3, ang + rnd.choice((-1, 1)) * 0.9, c, rnd, False)


def chip(L, x0, y0, x1, y1, rnd, n=6):
    """Sứt mẻ góc và mép một khối đá (xoá vài điểm ảnh)."""
    for (cx, cy) in ((x0, y0), (x1 - 1, y0), (x0, y1 - 1), (x1 - 1, y1 - 1)):
        r = rnd.randint(0, 2)
        for dy in range(r + 1):
            for dx in range(r + 1 - dy):
                L.put(cx + (dx if cx == x0 else -dx), cy + (dy if cy == y0 else -dy), (0, 0, 0, 0))
    for _ in range(n):
        ex = rnd.randint(x0, x1 - 1)
        ey = y0 if rnd.random() < 0.5 else y1 - 1
        L.put(ex, ey, (0, 0, 0, 0))
        L.put(ex + 1, ey, (0, 0, 0, 0))


def moon_statue(img, cx, ground, M):
    """Tượng Nguyệt thần kiểu di tích: bệ và trụ đá cũ nứt nẻ, rêu bám, chén đá sứt;
    trên là vầng trăng khuyết dựng đứng, nữ thần ngồi giữa lòng trăng. Trả về tâm trăng và đỉnh chén."""
    rnd = random.Random(77)
    st = [hx('#1b2236'), hx('#2f3a52'), hx('#47546e'), hx('#66738c'), hx('#8a96ad')]
    moss = [hx('#1f4d4a'), hx('#2f6d62'), hx('#4a8f78')]
    gold_old = hx('#9a7a3e')
    S = Layer(img.width, img.height)

    def block(x0, y0, x1, y1, light=0.7):
        S.rect(x0, y0, x1, y1, st[2])
        for y in range(y0, y1):
            for x in range(x0, x1):
                u = (x - x0) / max(1, x1 - x0 - 1)
                t = u if light > 0.5 else 1 - u
                v = 0.25 + t * 0.6 + rnd.uniform(-0.12, 0.12)
                c = st[3] if bay(x, y) < v - 0.35 else st[2] if bay(x, y) < v + 0.2 else st[1]
                S.put(x, y, c)
        S.rect(x0, y0, x1, y0 + 1, st[4])
        S.rect(x0, y1 - 1, x1, y1, st[0])
        chip(S, x0, y0, x1, y1, rnd)

    # ---- bệ hai tầng ghép từ khối đá lớn
    for i, (x0, x1) in enumerate(((cx - 34, cx - 12), (cx - 12, cx + 12), (cx + 12, cx + 34))):
        block(x0, ground - 12, x1, ground)
    for x0, x1 in ((cx - 25, cx - 2), (cx - 2, cx + 25)):
        block(x0, ground - 22, x1, ground - 12)
    # ---- trụ: các trống đá chồng lệch nhau
    top = ground - 110
    y = ground - 22
    k = 0
    while y > top:
        h = 13 if k % 2 == 0 else 11
        half = 12 - k * 0.35
        off = rnd.choice((-1, 0, 1))
        block(int(cx - half + off), y - h, int(cx + half + off), y)
        y -= h
        k += 1
    # khắc trăng khuyết đã mờ trên trống giữa
    ey = ground - 62
    for yy in range(ey - 6, ey + 7):
        for xx in range(cx - 6, cx + 7):
            if (xx - cx) ** 2 + (yy - ey) ** 2 <= 30 and (xx - cx - 2) ** 2 + (yy - ey + 1) ** 2 > 18:
                S.put(xx, yy, gold_old if bay(xx, yy) < 0.55 else st[1])
    # ---- chén đá loe, mép sứt một miếng
    by = top
    S.poly([(cx - 10, by + 1), (cx + 10, by + 1), (cx + 30, by - 13), (cx - 30, by - 13)], st[2])
    for yy in range(by - 13, by + 2):
        for xx in range(cx - 30, cx + 31):
            if S.a(xx, yy):
                u = (xx - cx + 30) / 60
                S.put(xx, yy, st[3] if bay(xx, yy) < u - 0.2 else st[2] if bay(xx, yy) < u + 0.3 else st[1])
    ellipse(S, cx, by - 14, 33, 4, st[3])
    ellipse(S, cx, by - 15, 30, 3, st[0])
    for xx in range(cx - 33, cx + 34):
        S.put(xx, by - 11, gold_old if (xx // 3) % 3 == 0 else st[4])
    for yy in range(by - 19, by - 9):  # miếng sứt bên phải mép chén
        for xx in range(cx + 20, cx + 34):
            if (xx - (cx + 30)) ** 2 + (yy - (by - 17)) ** 2 < 26:
                S.put(xx, yy, (0, 0, 0, 0))
    # ---- vết nứt và rêu
    Cr = Layer(img.width, img.height)
    for (x, y, ln, ang) in ((cx - 4, ground - 104, 40, 1.4), (cx + 6, ground - 70, 26, 1.9), (cx - 20, ground - 20, 14, 0.4),
                            (cx + 18, ground - 10, 10, 2.5), (cx - 18, by - 10, 14, 0.6), (cx + 2, ground - 40, 18, 1.2)):
        crack(Cr, x, y, ln, ang, st[0], rnd)
    for y in range(Cr.h):
        for x in range(Cr.w):
            if Cr.a(x, y) and S.a(x, y):
                S.put(x, y, st[0])
                if S.a(x + 1, y) and not Cr.a(x + 1, y):
                    S.put(x + 1, y, st[3])
    for (mx0, my0, r) in ((cx - 12, ground - 30, 7), (cx - 10, ground - 84, 5), (cx - 26, ground - 6, 6), (cx + 26, ground - 4, 4), (cx - 22, by - 8, 4)):
        for yy in range(my0 - r, my0 + r):
            for xx in range(mx0 - r, mx0 + r):
                if S.a(xx, yy) and (xx - mx0) ** 2 + ((yy - my0) * 1.4) ** 2 < r * r and bay(xx, yy) < 0.75:
                    S.put(xx, yy, moss[1] if bay(xx + 1, yy) < 0.5 else moss[0] if yy > my0 else moss[2])
    img.alpha_composite(outline(S, M['ink']).img)
    img.alpha_composite(S.img)
    # mảnh đá rơi dưới chân
    R = Layer(img.width, img.height)
    for (x, y, w, h) in ((cx - 44, ground - 4, 7, 4), (cx + 38, ground - 3, 5, 3), (cx + 46, ground - 5, 8, 5), (cx - 52, ground - 2, 4, 2)):
        R.rect(x, y, x + w, y + h, st[2])
        R.rect(x, y, x + w, y + 1, st[3])
    img.alpha_composite(outline(R, M['ink']).img)
    img.alpha_composite(R.img)

    # ---- ngọn lửa trăng trong chén
    F = Layer(img.width, img.height)
    for _ in range(80):
        fx = cx + rnd.gauss(0, 5)
        fy = by - 16 - abs(rnd.gauss(0, 6)) - (6 - min(6, abs(fx - cx)))
        F.put(fx, fy, M['l3'] if abs(fx - cx) < 3 else M['l2'])
    img.alpha_composite(F.img)

    # ---- vầng trăng khuyết dựng đứng, lưng bên trái, hai mũi chỉ sang phải
    ice = [hx('#4f86c4'), hx('#8fbbe6'), hx('#c4e2fb'), M['l3']]
    C = Layer(img.width, img.height)
    R0 = 48
    mcx, mcy = cx - 4, by - 16 - R0 + 6
    icx, icy, ir = mcx + 22, mcy - 4, 41
    for y in range(mcy - R0, mcy + R0 + 1):
        for x in range(mcx - R0, mcx + R0 + 1):
            d_out = math.hypot(x - mcx, y - mcy)
            d_in = math.hypot(x - icx, y - icy)
            if d_out <= R0 and d_in > ir:
                e_out = R0 - d_out
                e_in = d_in - ir
                c = ice[1]
                if e_in < 2:
                    c = ice[3]
                elif e_out < 2:
                    c = ice[0]
                elif bay(x, y) < 0.35 + 0.45 * (1 - (x - (mcx - R0)) / (2 * R0)) * (1 - (y - (mcy - R0)) / (2 * R0) * 0.6):
                    c = ice[2]
                C.put(x, y, c)
    for (a0, a1, dr) in ((140, 160, 8), (190, 214, 12), (230, 246, 6)):  # vân pha lê
        for t in range(a0, a1):
            a = math.radians(t)
            rr = R0 - dr - (t - a0) * 0.2
            C.put(mcx + math.cos(a) * rr, mcy - math.sin(a) * rr, ice[0])
    glow(img, mcx + 6, mcy, 66, M['l2'], 0.45)
    glow(img, cx, by - 20, 24, M['l3'], 0.55)
    img.alpha_composite(outline(C, M['l0']).img)
    img.alpha_composite(C.img)

    # ---- nữ thần ngồi giữa lòng trăng, tay chắp, tóc buông theo lưng trăng
    G = Layer(img.width, img.height)
    gs = [hx('#4f7fbd'), hx('#8db8e3'), hx('#cde6fb'), hx('#f4fbff')]
    gold = [hx('#8a5c36'), hx('#cf7920'), M['gold'], hx('#ffda64')]
    fx = icx - 14
    seat = icy + int(math.sqrt(ir * ir - (fx - icx) ** 2)) - 1  # mép trong đáy lòng trăng
    # tóc dài buông sau lưng
    G.poly([(fx - 6, seat - 34), (fx + 5, seat - 34), (fx + 3, seat - 12), (fx - 10, seat - 6), (fx - 9, seat - 18)], gs[0])
    # váy quỳ xoè trên lòng trăng
    G.poly([(fx - 6, seat - 16), (fx + 6, seat - 16), (fx + 12, seat - 1), (fx - 12, seat - 1)], gs[1])
    ellipse(G, fx, seat - 1, 13, 3, gs[1])
    # thân
    G.poly([(fx - 6, seat - 28), (fx + 6, seat - 28), (fx + 5, seat - 15), (fx - 5, seat - 15)], gs[2])
    G.rect(fx - 7, seat - 28, fx + 7, seat - 25, gs[2])
    shade_x(G, fx - 13, fx + 14, seat - 29, seat + 3, gs, light=0.35)
    for k in (-8, -4, 0, 4, 8):
        G.line(fx + k * 0.4, seat - 14, fx + k * 1.3, seat - 1, gs[0])
    G.rect(fx - 5, seat - 17, fx + 6, seat - 15, M['l2'])
    # tay chắp
    G.line(fx - 6, seat - 26, fx - 1, seat - 20, gs[1], 2)
    G.line(fx + 6, seat - 26, fx + 1, seat - 20, gs[1], 2)
    G.poly([(fx - 1, seat - 25), (fx + 1, seat - 25), (fx + 2, seat - 19), (fx - 2, seat - 19)], gs[3])
    # đầu
    hy = seat - 33
    G.disc(fx, hy, 5, gs[3])
    G.disc(fx, hy - 2, 5, gs[1])
    G.rect(fx - 5, hy - 2, fx + 6, hy, gs[1])
    G.put(fx - 2, hy + 2, gs[0])
    G.put(fx + 2, hy + 2, gs[0])
    for y in range(hy - 13, hy - 4):
        for x in range(fx - 5, fx + 6):
            if (x - fx) ** 2 + (y - (hy - 8)) ** 2 <= 16 and (x - fx) ** 2 + (y - (hy - 10)) ** 2 > 9:
                G.put(x, y, gold[2])
    G.put(fx, hy - 6, M['l3'])
    img.alpha_composite(outline(G, hx('#203f70')).img)
    img.alpha_composite(G.img)
    return mcx, mcy, by


# ------------------------------------------------------------------ ngôi nhà của Nguyệt thần

def moon_house(img, ground, M):
    """Ngôi nhà đá lớn hình trăng khuyết dựng đứng (lưng bên trái, lòng trăng mở sang phải),
    viền ngói lam theo lưng trăng, chỉ vàng theo lòng trăng, cửa vòm ấm sáng ở chân.
    Trả về (cửa x, cửa y, đèn, [các cửa sổ])."""
    warm = [hx('#8a5c36'), hx('#cf7920'), M['gold'], hx('#ffda64'), hx('#fff9cc')]
    rnd = random.Random(4)
    Hs = Layer(img.width, img.height)
    ocx, ocy, R = 70, ground - 106, 112
    icx, icy, ir = ocx + 50, ocy - 8, 82
    tile = 8
    for y in range(ocy - R, ground):
        for x in range(-4, ocx + R + 1):
            d_out = math.hypot(x - ocx, y - ocy)
            d_in = math.hypot(x - icx, y - icy)
            if d_out > R or d_in <= ir:
                continue
            if R - d_out < tile:  # dải ngói theo lưng trăng
                ring = int(R - d_out)
                ang = math.atan2(y - ocy, x - ocx)
                seg = int((ang + math.pi) * R / 6)
                c = hx('#2c5490')
                if ring == 0:
                    c = hx('#3f6eae')
                elif ring == tile - 1 or (seg % 2 == 0 and ring < 3):
                    c = hx('#132a4c')
                elif (seg + ring // 3) % 2:
                    c = hx('#22406e')
                Hs.put(x, y, c)
            elif d_in - ir < 3:  # chỉ vàng theo lòng trăng
                Hs.put(x, y, warm[2] if d_in - ir < 1.5 else warm[1])
            else:  # tường đá xếp
                row = (y - (ocy - R)) // 7
                off = 0 if row % 2 else 6
                mortar = (y - (ocy - R)) % 7 == 6 or (x + off) % 12 == 11
                u = (x - (ocx - R)) / (2 * R)
                base = M['o1'] if bay(x, y) < u * 1.1 - 0.1 else M['o0']
                Hs.put(x, y, M['sh1'] if mortar else base)
    # chân móng
    Hs.rect(-4, ground - 6, 160, ground, M['o0'])
    Hs.rect(-4, ground - 6, 160, ground - 5, M['o2'])
    # cửa vòm lớn ở chân, quay sang phải
    dx0, dx1 = 74, 102
    dtop = ground - 50
    Hs.rect(dx0 - 3, dtop, dx1 + 3, ground - 4, M['ink'])
    Hs.disc((dx0 + dx1) / 2, dtop, 17, M['ink'])
    Hs.rect(dx0, dtop, dx1, ground - 4, warm[3])
    Hs.disc((dx0 + dx1) / 2, dtop, 14, warm[3])
    Hs.rect(dx0 + 6, dtop - 6, dx1 - 2, ground - 4, warm[4])
    Hs.poly([(dx0, dtop - 8), (dx0 + 10, dtop - 3), (dx0 + 10, ground - 4), (dx0, ground - 4)], hx('#6b4a2e'))
    Hs.line(dx0 + 3, dtop - 2, dx0 + 3, ground - 6, hx('#3b2a1c'))
    Hs.put(dx0 + 8, ground - 26, warm[2])
    for k in range(6):  # vòm đá viền cửa
        a = math.pi + k / 5 * math.pi
        Hs.disc((dx0 + dx1) / 2 + math.cos(a) * 17, dtop + math.sin(a) * 17, 2, M['o2'])
    door = ((dx0 + dx1) // 2, ground)
    # bậc cửa
    Hs.rect(dx0 - 8, ground - 4, dx1 + 10, ground + 1, M['o1'])
    Hs.rect(dx0 - 8, ground - 4, dx1 + 10, ground - 3, M['o2'])
    # cửa sổ tròn và vòm dọc theo lưng trăng
    wins = []
    for (wx, wy, r) in ((22, ground - 150, 9), (6, ground - 96, 10), (40, ground - 60, 8), (66, ground - 196, 7)):
        Hs.disc(wx, wy, r + 2, M['ink'])
        Hs.disc(wx, wy, r, warm[2])
        Hs.disc(wx - 2, wy - 2, r * 0.5, warm[3])
        Hs.line(wx - r, wy, wx + r, wy, warm[0])
        Hs.line(wx, wy - r, wx, wy + r, warm[0])
        Hs.rect(wx - r - 2, wy + r + 1, wx + r + 3, wy + r + 3, M['o2'])
        wins.append((wx, wy))
    # ban công nhỏ ở lòng trăng, lan can sắt
    bx0, bx1, byy = 34, 64, ground - 112
    Hs.rect(bx0, byy, bx1 + 6, byy + 3, M['o1'])
    Hs.rect(bx0, byy, bx1 + 6, byy + 1, M['o2'])
    for x in range(bx0 + 2, bx1 + 6, 4):
        Hs.line(x, byy - 7, x, byy, M['ink'])
    Hs.line(bx0, byy - 7, bx1 + 6, byy - 7, M['ink'])
    img.alpha_composite(outline(Hs, M['ink']).img)
    img.alpha_composite(Hs.img)

    # đèn lồng treo ở mũi trăng trên, đèn cạnh cửa
    L = Layer(img.width, img.height)
    tip = None
    for y in range(ocy - R, ground):
        for x in range(ocx + R, -4, -1):
            if Hs.a(x, y):
                if tip is None or x > tip[0] + 0:
                    if y < ocy:
                        tip = (x, y) if tip is None or x > tip[0] else tip
                break
    lamps = []
    if tip:
        tx, ty = tip
        L.line(tx - 2, ty + 2, tx - 2, ty + 16, M['ink'])
        L.rect(tx - 6, ty + 16, tx + 3, ty + 27, M['ink'])
        L.rect(tx - 5, ty + 17, tx + 2, ty + 26, warm[3])
        L.rect(tx - 4, ty + 19, tx + 1, ty + 24, warm[4])
        lamps.append((tx - 2, ty + 21))
    lx, ly = dx1 + 14, ground - 34
    L.rect(lx - 1, ly, lx + 1, ground - 4, M['ink'])
    L.rect(lx - 4, ly - 9, lx + 5, ly, M['ink'])
    L.rect(lx - 3, ly - 8, lx + 4, ly - 1, warm[3])
    lamps.append((lx, ly - 5))
    img.alpha_composite(L.img)
    # dây leo hoa phát sáng trên tường
    V = Layer(img.width, img.height)
    for (vx, vy, ln) in ((-2, ground - 40, 50), (52, ground - 8, 40), (120, ground - 6, 30)):
        x, y = vx, vy
        for t in range(ln):
            V.put(x, y, hx('#1f5a4a'))
            if t % 5 == 0:
                V.put(x + 1, y, hx('#9b8cf0') if t % 10 else M['l2'])
            x += rnd.choice((0, 1, 1)) * (1 if vx < 60 else 0)
            y -= 1
    img.alpha_composite(V.img)
    return door, lamps, wins
