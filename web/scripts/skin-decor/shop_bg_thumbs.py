"""Ảnh nhỏ của món "Nền web" trong shop: mỗi skin một ảnh vuông 192x192 cho mỗi giao diện nó có.

Ảnh dựng lại đúng các lớp nền trang của skin (màu --page, lớp lặp --page-art, lớp cố định --page-decor trong
web/src/ui/skins/<id>.css), rồi đặt lên một bảng nhỏ màu giao diện của skin (--panel, --edge, --accent) để thấy
món này đổi cả màu giao diện chứ không chỉ ảnh nền.

- Skin họa tiết (Anh đào, Pet Board, Royal Crimson): dựng trang trong khung nhìn vuông 384x384 theo cỡ màn hẹp
  (mỗi điểm ảnh gốc 2px), rồi thu về 192.
- Skin cảnh (Horrorfic, Sun & Moon, Tối Giản, Picasso): cắt một ô vuông của cảnh quanh vật chính rồi thu về 192.
  Tối Giản có hai cảnh chọn ngẫu nhiên mỗi lần mở trang; ảnh nhỏ dùng vịnh băng (cảnh mặc định trong CSS).

Chạy:
    cd web/scripts/skin-decor
    python3 shop_bg_thumbs.py   # -> web/public/art/skins/<id>/shop-bg-{light,dark}.webp

Cần Pillow, numpy và cairosvg (đọc cảnh SVG của Tối Giản).
"""

from __future__ import annotations

import io
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'public' / 'art' / 'skins'
OUT_SIZE = 192
VIEW = 384  # khung nhìn vuông, cỡ màn hẹp


def hexrgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip('#')
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def load(skin: str, name: str) -> Image.Image:
    return Image.open(ART / skin / name).convert('RGBA')


# ---------- Lớp nền kiểu CSS ----------

def place(canvas: Image.Image, img: Image.Image, size: tuple[int, int], x: str | int, y: str | int,
          repeat: str = 'no-repeat') -> None:
    """Vẽ một lớp background: x/y là số px từ trái/trên, hoặc 'right N' / 'bottom N' / 'center'."""
    w, h = size
    layer = img.resize((w, h), Image.NEAREST)
    W, H = canvas.size

    def axis(spec: str | int, full: int, length: int) -> int:
        if isinstance(spec, int):
            return spec
        parts = spec.split()
        if parts[0] in ('left', 'top'):
            return int(parts[1]) if len(parts) > 1 else 0
        if parts[0] in ('right', 'bottom'):
            return full - length - (int(parts[1]) if len(parts) > 1 else 0)
        return (full - length) // 2

    px, py = axis(x, W, w), axis(y, H, h)
    xs = [px]
    ys = [py]
    if repeat in ('repeat', 'repeat-x'):
        start = px % w - w if px % w else 0
        xs = list(range(start, W, w))
    if repeat in ('repeat', 'repeat-y'):
        start = py % h - h if py % h else 0
        ys = list(range(start, H, h))
    for yy in ys:
        for xx in xs:
            canvas.alpha_composite(layer, (xx, yy)) if xx >= 0 and yy >= 0 else canvas.paste(
                layer, (xx, yy), layer)


def radial_glow(size: int, rgb: tuple[int, int, int], alpha: float) -> Image.Image:
    """radial-gradient(ellipse 80% 50% at 50% 0, rgba(rgb, alpha), transparent 70%)."""
    yy, xx = np.mgrid[0:size, 0:size].astype(float)
    d = np.sqrt(((xx - size / 2) / (0.8 * size)) ** 2 + (yy / (0.5 * size)) ** 2)
    a = np.clip(1 - d / 0.7, 0, 1) * alpha * 255
    arr = np.zeros((size, size, 4), dtype=np.uint8)
    arr[..., :3] = rgb
    arr[..., 3] = a.astype(np.uint8)
    return Image.fromarray(arr, 'RGBA')


def sakura() -> Image.Image:
    s = 'sakura-blossom'
    c = Image.new('RGBA', (VIEW, VIEW), hexrgb('#f3e9d6') + (255,))
    place(c, load(s, 'bg-blossoms.png'), (240, 240), 0, 0, 'repeat')
    # Lớp dưới vẽ trước (CSS liệt kê lớp trên cùng trước).
    place(c, load(s, 'bg-trunk-strip.png'), (96, VIEW - 40), 0, 40)
    place(c, load(s, 'bg-grass.png'), (160, 64), 0, 'bottom', 'repeat-x')
    place(c, load(s, 'bg-lantern.png'), (140, 184), 'right 12', 'bottom 0')
    place(c, load(s, 'bg-roots.png'), (240, 224), 0, 'bottom')
    place(c, load(s, 'bg-branch.png'), (400, 168), 0, 40)
    return c


