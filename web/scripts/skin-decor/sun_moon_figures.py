"""Hình lớn cho nền trang Sun & Moon: hai tượng nữ thần, ngôi nhà nhỏ của Nguyệt thần, người hành hương, chim.

Tượng là thiết kế riêng của WeirdChess, vẽ pixel tay bằng hình học:
- Tượng Nhật thần: nữ thần đứng trên bệ ba tầng, đôi cánh vàng xoè, hai tay nâng đĩa mặt trời, quầng tia sau đầu.
- Tượng Nguyệt thần: trụ hắc diệu chân ba sừng, chén đá loe miệng ôm ngọn lửa trăng, trên là vầng trăng khuyết
  hình nôi, nữ thần quỳ trong lòng trăng chắp tay cầu nguyện, tóc dài buông qua mép trăng.
"""
import math
import random
from scene_px import Layer, hx, mix, bay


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

def moon_statue(img, cx, ground, M):
    """Tượng Nguyệt thần, cao khoảng 220 điểm ảnh. Trả về tâm vầng trăng để vẽ quầng sáng."""
    stone = [M['ink'], M['o0'], M['o1'], M['o2']]
    ice = [hx('#4f86c4'), hx('#8fbbe6'), hx('#c4e2fb'), M['l3']]
    gold = [hx('#8a5c36'), hx('#cf7920'), M['gold'], hx('#ffda64')]
    S = Layer(img.width, img.height)

    # ---- chân ba sừng
    for side in (-1, 1):
        for t in range(0, 30):
            u = t / 29
            x = cx + side * (16 + u * 9 - math.sin(u * 2.4) * 3)
            y = ground - 6 - u * 30
            w = 7 * (1 - u) + 1
            S.disc(x, y, w / 2 + 0.5, stone[2] if side > 0 else stone[1])
        S.disc(cx + side * 25, ground - 36, 1.5, gold[2])
    S.rect(cx - 24, ground - 12, cx + 24, ground, stone[1])
    S.rect(cx - 26, ground - 15, cx + 26, ground - 12, gold[1])
    S.rect(cx - 26, ground - 15, cx + 26, ground - 14, gold[3])

    # ---- thân trụ dáng bình, khắc chỉ vàng
    top = ground - 112
    for y in range(top, ground - 15):
        u = (y - top) / (ground - 15 - top)
        half = 9 + 4 * math.sin(u * math.pi) - 2 * u
        for x in range(int(cx - half), int(cx + half) + 1):
            S.put(x, y, stone[1])
    shade_x(S, cx - 14, cx + 15, top, ground - 15, stone[1:], light=0.72)
    for y in (top + 8, top + 40, ground - 30):
        S.rect(cx - 13, y, cx + 14, y + 3, gold[1])
        S.rect(cx - 13, y, cx + 14, y + 1, gold[3])
    for k in (-6, 0, 6):
        S.line(cx + k, top + 12, cx + k * 1.3, top + 38, gold[0])
    # biểu tượng trăng khuyết và ngọc
    ey = ground - 58
    S.disc(cx, ey, 7, gold[1])
    S.disc(cx + 2, ey - 2, 6, stone[1])
    S.disc(cx - 1, ey + 1, 2.5, M['l2'])
    S.put(cx - 2, ey, M['l3'])

    # ---- chén loe hai tầng
    bowl_y = top
    S.poly([(cx - 9, bowl_y + 2), (cx + 9, bowl_y + 2), (cx + 30, bowl_y - 14), (cx - 30, bowl_y - 14)], stone[1])
    shade_x(S, cx - 30, cx + 31, bowl_y - 14, bowl_y + 3, stone[1:], light=0.7)
    ellipse(S, cx, bowl_y - 15, 36, 5, gold[1])
    ellipse(S, cx, bowl_y - 16, 35, 4, stone[2])
    ellipse(S, cx, bowl_y - 17, 30, 3, stone[0])
    for x in range(cx - 36, cx + 37):
        S.put(x, bowl_y - 13 + (abs(x - cx) > 30), gold[2] if x < cx + 10 else gold[1])
    # móc trang trí dưới chén
    for side in (-1, 1):
        S.line(cx + side * 22, bowl_y - 10, cx + side * 30, bowl_y + 2, stone[2], 2)
        S.put(cx + side * 30, bowl_y + 3, gold[2])
    img.alpha_composite(outline(S, M['ink']).img)
    img.alpha_composite(S.img)

    # ---- ngọn lửa trăng trong chén
    F = Layer(img.width, img.height)
    rnd = random.Random(5)
    for _ in range(90):
        fx = cx + rnd.gauss(0, 5)
        fy = bowl_y - 18 - abs(rnd.gauss(0, 6)) - (6 - min(6, abs(fx - cx)))
        F.put(fx, fy, M['l3'] if abs(fx - cx) < 3 else M['l2'])
    img.alpha_composite(F.img)

    # ---- vầng trăng hình nôi
    C = Layer(img.width, img.height)
    mcx, mcy, R = cx, bowl_y - 62, 44
    for y in range(mcy - R, mcy + R + 1):
        for x in range(cx - R, cx + R + 1):
            d_out = (x - mcx) ** 2 + (y - mcy) ** 2
            d_in = (x - mcx) ** 2 + (y - (mcy - 15)) ** 2
            if d_out <= R * R and d_in > (R - 3) ** 2:
                C.put(x, y, ice[1])
    # chuyển sắc theo độ dày: mép ngoài tối, giữa sáng
    for y in range(mcy - R, mcy + R + 1):
        for x in range(cx - R, cx + R + 1):
            if not C.a(x, y):
                continue
            r_out = math.sqrt((x - mcx) ** 2 + (y - mcy) ** 2)
            r_in = math.sqrt((x - mcx) ** 2 + (y - (mcy - 15)) ** 2)
            edge_out = R - r_out
            edge_in = r_in - (R - 3)
            c = ice[1]
            if edge_in < 2:
                c = ice[3]
            elif edge_out < 2:
                c = ice[0]
            elif bay(x, y) < 0.5 + 0.4 * (x - mcx) / R * -1:
                c = ice[2]
            C.put(x, y, c)
    # vết nứt pha lê
    for (a0, a1) in ((200, 215), (300, 318), (250, 262)):
        for t in range(a0, a1):
            a = math.radians(t)
            rr = R - 4 - (t - a0) * 0.35
            C.put(mcx + math.cos(a) * rr, mcy + math.sin(a) * rr * -1 + 0, ice[0])
    img.alpha_composite(outline(C, M['l0']).img)
    img.alpha_composite(C.img)

    # ---- nữ thần quỳ trong lòng trăng, nhìn chính diện, chắp tay, đầu hơi cúi
    G = Layer(img.width, img.height)
    seat = mcy + R - 18  # mép trong đáy lòng trăng
    fx = cx
    gs = [hx('#4f7fbd'), hx('#8db8e3'), hx('#cde6fb'), hx('#f4fbff')]
    # tóc dài sau lưng, một lọn buông qua mép trăng bên trái (vẽ trước thân)
    G.poly([(fx - 6, seat - 34), (fx + 6, seat - 34), (fx + 8, seat - 12), (fx - 8, seat - 12)], gs[0])
    for t in range(34):
        u = t / 33
        x = fx - 7 - u * 22 - math.sin(u * 3.2) * 3
        y = seat - 18 + u * 30
        G.disc(x, y, 2.4 - u * 1.4, gs[1])
        if t % 3 == 0:
            G.put(x + 1, y - 1, gs[2])
    # váy quỳ xoè
    G.poly([(fx - 6, seat - 16), (fx + 6, seat - 16), (fx + 13, seat - 2), (fx - 13, seat - 2)], gs[1])
    ellipse(G, fx, seat - 2, 14, 3, gs[1])
    # thân và vai
    G.poly([(fx - 6, seat - 28), (fx + 6, seat - 28), (fx + 5, seat - 15), (fx - 5, seat - 15)], gs[2])
    G.rect(fx - 7, seat - 28, fx + 7, seat - 25, gs[2])
    shade_x(G, fx - 17, fx + 18, seat - 29, seat + 3, gs, light=0.35)
    for k in (-10, -5, 0, 5, 10):  # nếp váy
        G.line(fx + k * 0.4, seat - 14, fx + k * 1.4, seat - 1, gs[0])
    G.rect(fx - 5, seat - 17, fx + 6, seat - 15, M['l2'])  # đai bạc lam
    # tay chắp trước ngực
    G.line(fx - 6, seat - 26, fx - 1, seat - 20, gs[1], 2)
    G.line(fx + 6, seat - 26, fx + 1, seat - 20, gs[1], 2)
    G.poly([(fx - 1, seat - 25), (fx + 1, seat - 25), (fx + 2, seat - 19), (fx - 2, seat - 19)], gs[3])
    # đầu cúi: tóc mái che nửa trên, mặt nửa dưới
    hy = seat - 33
    G.disc(fx, hy, 5, gs[3])
    G.disc(fx, hy - 2, 5, gs[1])
    G.rect(fx - 5, hy - 2, fx + 6, hy, gs[1])
    G.put(fx - 2, hy + 2, gs[0])
    G.put(fx + 2, hy + 2, gs[0])
    # vương miện trăng khuyết nhỏ trên đầu
    for y in range(hy - 13, hy - 4):
        for x in range(fx - 5, fx + 6):
            if (x - fx) ** 2 + (y - (hy - 8)) ** 2 <= 16 and (x - fx) ** 2 + (y - (hy - 10)) ** 2 > 9:
                G.put(x, y, gold[2])
    G.put(fx, hy - 6, M['l3'])
    img.alpha_composite(outline(G, hx('#203f70')).img)
    img.alpha_composite(G.img)
    return mcx, mcy, bowl_y


