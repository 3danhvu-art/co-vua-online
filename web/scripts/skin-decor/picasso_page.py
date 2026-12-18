#!/usr/bin/env python3
"""
Nền trang (web) cho skin Picasso: một xưởng họa lập thể, hai chế độ.

  Ngày (phe trắng): toan ngà, vàng nắng, xanh trời, đào; cửa sổ có mặt trời cắt mảnh, bồ câu bay.
  Đêm  (phe đen):   xanh chàm, đỏ gạch, mòng két, tím than; trăng khuyết, nến, cú đậu trên giá vẽ.

Bố cục chung (640x360 điểm ảnh gốc, neo ở đáy, phủ kín trang): tường ghép mảng lập thể, giữa tường dịu màu vì
bàn cờ che phần giữa. Trái: rèm hề (harlequin), cửa sổ hai góc nhìn, bàn có đàn guitar, chai và đĩa quả.
Phải: giá vẽ với bức chân dung hai góc nhìn. Sàn: dải ô quả trám harlequin.
Màn hẹp chỉ hiện phần trái (rèm, cửa sổ, bàn), nên phần trái tự đứng được một mình.

Ảnh lưu đã phóng 3x bằng nearest neighbour (1920x1080) để trình duyệt phóng tiếp khi phủ trang vẫn giữ nét khối.

    python3 web/scripts/skin-decor/picasso_page.py
    -> web/public/art/skins/picasso/bg-scene-day.png, bg-scene-night.png
"""
import math
import os
import random

from PIL import Image, ImageDraw

W, H = 640, 360
SCALE = 3
FLOOR = 292
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'art', 'skins', 'picasso')

BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


def hx(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


def mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3)) + (255,)


