"""Nen Dem v6 cho skin Picasso: canh rieng, cung net ve v5 (vien muc, cong muot).
Ben trai: nguoi phu nu ngu guc tren tay ben ban. Giua: cua so mo ra mai nha va trang khuyet, lan can.
Ben phai: con cu dau tren lung ghe canh ngon nen. Bang mau phe den. Tranh goc, khong chep tranh nao.
Duoc goi tu picasso_page.py."""
import sys, os, math
from PIL import Image, ImageChops
from picasso_page import Canvas, PAL, S, bez, path, pat_stripes, pat_dots, pat_bois, K, W, H, LW, LW2, hx

OUT = sys.argv[1]
NP = dict(PAL['night'], candle='#d8cdb8', flame='#f2d68a', flame2='#e2a832', owl_a='#d8cdb8', owl_b='#3f6a7a',
          roof_a='#21385e', roof_b='#2a4466', roof_c='#3e244a', lamp='#f2d68a', sleeve='#8f2c36', stripe2='#21385e')


def rot(pts, cx, cy, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]


def star(C, x, y, r):
    pts = []
    for k in range(8):
        rr = r if k % 2 == 0 else r * 0.32; a = k * math.pi / 4 - math.pi / 2
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    C.poly(pts, 'sun', 0.3)


