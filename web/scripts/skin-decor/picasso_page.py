#!/usr/bin/env python3
"""Nền trang skin Picasso: "Tường ô lập thể" (bạn chọn ngày 2026-12-18).

Vẽ pixel art 640x360 cùng cỡ điểm ảnh và bảng màu với bàn cờ của skin, rồi lưu phóng 3x (1920x1080, NEAREST):
- Tường là lưới ô 40px như bàn cờ phóng to. Mỗi ô lấy đúng hình mảng cắt của light.png / dark.png,
  đổi sang tông tường và giảm tương phản, xen kẽ hai tông rất gần nhau.
- Một vệt nắng (Ngày) hoặc vệt trăng (Đêm) chéo từ góc trên bên trái: các ô trong vệt dùng bản sáng hơn, cắt phẳng theo mép vệt.
- Dải harlequin sát đáy cắt nguyên từ frame.png (không vẽ lại), dưới cùng là một dải mực.
Không chuyển sắc, không nhiễu.

Chạy từ thư mục gốc repo:
    python3 web/scripts/skin-decor/picasso_page.py
"""
import os
from PIL import Image, ImageDraw

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
ART = os.path.join(REPO, 'web', 'public', 'art', 'skins', 'picasso')
W, H, SCALE = 640, 360, 3
BAND_Y = 336
INK = (20, 16, 27)


def hx(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


PAL = {
    'day': dict(wallA=hx('#efe5cf'), wallB=hx('#e5d8bc'), lightA=hx('#f8f0dc'), lightB=hx('#efe3c7'), k=0.5),
    'night': dict(wallA=hx('#1f3352'), wallB=hx('#1a2b46'), lightA=hx('#2a4466'), lightB=hx('#243a5a'), k=0.55),
}
SHAFT = [(250, 0), (340, 0), (190, BAND_Y), (40, BAND_Y)]


def recolor(tex, base, k):
    """Giữ hình mảng cắt của ô cờ, đổi sang tông `base`, độ tương phản nhân k."""
    src = tex.convert('RGB'); px = src.load()
    ob = sorted(src.getcolors(), reverse=True)[0][1]
    out = Image.new('RGB', src.size); po = out.load()
    for y in range(src.height):
        for x in range(src.width):
            c = px[x, y]
            po[x, y] = tuple(max(0, min(255, round(base[i] + (c[i] - ob[i]) * k))) for i in range(3))
    return out


def paint(mode):
    P = PAL[mode]
    img = Image.new('RGB', (W, H), P['wallA'])
    light, dark = Image.open(f'{ART}/light.png'), Image.open(f'{ART}/dark.png')
    tiles = {(0, 0): recolor(light, P['wallA'], P['k']), (1, 0): recolor(dark, P['wallB'], P['k'] / 2),
             (0, 1): recolor(light, P['lightA'], P['k']), (1, 1): recolor(dark, P['lightB'], P['k'] / 2)}
    for r in range(9):
        y = BAND_Y - 40 * (r + 1)
        for c in range(16):
            x, odd = 40 * c, (r + c) % 2
            img.paste(tiles[odd, 0], (x, y))
            m = Image.new('L', (40, 40), 0)
            ImageDraw.Draw(m).polygon([(px - x, py - y) for px, py in SHAFT], fill=255)
            img.paste(tiles[odd, 1], (x, y), m)
    d = ImageDraw.Draw(img)
    d.line((0, BAND_Y - 1, W, BAND_Y - 1), fill=INK)
    fr = Image.open(f'{ART}/frame.png').convert('RGBA')
    strip = fr.crop((20, 0, 340, 20))
    for x in range(0, W, 320):
        img.paste(strip, (x, BAND_Y), strip)
    d.rectangle((0, BAND_Y + 20, W, H), fill=INK)
    return img


if __name__ == '__main__':
    for mode in ('day', 'night'):
        out = os.path.join(ART, f'bg-scene-{mode}.png')
        paint(mode).resize((W * SCALE, H * SCALE), Image.NEAREST).save(out, optimize=True)
        print(out, os.path.getsize(out))