def pet() -> Image.Image:
    s = 'pet-board'
    c = Image.new('RGBA', (VIEW, VIEW), hexrgb('#f6e3cf') + (255,))
    place(c, load(s, 'bg-wallpaper.png'), (96, 96), 0, 0, 'repeat')
    place(c, load(s, 'bg-wainscot.png'), (96, 92), 0, 'bottom', 'repeat-x')
    place(c, load(s, 'bg-window.png'), (112, 124), 'right 18', 56)
    place(c, load(s, 'bg-rug.png'), (300, 28), 'center', 'bottom 2')
    place(c, load(s, 'bg-cattower.png'), (104, 236), 4, 'bottom 8')
    place(c, load(s, 'bg-playcorner.png'), (192, 68), 'right 4', 'bottom 10')
    return c


def crimson() -> Image.Image:
    s = 'royal-crimson'
    c = Image.new('RGBA', (VIEW, VIEW), hexrgb('#1b0a11') + (255,))
    place(c, load(s, 'bg-damask.png'), (96, 96), 0, 0, 'repeat')
    c.alpha_composite(radial_glow(VIEW, (143, 36, 68), 0.28))
    place(c, load(s, 'bg-frieze.png'), (64, 36), 0, 'bottom', 'repeat-x')
    place(c, load(s, 'bg-chest.png'), (112, 88), 'right 6', 'bottom 32')
    place(c, load(s, 'bg-crown.png'), (96, 84), 6, 'bottom 32')
    place(c, load(s, 'bg-corner-tr.png'), (88, 88), 'right 0', 0)
    place(c, load(s, 'bg-corner-tl.png'), (88, 88), 0, 0)
    place(c, load(s, 'bg-banner.png'), (72, 208), 'right 4', 40)
    place(c, load(s, 'bg-banner.png'), (72, 208), 4, 40)
    return c


def scene_crop(img: Image.Image, cx: float) -> Image.Image:
    """Ô vuông cao bằng cảnh, tâm ngang ở cx (0..1 theo bề rộng cảnh)."""
    w, h = img.size
    left = int(round(cx * w - h / 2))
    left = max(0, min(w - h, left))
    return img.crop((left, 0, left + h, h))


def svg(path: Path, width: int = 1280) -> Image.Image:
    import cairosvg
    data = cairosvg.svg2png(url=str(path), output_width=width)
    return Image.open(io.BytesIO(data)).convert('RGBA')


# ---------- Bảng giao diện nhỏ ----------

PANELS = {
    ('sakura-blossom', 'light'): dict(panel='#fffafc', edge='#5a2a3e', shadow='#5a2a3e', text='#3b1a2b', accent='#a3325c'),
    ('pet-board', 'light'): dict(panel='#fffaf2', edge='#65412f', shadow='#8f603e', text='#302820', accent='#efbc63'),
    ('royal-crimson', 'dark'): dict(panel='#2a111b', edge='#b8862e', shadow='#0b0306', text='#f4e7cb', accent='#e0b040', double=True),
    ('horrorfic-chess', 'light'): dict(panel='#f2e9d6', edge='#6b594c', shadow='#2a1f1c', text='#2a1f1c', accent='#8e3a2e', double=True),
    ('horrorfic-chess', 'dark'): dict(panel='#151d2c', edge='#655a61', shadow='#05080d', text='#dde8f0', accent='#7bbfe8', double=True),
    ('sun-moon-goddess', 'light'): dict(panel='#fff8e2', edge='#8a5c36', shadow='#2e1b13', text='#2e1b13', accent='#cf7920', double=True),
    ('sun-moon-goddess', 'dark'): dict(panel='#0e162b', edge='#476999', shadow='#04060d', text='#e8f9ff', accent='#6eb9fa', double=True),
    ('minimalist', 'light'): dict(panel='#f7f4ee', edge='#1f2630', shadow='#12161c', text='#1f2630', accent='#e53935', flat=True),
    ('minimalist', 'dark'): dict(panel='#202a36', edge='#668096', shadow='#0a0d12', text='#ebe6dc', accent='#e53935', flat=True),
    ('picasso', 'light'): dict(panel='#fbf5e8', edge='#14101b', shadow='#c9b994', text='#14101b', accent='#3f6a7a'),
    ('picasso', 'dark'): dict(panel='#172640', edge='#0a080f', shadow='#0a080f', text='#f0e8d6', accent='#e2a832'),
}


