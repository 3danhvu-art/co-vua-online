"""Skin Minimalist, cảnh "Lưới Bauhaus" (grid): áp phích hình học phẳng trên lưới 40px, 1440 x 900.

Mỗi hình nằm trong hai lớp <g>: lớp ngoài class "p" (thị sai theo con trỏ, độ sâu --d) và lớp trong class
"e g-<tên>" (trượt vào theo lưới khi mở trang, hướng --fx/--fy, thứ tự --i). Tệp này vừa là ảnh nền tĩnh của
trang, vừa được MinimalistAmbience.tsx chèn thẳng vào trang để CSS làm hoạt ảnh từng hình (minimalist-ambience.css).
Hai bên trái phải có nhiều chi tiết, giữa trang để trống vì bàn cờ che.

Ra web/src/ui/ambience/minimalist/grid-{day,night}.svg:  python3 web/scripts/skin-decor/minimalist_grid.py
"""
import os

OUT = os.path.join(os.path.dirname(__file__), '../../src/ui/ambience/minimalist/')
W, H = 1440, 900

PAL = {
    'day': dict(page='#ebe6dc', hair='#1f2630', hair_a=0.06, ink='#1f2630', text2='#4f6375', slate='#668096',
                sand='#d4cab9', mute='#c9b69a', red='#e53935', fade=0.22),
    'night': dict(page='#18202a', hair='#668096', hair_a=0.1, ink='#ebe6dc', text2='#a5b8c9', slate='#2e3d4f',
                  sand='#232e3b', mute='#3a4b5e', red='#e53935', fade=0.2),
}

# Tâm (x, y) và bán kính các vật có hoạt ảnh xoay/nảy, dùng chung với MinimalistAmbience.tsx (HOTSPOTS).
SUN = (260, 250, 118)
DIAMOND = (1215, 620, 70)
DOT = (1328, 428, 28)


def g(name, i, d, fx, fy, body, origin=None):
    o = f' style="transform-origin:{origin[0]}px {origin[1]}px"' if origin else ''
    return (f'<g class="p" style="--d:{d}"><g class="e g-{name}" style="--i:{i};--fx:{fx}px;--fy:{fy}px">'
            f'<g class="a"{o}>{body}</g></g></g>')