PAL = {
    # Ngày: bảng màu quân trắng (kem toan, vàng nắng, xanh trời, đào) trên nền toan ngà của bàn.
    'day': {
        'ink': hx('#1c1726'),
        'wall0': hx('#efe6d2'), 'wallA': hx('#e6dbc3'), 'wallB': hx('#f5edd8'), 'wallC': hx('#dcd0b6'),
        'wallD': hx('#e9e0cb'), 'wallSky': hx('#cfe0e6'), 'wallWarm': hx('#f1d9b0'), 'wallHi': hx('#fffaf0'),
        'grain': hx('#d6cab0'),
        'floorA': hx('#d8cdb8'), 'floorB': hx('#3f6a7a'), 'floorC': hx('#f4cb66'), 'floorD': hx('#f2a68d'),
        'base': hx('#3f6a7a'),
        'frame': hx('#c58a4e'), 'frameHi': hx('#e2a832'),
        'skyA': hx('#a8d1e7'), 'skyB': hx('#cfe6f2'),
        'orbA': hx('#f4cb66'), 'orbB': hx('#e2a832'), 'orbC': hx('#fbe3a0'),
        'cloud': hx('#fffaf0'),
        'drapeA': hx('#f4cb66'), 'drapeB': hx('#a8d1e7'), 'drapeC': hx('#f2a68d'), 'drapeD': hx('#fffaf0'),
        'tableTop': hx('#c58a4e'), 'tableTopB': hx('#d9a15f'), 'tableEdge': hx('#8a5a33'),
        'guitA': hx('#e2a832'), 'guitB': hx('#c97a3a'), 'guitNeck': hx('#5b3a24'), 'string': hx('#fffaf0'),
        'bottleA': hx('#3f6a7a'), 'bottleB': hx('#5f8f9c'), 'label': hx('#fffaf0'),
        'bowl': hx('#a8d1e7'), 'bowlB': hx('#7fb3cf'), 'fruit1': hx('#f4cb66'), 'fruit2': hx('#f2a68d'), 'fruit3': hx('#c9453e'),
        'easel': hx('#8a5a33'), 'easelHi': hx('#b67d48'),
        'canvas': hx('#fffaf0'), 'canvasBgA': hx('#a8d1e7'), 'canvasBgB': hx('#f4cb66'),
        'skinA': hx('#f2a68d'), 'skinB': hx('#f7c3a6'), 'hair': hx('#3f6a7a'), 'hairB': hx('#e2a832'),
        'lips': hx('#c9453e'), 'eye': hx('#fffaf0'),
        'beam': hx('#fff4cf'), 'beamAmt': 0.30,
        'glow': hx('#fbe3a0'),
    },
    # Đêm: bảng màu quân đen (xanh chàm, đỏ gạch, mòng két, tím than, nhấn mắt vàng).
    'night': {
        'ink': hx('#0a080f'),
        'wall0': hx('#18243a'), 'wallA': hx('#1d2c46'), 'wallB': hx('#152238'), 'wallC': hx('#223554'),
        'wallD': hx('#1a2840'), 'wallSky': hx('#1f3f4d'), 'wallWarm': hx('#2e2440'), 'wallHi': hx('#3a5a7a'),
        'grain': hx('#111b2c'),
        'floorA': hx('#21385e'), 'floorB': hx('#152238'), 'floorC': hx('#8f2c36'), 'floorD': hx('#235463'),
        'base': hx('#0e1626'),
        'frame': hx('#3e244a'), 'frameHi': hx('#5c3a6b'),
        'skyA': hx('#0f1a30'), 'skyB': hx('#1c2f52'),
        'orbA': hx('#f2d68a'), 'orbB': hx('#d9b65e'), 'orbC': hx('#fff0c0'),
        'cloud': hx('#2b4068'),
        'drapeA': hx('#8f2c36'), 'drapeB': hx('#235463'), 'drapeC': hx('#3e244a'), 'drapeD': hx('#21385e'),
        'tableTop': hx('#3e244a'), 'tableTopB': hx('#4d2f5b'), 'tableEdge': hx('#24152c'),
        'guitA': hx('#8f2c36'), 'guitB': hx('#6a1f2a'), 'guitNeck': hx('#1a1020'), 'string': hx('#f2d68a'),
        'bottleA': hx('#235463'), 'bottleB': hx('#2f6d7e'), 'label': hx('#f2d68a'),
        'bowl': hx('#21385e'), 'bowlB': hx('#2c4a78'), 'fruit1': hx('#d9b65e'), 'fruit2': hx('#8f2c36'), 'fruit3': hx('#5c3a6b'),
        'easel': hx('#24152c'), 'easelHi': hx('#3e244a'),
        'canvas': hx('#21385e'), 'canvasBgA': hx('#3e244a'), 'canvasBgB': hx('#235463'),
        'skinA': hx('#2f6d7e'), 'skinB': hx('#4b8a99'), 'hair': hx('#0f1828'), 'hairB': hx('#8f2c36'),
        'lips': hx('#c9453e'), 'eye': hx('#f2d68a'),
        'beam': hx('#6f8fb8'), 'beamAmt': 0.22,
        'glow': hx('#f2d68a'),
    },
}