def paint():
    C = Canvas(NP); P = C.P
    # ---------- mang nen
    C.poly([(0, 0), (150, 0), (132, 360), (0, 360)], 'plane_l')
    C.pattern([(486, 0), (640, 0), (640, 360), (500, 360)], pat_stripes(C, 'plane_r', 'face_c', 5))
    C.poly([(0, 0), (96, 0), (60, 120), (0, 150)], 'plane_c')
    C.poly([(96, 0), (150, 0), (140, 170), (60, 120)], 'roof_c')
    C.poly([(486, 0), (540, 0), (512, 200), (492, 220)], 'sky2')
    # cua so lon: troi dem, mai nha, trang
    win = [(160, 20), (480, 14), (486, 252), (150, 258)]
    C.poly(win, 'window')
    C.poly([(320, 15), (481, 14), (483, 128), (326, 136)], 'sky2', 0)
    for (x, y, r) in ((200, 48, 3.2), (252, 90, 2.2), (286, 36, 2.6), (232, 140, 1.8), (300, 122, 2.0),
                      (346, 168, 1.8), (458, 150, 2.4), (178, 104, 1.8), (372, 40, 1.8)):
        star(C, x, y, r)
    # trang khuyet + quang
    C.ellipse((388, 34, 464, 110), None, 0.35)
    C.ellipse((380, 26, 472, 118), None, 0.25)
    moon = bez((430, 40), (392, 44), (388, 100), (432, 104)) + bez((432, 104), (408, 92), (406, 52), (430, 40))
    C.poly(moon, 'sun', LW2)
    C.stroke(bez((404, 66), (406, 70), (408, 72), (412, 72)), 0.3)
    # mai nha lap the
    for pts, col in (([(150, 190), (178, 150), (210, 172), (246, 140), (282, 176), (282, 230), (150, 232)], 'plane_l'),
                     ([(350, 176), (372, 128), (402, 150), (440, 120), (484, 172), (484, 232), (350, 232)], 'plane_l')):
        C.poly(pts, col, LW2)
    roofs = [
        ([(152, 200), (190, 176), (226, 196), (226, 258), (151, 258)], 'roof_a'),
        ([(214, 210), (258, 166), (306, 196), (300, 256), (218, 256)], 'roof_c'),
        ([(292, 196), (332, 196), (332, 150), (356, 150), (356, 196), (396, 182), (396, 255), (292, 256)], 'roof_b'),
        ([(384, 200), (424, 160), (476, 192), (484, 252), (390, 254)], 'roof_a'),
        ([(424, 160), (476, 192), (484, 252), (452, 252), (440, 186)], 'sky2'),
    ]
    for pts, col in roofs:
        C.poly(pts, col, LW2)
    for (x, y) in ((176, 214), (196, 228), (248, 206), (266, 226), (312, 214), (340, 166), (366, 222), (420, 214), (444, 232)):
        C.poly([(x, y), (x + 6, y), (x + 6, y + 8), (x, y + 8)], 'lamp', 0.3)
    # khung cua + lan can
    C.stroke(win, LW, closed=True)
    C.stroke([(318, 16), (320, 254)], LW)
    C.poly([(146, 246), (490, 240), (490, 250), (146, 256)], 'bois2', LW2)
    for k in range(9):
        x = 170 + k * 38
        C.stroke([(x, 252), (x, 280)], LW2)
        C.ellipse((x - 5, 258, x + 5, 268), None, 0.4)
    # ---------- ban + khan
    C.pattern([(100, 276), (520, 262), (560, 360), (80, 360)], pat_bois(C, 'bois', 'bois2'))
    C.pattern([(190, 280), (440, 270), (460, 350), (170, 360)], pat_dots(C, 'table', 'table2', 5, 0.6))
    # binh nuoc + qua tren ban (phan lon nam sau ban co)
    jug = path(((300, 248), (296, 260), (288, 268), (288, 286)), ((288, 286), (288, 304), (300, 312), (314, 312)),
               ((314, 312), (328, 312), (338, 304), (338, 286)), ((338, 286), (338, 268), (330, 260), (326, 248)))
    C.split(jug, 'face_a', 'roof_a', [(313, 230), (360, 230), (360, 320), (313, 320)])
    C.stroke(bez((338, 270), (352, 272), (352, 296), (338, 298)), LW)
    C.ellipse((232, 290, 252, 310), 'ochre'); C.ellipse((248, 294, 266, 312), 'sun')
    # ---------- ben trai: nguoi phu nu ngu gu
    # lung + vai ao soc
    back = path((0, 150), ((0, 150), (40, 136), (96, 140), (126, 172)), ((126, 172), (140, 196), (140, 230), (134, 262)),
                (0, 262))
    C.pattern(back, pat_stripes(C, 'sleeve', 'stripe2', 4))
    # toc
    hair = path(((24, 168), (40, 140), (92, 136), (114, 160)), ((114, 160), (130, 180), (126, 214), (110, 232)),
                ((110, 232), (80, 240), (40, 232), (24, 212)), ((24, 212), (16, 196), (16, 180), (24, 168)))
    C.poly(hair, 'hair')
    C.stroke(bez((40, 152), (60, 144), (90, 146), (108, 166)), 0.35, 'plane_l')
    # mat nghieng nam tren tay (xoay -18 do), chia doi hai goc nhin
    cx, cy = 74, 214
    face = path(((50, 196), (60, 186), (88, 184), (100, 194)), ((100, 194), (110, 204), (110, 222), (102, 234)),
                ((102, 234), (92, 244), (62, 246), (52, 236)), ((52, 236), (42, 226), (42, 206), (50, 196)))
    face = rot(face, cx, cy, -18)
    C.split(face, 'face_a', 'face_c', rot([(76, 170), (140, 170), (140, 260), (74, 260)], cx, cy, -18))
    C.stroke(rot(bez((76, 186), (72, 206), (80, 226), (76, 246)), cx, cy, -18), LW2)
    for ex, ey in ((62, 210), (90, 208)):
        C.stroke(rot(bez((ex - 7, ey), (ex - 3, ey + 4), (ex + 3, ey + 4), (ex + 7, ey)), cx, cy, -18), LW2)
        for t in (-4, 0, 4):
            C.stroke(rot([(ex + t, ey + 3), (ex + t * 1.3, ey + 6)], cx, cy, -18), 0.3)
    C.poly(rot(path(((78, 204), (70, 214), (64, 222), (70, 226)), ((70, 226), (74, 227), (78, 226), (80, 224))), cx, cy, -18),
           'face_a', LW2)
    C.poly(rot(path(((66, 234), (72, 231), (80, 231), (86, 234)), ((86, 234), (80, 238), (72, 238), (66, 234))), cx, cy, -18),
           'sleeve', LW2)
    # hai canh tay khoanh tren ban
    arm1 = path(((0, 244), (40, 236), (100, 236), (140, 248)), ((140, 248), (156, 254), (156, 274), (140, 280)),
                ((140, 280), (100, 288), (40, 288), (0, 284)))
    C.poly(arm1, 'hand')
    arm2 = path(((0, 270), (30, 262), (80, 262), (118, 272)), ((118, 272), (132, 276), (132, 296), (118, 300)),
                ((118, 300), (80, 308), (30, 306), (0, 302)))
    C.poly(arm2, 'face_c')
    C.pattern(path((0, 244), ((0, 244), (30, 238), (60, 237), (70, 238)), (74, 286), ((74, 286), (40, 288), (20, 286), (0, 284))),
              pat_stripes(C, 'sleeve', 'stripe2', 3), LW2)
    C.pattern(path((0, 270), ((0, 270), (20, 264), (40, 263), (56, 263)), (60, 305), ((60, 305), (30, 306), (12, 304), (0, 302))),
              pat_stripes(C, 'stripe2', 'sleeve', 3), LW2)
    hand = path(((126, 248), (142, 244), (160, 250), (162, 262)), ((162, 262), (164, 274), (150, 282), (134, 280)), (126, 266))
    C.poly(hand, 'face_a')
    for k in range(4):
        C.stroke(bez((136 + k * 6, 250), (140 + k * 6, 258), (140 + k * 6, 268), (136 + k * 6, 278)), 0.35)
    # ---------- ben phai: cu dau tren lung ghe, ngon nen
    for x in (556, 626):
        C.poly([(x - 4, 166), (x + 4, 166), (x + 6, 360), (x - 6, 360)], 'bois2', LW2)
    C.poly([(546, 160), (636, 156), (638, 172), (548, 176)], 'bois', LW)
    for k in range(3):
        C.stroke([(560 + k * 4, 196 + k * 18), (624 - k * 4, 194 + k * 18)], LW2)
    owl = path(((594, 58), (612, 58), (630, 72), (632, 104)), ((632, 104), (634, 136), (624, 158), (596, 160)),
               ((596, 160), (566, 160), (556, 138), (558, 106)), ((558, 106), (560, 74), (576, 58), (594, 58)))
    C.split(owl, 'owl_a', 'owl_b', [(595, 40), (660, 40), (660, 170), (595, 170)])
    C.poly([(566, 70), (562, 48), (580, 62)], 'owl_a', LW2)
    C.poly([(622, 62), (630, 44), (628, 70)], 'owl_b', LW2)
    for k in range(4):
        for j in range(3):
            x = 574 + j * 14 + (k % 2) * 7; y = 116 + k * 10
            C.stroke([(x - 5, y), (x, y + 5), (x + 5, y)], 0.4)
    wing = path(((630, 98), (644, 120), (636, 150), (620, 158)), ((620, 158), (622, 136), (624, 116), (630, 98)))
    C.poly(wing, 'sleeve', LW2)
    for ex, col in ((580, 'sun'), (610, 'flame2')):
        C.ellipse((ex - 9, 82, ex + 9, 100), col)
        C.ellipse((ex - 4, 87, ex + 4, 95), 'ink', 0)
    C.stroke(bez((568, 80), (574, 72), (586, 72), (592, 78)), LW2); C.stroke(bez((598, 78), (604, 72), (616, 72), (622, 80)), LW2)
    C.poly([(590, 100), (600, 100), (595, 112)], 'ochre', LW2)
    for x in (582, 604):
        for t in (-4, 0, 4):
            C.stroke([(x + t, 158), (x + t * 1.4, 166)], LW2)
    # nen tren dia
    C.ellipse((574, 318, 626, 332), 'roof_b')
    C.poly([(592, 262), (608, 262), (608, 326), (592, 326)], 'candle')
    C.stroke(bez((594, 264), (594, 274), (597, 280), (597, 286)), 0.4)
    C.ellipse((566, 220, 634, 268), None, 0.3); C.ellipse((574, 230, 626, 262), None, 0.25)
    flame = path(((600, 232), (594, 242), (592, 252), (600, 258)), ((600, 258), (608, 252), (606, 242), (600, 232)))
    C.poly(flame, 'flame', LW2)
    C.poly(path(((600, 244), (597, 249), (597, 253), (600, 255)), ((600, 255), (603, 253), (603, 249), (600, 244))), 'flame2', 0)
    C.stroke([(600, 256), (600, 262)], 0.4)
    C.d.rectangle((0, 0, W - 1, H - 1), outline=P['ink'], width=round(LW * K))
    return C.img
