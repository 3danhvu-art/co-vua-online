"""Hình lớn cho nền trang Sun & Moon: hai tượng nữ thần, ngôi nhà nhỏ của Nguyệt thần, người hành hương, chim.

Tượng là thiết kế riêng của WeirdChess, vẽ pixel tay bằng hình học:
- Tượng Nhật thần: nữ thần đứng trên bệ ba tầng, đôi cánh vàng xoè, hai tay nâng đĩa mặt trời, quầng tia sau đầu.
- Tượng Nguyệt thần: trụ đá cổ nứt nẻ, chén đá sứt đỡ vầng trăng khuyết dựng đứng; nữ thần quỳ lơ lửng giữa lòng
  trăng, chắp tay cầu nguyện, có hào quang và dải lụa. Dưới chân tượng là bàn thờ đá với lư hương, nến, đĩa đào,
  bình sen, vòng hoa vạn thọ và hoa dâng (moon_offerings).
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
    """Tượng Nguyệt thần kiểu di tích: bệ và trụ đá cũ nứt nẻ, rêu bám, chén đá sứt đỡ vầng trăng khuyết dựng đứng;
    nữ thần quỳ lơ lửng giữa lòng trăng (goddess). Trả về tâm trăng và đỉnh chén."""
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
    img.alpha_composite(outline(C, M['l0']).img)
    img.alpha_composite(C.img)

    goddess(img, mcx + 14, mcy + 13, M)
    return mcx, mcy, by


def goddess(img, gx, knee, M):
    """Nguyệt thần quỳ lơ lửng, nhìn thẳng, mắt nhắm: vương miện trăng khuyết vàng, vầng hào quang sau đầu, tóc dài
    buông sau lưng, tay chắp trước ngực, tay áo rộng, váy quỳ có nếp, vạt váy trôi xuống mờ dần; dải lụa vắt
    qua tay bay hai bên. gx là trục giữa, knee là mép gối; dưới vạt váy để trống để thấy nữ thần không chạm trăng."""
    W, H = img.width, img.height
    hy = knee - 25  # tâm mặt
    skin, skin_s = hx('#eaf3ff'), hx('#b9cfee')
    robe = [hx('#35609e'), hx('#5d8fd0'), hx('#9cc4ee'), hx('#d8ebfd')]
    skirt = [hx('#2b4f8c'), hx('#4a78bd'), hx('#7aa8e0'), hx('#b4d4f6')]
    hair = [hx('#152a55'), hx('#24417a'), hx('#3a5f9e')]
    gold = [hx('#8a5c36'), hx('#cf7920'), M['gold'], hx('#ffda64')]
    sash = [hx('#3a8ee0'), hx('#7fd0ff'), hx('#d4f2ff')]
    glow(img, gx, knee - 10, 26, M['l2'], 0.32)
    # hào quang: vòng mảnh vàng nhạt sau đầu, tia ngắn
    Hal = Layer(W, H)
    for d in range(0, 360, 4):
        a = math.radians(d)
        Hal.put(gx + 0.5 + math.cos(a) * 9, hy - 2 + math.sin(a) * 9, gold[3] if d % 12 == 0 else M['l3'])
    for d in range(0, 360, 45):
        a = math.radians(d)
        Hal.put(gx + 0.5 + math.cos(a) * 11, hy - 2 + math.sin(a) * 11, M['l2'])
    img.alpha_composite(Hal.img)

    B = Layer(W, H)  # lớp sau thân: tóc dài sau lưng
    B.poly([(gx - 5, hy - 2), (gx + 6, hy - 2), (gx + 9, hy + 10), (gx + 8, knee - 4), (gx - 7, knee - 4), (gx - 8, hy + 10)], hair[0])
    for k in (-6, -3, 3, 6):
        B.line(gx + 0.5 + k * 0.7, hy + 3, gx + 0.5 + k * 1.2, knee - 5, hair[1])
    for i in range(18):  # vài lọn tóc bay ngang sang phải, gợi cảm giác lơ lửng
        t = i / 17
        B.line(gx + 7 + t * 9, hy + 2 + t * 6 + math.sin(t * 5) * 1.5, gx + 7 + t * 9, hy + 3 + t * 6 + math.sin(t * 5) * 1.5, hair[0])
    img.alpha_composite(outline(B, hx('#0b1838')).img)
    img.alpha_composite(B.img)

    ink = hx('#0b1838')
    K = Layer(W, H)  # váy quỳ: thang từ eo tới gối, hai gối tròn ở đáy, tô khối rõ (sáng trái, tối phải)
    K.poly([(gx - 5, hy + 13), (gx + 6, hy + 13), (gx + 13, knee - 1), (gx - 12, knee - 1)], skirt[2])
    ellipse(K, gx - 6, knee - 1, 7, 2.5, skirt[2])
    ellipse(K, gx + 7, knee - 1, 7, 2.5, skirt[2])
    for y in range(hy + 13, knee + 3):
        xs = [x for x in range(gx - 16, gx + 17) if K.a(x, y)]
        if not xs:
            continue
        l, r = xs[0], xs[-1]
        for x in xs:
            if x - l < 2:
                K.put(x, y, skirt[3])
            elif r - x < 4:
                K.put(x, y, skirt[1] if r - x < 2 else (skirt[1] if bay(x, y) < 0.5 else skirt[2]))
        if y >= knee:
            for x in xs:
                K.put(x, y, skirt[1])
    for k in (-8, -4, 0, 4, 8):
        K.line(gx + 0.5 + k * 0.4, hy + 16, gx + 0.5 + k * 1.05, knee - 2, skirt[1])
    K.line(gx - 10, knee - 2, gx - 4, knee - 3, skirt[3])  # mép gối bắt sáng
    K.line(gx + 4, knee - 3, gx + 9, knee - 2, skirt[3])
    img.alpha_composite(outline(K, ink).img)
    img.alpha_composite(K.img)

    G = Layer(W, H)
    # thân áo, đai vàng
    G.poly([(gx - 6, hy + 5), (gx + 7, hy + 5), (gx + 5, hy + 13), (gx - 4, hy + 13)], robe[3])
    G.rect(gx + 3, hy + 6, gx + 6, hy + 12, robe[2])
    G.rect(gx - 5, hy + 12, gx + 6, hy + 14, gold[2])
    G.put(gx, hy + 13, gold[3])
    G.line(gx - 3, hy + 5, gx + 0.5, hy + 8, gold[2])  # cổ áo chữ V
    G.line(gx + 4, hy + 5, gx + 0.5, hy + 8, gold[2])
    # cổ và mặt
    G.rect(gx - 1, hy + 3, gx + 2, hy + 6, skin_s)
    G.disc(gx + 0.5, hy, 3.6, skin)
    # tóc: mái trên đầu, hai lọn hai bên má
    for y in range(int(hy - 6), int(hy)):
        for x in range(gx - 4, gx + 6):
            if (x - gx - 0.5) ** 2 + (y - hy + 1) ** 2 <= 20 and y < hy - 1 + abs(x - gx - 0.5) * 0.4:
                G.put(x, y, hair[1])
    for side in (-1, 1):
        x = gx + (5 if side > 0 else -4)
        G.line(x, hy - 2, x, hy + 4, hair[1])
    G.put(gx + 2, hy - 4, hair[2])
    G.put(gx - 1, hy - 4, hair[2])
    G.put(gx - 1, hy + 1, hx('#3a5f9e'))  # mắt nhắm
    G.put(gx + 2, hy + 1, hx('#3a5f9e'))
    G.put(gx + 0.5, hy + 3, hx('#e08aa8'))
    # vương miện trăng khuyết
    for y in range(int(hy - 12), int(hy - 4)):
        for x in range(gx - 4, gx + 6):
            if (x - gx - 0.5) ** 2 + (y - hy + 7) ** 2 <= 14 and (x - gx - 0.5) ** 2 + (y - hy + 9) ** 2 > 7:
                G.put(x, y, gold[3] if y < hy - 7 else gold[2])
    G.put(gx, hy - 6, M['l3'])
    img.alpha_composite(outline(G, ink).img)
    img.alpha_composite(G.img)

    Sl = Layer(W, H)  # tay áo rộng buông từ vai, loe ở cổ tay; tay chắp trước ngực
    for side in (-1, 1):
        o = 0.5 + side * 0.5
        Sl.poly([(gx + o + side * 5, hy + 5), (gx + o + side * 8, hy + 6), (gx + o + side * 12, hy + 18), (gx + o + side * 9, hy + 20),
                 (gx + o + side * 2, hy + 12)], robe[2] if side < 0 else robe[1])
        Sl.line(gx + o + side * 9, hy + 19, gx + o + side * 12, hy + 17, robe[3])
        Sl.line(gx + o + side * 6, hy + 8, gx + o + side * 10, hy + 17, robe[1] if side < 0 else robe[0])
    Sl.rect(gx - 1, hy + 7, gx + 2, hy + 12, skin)
    Sl.put(gx, hy + 6, skin)
    Sl.put(gx + 1, hy + 6, skin)
    Sl.line(gx + 0.5, hy + 7, gx + 0.5, hy + 11, skin_s)
    img.alpha_composite(outline(Sl, ink).img)
    img.alpha_composite(Sl.img)

    # vạt váy trôi xuống dưới gối, chấm thưa dần, gợn sóng
    px = img.load()
    for i in range(7):  # vạt lụa mỏng dưới gối, mờ dần như sương
        y = knee + 2 + i
        half = 9 - i * 1.2
        off = math.sin(i * 0.9) * 1.2
        for x in range(int(gx - half), int(gx + half) + 2):
            if bay(x * 3 + 1, y) < 0.7 - i / 9:
                xx = int(x + off)
                px[xx, y] = mix(px[xx, y], skirt[3], 0.55 - i * 0.05)
    # dải lụa: vắt qua khuỷu tay, hai đầu bay ra ngoài và xuống
    S = Layer(W, H)
    for side in (-1, 1):
        o = 0.5 + side * 0.5
        pts = []
        for i in range(0, 31):
            t = i / 30
            x = gx + o + side * (9 + t * 9 + math.sin(t * 5) * 1.5)
            y = hy + 9 + t * 22 + math.sin(t * 8 + side) * 1.5
            pts.append((x, y))
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            S.line(x0, y0, x1, y1, sash[1])
        S.put(pts[-1][0], pts[-1][1], sash[2])
    S.line(gx - 8, hy + 9, gx - 5, hy + 6, sash[1])
    S.line(gx + 9, hy + 9, gx + 6, hy + 6, sash[1])
    img.alpha_composite(outline(S, hx('#16305e')).img)
    img.alpha_composite(S.img)
    # ánh sáng hắt lên từ khoảng trống dưới chân
    for y in range(knee + 11, knee + 17):
        for x in range(gx - 8, gx + 10):
            if bay(x, y) < 0.3 * (1 - (y - knee - 11) / 6) * (1 - abs(x - gx) / 10):
                px[x, y] = mix(px[x, y], M['l3'], 0.5)


def moon_offerings(img, cx, ground, M):
    """Bàn thờ đá thấp trước chân tượng: lư hương đồng ba chân cắm ba nén nhang, hai cây nến, đĩa đào, bình sen,
    vòng hoa vạn thọ vắt trước mặt bàn; dưới đất là bó huệ trắng, đôi sen hồng và cánh hoa rơi.
    Trả về đầu nhang (khói bay lên) và hai ngọn nến."""
    W, H = img.width, img.height
    st = [hx('#1b2236'), hx('#2f3a52'), hx('#47546e'), hx('#66738c'), hx('#8a96ad')]
    bronze = [hx('#3b2716'), hx('#6b4724'), hx('#a8763c'), hx('#dcb06a')]
    x0, x1, top = cx - 14, cx + 38, ground + 2
    A = Layer(W, H)
    # mặt bàn và mặt trước
    A.rect(x0, top, x1, top + 2, st[3])
    A.rect(x0 + 1, top + 2, x1 - 1, top + 7, st[2])
    for x in range(x0 + 1, x1 - 1):
        A.put(x, top + 6, st[1])
        if x % 4 == 0:
            A.put(x, top + 3, M['gold'] if x % 8 == 0 else st[4])
    A.rect(x0 + 2, top + 7, x0 + 5, top + 9, st[1])
    A.rect(x1 - 5, top + 7, x1 - 2, top + 9, st[1])
    img.alpha_composite(outline(A, M['ink']).img)
    img.alpha_composite(A.img)

    O = Layer(W, H)
    # lư hương ba chân
    lx = cx + 12
    for dx in (-4, 0, 4):
        O.rect(lx + dx, top - 2, lx + dx + 1, top, bronze[1])
    O.poly([(lx - 6, top - 9), (lx + 7, top - 9), (lx + 5, top - 2), (lx - 4, top - 2)], bronze[2])
    for x in range(lx - 6, lx + 8):
        for y in range(top - 9, top - 1):
            if O.a(x, y):
                u = (x - lx + 6) / 13
                O.put(x, y, bronze[3] if u < 0.25 and bay(x, y) < 0.6 else bronze[2] if u < 0.65 else bronze[1])
    ellipse(O, lx + 0.5, top - 10, 7.5, 1.5, bronze[3])
    ellipse(O, lx + 0.5, top - 10, 5.5, 0.8, bronze[0])
    O.put(lx - 7, top - 7, bronze[2]); O.put(lx + 8, top - 7, bronze[2])
    O.put(lx - 8, top - 8, bronze[2]); O.put(lx + 9, top - 8, bronze[2])
    tips = []
    for (dx, h) in ((-3, 12), (0, 14), (3, 11)):
        sx = lx + dx + 0.5
        O.line(sx, top - 10, sx + dx * 0.3, top - 10 - h, hx('#8a3b2a'))
        tx, ty = int(round(sx + dx * 0.3)), top - 10 - h
        O.put(tx, ty, hx('#ff6b4a'))
        O.put(tx, ty - 1, hx('#ffd27a'))
        tips.append((tx, ty - 1))
    # hai cây nến trên chân đồng
    flames = []
    for nx in (x0 + 4, x1 - 4):
        O.rect(nx - 2, top - 1, nx + 3, top, bronze[2])
        O.rect(nx - 1, top - 3, nx + 2, top - 1, bronze[1])
        O.rect(nx - 1, top - 10, nx + 2, top - 3, hx('#f2eee6'))
        O.put(nx + 1, top - 9, hx('#c9c2b4'))
        O.put(nx, top - 11, hx('#2a2520'))
        O.put(nx, top - 12, hx('#ffda64'))
        O.put(nx, top - 13, hx('#fff9cc'))
        flames.append((nx, top - 12))
    # đĩa đào
    px_ = cx + 1
    ellipse(O, px_, top - 1, 6, 1.5, hx('#cfd8e6'))
    for (fx, fy) in ((px_ - 3, top - 4), (px_ + 3, top - 4), (px_, top - 7)):
        O.disc(fx, fy, 2.4, hx('#f08c6e'))
        O.put(fx - 1, fy - 1, hx('#ffd0b0'))
        O.put(fx + 1, fy - 3, hx('#3f8a5a'))
    # bình sen men ngọc
    vx = cx + 25
    O.poly([(vx - 2, top - 12), (vx + 3, top - 12), (vx + 4, top - 8), (vx + 3, top - 1), (vx - 2, top - 1), (vx - 3, top - 8)], hx('#5f9a92'))
    O.rect(vx - 2, top - 8, vx, top - 3, hx('#8fc4ba'))
    O.rect(vx - 1, top - 13, vx + 2, top - 12, hx('#3f7a74'))
    for (bx, by, c, ch) in ((vx - 4, top - 21, hx('#f2a7c3'), hx('#ffd6e6')), (vx + 1, top - 24, hx('#f4fbff'), hx('#ffffff')),
                            (vx + 5, top - 19, hx('#f2a7c3'), hx('#ffd6e6'))):
        O.line(vx + 0.5, top - 13, bx, by + 2, hx('#2f6d4a'))
        O.poly([(bx - 2, by + 1), (bx + 2, by + 1), (bx + 1, by - 2), (bx, by - 3), (bx - 1, by - 2)], c)
        O.put(bx, by - 1, ch)
        O.put(bx - 1, by, ch)
    O.poly([(vx - 6, top - 14), (vx - 2, top - 16), (vx - 1, top - 14)], hx('#2f6d4a'))
    img.alpha_composite(outline(O, M['ink']).img)
    img.alpha_composite(O.img)
    # vòng hoa vạn thọ vắt trước mặt bàn
    Gl = Layer(W, H)
    for (a, b) in ((x0 + 2, cx + 12), (cx + 12, x1 - 2)):
        for i in range(0, b - a + 1):
            x = a + i
            y = top + 3 + math.sin(i / (b - a) * math.pi) * 3
            Gl.put(x, y, hx('#f5ae32') if i % 3 else hx('#ff7a2e'))
            if i % 3 == 1:
                Gl.put(x, y + 1, hx('#cf7920'))
    img.alpha_composite(Gl.img)
    # hoa dâng dưới đất: bó huệ trắng nằm chéo, đôi sen hồng, cánh hoa rơi
    F = Layer(W, H)
    bx, by = x0 + 2, top + 14
    for k in range(4):
        F.line(bx + k, by + 2 - k * 0.3, bx + 9 + k, by - 2 - k * 0.3, hx('#2f6d4a'))
    for (fx, fy) in ((bx + 10, by - 4), (bx + 12, by - 2), (bx + 11, by - 6), (bx + 14, by - 4)):
        F.poly([(fx - 1, fy), (fx + 2, fy - 1), (fx + 2, fy + 1)], hx('#f4fbff'))
        F.put(fx + 1, fy, hx('#ffda64'))
    F.rect(bx + 5, by - 1, bx + 7, by + 2, hx('#c23a5a'))
    for (sx, sy) in ((x1 - 10, top + 15), (x1 - 3, top + 13)):
        F.poly([(sx - 3, sy), (sx + 3, sy), (sx + 2, sy - 3), (sx, sy - 4), (sx - 2, sy - 3)], hx('#f2a7c3'))
        F.put(sx, sy - 2, hx('#ffd6e6'))
        F.put(sx - 1, sy - 1, hx('#ffd6e6'))
        ellipse(F, sx, sy + 1, 4, 1, hx('#2f6d4a'))
    img.alpha_composite(outline(F, M['ink']).img)
    img.alpha_composite(F.img)
    px = img.load()
    rnd = random.Random(5)
    for _ in range(26):
        x, y = rnd.randint(x0 - 6, x1 + 6), rnd.randint(top + 10, top + 22)
        px[x, y] = rnd.choice((hx('#f2a7c3'), hx('#ffd6e6'), hx('#f4fbff'), hx('#f5ae32')))
    for (fx, fy) in flames:
        glow(img, fx, fy, 9, hx('#ffda64'), 0.7)
    for (tx, ty) in tips:
        glow(img, tx, ty, 4, hx('#ff9a5a'), 0.8)
    return tips, flames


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