class Canvas:
    def __init__(self, base):
        self.img = Image.new('RGBA', (W, H), base)
        self.d = ImageDraw.Draw(self.img)
        self.px = self.img.load()

    def poly(self, pts, fill, ink=None, width=1):
        self.d.polygon(pts, fill=fill)
        if ink is not None:
            self.d.line(list(pts) + [pts[0]], fill=ink, width=width)

    def dpoly(self, pts, c1, c2, t, ink=None):
        """Mảng tô hai màu trộn Bayer: t = tỉ lệ màu c2."""
        mask = Image.new('L', (W, H), 0)
        ImageDraw.Draw(mask).polygon(pts, fill=255)
        m = mask.load()
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        for y in range(max(0, int(min(ys))), min(H, int(max(ys)) + 1)):
            for x in range(max(0, int(min(xs))), min(W, int(max(xs)) + 1)):
                if m[x, y]:
                    th = (BAYER[y % 4][x % 4] + 0.5) / 16
                    self.px[x, y] = c2 if th < t else c1
        if ink is not None:
            self.d.line(list(pts) + [pts[0]], fill=ink, width=1)

    def rect(self, x0, y0, x1, y1, fill, ink=None):
        self.d.rectangle((x0, y0, x1, y1), fill=fill, outline=ink)

    def ell(self, box, fill, ink=None, width=1):
        self.d.ellipse(box, fill=fill, outline=ink, width=width)

    def line(self, pts, c, width=1):
        self.d.line(pts, fill=c, width=width)

    def put(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            self.px[int(x), int(y)] = c

    def wash(self, pts, c, amt):
        """Phủ mờ một màu lên vùng (ánh nắng, ánh trăng) bằng trộn Bayer để giữ chất pixel."""
        mask = Image.new('L', (W, H), 0)
        ImageDraw.Draw(mask).polygon(pts, fill=255)
        m = mask.load()
        for y in range(H):
            for x in range(W):
                if m[x, y] and (BAYER[y % 4][x % 4] + 0.5) / 16 < amt:
                    self.px[x, y] = mix(self.px[x, y], c, 0.5)

    def glow(self, cx, cy, r, c, strength):
        for y in range(max(0, cy - r), min(H, cy + r + 1)):
            for x in range(max(0, cx - r), min(W, cx + r + 1)):
                dist = math.hypot(x - cx, y - cy) / r
                if dist >= 1:
                    continue
                t = (1 - dist) ** 1.6 * strength
                if (BAYER[y % 4][x % 4] + 0.5) / 16 < t * 1.6:
                    self.px[x, y] = mix(self.px[x, y], c, min(0.6, t + 0.15))


def wall(cv, P):
    # Mảng tường lớn, viền mực mảnh. Dải giữa (x 220..420) dịu màu, ít nét, vì bàn cờ và bảng nằm trên đó.
    ink = P['ink']
    cv.poly([(0, 0), (152, 0), (124, FLOOR), (0, FLOOR)], P['wallA'], ink)
    cv.poly([(146, 0), (246, 0), (270, FLOOR), (112, FLOOR)], P['wallB'], ink)
    cv.dpoly([(240, 0), (414, 0), (398, FLOOR), (262, FLOOR)], P['wall0'], P['wallD'], 0.18)
    cv.poly([(408, 0), (530, 0), (560, FLOOR), (392, FLOOR)], P['wallB'], ink)
    cv.poly([(522, 0), (640, 0), (640, FLOOR), (548, FLOOR)], P['wallA'], ink)
    # Mảng chéo chồng lên (hai góc nhìn của cùng một bức tường).
    cv.dpoly([(150, 18), (238, 0), (262, 96), (170, 132)], P['wallC'], P['wallSky'], 0.25, ink)
    cv.dpoly([(400, 30), (468, 12), (500, 118), (420, 140)], P['wallC'], P['wallWarm'], 0.35, ink)
    cv.dpoly([(258, 210), (330, 196), (338, 262), (268, FLOOR)], P['wall0'], P['wallC'], 0.22)
    cv.dpoly([(330, 40), (398, 28), (402, 92), (338, 104)], P['wall0'], P['wallWarm'], 0.2)
    cv.poly([(470, 190), (548, 176), (560, 250), (476, 270)], P['wallC'], ink)
    # Vệt sáng mảnh chéo tường như nét chì dựng hình.
    for (a, b) in [((0, 250), (210, 186)), ((430, 280), (640, 214)), ((160, 150), (300, 104)), ((360, 70), (470, 36))]:
        cv.line([a, b], P['wallHi'])
    # Hạt vải toan.
    rnd = random.Random(7)
    for _ in range(1400):
        x, y = rnd.randrange(W), rnd.randrange(FLOOR)
        cv.put(x, y, mix(cv.px[x, y], P['grain'], 0.55))


def floor(cv, P):
    ink = P['ink']
    cv.rect(0, FLOOR, W - 1, H - 1, P['floorA'])
    # Ô quả trám harlequin: mỗi hàng nhỏ dần về phía tường cho có xa gần.
    rows = [(FLOOR + 2, 14, 18), (FLOOR + 16, 20, 24), (FLOOR + 36, 26, 30)]
    k = 0
    for y0, hgt, wd in rows:
        off = (k * wd // 2)
        x = -wd + off % wd
        i = 0
        while x < W + wd:
            cx = x + wd / 2
            pts = [(cx, y0), (x + wd, y0 + hgt / 2), (cx, y0 + hgt), (x, y0 + hgt / 2)]
            c = (P['floorB'], P['floorA'], P['floorC'], P['floorA'], P['floorD'], P['floorA'])[(i + k * 2) % 6]
            cv.poly(pts, c, ink)
            x += wd
            i += 1
        k += 1
    cv.rect(0, H - 6, W - 1, H - 1, P['floorB'])
    # Chân tường.
    cv.rect(0, FLOOR - 4, W - 1, FLOOR + 1, P['base'])
    cv.line([(0, FLOOR - 5), (W, FLOOR - 5)], ink)


def drape(cv, P):
    # Rèm hề trái, ô trám bốn màu, mép dưới cắt chéo.
    ink = P['ink']
    cols = (P['drapeA'], P['drapeB'], P['drapeC'], P['drapeD'])
    wd, hgt = 12, 18
    for r in range(15):
        for c in range(3):
            x = c * wd - (wd // 2 if r % 2 else 0)
            y = r * hgt // 2 - 6
            cx = x + wd / 2
            cv.poly([(cx, y), (x + wd, y + hgt / 2), (cx, y + hgt), (x, y + hgt / 2)], cols[(r + c * 3) % 4], ink)
    # Cắt mép dưới và mép phải bằng màu tường.
    cv.poly([(0, 118), (28, 108), (28, 140), (0, 150)], P['wallA'])
    cv.rect(0, 140, 28, FLOOR - 6, P['wallA'])
    cv.line([(28, 0), (28, 108)], ink, 2)
    cv.line([(0, 118), (28, 108)], ink, 2)
    # Dây vén rèm.
    cv.rect(10, 96, 22, 101, P['frameHi'], ink)


def window(cv, P, mode):
    ink = P['ink']
    x0, y0, x1, y1 = 40, 26, 134, 168
    # Khung cửa: hai nửa lệch nhau (nửa trái tụt 6px) như hai góc nhìn.
    cv.rect(x0 - 5, y0 - 5, x1 + 5, y1 + 5, P['frame'], ink)
    mid = (x0 + x1) // 2
    for (ax, bx, dy) in [(x0, mid, 6), (mid, x1, 0)]:
        for y in range(y0 + dy, y1 + 1):
            t = (y - y0) / (y1 - y0)
            for x in range(ax, bx + 1):
                th = (BAYER[y % 4][x % 4] + 0.5) / 16
                cv.put(x, y, P['skyB'] if th < t * 0.9 else P['skyA'])
    if mode == 'day':
        # Mặt trời cắt bốn mảnh lệch.
        cx, cy, r = 92, 70, 22
        for i, (dx, dy, c) in enumerate([(-2, 2, P['orbA']), (2, 0, P['orbB']), (2, 4, P['orbA']), (-1, 5, P['orbC'])]):
            cv.d.pieslice((cx - r + dx, cy - r + dy, cx + r + dx, cy + r + dy), i * 90 - 90, i * 90, fill=c, outline=ink)
        for a in range(0, 360, 45):
            ra = math.radians(a)
            cv.line([(cx + math.cos(ra) * 28, cy + math.sin(ra) * 28), (cx + math.cos(ra) * 34, cy + math.sin(ra) * 34)], P['orbB'], 2)
        # Mây mảng.
        cv.poly([(48, 128), (74, 118), (96, 124), (90, 138), (52, 140)], P['cloud'], ink)
        cv.poly([(100, 108), (126, 102), (132, 114), (104, 118)], P['cloud'], ink)
    else:
        # Trăng khuyết cắt mảnh, sao.
        cx, cy, r = 96, 68, 20
        moon = Image.new('L', (W, H), 0)
        mdd = ImageDraw.Draw(moon)
        mdd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
        mdd.ellipse((cx - r + 10, cy - r - 5, cx + r + 10, cy + r - 5), fill=0)
        mm = moon.load()
        for y in range(cy - r - 1, cy + r + 2):
            for x in range(cx - r - 1, cx + r + 2):
                if mm[x, y]:
                    # Hai mảng: nửa dưới tụt sắc như mặt cắt khác.
                    cv.put(x, y, P['orbB'] if y > cy + 2 else P['orbA'])
        for y in range(cy - r - 1, cy + r + 2):
            for x in range(cx - r - 1, cx + r + 2):
                if not mm[x, y] and any(mm[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    cv.put(x, y, ink)
        rnd = random.Random(3)
        for _ in range(26):
            sx, sy = rnd.randrange(x0 + 2, x1 - 2), rnd.randrange(y0 + 8, y1 - 4)
            if math.hypot(sx - cx, sy - cy) < r + 6:
                continue
            cv.put(sx, sy, P['orbC'])
            if rnd.random() < 0.3:
                for ddx, ddy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    cv.put(sx + ddx, sy + ddy, P['orbB'])
        cv.poly([(46, 140), (80, 132), (98, 142), (60, 150)], P['cloud'], ink)
    # Song cửa và bậu.
    cv.line([(mid, y0), (mid, y1)], P['frame'], 3)
    cv.line([(x0, (y0 + y1) // 2 + 6), (mid, (y0 + y1) // 2 + 6)], P['frame'], 3)
    cv.line([(mid, (y0 + y1) // 2), (x1, (y0 + y1) // 2)], P['frame'], 3)
    cv.rect(x0 - 5, y0 - 5, x1 + 5, y1 + 5, None, ink)
    cv.poly([(x0 - 10, y1 + 6), (x1 + 12, y1 + 4), (x1 + 8, y1 + 12), (x0 - 12, y1 + 14)], P['frameHi'], ink)


def light_beam(cv, P, mode):
    # Vệt nắng / ánh trăng từ cửa sổ đổ chéo xuống sàn.
    pts = [(42, 170), (136, 168), (250, FLOOR + 60), (90, FLOOR + 66)]
    cv.wash(pts, P['beam'], P['beamAmt'])


def table(cv, P, mode):
    ink = P['ink']
    # Mặt bàn nhìn từ trên xuống, cạnh bàn nhìn ngang: hai góc nhìn cùng lúc.
    top = [(6, 230), (196, 214), (214, 246), (0, 262)]
    cv.dpoly(top, P['tableTop'], P['tableTopB'], 0.3, ink)
    cv.poly([(0, 262), (214, 246), (214, 256), (0, 272)], P['tableEdge'], ink)
    for lx in (16, 186):
        cv.poly([(lx, 266), (lx + 8, 264), (lx + 10, FLOOR + 30), (lx + 2, FLOOR + 32)], P['tableEdge'], ink)
    # Đĩa quả.
    cv.d.pieslice((96, 214, 150, 246), 0, 180, fill=P['bowl'], outline=ink)
    cv.poly([(100, 230), (146, 230), (140, 236), (106, 236)], P['bowlB'])
    cv.ell((104, 214, 120, 230), P['fruit1'], ink)
    cv.ell((116, 210, 132, 226), P['fruit2'], ink)
    cv.ell((128, 216, 142, 230), P['fruit3'], ink)
    cv.line([(96, 230), (150, 230)], ink)
    # Chai: hai nửa lệch, nhãn.
    bx = 160
    cv.rect(bx + 4, 168, bx + 12, 184, P['bottleA'], ink)
    cv.rect(bx, 184, bx + 8, 232, P['bottleA'], ink)
    cv.rect(bx + 8, 180, bx + 18, 228, P['bottleB'], ink)
    cv.poly([(bx + 1, 200), (bx + 17, 196), (bx + 17, 210), (bx + 1, 214)], P['label'], ink)
    cv.line([(bx + 4, 205), (bx + 14, 203)], ink)
    # Đàn guitar dựng trên bàn: thân số 8, nửa trái và nửa phải hai màu, nửa phải tụt 4px như hai góc nhìn.
    gx, gy = 52, 222
    mask_l = Image.new('L', (W, H), 0)
    md = ImageDraw.Draw(mask_l)
    md.ellipse((gx - 26, gy - 30, gx + 26, gy + 12), fill=255)
    md.ellipse((gx - 20, gy - 62, gx + 20, gy - 24), fill=255)
    m = mask_l.load()
    for y in range(gy - 66, gy + 20):
        for x in range(gx - 30, gx + 30):
            if x < gx and m[x, y]:
                cv.put(x, y, P['guitA'])
            elif x >= gx and y - 4 >= 0 and m[x, y - 4]:
                cv.put(x, y, P['guitB'])
    # Viền mực theo mép mảng.
    for y in range(gy - 66, gy + 20):
        for x in range(gx - 30, gx + 30):
            here = cv.px[x, y]
            if here in (P['guitA'], P['guitB']):
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    n = cv.px[x + dx, y + dy]
                    if n not in (P['guitA'], P['guitB']):
                        cv.put(x + dx, y + dy, ink)
    cv.line([(gx, gy - 62), (gx, gy + 16)], ink)
    cv.ell((gx - 8, gy - 26, gx + 8, gy - 10), ink)
    cv.rect(gx - 12, gy - 2, gx + 12, gy + 1, ink)
    # Cần đàn thẳng lên, đầu đàn nghiêng.
    cv.rect(gx - 4, gy - 120, gx + 4, gy - 60, P['guitNeck'], ink)
    cv.poly([(gx - 6, gy - 120), (gx + 6, gy - 120), (gx + 9, gy - 138), (gx - 3, gy - 136)], P['guitNeck'], ink)
    for py in range(gy - 112, gy - 62, 9):
        cv.line([(gx - 3, py), (gx + 3, py)], P['frameHi'])
    for s in (-2, 0, 2):
        cv.line([(gx + s, gy - 120), (gx + s, gy - 2)], P['string'])
    if mode == 'night':
        # Nến trên bàn và quầng sáng.
        cx = 186
        cv.glow(cx, 186, 46, P['glow'], 0.5)
        cv.rect(cx - 3, 196, cx + 3, 222, hx('#e8dcc0'), ink)
        cv.poly([(cx - 8, 222), (cx + 8, 222), (cx + 6, 228), (cx - 6, 228)], P['frameHi'], ink)
        cv.poly([(cx, 182), (cx + 3, 190), (cx, 195), (cx - 3, 190)], P['orbA'], ink)
        cv.put(cx, 189, P['orbC'])


def easel(cv, P, mode):
    ink = P['ink']
    # Chân giá vẽ.
    for pts in ([(486, FLOOR + 40), (492, FLOOR + 40), (540, 112), (535, 112)],
                [(590, FLOOR + 40), (596, FLOOR + 40), (547, 112), (542, 112)],
                [(538, 112), (544, 112), (546, FLOOR + 24), (540, FLOOR + 24)]):
        cv.poly(pts, P['easel'], ink)
    cv.line([(500, 270), (584, 266)], P['easelHi'], 3)
    # Toan: hơi nghiêng.
    can = [(474, 136), (604, 128), (610, 252), (480, 262)]
    cv.poly(can, P['canvas'], ink, 2)
    # Nền tranh: hai mảng màu chéo.
    cv.poly([(476, 138), (560, 133), (540, 260), (482, 260)], P['canvasBgA'])
    cv.poly([(560, 133), (602, 130), (608, 250), (540, 260)], P['canvasBgB'])
    # Chân dung hai góc nhìn: nửa trái nhìn nghiêng, nửa phải nhìn thẳng.
    cv.poly([(522, 156), (548, 150), (560, 172), (556, 222), (536, 238), (518, 228), (510, 196)], P['skinA'], ink)
    cv.poly([(548, 150), (572, 156), (580, 196), (570, 228), (556, 222), (560, 172)], P['skinB'], ink)
    # Tóc mảng.
    cv.poly([(514, 160), (540, 140), (578, 146), (586, 176), (572, 160), (548, 152), (522, 166), (508, 200)], P['hair'], ink)
    cv.poly([(578, 150), (592, 168), (588, 214), (578, 200)], P['hairB'], ink)
    # Mắt nghiêng (hạnh nhân, quay trái) và mắt thẳng (tròn).
    cv.poly([(522, 184), (532, 180), (538, 186), (528, 188)], P['eye'], ink)
    cv.put(530, 184, ink)
    cv.ell((558, 178, 570, 190), P['eye'], ink)
    cv.rect(563, 183, 565, 185, ink)
    # Mũi nhìn nghiêng nhô ra trái.
    cv.poly([(518, 192), (506, 210), (520, 212)], P['skinA'], ink)
    # Miệng hai nửa.
    cv.poly([(522, 220), (540, 216), (540, 222), (526, 224)], P['lips'], ink)
    cv.poly([(540, 216), (556, 220), (552, 226), (540, 222)], P['lips'], ink)
    cv.line([(536, 238), (530, 260)], ink)
    cv.line([(570, 228), (574, 258)], ink)
    # Gờ đỡ toan.
    cv.poly([(470, 260), (614, 250), (614, 256), (470, 266)], P['easelHi'], ink)
    # Bảng màu và cọ dưới chân giá.
    cv.ell((414, FLOOR + 22, 470, FLOOR + 42), P['tableTopB'], ink)
    for i, c in enumerate((P['orbA'], P['fruit3'], P['skyA'], P['drapeB'], P['canvas'])):
        cv.ell((420 + i * 9, FLOOR + 26 + (i % 2) * 4, 426 + i * 9, FLOOR + 32 + (i % 2) * 4), c, ink)
    cv.line([(440, FLOOR + 40), (482, FLOOR + 14)], P['guitNeck'], 2)
    cv.rect(479, FLOOR + 12, 485, FLOOR + 16, P['orbB'], ink)


def creature(cv, P, mode):
    ink = P['ink']
    if mode == 'day':
        # Bồ câu Picasso bay, ngậm cành ô liu.
        x, y = 560, 52
        cv.poly([(x, y), (x + 26, y - 6), (x + 38, y + 4), (x + 22, y + 12), (x + 4, y + 10)], hx('#fffaf0'), ink)
        cv.poly([(x + 8, y + 2), (x + 18, y - 22), (x + 30, y - 20), (x + 24, y - 2)], hx('#f5edd8'), ink)
        cv.poly([(x + 22, y + 2), (x + 40, y - 16), (x + 46, y - 10), (x + 30, y + 6)], hx('#ffffff'), ink)
        cv.poly([(x, y), (x - 10, y - 4), (x - 8, y + 6)], hx('#f5edd8'), ink)
        cv.put(x + 32, y + 2, ink)
        cv.poly([(x + 38, y + 4), (x + 44, y + 6), (x + 38, y + 8)], P['orbB'], ink)
        cv.line([(x + 42, y + 7), (x + 54, y + 14)], hx('#5b7a3a'))
        for lx, ly in ((x + 46, y + 9), (x + 50, y + 11), (x + 53, y + 14)):
            cv.ell((lx - 2, ly - 3, lx + 2, ly), hx('#7a9a4a'))
        # Đường bay mảnh.
        cv.line([(x - 14, y + 2), (x - 40, y + 10)], P['wallHi'])
    else:
        # Cú đậu trên đỉnh toan, mắt vàng.
        x, y = 532, 108
        cv.poly([(x, y + 22), (x + 4, y), (x + 14, y + 6), (x + 24, y), (x + 28, y + 22), (x + 22, y + 30), (x + 6, y + 30)], hx('#3e244a'), ink)
        cv.poly([(x + 14, y + 12), (x + 26, y + 20), (x + 22, y + 30), (x + 14, y + 30)], hx('#5c3a6b'))
        cv.ell((x + 5, y + 6, x + 13, y + 14), P['eye'], ink)
        cv.ell((x + 15, y + 6, x + 23, y + 14), P['eye'], ink)
        cv.put(x + 9, y + 10, ink)
        cv.put(x + 19, y + 10, ink)
        cv.poly([(x + 13, y + 14), (x + 15, y + 14), (x + 14, y + 18)], P['orbB'])
        cv.line([(x + 8, y + 30), (x + 8, y + 34)], P['orbB'])
        cv.line([(x + 20, y + 30), (x + 20, y + 34)], P['orbB'])


def build(mode):
    P = PAL[mode]
    cv = Canvas(P['wall0'])
    wall(cv, P)
    floor(cv, P)
    drape(cv, P)
    window(cv, P, mode)
    light_beam(cv, P, mode)
    table(cv, P, mode)
    easel(cv, P, mode)
    creature(cv, P, mode)
    return cv.img


def main():
    os.makedirs(OUT, exist_ok=True)
    for mode, name in (('day', 'bg-scene-day.png'), ('night', 'bg-scene-night.png')):
        img = build(mode).convert('RGB')
        img = img.resize((W * SCALE, H * SCALE), Image.NEAREST)
        img.save(os.path.join(OUT, name), optimize=True)
        print(name, img.size)


if __name__ == '__main__':
    main()