# ------------------------------------------------------------------ ngôi nhà của Nguyệt thần

def moon_house(img, x0, ground, M):
    """Ngôi nhà đá nhỏ mái ngói lam, cửa vòm ấm sáng. Trả về toạ độ bậc cửa (để nhân vật bước ra sau này)."""
    warm = [hx('#8a5c36'), hx('#cf7920'), M['gold'], hx('#ffda64'), hx('#fff9cc')]
    H = Layer(img.width, img.height)
    wx0, wx1 = x0 + 10, x0 + 104
    wy0 = ground - 78
    # tường đá
    for y in range(wy0, ground):
        for x in range(wx0, wx1):
            row = (y - wy0) // 7
            off = 0 if row % 2 else 6
            mortar = (y - wy0) % 7 == 6 or (x - wx0 + off) % 12 == 11
            u = (x - wx0) / (wx1 - wx0)
            base = M['o1'] if bay(x, y) < u * 0.8 else M['o0']
            H.put(x, y, M['sh1'] if mortar else base)
    # mái dốc
    peak = (x0 + 57, ground - 150)
    H.poly([(x0 - 2, wy0 + 4), (x0 + 116, wy0 + 4), peak], hx('#22406e'))
    for y in range(peak[1], wy0 + 5):
        t = (y - peak[1]) / (wy0 + 4 - peak[1])
        xl = peak[0] - (peak[0] - (x0 - 2)) * t
        xr = peak[0] + (x0 + 116 - peak[0]) * t
        for x in range(int(xl), int(xr) + 1):
            k = (y - peak[1]) % 6
            scale = ((x + (3 if ((y - peak[1]) // 6) % 2 else 0)) % 6)
            c = hx('#2c5490')
            if k == 5:
                c = hx('#132a4c')
            elif scale == 0:
                c = hx('#1a3560')
            elif k < 2 and x > peak[0] - 10:
                c = hx('#3f6eae')
            H.put(x, y, c)
    for x in range(x0 - 4, x0 + 119):  # mái hiên
        H.put(x, wy0 + 5, M['ink'])
        H.put(x, wy0 + 4, hx('#3f6eae'))
    # ống khói
    H.rect(x0 + 84, peak[1] + 26, x0 + 96, peak[1] + 62, M['o0'])
    H.rect(x0 + 82, peak[1] + 22, x0 + 98, peak[1] + 27, M['o1'])
    # cửa sổ hồi tròn
    gx, gy = peak[0], peak[1] + 44
    H.disc(gx, gy, 9, M['ink'])
    H.disc(gx, gy, 7, warm[2])
    H.disc(gx - 1, gy - 1, 4, warm[3])
    H.line(gx - 7, gy, gx + 7, gy, warm[0])
    H.line(gx, gy - 7, gx, gy + 7, warm[0])
    # đỉnh mái: trăng khuyết vàng
    H.line(peak[0], peak[1], peak[0], peak[1] - 8, warm[1])
    for y in range(peak[1] - 16, peak[1] - 7):
        for x in range(peak[0] - 5, peak[0] + 6):
            if (x - peak[0]) ** 2 + (y - (peak[1] - 11)) ** 2 <= 20 and (x - peak[0] - 2) ** 2 + (y - (peak[1] - 13)) ** 2 > 12:
                H.put(x, y, warm[2])
    # cửa vòm, hé mở
    dx0, dx1 = x0 + 36, x0 + 60
    dtop = ground - 46
    H.rect(dx0 - 2, dtop, dx1 + 2, ground, M['ink'])
    H.disc((dx0 + dx1) / 2, dtop, 14, M['ink'])
    H.rect(dx0, dtop, dx1, ground, warm[3])
    H.disc((dx0 + dx1) / 2, dtop, 12, warm[3])
    H.rect(dx0 + 4, dtop - 4, dx1 - 2, ground, warm[4])
    H.poly([(dx0, dtop - 6), (dx0 + 9, dtop - 2), (dx0 + 9, ground), (dx0, ground)], hx('#6b4a2e'))  # cánh cửa hé
    H.line(dx0 + 3, dtop, dx0 + 3, ground - 2, hx('#3b2a1c'))
    H.put(dx0 + 7, ground - 22, warm[2])
    # bậc cửa
    H.rect(dx0 - 6, ground - 3, dx1 + 6, ground + 2, M['o1'])
    H.rect(dx0 - 6, ground - 3, dx1 + 6, ground - 2, M['o2'])
    # cửa sổ tròn bên phải
    wcx, wcy = x0 + 82, ground - 44
    H.disc(wcx, wcy, 10, M['ink'])
    H.disc(wcx, wcy, 8, warm[2])
    H.disc(wcx - 2, wcy - 2, 4, warm[3])
    H.line(wcx - 8, wcy, wcx + 8, wcy, warm[0])
    H.line(wcx, wcy - 8, wcx, wcy + 8, warm[0])
    # hộp hoa dưới cửa sổ
    H.rect(wcx - 11, wcy + 10, wcx + 12, wcy + 14, hx('#6b4a2e'))
    rnd = random.Random(3)
    for k in range(12):
        H.put(wcx - 10 + k * 2, wcy + 9 - rnd.randint(0, 2), hx('#9b8cf0') if k % 3 else M['l2'])
        H.put(wcx - 10 + k * 2, wcy + 9, hx('#1f5a4a'))
    # đèn lồng treo cạnh cửa
    lx, ly = x0 + 24, ground - 52
    H.line(lx, ly - 8, lx + 6, ly - 8, M['ink'])
    H.line(lx, ly - 8, lx, ly - 4, M['ink'])
    H.rect(lx - 3, ly - 4, lx + 4, ly + 5, M['ink'])
    H.rect(lx - 2, ly - 3, lx + 3, ly + 4, warm[3])
    img.alpha_composite(outline(H, M['ink']).img)
    img.alpha_composite(H.img)
    # khói ống khói
    S = Layer(img.width, img.height)
    for k in range(26):
        u = k / 25
        sx = x0 + 90 + math.sin(u * 5) * 5 + u * 14
        sy = peak[1] + 20 - u * 54
        S.disc(sx, sy, 2 + u * 3, M['o1'])
    for y in range(S.h):
        for x in range(S.w):
            if S.a(x, y) and bay(x, y) > 0.45:
                S.put(x, y, (0, 0, 0, 0))
    img.alpha_composite(S.img)
    return (dx0 + dx1) // 2, ground, (lx, ly), (wcx, wcy), (gx, gy)