CARD_W, CARD_H, MARGIN = 62, 40, 10


def ui_card(img: Image.Image, colors: dict, corner: str) -> Image.Image:
    """Bảng nhỏ ở một góc ảnh 192 (chỗ trống của cảnh): một dòng tiêu đề, một dòng chữ phụ, một nút màu nhấn."""
    out = img.copy()
    d = ImageDraw.Draw(out)
    x0 = {'l': MARGIN, 'c': (OUT_SIZE - CARD_W) // 2, 'r': OUT_SIZE - MARGIN - CARD_W - 3}[corner[1]]
    y0 = {'t': MARGIN, 'm': (OUT_SIZE - CARD_H) // 2, 'b': OUT_SIZE - MARGIN - CARD_H - 3}[corner[0]]
    x1, y1 = x0 + CARD_W, y0 + CARD_H
    edge, panel = hexrgb(colors['edge']), hexrgb(colors['panel'])
    text, accent = hexrgb(colors['text']), hexrgb(colors['accent'])
    if not colors.get('flat'):
        d.rectangle((x0 + 3, y0 + 3, x1 + 3, y1 + 3), fill=hexrgb(colors['shadow']))
    d.rectangle((x0, y0, x1, y1), fill=panel, outline=edge, width=2)
    if colors.get('double'):
        d.rectangle((x0 + 3, y0 + 3, x1 - 3, y1 - 3), outline=edge, width=1)
    d.rectangle((x0 + 8, y0 + 8, x0 + 36, y0 + 12), fill=text)
    d.rectangle((x0 + 8, y0 + 16, x0 + 26, y0 + 18), fill=tuple((t + p) // 2 for t, p in zip(text, panel)))
    d.rectangle((x0 + 8, y1 - 14, x1 - 8, y1 - 7), fill=accent, outline=edge, width=1)
    return out


def finish(img: Image.Image, skin: str, theme: str, corner: str = 'br') -> None:
    """corner: góc đặt bảng giao diện, hai chữ (t/m/b rồi l/c/r)."""
    small = img.convert('RGB').resize((OUT_SIZE, OUT_SIZE), Image.LANCZOS)
    small = ui_card(small, PANELS[(skin, theme)], corner)
    path = ART / skin / f'shop-bg-{theme}.webp'
    small.save(path, 'WEBP', quality=88, method=6)
    print(path.relative_to(ROOT), path.stat().st_size, 'bytes')


def main() -> None:
    finish(sakura(), 'sakura-blossom', 'light', 'tr')
    finish(pet(), 'pet-board', 'light', 'tl')
    finish(crimson(), 'royal-crimson', 'dark', 'mc')
    # Cảnh 640x360: Ngày là gian thánh đường thẳng giữa, Đêm là trăng và nhà thờ trên đồi nghĩa địa.
    finish(scene_crop(load('horrorfic-chess', 'bg-scene-day.png'), 0.50), 'horrorfic-chess', 'light')
    finish(scene_crop(load('horrorfic-chess', 'bg-scene-night.png'), 0.68), 'horrorfic-chess', 'dark', 'bl')
    # Ngày: tượng Nhật thần cánh vàng dưới mặt trời; Đêm: nữ thần quỳ trong lòng trăng khuyết.
    finish(scene_crop(load('sun-moon-goddess', 'bg-scene-day.png'), 0.40), 'sun-moon-goddess', 'light')
    finish(scene_crop(load('sun-moon-goddess', 'bg-scene-night.png'), 0.72), 'sun-moon-goddess', 'dark', 'bl')
    # Vịnh băng: mặt trời đỏ (Đêm là cực quang), nhà gỗ trên núi phải và mặt nước.
    finish(scene_crop(svg(ART / 'minimalist' / 'scene' / 'fjord-day.svg'), 0.62), 'minimalist', 'light', 'bl')
    finish(scene_crop(svg(ART / 'minimalist' / 'scene' / 'fjord-night.svg'), 0.62), 'minimalist', 'dark', 'bl')
    # Picasso: Ngày là anh hề harlequin ôm đàn bên cửa sổ; Đêm là trăng, mái nhà, cú và nến.
    finish(scene_crop(load('picasso', 'bg-scene-day.png'), 0.28), 'picasso', 'light')
    finish(scene_crop(load('picasso', 'bg-scene-night.png'), 0.72), 'picasso', 'dark', 'bl')


if __name__ == '__main__':
    main()
