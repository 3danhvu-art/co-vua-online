"""Dựng trang xem thử Sun / Moon Goddess (một file HTML tự chứa) từ v2/, bản cũ, bộ Mặc định và Horrorfic.

    cd web/scripts/skin-decor && python3 sun_moon_preview.py [đường dẫn ra]
"""
import base64
import json
import math
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, 'docs/design/art/skins/sun-moon-goddess')
ART = os.path.join(ROOT, 'web/public/art')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(SRC, 'index.html')


def b64(path):
    with open(path, 'rb') as f:
        return 'data:image/png;base64,' + base64.b64encode(f.read()).decode()


def lstar(rgb):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    y = .2126 * lin(rgb[0]) + .7152 * lin(rgb[1]) + .0722 * lin(rgb[2])
    return 116 * y ** (1 / 3) - 16 if y > .008856 else 903.3 * y


def body_l(path):
    im = Image.open(path).convert('RGBA')
    ls = [lstar(p[:3]) for p in im.getdata() if p[3] >= 128 and lstar(p[:3]) > 15]
    return sum(ls) / len(ls)


def sets():
    out = {}
    spec = {
        'v3': lambda c: os.path.join(SRC, 'v3', f'{c}.png'),
        'v2': lambda c: os.path.join(SRC, 'v2', f'{c}.png'),
        'old': lambda c: os.path.join(SRC, 'old', f"{'sun' if c[0] == 'w' else 'moon'}-{c[1]}.png"),
        'default': lambda c: os.path.join(ART, 'pieces', f'{c}.png'),
        'horror': lambda c: os.path.join(ART, 'skins/horrorfic-chess/pieces', f'{c}.png'),
    }
    for name, fn in spec.items():
        out[name] = {c: b64(fn(c)) for c in [s + p for s in 'wb' for p in 'kqrbnp']}
    return out


HEX_NEW = {'sun': (0xe3, 0xc4, 0x8f), 'moon': (0x2c, 0x41, 0x66)}


def metrics():
    rows = []
    for name, label in (('v3', 'Bản v3 (mới)'), ('v2', 'Bản v2'), ('old', 'Demo cũ')):
        ls = {}
        for s in 'wb':
            vals = []
            for p in 'kqrbnp':
                path = os.path.join(SRC, name, f'{s}{p}.png') if name != 'old' else os.path.join(SRC, 'old', f"{'sun' if s == 'w' else 'moon'}-{p}.png")
                vals.append(body_l(path))
            ls[s] = sum(vals) / len(vals)
        rows.append({'label': label, 'sun': round(ls['w'], 1), 'moon': round(ls['b'], 1), 'diff': round(ls['w'] - ls['b'], 1)})
    base = {s: lstar(HEX_NEW[s]) for s in ('sun', 'moon')}
    rows.append({'label': 'v2/v3, chỉ tông thân (M)', 'sun': round(base['sun'], 1), 'moon': round(base['moon'], 1), 'diff': round(base['sun'] - base['moon'], 1)})
    return rows


PAGE = open(os.path.join(os.path.dirname(__file__), 'sun_moon_preview.tpl.html'), encoding='utf-8').read()

if __name__ == '__main__':
    data = {
        'sets': sets(),
        'board': b64(os.path.join(SRC, 'v2', 'board-draft.png')),
        'horrorBoard': b64(os.path.join(ART, 'skins/horrorfic-chess/board.png')),
        'metrics': metrics(),
    }
    html = PAGE.replace('/*DATA*/null', json.dumps(data))
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(html)
    print('ok ->', OUT, f'{len(html) // 1024} KB')
