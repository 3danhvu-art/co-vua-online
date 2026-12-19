"""Skin Minimalist, cảnh "Khu Bauhaus" (campus): khu kiến trúc Bauhaus dựng trên một bàn cờ khổng lồ 12 x 12, nhìn
isometric như mô hình kiến trúc, 1440 x 900. Chi tiết dồn sang trái, phải và đáy; giữa trang để trống vì bàn cờ che.

Mỗi chế độ (day, night) ra ba tệp trong web/src/ui/ambience/minimalist/:
- campus-<mode>-base.svg: phần đứng yên (nền trời, phiến bàn cờ, nhà, ghế, cột đèn, bệ tượng, bể phun nước).
- campus-<mode>-live.svg: các vật chuyển động (mặt trời/trăng, mây, khinh khí cầu, chim, quân cờ khổng lồ, người đi bộ,
  người đạp xe, tượng mã đỏ, cờ phướn, cây, đồng hồ cờ, thang máy kính, giàn lau kính, đèn cửa sổ...). Mỗi vật mang
  class "c-..." để minimalist-ambience.css làm hoạt ảnh; MinimalistAmbience.tsx chèn tệp này lên trên ảnh base và
  điều khiển ván cờ của các quân khổng lồ (data-pc, c-last).
- campus-<mode>.svg: base + live ở tư thế nghỉ, làm ảnh nền tĩnh của trang (--page-decor), dùng khi giảm chuyển động.

Chạy: python3 web/scripts/skin-decor/minimalist_campus.py   (in ra toạ độ màn hình của các vật rê chuột được)
"""
import math
import os
import random

OUT = os.path.join(os.path.dirname(__file__), '../../src/ui/ambience/minimalist/')
W, H = 1440, 900
OX, OY, K = 720, 170, 0.85   # gốc thế giới (0,0,0) trên màn hình và tỉ lệ thế giới -> màn hình
C30 = math.cos(math.radians(30))
Q = 100                      # cạnh một ô bàn cờ (đơn vị thế giới)
N = 12


def P(x, y, z=0.0):
    return (OX + (x - y) * C30 * K, OY + ((x + y) * 0.5 - z) * K)


def D(dx, dy, dz=0.0):
    """Độ dời trên màn hình của một độ dời trong thế giới."""
    return ((dx - dy) * C30 * K, ((dx + dy) * 0.5 - dz) * K)


