"""Page art for the Horrorfic Chess skin, one scene per mode, taken from its two sides.

  bg-scene-night.png  Đêm (phe đen): moonlit graveyard, horrorfic_night.py
  bg-scene-day.png    Ngày (phe trắng): ruined, smoky cathedral with a chessboard floor, horrorfic_day.py
  ui-scroll-knob-*    14x14 skull knob for the pixel scrollbar, drawn here.

Scenes are 640x360 native pixels; the CSS scales them to cover the page with image-rendering: pixelated.
Detail is kept to the left, right and bottom because the board covers the middle of the page.
"""
import sys
from pathlib import Path

from px import Canvas, hexc

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'public/art/skins/horrorfic-chess')

PALETTES = {
    # White side: ivory bone, old sandstone, dried blood, ember fire (from the white pieces and their ember VFX).
    'day': {
        'line': '#1a1210',
        'stone': ['#2e2420', '#4a3b33', '#6b594c', '#8f7b66', '#b4a084', '#d6c6a4'],
        'bone': ['#4a3b33', '#8a7862', '#c2b08e', '#e6d8b4', '#fff3d6'],
        'iron': ['#151214', '#2b2629', '#4a4245', '#6e6468'],
        'gore': ['#2e0c10', '#5a1519', '#8e2a24', '#b8432f'],
        'fire': ['#8e2a24', '#d0502c', '#f38b61', '#ffcc9e', '#fff2d0'],
        'eye': '#ff7a4a',
        'cloth': ['#2e0c10', '#5a1519', '#8e2a24'],
        'earth': ['#1f1714', '#3a2c25', '#5a4636', '#7d6650'],
        'grass': ['#3a2c25', '#5e4e3a', '#857152'],
        'fog': (243, 233, 214),
        'moss': '#5e5a3a',
        'tile': ['#c3b597', '#bbad8f', '#cdbfa1'],
        'crow': ['#120d0d', '#2a2224', '#4a3f44'],
        'glowing': False,
    },
    # Black side: grave slate, bruised violet, spectral blue fire (from the black pieces and their cold VFX).
    'night': {
        'line': '#04050a',
        'stone': ['#0b0c13', '#1b1a25', '#2f2c3a', '#463f52', '#625a6e', '#857b8f'],
        'bone': ['#24212c', '#4d4856', '#7d7480', '#aaa0a2', '#cfc7c2'],
        'iron': ['#07080d', '#181a24', '#2f3242', '#4d5266'],
        'gore': ['#12324a', '#1f5a80', '#3a8fc0', '#7bd0f0'],
        'fire': ['#1f4f86', '#3a8fd0', '#7bbfe8', '#bfefff', '#f0fdff'],
        'eye': '#8fe8ff',
        'cloth': ['#0c1626', '#1b2c45', '#2e4a6e'],
        'earth': ['#05060a', '#0e1018', '#1a1d29', '#2a2e3d'],
        'grass': ['#10121b', '#20242f', '#343a4a'],
        'fog': (150, 210, 240),
        'moss': '#1f3a3a',
        'tile': ['#0e131d', '#0c1019', '#121826'],
        'crow': ['#020306', '#0f1119', '#232736'],
        'glowing': True,
    },
}


class Px(Canvas):
    def blend(self, x, y, col, a):
        x, y = int(round(x)), int(round(y))
        if not (0 <= x < self.w and 0 <= y < self.h):
            return
        r, g, b, al = self.px[x, y]
        cr, cg, cb = col[:3]
        if al == 0:
            self.px[x, y] = (cr, cg, cb, int(255 * a))
        else:
            self.px[x, y] = (round(r + (cr - r) * a), round(g + (cg - g) * a), round(b + (cb - b) * a), al)

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.put(x, y, c)

    def line(self, x0, y0, x1, y1, c):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            self.put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c)

    def opaque(self, x, y):
        return self.get(x, y)[3] > 0


def pal(p):
    out = {}
    for k, v in p.items():
        if isinstance(v, list):
            out[k] = [hexc(c) for c in v]
        elif isinstance(v, str):
            out[k] = hexc(v)
        else:
            out[k] = v
    return out


# ---------- shared sprites ----------

SKULL = [
    "....hhhhh....",
    "..hhBBBBBhh..",
    ".hBBBBBBBBBm.",
    ".hBBBBBBBBBm.",
    "hBBBBBBBBBBBm",
    "hBmeeeBeeemBm",
    "hBeeEeBeEeeBm",
    "hBmeeemeeemBm",
    ".mBBBBnBBBBm.",
    "..mBBnnnBBm..",
    "..smtTtTtms..",
    "...mtmtmtm...",
]
def skull(cv, x0, y0, c, rows=SKULL, dim=0, glow=False):
    b = c['bone']
    tone = {'h': b[4 - dim], 'B': b[3 - dim], 'm': b[2 - dim], 's': b[1], 'e': c['line'], 'n': c['line'],
            't': b[3 - dim], 'T': b[4 - dim], 'E': c['eye'] if glow else c['line']}
    cv.sprite(x0, y0, rows, tone)


def knob(c):
    cv = Px(14, 14)
    skull(cv, 0, 1, c, SKULL, glow=True)
    cv.outline(c['line'])
    return cv.img


def main():
    import horrorfic_day
    import horrorfic_night
    OUT.mkdir(parents=True, exist_ok=True)
    for old in list(OUT.glob('bg-*-day.png')) + list(OUT.glob('bg-*-night.png')):
        old.unlink()
    horrorfic_night.build('night').save(OUT / 'bg-scene-night.png')
    horrorfic_day.build().save(OUT / 'bg-scene-day.png')
    for mode, p in PALETTES.items():
        knob(pal(p)).save(OUT / f'ui-scroll-knob-{mode}.png')
    print('wrote', OUT)


if __name__ == '__main__':
    main()
