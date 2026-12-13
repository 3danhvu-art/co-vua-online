"""Núm thanh cuộn pixel cho từng skin: 7x7 điểm ảnh gốc, phóng 2x thành 14x14 px.

Núm nằm giữa con trượt của thanh cuộn (web/src/ui/PixelScroll.tsx, token --sb-knob).
Chạy: python3 web/scripts/skin-decor/scroll_knobs.py
"""
import os
from px import Canvas, hexc

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'art', 'skins')
SCALE = 2

KNOBS = {
    # Hoa anh đào cánh trắng hồng, nhụy vàng, viền mận (nổi trên con trượt hồng).
    'sakura-blossom': (
        ['..o.o..',
         '.oWoWo.',
         'oWpWpWo',
         '.oWyWo.',
         'oWpWpWo',
         '.oWoWo.',
         '..o.o..'],
        {'o': '#5a2a3e', 'W': '#fff4f8', 'p': '#f7b6cb', 'y': '#f2c14e'},
    ),
    # Hồng ngọc cắt mặt trong ổ vàng (Royal Crimson).
    'royal-crimson': (
        ['..ooo..',
         '.oGhGo.',
         'oGrhrGo',
         'oGrRrGo',
         'oGdRdGo',
         '.oGdGo.',
         '..ooo..'],
        {'o': '#3a1220', 'G': '#e0b040', 'h': '#ffd0dc', 'r': '#d94a6c', 'R': '#a3203f', 'd': '#6e1029'},
    ),
    # Dấu chân thú cưng màu gỗ sẫm (Pet Board), nổi trên con trượt mật ong.
    'pet-board': (
        ['..o.o..',
         'o.o.o.o',
         'o.....o',
         '..ooo..',
         '.ooooo.',
         '.ooooo.',
         '..o.o..'],
        {'o': '#65412f'},
    ),
}


def main():
    for skin, (rows, pal) in KNOBS.items():
        c = Canvas(7, 7)
        c.sprite(0, 0, rows, {k: hexc(v) for k, v in pal.items()})
        img = c.img.resize((7 * SCALE, 7 * SCALE), 0)
        path = os.path.join(OUT, skin, 'ui-scroll-knob.png')
        img.save(path)
        print('wrote', os.path.normpath(path))


if __name__ == '__main__':
    main()
