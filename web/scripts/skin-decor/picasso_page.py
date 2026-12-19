"""Nen trang skin Picasso, hai buc tranh lap the tu ve (khong chep tranh nao cua Picasso).
Ngay (phe trang): Harlequin om dan, nguoi phu nu cam hoa, cua so mat troi, ban tinh vat.
Dem (phe den): xem picasso_page_night.py (nguoi ngu ben ban, cua so trang, cu va nen).
Ve sieu mau 3840x2160 roi thu nho LANCZOS ra 1920x1080, nen ve PNG 256 mau.
Chay: python3 -I web/scripts/skin-decor/picasso_page.py web/public/art/skins/picasso"""
import sys, math, os
from PIL import Image, ImageDraw, ImageChops, ImageFilter


def hx(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


PAL = {
    'day': dict(ink='#1c1726', wall='#e8dcc2', wall2='#d8cdb8', plane_l='#3f6a7a', plane_r='#a8d1e7', plane_c='#efe5cf',
                ochre='#e2a832', bois='#c58a4e', bois2='#a8703c', window='#a8d1e7', sun='#f4cb66', sky2='#2f78a8',
                face_a='#fffaf0', face_b='#f4cb66', face_c='#f2a68d', eye='#1c1726', hair='#1c1726', lips='#c94038',
                dia=['#e2a832', '#c94038', '#2f78a8', '#f2e5c9'], guitar_a='#d9822b', guitar_b='#c94038',
                dress='#2f78a8', dot='#fffaf0', table='#f2e5c9', table2='#d8cdb8', bottle_a='#3f6a7a', bottle_b='#235463',
                fruit='#c94038', fruit2='#e2a832', sheet='#fffaf0', mask='#1c1726', ruff='#fffaf0', hand='#fffaf0', floor='#c9b994'),
    'night': dict(ink='#0a080f', wall='#1f3352', wall2='#1a2b46', plane_l='#3e244a', plane_r='#235463', plane_c='#21385e',
                  ochre='#8f2c36', bois='#4a3a52', bois2='#3a2c44', window='#152238', sun='#f2d68a', sky2='#2f4f7a',
                  face_a='#3f6a7a', face_b='#21385e', face_c='#235463', eye='#f2d68a', hair='#0a080f', lips='#8f2c36',
                  dia=['#8f2c36', '#21385e', '#235463', '#3e244a'], guitar_a='#8f2c36', guitar_b='#5a2230',
                  dress='#3e244a', dot='#f2d68a', table='#2a4466', table2='#22385a', bottle_a='#235463', bottle_b='#152238',
                  fruit='#8f2c36', fruit2='#f2d68a', sheet='#d8cdb8', mask='#0a080f', ruff='#d8cdb8', hand='#3f6a7a', floor='#152238'),
}



OUT = sys.argv[1]
BW, BH = 640, 360
K = 6                       # 1 don vi luoi = 6 px khi ve, = 3 px anh cuoi
W, H = BW * K, BH * K
LW = 1.0                    # net vien chinh (3 px anh cuoi)
LW2 = 0.5                   # net trong


def S(pts): return [(x * K, y * K) for x, y in pts]


def bez(p0, p1, p2, p3, n=28):
    out = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return out


def path(*segs):
    """segs: cac doan bezier (p0,p1,p2,p3) noi tiep, hoac diem don (duong thang)."""
    out = []
    for s in segs:
        out += bez(*s) if len(s) == 4 and isinstance(s[0], tuple) else [s]
    return out


class Canvas:
    def __init__(self, P):
        self.P = {k: (hx(v) if isinstance(v, str) else [hx(c) for c in v]) for k, v in P.items()}
        self.img = Image.new('RGB', (W, H), self.P['wall']); self.d = ImageDraw.Draw(self.img)

    def col(self, c): return self.P[c] if isinstance(c, str) else c

    def stroke(self, pts, lw=LW, color='ink', closed=False):
        p = S(pts)
        if closed: p = p + p[:2]
        self.d.line(p, fill=self.col(color), width=max(1, round(lw * K)), joint='curve')
        r = lw * K / 2
        for x, y in (p[0], p[-1]):
            self.d.ellipse((x - r, y - r, x + r, y + r), fill=self.col(color))

    def poly(self, pts, fill, lw=LW):
        self.d.polygon(S(pts), fill=self.col(fill))
        if lw: self.stroke(pts, lw, closed=True)

    def mask(self, pts):
        m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(S(pts), fill=255); return m

    def pattern(self, pts, pat, lw=LW):
        self.img.paste(pat, (0, 0), self.mask(pts))
        if lw: self.stroke(pts, lw, closed=True)

    def split(self, pts, a, b, cut, lw=LW):
        """To mang pts bang mau a, phan nam trong da giac cut to mau b, roi ve vien."""
        self.poly(pts, a, 0)
        m = self.mask(pts); mc = self.mask(cut)
        self.img.paste(Image.new('RGB', (W, H), self.col(b)), (0, 0), ImageChops.multiply(m, mc))
        if lw: self.stroke(pts, lw, closed=True)

    def ellipse(self, box, fill, lw=LW):
        x0, y0, x1, y1 = (v * K for v in box)
        self.d.ellipse((x0, y0, x1, y1), fill=self.col(fill) if fill else None,
                       outline=self.P['ink'] if lw else None, width=max(1, round(lw * K)) if lw else 0)

    def almond(self, cx, cy, w, h, white, pupil, lw=LW2):
        top = bez((cx - w, cy), (cx - w / 2, cy - h * 1.3), (cx + w / 2, cy - h * 1.3), (cx + w, cy))
        bot = bez((cx + w, cy), (cx + w / 2, cy + h * 1.3), (cx - w / 2, cy + h * 1.3), (cx - w, cy))
        self.poly(top + bot, white, lw)
        r = h * 0.75
        self.ellipse((cx - r, cy - r, cx + r, cy + r), pupil, 0)


def pat_diamonds(C, dw, dh, ox=0, oy=0):
    img = Image.new('RGB', (W, H), C.P['dia'][0]); d = ImageDraw.Draw(img)
    for r in range(-2, BH // (dh // 2) + 3):
        for c in range(-2, BW // dw + 3):
            cx = ox + c * dw + (dw // 2 if r % 2 else 0); cy = oy + r * dh // 2
            pts = S([(cx, cy - dh / 2), (cx + dw / 2, cy), (cx, cy + dh / 2), (cx - dw / 2, cy)])
            d.polygon(pts, fill=C.P['dia'][(r * 2 + c) % 4])
            d.line(pts + pts[:1], fill=C.P['ink'], width=round(0.45 * K))
    return img


def pat_dots(C, base, dot, step=6, r=0.7):
    img = Image.new('RGB', (W, H), C.P[base]); d = ImageDraw.Draw(img)
    for y in range(0, BH, step):
        for x in range((y // step) % 2 * (step // 2), BW, step):
            d.ellipse(((x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K), fill=C.P[dot])
    return img


def pat_bois(C, base, grain):
    img = Image.new('RGB', (W, H), C.P[base]); d = ImageDraw.Draw(img)
    for i in range(-40, BW + 40, 9):
        pts = [((i + 3 * math.sin(y / 31 + i * 0.37)) * K, y * K) for y in range(0, BH + 2, 2)]
        d.line(pts, fill=C.P[grain], width=round(0.4 * K), joint='curve')
    for cx, cy in ():
        for rr in (2.5, 5, 7.5):
            d.ellipse(((cx - rr * 2) * K, (cy - rr) * K, (cx + rr * 2) * K, (cy + rr) * K),
                      outline=C.P[grain], width=round(0.4 * K))
    return img


def pat_stripes(C, a, b, w=4):
    img = Image.new('RGB', (W, H), C.P[a]); d = ImageDraw.Draw(img)
    for x in range(-BH, BW, w * 2):
        d.polygon(S([(x, 0), (x + w, 0), (x + w + BH / 3, BH), (x + BH / 3, BH)]), fill=C.P[b])
    return img


def flower(C, cx, cy, r, col):
    for k in range(5):
        a = k * 2 * math.pi / 5 - math.pi / 2
        px, py = cx + math.cos(a) * r * 0.62, cy + math.sin(a) * r * 0.62
        C.ellipse((px - r * 0.5, py - r * 0.5, px + r * 0.5, py + r * 0.5), col, LW2)
    C.ellipse((cx - r * 0.32, cy - r * 0.32, cx + r * 0.32, cy + r * 0.32), 'ochre', LW2)


def paint(mode):
    C = Canvas(PAL[mode]); P = C.P
    # ---------------- nen: mang phang lon
    C.poly([(0, 0), (170, 0), (140, 360), (0, 360)], 'plane_l')
    C.pattern([(170, 0), (300, 0), (250, 200), (150, 210)], pat_bois(C, 'bois', 'bois2'))
    C.poly([(300, 0), (470, 0), (480, 230), (250, 200)], 'plane_c')
    C.poly([(470, 0), (640, 0), (640, 360), (500, 360), (480, 230)], 'plane_r')
    C.pattern([(150, 210), (250, 200), (480, 230), (300, 260), (140, 260)], pat_stripes(C, 'wall2', 'wall'))
    # cua so
    C.poly([(318, 14), (446, 10), (450, 120), (322, 126)], 'window')
    C.poly([(384, 12), (446, 10), (448, 64), (386, 66)], 'sky2', LW2)
    if mode == 'day':
        C.ellipse((330, 24, 390, 84), 'sun')
        C.d.pieslice(S([(334, 28), (394, 88)]), 270, 360, fill=P['ochre'])
        C.d.arc(S([(334, 28), (394, 88)]), 270, 360, fill=P['ink'], width=round(LW2 * K))
        C.stroke([(364, 28), (364, 58), (394, 58)], LW2)
        for a in range(200, 260, 14):
            r0, r1 = 34, 44; t = math.radians(a)
            C.stroke([(360 + math.cos(t) * r0, 54 + math.sin(t) * r0), (360 + math.cos(t) * r1, 54 + math.sin(t) * r1)], LW2)
    else:
        moon = bez((372, 28), (338, 30), (334, 76), (374, 78)) + bez((374, 78), (352, 70), (350, 38), (372, 28))
        C.poly(moon, 'sun', LW2)
        for sx, sy, r in ((404, 40, 1.4), (424, 92, 1.0), (346, 104, 1.2), (432, 24, 1.0), (410, 104, 0.8)):
            C.stroke([(sx - r * 2, sy), (sx + r * 2, sy)], 0.35, 'sun'); C.stroke([(sx, sy - r * 2), (sx, sy + r * 2)], 0.35, 'sun')
    C.stroke([(384, 12), (388, 124)], LW); C.stroke([(320, 66), (448, 64)], LW)
    # ban nghieng + khan cham
    C.pattern([(120, 268), (520, 250), (560, 360), (90, 360)], pat_bois(C, 'bois', 'bois2'))
    C.pattern([(200, 270), (430, 258), (450, 340), (180, 352)], pat_dots(C, 'table', 'table2', 5, 0.6))
    # to nhac
    C.poly([(410, 262), (470, 256), (476, 300), (414, 306)], 'sheet')
    for k in range(5):
        C.stroke([(417, 268 + k * 2.6), (468, 263 + k * 2.6)], 0.25)
    for k, (nx, ny) in enumerate(((426, 270), (438, 267), (450, 272), (460, 266))):
        C.ellipse((nx - 2, ny - 1.4, nx + 2, ny + 1.4), 'ink', 0); C.stroke([(nx + 1.8, ny), (nx + 1.8, ny - 9)], 0.3)
    for k in range(5):
        C.stroke([(418, 286 + k * 2.6), (472, 282 + k * 2.6)], 0.25)
    # chai chia doi
    bottle = path(((372, 196), (372, 196), (386, 196), (386, 196)), ((386, 196), (386, 216), (398, 224), (398, 240)),
                  (398, 298), (360, 298), ((360, 240), (360, 224), (372, 216), (372, 196)))
    C.split(bottle, 'bottle_a', 'bottle_b', [(379, 180), (420, 180), (420, 310), (379, 310)])
    C.poly([(366, 250), (392, 250), (392, 270), (366, 270)], 'sheet', LW2)
    C.stroke([(370, 257), (388, 257)], 0.3); C.stroke([(370, 263), (384, 263)], 0.3)
    C.poly([(370, 190), (388, 190), (388, 197), (370, 197)], 'ochre', LW2)
    # dia qua
    C.ellipse((268, 278, 340, 296), 'table2')
    C.ellipse((276, 262, 298, 284), 'fruit'); C.ellipse((292, 257, 316, 281), 'fruit2'); C.ellipse((310, 265, 330, 285), 'fruit')
    C.stroke(bez((303, 258), (303, 254), (306, 251), (309, 250)), LW2)
    C.poly(path(((266, 286), (290, 292), (318, 292), (342, 286)), ((342, 286), (338, 296), (332, 300), (328, 302)),
                ((328, 302), (306, 306), (300, 306), (280, 302)), ((280, 302), (274, 298), (270, 294), (266, 286))), 'ochre')
    # ly
    glass = path(((211, 248), (214, 262), (216, 276), (221, 281)), (221, 290), (215, 292), (233, 292), (227, 290), (227, 281),
                 ((227, 281), (232, 276), (234, 262), (237, 248)))
    C.poly(glass, 'face_a'); C.stroke([(213, 258), (235, 258)], LW2)
    # ---------------- Harlequin om dan
    body = [(18, 128), (124, 124), (138, 360), (0, 360), (0, 200)]
    C.pattern(body, pat_diamonds(C, 22, 30, 6, 4))
    ruff = []
    for k in range(9):
        x0 = 8 + k * 13.6
        ruff += bez((x0, 132), (x0 + 2, 118), (x0 + 11.6, 118), (x0 + 13.6, 132))
    C.poly(ruff + [(130, 134), (8, 134)], 'ruff')
    for k in range(1, 9):
        C.stroke([(8 + k * 13.6, 131), (10 + k * 13.6, 126)], 0.3)
    # dau: hinh oval chia doi, mat ben phai nghieng
    head = path(((75, 48), (98, 48), (108, 72), (104, 96)), ((104, 96), (100, 112), (88, 122), (74, 122)),
                ((74, 122), (58, 122), (46, 108), (46, 88)), ((46, 88), (46, 64), (56, 48), (75, 48)))
    C.split(head, 'face_a', 'face_b', [(74, 30), (130, 30), (130, 130), (72, 130)])
    C.stroke(bez((74, 48), (78, 70), (72, 96), (74, 122)), LW2)
    nose = path(((76, 76), (84, 84), (92, 92), (88, 96)), ((88, 96), (84, 98), (80, 98), (76, 96)))
    C.poly(nose, 'face_c', LW2)
    C.poly(path(((40, 70), (60, 64), (90, 64), (110, 68)), (110, 80), ((110, 80), (90, 84), (60, 84), (40, 82))), 'mask', LW2)
    C.almond(58, 74, 7, 3.2, 'face_a', 'eye')
    C.almond(92, 74, 5.5, 2.6, 'face_b', 'eye')
    C.poly(path(((60, 104), (64, 101), (70, 101), (72, 104)), ((72, 104), (68, 108), (64, 108), (60, 104))), 'lips', LW2)
    C.stroke(bez((80, 105), (82, 106), (85, 106), (87, 104)), LW2, 'lips')
    hat = path(((22, 52), (40, 36), (56, 30), (68, 28)), ((68, 28), (90, 30), (112, 38), (126, 48)),
               ((126, 48), (112, 56), (90, 60), (74, 60)), ((74, 60), (56, 60), (38, 58), (22, 52)))
    C.split(hat, 'mask', 'ochre', [(68, 0), (140, 0), (140, 70), (74, 70)])
    C.ellipse((66, 24, 76, 34), 'lips', LW2)
    # dan guitar: can dan ra mep trai
    C.poly([(0, 156), (54, 194), (48, 206), (0, 174)], 'bois2')
    for k in range(5):
        x = 6 + k * 9; C.stroke([(x, 160 + x * 0.68), (x - 3, 172 + x * 0.68)], 0.35, 'face_a')
    gm = Image.new('L', (W, H), 0); gd = ImageDraw.Draw(gm)
    gd.ellipse(S([(34, 186), (84, 232)]), fill=255); gd.ellipse(S([(52, 214), (116, 276)]), fill=255)
    C.img.paste(Image.new('RGB', (W, H), P['guitar_a']), (0, 0), gm)
    cut = Image.new('L', (W, H), 0); ImageDraw.Draw(cut).polygon(S([(72, 0), (200, 0), (200, 360), (92, 360)]), fill=255)
    C.img.paste(Image.new('RGB', (W, H), P['guitar_b']), (0, 0), ImageChops.multiply(gm, cut))
    # vien ngoai cua ca than dan (bo net giao nhau ben trong)
    box = (28 * K, 180 * K, 122 * K, 282 * K)
    sub = gm.crop(box); ring = ImageChops.subtract(sub.filter(ImageFilter.MaxFilter(2 * round(LW * K) + 1)), sub)
    C.img.paste(Image.new('RGB', ring.size, P['ink']), box[:2], ring)
    C.stroke([(84.2, 216), (87.2, 274)], LW2)
    C.ellipse((64, 222, 80, 238), 'ink', 0)
    C.ellipse((61, 219, 83, 241), None, LW2)
    for k in range(4):
        C.stroke([(36 + k * 2.4, 196 + k * 1.6), (102 - k * 0.4, 260 - k * 1.8)], 0.25, 'face_a')
    C.poly([(94, 250), (106, 260), (102, 264), (90, 254)], 'ink', 0)
    # tay phai Harlequin (cong) + ban tay
    arm = path(((112, 136), (128, 150), (124, 190), (110, 214)), ((110, 214), (102, 228), (96, 236), (92, 236)),
               (84, 228), ((84, 228), (96, 210), (106, 186), (104, 150)))
    C.poly(arm, C.P['dia'][2])
    hand = path(((84, 222), (94, 222), (102, 230), (100, 240)), ((100, 240), (96, 248), (84, 246), (80, 238)),
                ((80, 238), (78, 230), (80, 224), (84, 222)))
    C.poly(hand, 'hand')
    for k in range(3): C.stroke(bez((86 + k * 4, 236), (87 + k * 4, 240), (88 + k * 4, 243), (89 + k * 4, 244)), 0.3)
    lhand = path(((8, 166), (16, 162), (24, 168), (22, 178)), ((22, 178), (20, 186), (10, 188), (6, 182)), (6, 170))
    C.poly(lhand, 'hand')
    for k in range(3): C.stroke([(10 + k * 4, 170), (12 + k * 4, 180)], 0.3)
    # ---------------- nguoi phu nu
    hair = path(((540, 120), (520, 70), (556, 34), (600, 28)), ((600, 28), (620, 26), (640, 34), (640, 40)), (640, 232),
                ((640, 232), (620, 224), (590, 200), (570, 172)), ((570, 172), (556, 150), (546, 136), (540, 120)))
    C.poly(hair, 'hair')
    face = path(((562, 62), (572, 56), (600, 54), (610, 56)), ((610, 56), (622, 76), (626, 100), (620, 116)),
                ((620, 116), (616, 132), (610, 146), (596, 150)), ((596, 150), (584, 152), (566, 150), (560, 142)),
                ((560, 142), (556, 136), (558, 132), (552, 128)), ((552, 128), (548, 124), (552, 120), (550, 116)),
                ((550, 116), (546, 112), (550, 108), (554, 106)), ((554, 106), (548, 104), (540, 102), (542, 98)),
                ((542, 98), (548, 92), (552, 84), (552, 78)), ((552, 78), (552, 70), (556, 64), (562, 62)))
    C.split(face, 'face_c', 'face_a', [(588, 40), (640, 40), (640, 170), (590, 170)])
    C.stroke(bez((588, 56), (584, 90), (592, 120), (590, 150)), LW2)
    C.almond(603, 86, 8.5, 3.6, 'face_a', 'eye')
    C.stroke(bez((594, 78), (600, 74), (608, 74), (614, 78)), LW2)          # long may truoc
    C.poly(path(((556, 84), (560, 80), (566, 80), (570, 84)), ((570, 84), (566, 87), (560, 87), (556, 84))), 'face_a', LW2)
    C.ellipse((561, 82.5, 564.5, 85.5), 'eye', 0)
    C.stroke(bez((554, 78), (558, 74), (566, 74), (572, 78)), LW2)          # long may nghieng
    C.poly(path(((550, 118), (556, 116), (562, 118), (566, 120)), ((566, 120), (560, 124), (554, 124), (550, 120))), 'lips', LW2)
    C.stroke(bez((607, 123), (610, 125), (613, 125), (616, 123)), LW2, 'lips')
    C.poly([(578, 148), (600, 146), (604, 176), (576, 178)], 'face_a')
    dress = path((540, 176), ((540, 176), (580, 168), (620, 168), (640, 170)), (640, 360), (512, 360),
                 ((512, 360), (520, 310), (524, 270), (528, 250)), ((528, 250), (532, 220), (536, 196), (540, 176)))
    C.pattern(dress, pat_dots(C, 'dress', 'dot', 6, 0.75))
    C.poly(path(((560, 176), (572, 174), (588, 172), (600, 172)), ((600, 172), (594, 186), (590, 200), (584, 214)),
                ((584, 214), (576, 202), (568, 190), (560, 176))), 'face_a')
    # canh tay + ban tay cam hoa
    C.poly(path(((556, 190), (546, 206), (540, 222), (538, 236)), (550, 244), ((550, 244), (554, 228), (560, 214), (568, 200))),
           'dress')
    C.stroke(bez((544, 226), (545, 212), (546, 198), (546, 186)), LW2)
    C.stroke(bez((542, 226), (536, 212), (528, 200), (521, 193)), LW2)
    C.stroke(bez((543, 226), (540, 212), (537, 200), (535, 192)), LW2)
    hand = path(((532, 228), (540, 220), (552, 220), (556, 228)), ((556, 228), (560, 238), (552, 248), (542, 248)),
                ((542, 248), (532, 246), (528, 236), (532, 228)))
    C.poly(hand, 'hand')
    for k in range(3): C.stroke([(536 + k * 5, 228), (537 + k * 5, 240)], 0.3)
    flower(C, 546, 180, 7, 'fruit'); flower(C, 520, 188, 6, 'fruit2'); flower(C, 535, 188, 5.5, 'face_c')
    # khung muc quanh tranh
    C.d.rectangle((0, 0, W - 1, H - 1), outline=P['ink'], width=round(LW * K))
    return C.img




def save(img, path):
    img = img.resize((1920, 1080), Image.LANCZOS)
    img.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import picasso_page_night
    save(paint('day'), f'{OUT}/bg-scene-day.png')
    save(picasso_page_night.paint(), f'{OUT}/bg-scene-night.png')