def scene(mode):
    c = PAL[mode]
    night = mode == 'night'
    s = [f'<rect width="{W}" height="{H}" fill="{c["page"]}"/>']
    lines = ''.join(f'M{x} 0V{H}' for x in range(0, W + 1, 40)) + ''.join(f'M0 {y}H{W}' for y in range(0, H + 1, 40))
    s.append(f'<path d="{lines}" stroke="{c["hair"]}" stroke-opacity="{c["hair_a"]}" stroke-width="1"/>')
    ink, red, slate, sand, mute = c['ink'], c['red'], c['slate'], c['sand'], c['mute']

    # ---------------- trái
    s.append(g('col', 0, 0.4, -260, 0, f'<rect x="40" y="120" width="160" height="780" fill="{sand}"/>'))
    s.append(g('quarter', 1, 0.7, 0, 300, f'<path d="M0 800V560A240 240 0 0 1 240 800Z" fill="{slate}"/>', (0, 800)))
    cx, cy, r = SUN
    if night:
        sun = (f'<circle cx="{cx}" cy="{cy}" r="{r - 3}" fill="none" stroke="{red}" stroke-width="6"/>'
               f'<circle cx="{cx}" cy="{cy}" r="10" fill="{red}"/>')
    else:
        sun = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{red}"/>'
    arc_r = r + 22
    arc = (f'<g class="g-clock" style="transform-origin:{cx}px {cy}px"><path d="M{cx} {cy - arc_r}A{arc_r} {arc_r} 0 0 1 '
           f'{cx + arc_r * 0.94:.1f} {cy - arc_r * 0.342:.1f}" fill="none" stroke="{ink}" stroke-width="3"/></g>')
    ticks = ''.join(f'<rect x="{cx - 1.5}" y="{cy - r - 40}" width="3" height="10" fill="{ink}" transform="rotate({a} {cx} {cy})"/>'
                    for a in range(0, 360, 30))
    s.append(g('sun', 2, 1.0, -200, -120, sun + f'<g opacity="0.55">{ticks}</g>' + arc, (cx, cy)))
    s.append(g('bar-l', 3, 0.5, -420, 0, f'<rect x="0" y="470" width="330" height="16" fill="{ink}"/>'
               f'<rect class="g-scan" x="0" y="470" width="44" height="16" fill="{red}"/>'))
    stripes = ''.join(f'<rect class="g-stripe" style="--k:{k}" x="250" y="{540 + k * 24}" width="120" height="10" '
                      f'fill="{mute if k % 2 else slate}"/>' for k in range(5))
    s.append(g('stripes', 4, 0.6, 0, 200, stripes))
    # ô cờ 4 x 4 (thay chữ trang trí): ô sáng/tối đổi màu khi rê chuột
    cells = ''.join(f'<rect class="g-cell" style="--k:{(r_ + c_) % 2};--n:{r_ * 4 + c_}" x="{40 + c_ * 30}" y="{640 + r_ * 30}" '
                    f'width="30" height="30" fill="{slate if (r_ + c_) % 2 else c["page"]}"/>' for r_ in range(4) for c_ in range(4))
    s.append(g('checker', 5, 0.3, 0, 120, cells + f'<rect x="40" y="640" width="120" height="120" fill="none" stroke="{ink}" stroke-width="3"/>'))
    s.append(g('ring-l', 6, 0.8, 0, -160, f'<circle cx="380" cy="710" r="34" fill="none" stroke="{ink}" stroke-width="3"/>'
               f'<path d="M380 676V744M346 710H414" stroke="{red}" stroke-width="2"/>', (380, 710)))

    # ---------------- phải
    s.append(g('half', 7, 0.7, 400, 0, f'<path d="M1440 100A190 190 0 0 0 1440 480Z" fill="{slate}"/>', (1440, 290)))
    s.append(g('block', 8, 0.5, 300, -100, f'<rect x="1160" y="560" width="280" height="340" fill="{sand}"/>'))
    dx, dy, dr = DIAMOND
    k = dr * 0.42
    s.append(g('diamond', 9, 1.0, 300, 200,
               f'<path d="M{dx} {dy - dr}L{dx + dr} {dy}L{dx} {dy + dr}L{dx - dr} {dy}Z" fill="none" stroke="{ink}" stroke-width="6" stroke-linejoin="miter"/>'
               f'<path class="g-core" d="M{dx} {dy - k:.1f}L{dx + k:.1f} {dy}L{dx} {dy + k:.1f}L{dx - k:.1f} {dy}Z" fill="{red}" style="transform-origin:{dx}px {dy}px"/>',
               (dx, dy)))
    s.append(g('bar-r', 10, 0.4, 500, 0, f'<rect x="1100" y="70" width="340" height="14" fill="{ink}"/>'))
    font = 'font-family="Be Vietnam Pro, Inter, Helvetica, Arial, sans-serif" font-size="20" font-weight="500"'
    ranks = ''.join(f'<text x="1215" y="{128 + k_ * 40}" text-anchor="middle">{ch}</text>' for k_, ch in enumerate('87654321'))
    files = ''.join(f'<text x="{1182 + k_ * 34}" y="{878}" text-anchor="middle">{ch}</text>' for k_, ch in enumerate('abcdefgh'))
    s.append(g('coords', 11, 0.2, 0, 0, f'<g fill="{c["text2"]}" {font}>{ranks}{files}</g>'))
    ox, oy, orr = DOT
    s.append(g('dot', 12, 0.6, -200, 0, f'<circle cx="{ox}" cy="{oy}" r="{orr}" fill="{red}"/>', (ox, oy)))
    s.append(g('tri', 13, 0.5, 0, 220, f'<path d="M980 900L1050 780L1120 900Z" fill="{mute}"/>'
               f'<path d="M1050 780L1120 900H1050Z" fill="{slate}" opacity="0.55"/>', (1050, 860)))
    # ---------------- hạt thoi nhỏ trên lưới (nhịp 2,6 s như biểu tượng nước đi)
    pips = ''.join(f'<path class="g-pip" style="--n:{n};transform-origin:{x}px {y}px" d="M{x} {y - 7}L{x + 7} {y}L{x} {y + 7}L{x - 7} {y}Z" '
                   f'fill="none" stroke="{ink}" stroke-width="2"/>'
                   for n, (x, y) in enumerate(((440, 160), (1000, 240), (440, 820), (1080, 480), (480, 440), (960, 800), (1040, 120))))
    s.append(g('pips', 14, 0.15, 0, 0, pips))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
            f'preserveAspectRatio="xMidYMax slice">{"".join(s)}</svg>\n')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for mode in ('day', 'night'):
        open(OUT + f'grid-{mode}.svg', 'w').write(scene(mode))
    print('ok')