def f1(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.') if abs(v - round(v)) > 1e-9 else str(int(round(v)))


def pts(ps):
    return 'M' + 'L'.join(f'{f1(x)} {f1(y)}' for x, y in ps) + 'Z'


def poly(ps, fill, extra=''):
    return f'<path d="{pts(ps)}" fill="{fill}"{extra}/>'


PAL = {
    'day': dict(sky='#ebe6dc', tileA='#e9e3d7', tileB='#c3cdd6', grid='#1f2630', label='#1f2630',
                top='#fbf8f2', left='#ebe5da', right='#c9c1b3', glassL='#8fa6ba', glassR='#5f7a91', glassHi='#ffffff',
                ink='#1f2630', red='#e53935', redD='#b52a28', redT='#f06b62', slate='#668096', slateD='#4e6577',
                sand='#d4cab9', win='#5f7a91', lit='#ffc46b', tree='#7d9a86', treeD='#5f7d6a', trunk='#6b5a48',
                shadow='#1f2630', shadow_a=0.16, skin='#d4b89a', cloud='#f7f4ee', water='#8fb3cf', waterHi='#ffffff',
                people=('#1f2630', '#e53935', '#668096', '#c9b69a'),
                pieceL='#fbf8f2', pieceR='#d8d1c4', pieceK='#2b313a', pieceKR='#1b2027', last='#d98276', star='#ebe6dc'),
    'night': dict(sky='#18202a', tileA='#2a3644', tileB='#1d2733', grid='#668096', label='#a5b8c9',
                  top='#4a5a6c', left='#3a4858', right='#2a3542', glassL='#2f4256', glassR='#24344a', glassHi='#ffe6b0',
                  ink='#0e131a', red='#ff5a4f', redD='#c23a33', redT='#ff8a80', slate='#668096', slateD='#3f5568',
                  sand='#3a4b5e', win='#24303d', lit='#ffc46b', tree='#2f4a40', treeD='#22362f', trunk='#2a2520',
                  shadow='#000000', shadow_a=0.3, skin='#c9b69a', cloud='#263241', water='#3d5a75', waterHi='#ffe6b0',
                  people=('#ebe6dc', '#ff5a4f', '#7aa6cc', '#c9b69a'),
                  pieceL='#dfe7ef', pieceR='#9fb0c2', pieceK='#46586c', pieceKR='#303e4e', last='#d98276', star='#ebe6dc'),
}

# ------------------------------------------------------------------ dữ liệu dùng chung với MinimalistAmbience.tsx
# Quân cờ khổng lồ: tên -> (loại, phe, ô xuất phát (cột i, hàng j) ). Tâm ô = (i*100+50, j*100+50).
PIECES = {
    'wr': ('rook', 'w', (2, 11)),
    'bpl': ('pawn', 'b', (3, 11)),
    'wp': ('pawn', 'w', (4, 10)),
    'bpr': ('pawn', 'b', (11, 3)),
    'br': ('rook', 'b', (11, 4)),
}
PIECE_SCALE = 1.45


def sq_center(i, j):
    return (i * Q + 50, j * Q + 50)


class Scene:
    def __init__(self, mode):
        self.m = mode
        self.c = PAL[mode]
        self.night = mode == 'night'
        self.base = []
        self.live = []
        self.out = self.base
        self.rnd = random.Random(7 if self.night else 3)
        self.hot = {}
        self.nwin = 0

    def add(self, s):
        self.out.append(s)

    def sh(self):
        return f' fill-opacity="{self.c["shadow_a"]}"'

    # --------------------------------------------------------------- hình khối
    def box(self, x0, y0, z0, x1, y1, z1, top=None, left=None, right=None):
        c = self.c
        self.add(poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], left or c['left']))
        self.add(poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], right or c['right']))
        self.add(poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top or c['top']))

    def shadow(self, x0, y0, x1, y1, h):
        d = h * 0.55
        self.add(poly([P(x0, y1), P(x1, y1), P(x1 + d, y1), P(x1 + d, y0 + d * 0.15), P(x1, y0)], self.c['shadow'], self.sh()))

    def win_y(self, x0, x1, y, z0, z1, cols, rows, gap=0.28):
        """Ô cửa trên mặt +y (mặt phẳng y), trả về danh sách (cột, hàng, đa giác)."""
        cw, rh = (x1 - x0) / cols, (z1 - z0) / rows
        res = []
        for i in range(cols):
            for j in range(rows):
                a, b = x0 + i * cw + cw * gap / 2, x0 + (i + 1) * cw - cw * gap / 2
                lo, hi = z0 + j * rh + rh * gap / 2, z0 + (j + 1) * rh - rh * gap / 2
                res.append((i, j, [P(a, y, lo), P(b, y, lo), P(b, y, hi), P(a, y, hi)]))
        return res

    def win_x(self, x, y0, y1, z0, z1, cols, rows, gap=0.28):
        cw, rh = (y1 - y0) / cols, (z1 - z0) / rows
        res = []
        for i in range(cols):
            for j in range(rows):
                a, b = y0 + i * cw + cw * gap / 2, y0 + (i + 1) * cw - cw * gap / 2
                lo, hi = z0 + j * rh + rh * gap / 2, z0 + (j + 1) * rh - rh * gap / 2
                res.append((i, j, [P(x, a, lo), P(x, b, lo), P(x, b, hi), P(x, a, hi)]))
        return res

    def windows(self, wins, lit_frac=0.35, b='werk'):
        """Cửa sổ vào base; Đêm thêm lớp đèn vào live, mỗi ô bật tắt theo nhịp riêng (c-win). b: toà nhà (rê chuột)."""
        for _, _, p in wins:
            self.base.append(poly(p, self.c['win']))
        if not self.night:
            return
        for _, _, p in wins:
            if self.rnd.random() > 0.72:
                continue
            on = self.rnd.random() < lit_frac
            t = self.rnd.uniform(9, 26)
            dl = -self.rnd.uniform(0, t)
            self.nwin += 1
            self.live.append(f'<path class="c-win c-in-{b}" style="--t:{t:.1f}s;--dl:{dl:.1f}s;--n:{self.nwin % 24}" d="{pts(p)}" fill="{self.c["lit"]}" '
                             f'opacity="{1 if on else 0}"/>')

    def curtain_y(self, x0, x1, y, z0, z1, mull, bands, cid):
        """Tường kính khung mực mảnh. Ngày: vệt nắng loé quét ngang (live, cắt theo khung kính)."""
        c = self.c
        face = [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]
        self.base.append(poly(face, c['glassL']))
        k = x1 - x0
        if not self.night:
            self.base.append(poly([P(x0 + k * .18, y, z0), P(x0 + k * .30, y, z0), P(x0 + k * .48, y, z1), P(x0 + k * .36, y, z1)], c['glassHi'], ' opacity="0.3"'))
        lines = []
        for i in range(mull + 1):
            a, b = P(x0 + k * i / mull, y, z0), P(x0 + k * i / mull, y, z1)
            lines.append(f'M{f1(a[0])} {f1(a[1])}L{f1(b[0])} {f1(b[1])}')
        for j in range(bands + 1):
            z = z0 + (z1 - z0) * j / bands
            a, b = P(x0, y, z), P(x1, y, z)
            lines.append(f'M{f1(a[0])} {f1(a[1])}L{f1(b[0])} {f1(b[1])}')
        mull_path = f'<path d="{"".join(lines)}" stroke="{c["ink"] if not self.night else "#56677a"}" stroke-width="1.1" opacity="0.7" fill="none"/>'
        self.base.append(mull_path)
        if self.night:
            # Đêm: kính sáng ấm từng khoang, bật tắt như người làm việc muộn
            for i in range(mull):
                for j in range(bands):
                    if self.rnd.random() < 0.45:
                        continue
                    a0, a1 = x0 + k * i / mull + 2, x0 + k * (i + 1) / mull - 2
                    b0, b1 = z0 + (z1 - z0) * j / bands + 2, z0 + (z1 - z0) * (j + 1) / bands - 2
                    t = self.rnd.uniform(10, 24)
                    on = self.rnd.random() < 0.5
                    self.nwin += 1
                    self.live.append(f'<path class="c-win c-in-{cid}" style="--t:{t:.1f}s;--dl:{-self.rnd.uniform(0, t):.1f}s;--n:{self.nwin % 24}" '
                                     f'd="{pts([P(a0, y, b0), P(a1, y, b0), P(a1, y, b1), P(a0, y, b1)])}" fill="{c["lit"]}" opacity="{1 if on else 0}"/>')
        else:
            # vệt loé: hình bình hành sáng chạy dọc mặt kính, cắt theo khung (clipPath)
            w = k * 0.16
            band = [P(x0 - w * 2, y, z0), P(x0 - w, y, z0), P(x0 - w * 0.2, y, z1), P(x0 - w * 1.2, y, z1)]
            dx, dy = D(k + w * 3, 0)
            self.live.append(f'<clipPath id="cl-{cid}"><path d="{pts(face)}"/></clipPath>'
                             f'<g clip-path="url(#cl-{cid})"><path class="c-glint c-in-{cid}" style="--gx:{f1(dx)};--gy:{f1(dy)}" '
                             f'd="{pts(band)}" fill="#ffffff" opacity="0"/></g>')

    def tree(self, x, y, h=60, r=26, cone=False, i=0):
        c = self.c
        bx, by = P(x, y, 0)
        s = [f'<ellipse cx="{f1(bx + 10)}" cy="{f1(by + 2)}" rx="{f1(r * .9)}" ry="{f1(r * .35)}" fill="{c["shadow"]}"{self.sh()}/>']
        crown = []
        s.append(f'<rect x="{f1(bx - 2)}" y="{f1(by - h * .45)}" width="4" height="{f1(h * .45)}" fill="{c["trunk"]}"/>')
        if cone:
            crown.append(poly([(bx - r * .6, by - h * .3), (bx, by - h * 1.25), (bx + r * .6, by - h * .3)], c['tree']))
            crown.append(poly([(bx, by - h * 1.25), (bx + r * .6, by - h * .3), (bx, by - h * .3)], c['treeD']))
        else:
            cy = by - h * .45 - r * .8
            crown.append(f'<circle cx="{f1(bx)}" cy="{f1(cy)}" r="{f1(r)}" fill="{c["tree"]}"/>')
            crown.append(f'<path d="M{f1(bx)} {f1(cy - r)}A{f1(r)} {f1(r)} 0 0 1 {f1(bx)} {f1(cy + r)}Z" fill="{c["treeD"]}"/>')
        s.append(f'<g class="c-tree" style="--i:{i};transform-origin:{f1(bx)}px {f1(by - h * .3)}px">{"".join(crown)}</g>')
        return ''.join(s)

    def person_svg(self, bx, by, col, s=1.7, legs=True):
        c = self.c
        head = c['skin']
        body = (f'<ellipse cx="{f1(bx + 3)}" cy="{f1(by)}" rx="{f1(4 * s)}" ry="{f1(1.6 * s)}" fill="{c["shadow"]}"{self.sh()}/>')
        if legs:
            body += (f'<rect class="c-leg" x="{f1(bx - 1.8 * s)}" y="{f1(by - 5 * s)}" width="{f1(1.4 * s)}" height="{f1(5 * s)}" fill="{c["ink"] if not self.night else "#0b0f14"}"/>'
                     f'<rect class="c-leg c-leg-b" x="{f1(bx + .4 * s)}" y="{f1(by - 5 * s)}" width="{f1(1.4 * s)}" height="{f1(5 * s)}" fill="{c["ink"] if not self.night else "#0b0f14"}"/>')
        body += (f'<g class="c-body"><rect x="{f1(bx - 2.6 * s)}" y="{f1(by - 13 * s)}" width="{f1(5.2 * s)}" height="{f1(10 * s)}" rx="{f1(2.4 * s)}" fill="{col}"/>'
                 f'<circle cx="{f1(bx)}" cy="{f1(by - 15.5 * s)}" r="{f1(2.6 * s)}" fill="{head}"/></g>')
        return body

    # --------------------------------------------------------------- quân cờ khổng lồ (live)
    def piece_svg(self, kind, side, x, y, s):
        c = self.c
        L, R = (c['pieceK'], c['pieceKR']) if side == 'b' else (c['pieceL'], c['pieceR'])
        bx, by = P(x, y, 0)
        out = [f'<ellipse class="c-pshadow" cx="{f1(bx + 16 * s)}" cy="{f1(by + 2)}" rx="{f1(30 * s)}" ry="{f1(9 * s)}" fill="{c["shadow"]}"{self.sh()}/>']
        body = []

        def half(l, r):
            body.append(poly(l, L))
            body.append(poly(r, R))
        if kind == 'pawn':
            half([(bx - 24 * s, by), (bx - 24 * s, by - 8 * s), (bx, by - 8 * s), (bx, by + 2)],
                 [(bx, by + 2), (bx, by - 8 * s), (bx + 24 * s, by - 8 * s), (bx + 24 * s, by)])
            half([(bx - 18 * s, by - 8 * s), (bx - 8 * s, by - 46 * s), (bx, by - 46 * s), (bx, by - 8 * s)],
                 [(bx, by - 8 * s), (bx, by - 46 * s), (bx + 8 * s, by - 46 * s), (bx + 18 * s, by - 8 * s)])
            half([(bx - 14 * s, by - 46 * s), (bx - 14 * s, by - 51 * s), (bx, by - 51 * s), (bx, by - 46 * s)],
                 [(bx, by - 46 * s), (bx, by - 51 * s), (bx + 14 * s, by - 51 * s), (bx + 14 * s, by - 46 * s)])
            r = 13 * s
            cy = by - 51 * s - r * .9
            body.append(f'<circle cx="{f1(bx)}" cy="{f1(cy)}" r="{f1(r)}" fill="{L}"/>')
            body.append(f'<path d="M{f1(bx)} {f1(cy - r)}A{f1(r)} {f1(r)} 0 0 1 {f1(bx)} {f1(cy + r)}Z" fill="{R}"/>')
        else:
            half([(bx - 24 * s, by), (bx - 24 * s, by - 9 * s), (bx, by - 9 * s), (bx, by + 2)], [(bx, by + 2), (bx, by - 9 * s), (bx + 24 * s, by - 9 * s), (bx + 24 * s, by)])
            half([(bx - 17 * s, by - 9 * s), (bx - 14 * s, by - 52 * s), (bx, by - 52 * s), (bx, by - 9 * s)], [(bx, by - 9 * s), (bx, by - 52 * s), (bx + 14 * s, by - 52 * s), (bx + 17 * s, by - 9 * s)])
            half([(bx - 19 * s, by - 52 * s), (bx - 19 * s, by - 68 * s), (bx, by - 68 * s), (bx, by - 52 * s)], [(bx, by - 52 * s), (bx, by - 68 * s), (bx + 19 * s, by - 68 * s), (bx + 19 * s, by - 52 * s)])
            for k in (-19, -6, 7):
                body.append(f'<rect x="{f1(bx + k * s)}" y="{f1(by - 76 * s)}" width="{f1(12 * s)}" height="{f1(9 * s)}" fill="{L if k < 0 else R}"/>')
        out.append(f'<g class="c-hop" style="transform-origin:{f1(bx)}px {f1(by)}px">{"".join(body)}</g>')
        return ''.join(out)

    def square(self, i, j):
        return [P(i * Q, j * Q), P((i + 1) * Q, j * Q), P((i + 1) * Q, (j + 1) * Q), P(i * Q, (j + 1) * Q)]

    # --------------------------------------------------------------- tượng mã đỏ
    def knight_svg(self, x, y, s=1.0, thick=26, lift=14):
        c = self.c
        sil = [(0, 0), (64, 0), (64, -12), (56, -12), (60, -48), (70, -78), (66, -104), (52, -124), (34, -132), (28, -146),
               (20, -130), (6, -120), (-14, -98), (-22, -80), (-16, -70), (0, -76), (10, -72), (-6, -52), (-4, -12), (0, -12)]

        def pt(u, v, depth):
            a, b = P(x - depth, y + u * s, -v * s)
            return (a, b - lift)
        out = [poly([pt(u, v, thick) for u, v in sil], c['redD'])]
        for k in range(len(sil)):
            a, b = sil[k], sil[(k + 1) % len(sil)]
            out.append(poly([pt(*a, thick), pt(*b, thick), pt(*b, 0), pt(*a, 0)], c['redD']))
        out.append(poly([pt(u, v, 0) for u, v in sil], c['red']))
        e = pt(28, -118, 0)
        out.append(f'<circle cx="{f1(e[0])}" cy="{f1(e[1])}" r="{f1(3.2 * s)}" fill="{c["ink"]}"/>')
        bx, by = P(x - thick / 2, y + 32 * s, lift * -1 / K)
        return ''.join(out), (bx, by)

    # --------------------------------------------------------------- dựng cảnh
    def build(self):
        c = self.c
        night = self.night
        rnd = self.rnd
        L = self.live
        B = self.base
        B.append(f'<rect width="{W}" height="{H}" fill="{c["sky"]}"/>')

        # ================= trời (live, lớp thị sai)
        sky = []
        if night:
            stars = random.Random(4)
            for _ in range(90):
                x, y = stars.uniform(0, W), stars.uniform(0, 430)
                r = stars.choice((0.8, 1, 1.3, 1.8))
                o = stars.uniform(.3, .9)
                if y > 160 + abs(x - 720) * 0.577:
                    continue
                if r >= 1.3 and stars.random() < 0.7:
                    sky.append(f'<circle class="c-star" style="--t:{stars.uniform(2.4, 5.5):.1f}s;--dl:{-stars.uniform(0, 5):.1f}s" cx="{x:.0f}" cy="{y:.0f}" r="{r * 1.3:.1f}" fill="{c["star"]}" opacity="{o:.2f}"/>')
                else:
                    B.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" fill="{c["star"]}" opacity="{o:.2f}"/>')
            mx, my = 1240, 150
            ticks = ''.join(f'<rect x="{mx - 1.5}" y="{my - 86}" width="3" height="{12 if a % 90 == 0 else 7}" fill="{c["red"]}" transform="rotate({a} {mx} {my})"/>' for a in range(0, 360, 15))
            sky.append(f'<g class="p" style="--d:3"><g class="c-ticks" style="transform-origin:{mx}px {my}px" opacity="0.55">{ticks}</g>'
                       f'<circle class="c-halo" cx="{mx}" cy="{my}" r="70" fill="{c["red"]}" opacity="0.1"/>'
                       f'<circle cx="{mx}" cy="{my}" r="58" fill="none" stroke="{c["red"]}" stroke-width="10"/>'
                       f'<circle class="c-core" cx="{mx}" cy="{my}" r="20" fill="{c["red"]}"/></g>')
            self.hot['sun'] = (mx, my, 96)
        else:
            sx, sy = 190, 170
            ticks = ''.join(f'<rect x="{sx - 1.5}" y="{sy - 126}" width="3" height="{14 if a % 90 == 0 else 8}" fill="{c["ink"]}" transform="rotate({a} {sx} {sy})"/>' for a in range(0, 360, 15))
            sky.append(f'<g class="p" style="--d:3"><g class="c-ticks" style="transform-origin:{sx}px {sy}px" opacity="0.45">{ticks}</g>'
                       f'<circle class="c-halo" cx="{sx}" cy="{sy}" r="104" fill="{c["red"]}" opacity="0.14"/>'
                       f'<circle class="c-sun" cx="{sx}" cy="{sy}" r="92" fill="{c["red"]}"/></g>')
            self.hot['sun'] = (sx, sy, 120)
        # mây phẳng trôi chậm
        cl = []
        clouds = ((330, 120, 120), (1040, 270, 150), (1330, 330, 90), (20, 300, 100)) if night else ((330, 120, 120), (1140, 90, 150), (1290, 196, 90), (20, 300, 100))
        for k, (x, y, w) in enumerate(clouds):
            cl.append(f'<g class="c-cloud" style="--i:{k}"><rect x="{x}" y="{y}" width="{w}" height="22" rx="11" fill="{c["cloud"]}"/>'
                      f'<rect x="{x + w * .25:.0f}" y="{y - 14}" width="{w * .45:.0f}" height="22" rx="11" fill="{c["cloud"]}"/></g>')
        sky.append(f'<g class="p" style="--d:5">{"".join(cl)}</g>')
        # khinh khí cầu đỏ trôi bên trái (Đêm có lửa đốt sáng)
        bxl, byl = 330, 300
        balloon = (f'<g class="c-sway" style="transform-origin:{bxl}px {byl - 40}px">'
                   f'<path d="M{bxl - 34} {byl - 46}A34 36 0 1 1 {bxl + 34} {byl - 46}C{bxl + 34} {byl - 22} {bxl + 12} {byl - 8} {bxl + 8} {byl}H{bxl - 8}C{bxl - 12} {byl - 8} {bxl - 34} {byl - 22} {bxl - 34} {byl - 46}Z" fill="{c["red"]}"/>'
                   f'<path d="M{bxl} {byl - 82}A14 36 0 0 1 {bxl} {byl}A14 46 0 0 0 {bxl} {byl - 82}Z" fill="{c["redD"]}" opacity="0.5"/>'
                   f'<path d="M{bxl + 2} {byl - 82}A34 36 0 0 1 {bxl + 34} {byl - 46}C{bxl + 34} {byl - 22} {bxl + 12} {byl - 8} {bxl + 8} {byl}H{bxl + 2}Z" fill="{c["redD"]}"/>'
                   f'<rect x="{bxl - 8}" y="{byl - 2}" width="16" height="4" fill="{c["ink"] if not night else "#56677a"}"/>'
                   f'<path d="M{bxl - 7} {byl + 2}L{bxl - 6} {byl + 12}M{bxl + 7} {byl + 2}L{bxl + 6} {byl + 12}" stroke="{c["ink"] if not night else "#56677a"}" stroke-width="1.2"/>'
                   + (f'<circle class="c-burner" cx="{bxl}" cy="{byl - 6}" r="7" fill="{c["lit"]}" opacity="0.8"/>' if night else '') +
                   f'<rect x="{bxl - 7}" y="{byl + 12}" width="14" height="10" fill="{c["sand"] if not night else "#5d4a3a"}"/></g>')
        sky.append(f'<g class="p" style="--d:7"><g class="c-balloon">{balloon}</g></g>')
        # hai con chim lượn vòng quanh tháp
        birds = []
        for k, (x, y) in enumerate(((150, 330), (190, 352))):
            wing = c['ink'] if not night else '#a5b8c9'
            birds.append(f'<g class="c-bird" style="--i:{k}"><path class="c-wing" style="transform-origin:{x}px {y}px" d="M{x - 9} {y - 3}Q{x - 4} {y - 6} {x} {y}Q{x + 4} {y - 6} {x + 9} {y - 3}" stroke="{wing}" stroke-width="2" fill="none" stroke-linecap="round"/></g>')
        sky.append(f'<g class="p" style="--d:9">{"".join(birds)}</g>')
        L.append('<g class="c-sky">' + ''.join(sky) + '</g>')

        # ================= phiến bàn cờ
        E = N * Q
        B.append(poly([P(E, 0, 0), P(E, E, 0), P(E, E, -46), P(E, 0, -46)], c['right']))
        B.append(poly([P(0, E, 0), P(E, E, 0), P(E, E, -46), P(0, E, -46)], c['left']))
        for i in range(N):
            for j in range(N):
                B.append(poly(self.square(i, j), c['tileA'] if (i + j) % 2 == 0 else c['tileB']))
        g = []
        for k in range(N + 1):
            a, b = P(k * Q, 0), P(k * Q, E)
            g.append(f'M{f1(a[0])} {f1(a[1])}L{f1(b[0])} {f1(b[1])}')
            a, b = P(0, k * Q), P(E, k * Q)
            g.append(f'M{f1(a[0])} {f1(a[1])}L{f1(b[0])} {f1(b[1])}')
        B.append(f'<path d="{"".join(g)}" stroke="{c["grid"]}" stroke-width="0.8" opacity="{0.35 if night else 0.18}" fill="none"/>')
        lip = c['grid'] if night else c['ink']
        B.append(f'<path d="M{f1(P(0, E)[0])} {f1(P(0, E)[1])}L{f1(P(0, 0)[0])} {f1(P(0, 0)[1])}L{f1(P(E, 0)[0])} {f1(P(E, 0)[1])}" stroke="{lip}" stroke-width="3" fill="none"/>')
        font = 'font-family="Be Vietnam Pro, Inter, Helvetica, Arial, sans-serif" font-size="13" font-weight="600"'
        for k in range(N):
            a = P(E, k * Q + 50, -24)
            b = P(k * Q + 50, E, -24)
            B.append(f'<text x="{f1(a[0])}" y="{f1(a[1] + 5)}" {font} fill="{c["label"]}" text-anchor="middle" opacity="0.6">{N - k}</text>')
            B.append(f'<text x="{f1(b[0])}" y="{f1(b[1] + 5)}" {font} fill="{c["label"]}" text-anchor="middle" opacity="0.6">{"abcdefghijkl"[k]}</text>')

        # ================= mặt đất động (live): nước đi cuối, ô đích đỏ nhịp, vòng đáp
        g0 = []
        o = self.square(0, 0)
        for k, (i, j) in enumerate(((11, 3), (11, 4))):
            dx, dy = D(i * Q, j * Q)
            g0.append(f'<path class="c-last" data-last="{"ab"[k]}" d="{pts(o)}" fill="{c["last"]}" opacity="0.7" transform="translate({f1(dx)} {f1(dy)})"/>')
        for k, (i, j) in enumerate(((11, 5), (8, 4))):
            cx, cy = sq_center(i, j)
            sqr = lambda m: [P(cx - m, cy - m), P(cx + m, cy - m), P(cx + m, cy + m), P(cx - m, cy + m)]
            sx_, sy_ = P(cx, cy)
            g0.append(f'<g class="c-target" style="--i:{k};transform-origin:{f1(sx_)}px {f1(sy_)}px">{poly(sqr(30), "none", f" stroke=\"{c["red"]}\" stroke-width=\"3\"")}{poly(sqr(11), c["red"])}</g>')
        lx, ly = P(50, 50)
        g0.append(f'<ellipse class="c-land" cx="{f1(lx)}" cy="{f1(ly)}" rx="60" ry="30" fill="none" stroke="{c["red"]}" stroke-width="3" opacity="0"/>')
        L.append('<g class="c-ground">' + ''.join(g0) + '</g>')

        roof_l = c['left'] if night else c['ink']
        roof_r = c['right'] if night else c['ink']
        ground = []   # (độ sâu, svg) vật live trên mặt đất, vẽ theo độ sâu x + y

        # ================= cụm trái: xưởng Werkstatt tường kính, cầu kính, tháp Prellerhaus ban công đỏ, thang máy kính
        self.out = B
        self.shadow(60, 700, 280, 860, 140)
        self.box(60, 700, 0, 280, 860, 140)
        self.out = B
        self.curtain_y(70, 270, 860, 20, 126, 10, 3, 'werk')
        wk = P(190, 860, 70)
        self.hot['werk'] = (wk[0], wk[1], 70)
        self.windows(self.win_x(280, 712, 850, 28, 120, 5, 3))
        self.box(56, 696, 140, 284, 864, 149, left=roof_l, right=roof_r)
        self.box(120, 860, 56, 170, 930, 100)
        self.windows(self.win_y(124, 166, 930, 64, 94, 2, 1), 0.6)
        self.shadow(70, 930, 190, 1030, 280)
        self.box(70, 930, 0, 190, 1030, 280)
        self.windows(self.win_x(190, 940, 994, 20, 262, 3, 7), b='tower')
        # ban công đỏ
        for j in range(6):
            z = 36 + j * 40
            for i, xb in enumerate((80, 116, 150)):
                if (i + j) % 2:
                    continue
                self.box(xb, 1030, z, xb + 28, 1046, z + 6, top=c['redT'], left=c['red'], right=c['redD'])
                self.windows(self.win_y(xb + 2, xb + 26, 1030, z + 8, z + 30, 1, 1), 0.5, b='tower')
        # người trên ban công vẫy tay (live)
        wx, wy = P(122, 1040, 162)
        arm = c['skin']
        L_balc = (f'<g class="c-waver">{self.person_svg(wx, wy, c["people"][2], 1.3, legs=False)}'
                  f'<rect class="c-arm" style="transform-origin:{f1(wx + 3)}px {f1(wy - 14)}px" x="{f1(wx + 2.4)}" y="{f1(wy - 24)}" width="2.2" height="10" rx="1" fill="{arm}"/></g>')
        # thang máy kính trên mặt +x của tháp
        sx0, sx1, sy0, sy1 = 190, 206, 998, 1024
        self.box(sx0, sy0, 0, sx1, sy1, 296, top=c['ink'] if not night else c['top'],
                 left=c['glassR'], right=c['glassL'])
        rails = [P(sx1, sy0 + 2, 0), P(sx1, sy0 + 2, 296)]
        B.append(f'<path d="M{f1(rails[0][0])} {f1(rails[0][1])}L{f1(rails[1][0])} {f1(rails[1][1])}" stroke="{c["ink"] if not night else "#56677a"}" stroke-width="1"/>')
        self.box(66, 926, 280, 194, 1034, 288, left=roof_l, right=roof_r)
        # cột ăng-ten trên mái tháp, đèn đỏ chớp
        ax, ay = P(110, 960, 288)
        B.append(f'<rect x="{f1(ax - 1)}" y="{f1(ay - 44)}" width="2" height="44" fill="{c["ink"] if not night else "#8a9bb0"}"/>')
        self.out = L
        cab = []
        self.out = cab
        self.box(sx0 + 1, sy0 + 2, 8, sx1 + 3, sy1 - 2, 40, top=c['redT'], left=c['red'], right=c['redD'])
        self.out = L
        cab_svg = ''.join(cab)
        L_tower = (f'<g class="c-cab">{cab_svg}</g>'
                   f'<circle class="c-beacon" cx="{f1(ax)}" cy="{f1(ay - 46)}" r="3.5" fill="{c["red"]}"/>'
                   + L_balc)
        L.append(L_tower)

        # ================= đồ trên sân trái
        self.out = B
        # bể phun nước tròn
        fx, fy = 391, 833
        fcx, fcy = P(fx, fy)
        B.append(f'<ellipse cx="{f1(fcx + 6)}" cy="{f1(fcy + 4)}" rx="44" ry="21" fill="{c["shadow"]}"{self.sh()}/>')
        B.append(f'<path d="M{f1(fcx - 40)} {f1(fcy)}A40 19 0 0 0 {f1(fcx + 40)} {f1(fcy)}V{f1(fcy - 8)}A40 19 0 0 1 {f1(fcx - 40)} {f1(fcy - 8)}Z" fill="{c["right"]}"/>')
        B.append(f'<ellipse cx="{f1(fcx)}" cy="{f1(fcy - 8)}" rx="40" ry="19" fill="{c["top"]}"/>')
        B.append(f'<ellipse cx="{f1(fcx)}" cy="{f1(fcy - 8)}" rx="34" ry="16" fill="{c["water"]}"/>')
        B.append(f'<rect x="{f1(fcx - 3)}" y="{f1(fcy - 20)}" width="6" height="12" fill="{c["slate"]}"/>')
        jets = ''.join(f'<ellipse class="c-ripple" style="--i:{k};transform-origin:{f1(fcx)}px {f1(fcy - 8)}px" cx="{f1(fcx)}" cy="{f1(fcy - 8)}" rx="30" ry="14" fill="none" stroke="{c["waterHi"]}" stroke-width="1.5" opacity="0"/>' for k in range(3))
        jets += (f'<path class="c-jet" style="transform-origin:{f1(fcx)}px {f1(fcy - 18)}px" d="M{f1(fcx - 3)} {f1(fcy - 18)}C{f1(fcx - 4)} {f1(fcy - 44)} {f1(fcx - 2)} {f1(fcy - 56)} {f1(fcx)} {f1(fcy - 60)}C{f1(fcx + 2)} {f1(fcy - 56)} {f1(fcx + 4)} {f1(fcy - 44)} {f1(fcx + 3)} {f1(fcy - 18)}Z" fill="{c["water"]}" opacity="0.9"/>')
        drops = ''.join(f'<circle class="c-drop" style="--i:{k};--ddx:{dx_}" cx="{f1(fcx)}" cy="{f1(fcy - 58)}" r="2.2" fill="{c["water"]}" opacity="0"/>'
                        for k, dx_ in enumerate((-22, -12, 12, 22, -30, 30)))
        ground.append((fx + fy, f'<g class="c-fountain">{jets}{drops}</g>'))
        self.hot['fountain'] = (fcx, fcy - 24, 48)

        # ghế đỏ, người ngồi đọc
        self.box(300, 700, 0, 312, 770, 8, top=c['redT'], left=c['red'], right=c['redD'])
        rx, ry = P(306, 740, 8)
        B.append(f'<rect x="{f1(rx - 4)}" y="{f1(ry - 18)}" width="8" height="15" rx="3" fill="{c["people"][2]}"/>'
                 f'<circle cx="{f1(rx)}" cy="{f1(ry - 21)}" r="4.4" fill="{c["skin"]}"/>'
                 f'<rect x="{f1(rx + 3)}" y="{f1(ry - 13)}" width="7" height="5" fill="{c["top"]}"/>')
        # cột đèn
        lamps = ((250, 880), (840, 200))
        for (x, y) in lamps:
            bx, by = P(x, y)
            B.append(f'<rect x="{f1(bx - 1.5)}" y="{f1(by - 46)}" width="3" height="46" fill="{c["ink"] if not night else "#0e131a"}"/>')
            B.append(f'<rect x="{f1(bx - 6)}" y="{f1(by - 50)}" width="12" height="4" fill="{c["ink"] if not night else "#56677a"}"/>')
            if night:
                ground.append((x + y - 1, f'<g class="c-lamp" style="--i:{len(ground)}"><ellipse cx="{f1(bx)}" cy="{f1(by)}" rx="46" ry="20" fill="{c["lit"]}" opacity="0.18"/>'
                                          f'<circle cx="{f1(bx)}" cy="{f1(by - 50)}" r="16" fill="{c["lit"]}" opacity="0.25"/>'
                                          f'<circle cx="{f1(bx)}" cy="{f1(by - 48)}" r="5" fill="{c["lit"]}"/></g>'))
        # đồng hồ cờ vua khổng lồ: hai nút bấm luân phiên khi một quân đi, hai kim quay
        cxw, cyw = 1030, 560
        self.box(cxw, cyw, 0, cxw + 36, cyw + 80, 34, top=c['top'], left=c['left'], right=c['right'])
        faces = []
        for k, v in enumerate((cyw + 20, cyw + 60)):
            fc = P(cxw + 36, v, 18)
            faces.append(f'<ellipse cx="{f1(fc[0])}" cy="{f1(fc[1])}" rx="11" ry="12" fill="{c["sky"] if not night else "#dfe7ef"}" stroke="{c["ink"]}" stroke-width="1.6"/>')
            faces.append(f'<rect class="c-hand c-hand-{"wb"[k]}" style="transform-origin:{f1(fc[0])}px {f1(fc[1])}px" x="{f1(fc[0] - 1)}" y="{f1(fc[1] - 9)}" width="2" height="9" fill="{c["red"] if k == 0 else c["ink"]}"/>')
        btns = []
        for k, v in enumerate((cyw + 12, cyw + 52)):
            b = []
            self.out = b
            self.box(cxw + 10, v, 34, cxw + 26, v + 16, 42, top=c['redT'] if k == 0 else c['slate'], left=c['red'] if k == 0 else c['slateD'], right=c['redD'] if k == 0 else c['ink'])
            btns.append(f'<g class="c-btn c-btn-{"wb"[k]}">{"".join(b)}</g>')
        self.out = B
        ground.append((cxw + cyw + 120, f'<g class="c-clock">{"".join(faces)}{"".join(btns)}</g>'))
        ccx, ccy = P(cxw + 18, cyw + 40, 30)
        self.hot['clock'] = (ccx, ccy, 40)

        # ================= cụm phải: cánh cầu trên cột, tháp băng cửa ngang, bể nước đỏ, giàn lau kính
        self.shadow(720, 60, 980, 150, 150)
        for xc in range(740, 980, 44):
            self.box(xc, 140, 0, xc + 6, 146, 74, top=c['ink'], left=c['slateD'], right=c['ink'])
        self.box(700, 60, 74, 990, 150, 140)
        self.curtain_y(710, 980, 150, 86, 132, 12, 1, 'wing')
        self.box(696, 56, 140, 994, 154, 148, left=roof_l, right=roof_r)
        # cột cờ phướn trước cánh cầu
        flags = []
        for k, x in enumerate((690, 750, 810)):
            y = 206
            bx, by = P(x, y)
            top_ = P(x, y, 104)
            B.append(f'<rect x="{f1(bx - 1.2)}" y="{f1(top_[1])}" width="2.4" height="{f1(by - top_[1])}" fill="{c["ink"] if not night else "#8a9bb0"}"/>')
            col = (c['red'], c['slate'], c['sand'] if not night else '#c9b69a')[k]
            a, b2 = P(x, y + 2, 100), P(x, y + 32, 100)
            a2, b3 = P(x, y + 2, 52), P(x, y + 32, 52)
            flags.append((x + y, f'<path class="c-flag" style="--i:{k};transform-origin:{f1(a[0])}px {f1(a[1])}px" d="{pts([a, b2, b3, a2])}" fill="{col}"/>'))
        ground.extend(flags)
        fx_, fy_ = P(750, 220, 70)
        self.hot['flags'] = (fx_, fy_, 60)

        self.shadow(1000, 180, 1110, 320, 250)
        self.box(1000, 180, 0, 1110, 320, 250)
        ribs = []
        for k in range(8):
            z = 18 + k * 29
            for face in ('y', 'x'):
                p = ([P(1006, 320, z), P(1104, 320, z), P(1104, 320, z + 13), P(1006, 320, z + 13)] if face == 'y'
                     else [P(1110, 186, z), P(1110, 314, z), P(1110, 314, z + 13), P(1110, 186, z + 13)])
                B.append(poly(p, c['win']))
                ribs.append(f'<path class="c-rib" style="--k:{k};--f:{0 if face == "y" else 1}" d="{pts(p)}" fill="{c["lit"] if night else "#ffffff"}" opacity="{(1 if (k * 3 + (face == "x")) % 4 == 0 else 0) if night else 0}"/>')
        self.box(996, 176, 250, 1114, 324, 258, left=roof_l, right=roof_r)
        # bể nước trụ đỏ
        cx_, cy0 = P(1060, 220, 258)
        _, cy1 = P(1060, 220, 298)
        r_ = 20
        B.append(f'<path d="M{f1(cx_ - r_)} {f1(cy0)}A{r_} {r_ / 2} 0 0 0 {f1(cx_ + r_)} {f1(cy0)}V{f1(cy1)}H{f1(cx_ - r_)}Z" fill="{c["redD"]}"/>')
        B.append(f'<path d="M{f1(cx_ - r_)} {f1(cy0)}A{r_} {r_ / 2} 0 0 0 {f1(cx_ - 2)} {f1(cy0 + 10)}V{f1(cy1 + 10)}L{f1(cx_ - r_)} {f1(cy1)}Z" fill="{c["red"]}"/>')
        B.append(f'<ellipse cx="{f1(cx_)}" cy="{f1(cy1)}" rx="{r_}" ry="{r_ / 2}" fill="{c["redT"]}"/>')
        tx_, ty_ = P(1086, 300, 258)
        B.append(f'<rect x="{f1(tx_ - 1)}" y="{f1(ty_ - 36)}" width="2" height="36" fill="{c["ink"] if not night else "#8a9bb0"}"/>')
        # giàn lau kính trượt lên xuống trên mặt +x, có người lau
        gond = []
        self.out = gond
        self.box(1110, 230, 150, 1124, 290, 160, top=c['slate'], left=c['slateD'], right=c['ink'])
        self.out = B
        g1, g2 = P(1117, 236, 84), P(1117, 284, 84)
        t1, t2 = P(1117, 236, 258), P(1117, 284, 258)
        gp = P(1117, 262, 160)
        B.append(f'<path d="M{f1(t1[0])} {f1(t1[1])}L{f1(g1[0])} {f1(g1[1])}M{f1(t2[0])} {f1(t2[1])}L{f1(g2[0])} {f1(g2[1])}" stroke="{c["ink"] if not night else "#8a9bb0"}" stroke-width="1" opacity="0.7"/>')
        gond_svg = (f'<g class="c-gondola">{"".join(gond)}{self.person_svg(gp[0], gp[1], c["people"][1], 1.2, legs=False)}</g>')
        L.append(f'<g class="c-slab">{"".join(ribs)}{gond_svg}<circle class="c-beacon" style="--dl:-0.6s" cx="{f1(tx_)}" cy="{f1(ty_ - 38)}" r="3.5" fill="{c["red"]}"/></g>')
        sxh, syh = P(1055, 250, 140)
        self.hot['slab'] = (sxh, syh, 90)
        tw = P(130, 980, 150)
        self.hot['tower'] = (tw[0], tw[1], 80)

        # bệ tượng mã (base) và bóng tượng
        kx, ky = 1000, 430
        B.append(poly([P(kx, ky), P(kx, ky + 64), P(kx + 70, ky + 74), P(kx + 90, ky + 10)], c['shadow'], self.sh()))
        self.box(kx - 36, ky - 10, 0, kx + 10, ky + 74, 14)
        kn, (kbx, kby) = self.knight_svg(kx, ky)
        ground.append((kx + ky + 60, f'<g class="c-knight" style="transform-origin:{f1(kbx)}px {f1(kby)}px">{kn}</g>'))
        hk = P(kx - 13, ky + 32, 80)
        self.hot['knight'] = (hk[0], hk[1], 70)

        # ================= cây (live, lắc nhẹ)
        trees = ((900, 230, True), (1180, 250, True), (860, 300, False), (260, 870, True), (1190, 130, False))
        for k, (x, y, cone) in enumerate(trees):
            ground.append((x + y, self.tree(x, y, cone=cone, i=k)))

        # ================= người đi bộ, xe đạp, chó
        walkers = [
            # (xuất phát), (đích), giây, màu, có chó
            ((300, 1000), (600, 1000), 14, 0, True),
            ((470, 700), (470, 980), 12, 1, False),
            ((210, 890), (380, 890), 9, 3, False),
            ((920, 360), (920, 600), 12, 2, True),
            ((860, 340), (1000, 340), 9, 1, False),
            ((1000, 560), (1000, 700), 8, 3, False),
        ]
        for k, ((ax_, ay_), (bx_, by_), t, col, dog) in enumerate(walkers):
            sx_, sy_ = P(ax_, ay_)
            dx, dy = D(bx_ - ax_, by_ - ay_)
            body = self.person_svg(sx_, sy_, c['people'][col])
            if dog:
                ddx, ddy = D(-18, 0) if bx_ != ax_ else D(0, -18)
                dxp, dyp = sx_ + ddx + 10, sy_ + ddy + 6
                body += (f'<g class="c-dog"><rect x="{f1(dxp - 7)}" y="{f1(dyp - 7)}" width="14" height="6" rx="3" fill="{c["sand"] if not night else "#c9b69a"}"/>'
                         f'<circle cx="{f1(dxp + 7)}" cy="{f1(dyp - 8)}" r="3.4" fill="{c["sand"] if not night else "#c9b69a"}"/>'
                         f'<rect class="c-leg" x="{f1(dxp - 5)}" y="{f1(dyp - 2)}" width="1.6" height="4" fill="{c["ink"]}"/>'
                         f'<rect class="c-leg c-leg-b" x="{f1(dxp + 3)}" y="{f1(dyp - 2)}" width="1.6" height="4" fill="{c["ink"]}"/></g>')
            depth = min(ax_ + ay_, bx_ + by_)
            ground.append((depth, f'<g class="c-walk" style="--dx:{f1(dx)};--dy:{f1(dy)};--t:{t}s;--dl:{-(k * 2.3) % t:.1f}s">'
                                  f'<g class="c-step" style="--i:{k}">{body}</g></g>'))
        # người đạp xe chạy dài ngang sân trước
        ax_, ay_, bx_ = 200, 1180, 760
        sx_, sy_ = P(ax_, ay_)
        dx, dy = D(bx_ - ax_, 0)
        ink = c['ink'] if not night else '#a5b8c9'
        wheel = lambda x, y: f'<ellipse class="c-wheel" cx="{f1(x)}" cy="{f1(y)}" rx="6" ry="6.5" fill="none" stroke="{ink}" stroke-width="1.6" stroke-dasharray="4 2" style="transform-origin:{f1(x)}px {f1(y)}px"/>'
        w1, w2 = (sx_ - 8, sy_ - 6), (sx_ + 9, sy_ + 3)
        bike = (f'<ellipse cx="{f1(sx_ + 4)}" cy="{f1(sy_ + 4)}" rx="16" ry="4" fill="{c["shadow"]}"{self.sh()}/>'
                + wheel(*w1) + wheel(*w2) +
                f'<path d="M{f1(w1[0])} {f1(w1[1])}L{f1(sx_)} {f1(sy_ - 12)}L{f1(w2[0])} {f1(w2[1])}M{f1(sx_)} {f1(sy_ - 12)}L{f1(sx_ + 6)} {f1(sy_ - 14)}" stroke="{c["red"]}" stroke-width="2" fill="none"/>'
                f'<rect x="{f1(sx_ - 4)}" y="{f1(sy_ - 30)}" width="8" height="16" rx="3.5" fill="{c["people"][2]}" transform="rotate(14 {f1(sx_)} {f1(sy_ - 20)})"/>'
                f'<circle cx="{f1(sx_ + 3)}" cy="{f1(sy_ - 34)}" r="4.2" fill="{c["skin"]}"/>')
        ground.append((ax_ + ay_ + 200, f'<g class="c-bike" style="--dx:{f1(dx)};--dy:{f1(dy)}">{bike}</g>'))

        # ================= quân cờ khổng lồ
        for k, (name, (kind, side, (i, j))) in enumerate(PIECES.items()):
            x, y = sq_center(i, j)
            ground.append((x + y + 30, f'<g class="c-pc" data-pc="{name}" style="--i:{k}"><g class="c-drop">{self.piece_svg(kind, side, x, y, PIECE_SCALE)}</g></g>'))

        ground.sort(key=lambda t: t[0])
        L.append('<g class="c-actors">' + ''.join(s for _, s in ground) + '</g>')
        self.out = B

    def svg(self, part):
        body = {'base': self.base, 'live': self.live, 'full': self.base + self.live}[part]
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
                f'preserveAspectRatio="xMidYMax slice">{"".join(body)}</svg>\n')


def build(mode):
    s = Scene(mode)
    s.build()
    return s


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for mode in ('day', 'night'):
        s = build(mode)
        for part, suffix in (('full', ''), ('base', '-base'), ('live', '-live')):
            with open(OUT + f'campus-{mode}{suffix}.svg', 'w') as fh:
                fh.write(s.svg(part))
        print(mode, {k: tuple(round(v) for v in t) for k, t in s.hot.items()})
    # độ dời màn hình của một ô (dùng trong MinimalistAmbience.tsx)
    print('col', tuple(round(v, 3) for v in D(Q, 0)), 'row', tuple(round(v, 3) for v in D(0, Q)))
    for name, (_, _, (i, j)) in PIECES.items():
        print(name, (i, j))
