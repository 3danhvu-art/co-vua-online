"""Ảnh nhỏ của món "Bàn cờ" trong shop: mỗi skin một ảnh vuông 192x192 phóng to một vùng 3x3 ô của mặt bàn
(không quân, không khung), để thấy rõ họa tiết trong ô khi ảnh hiện ở cỡ 44-64px.

Ảnh dựng lại đúng cách bàn được vẽ trong web/src/ui/board.css và GameBoard.tsx:
- Skin vẽ cả bàn (skin.json có boardImage: Royal Crimson, Horrorfic, Sun & Moon, Picasso): board.png phủ kín bàn.
- Skin ô lát (skin.json có tiles: Anh đào, Pet Board, Tối Giản): mỗi ô là màu --sq-light / --sq-dark của skin,
  phủ ảnh light.png / dark.png kéo giãn đúng một ô. Ô a8 (góc trên trái) là ô sáng.

Bàn của mọi skin giống nhau ở Ngày và Đêm (token bàn nằm trong khối chung của ui/skins/<id>.css), nên mỗi skin một ảnh.
Vùng cắt (CROP): skin ô lát và bàn họa tiết lặp lấy góc trên trái (ô a8 sáng); Horrorfic và Sun & Moon lấy giữa bàn,
chỗ có huy hiệu và vòng nhật nguyệt. Khung bàn cờ là món riêng nên không vẽ ở đây.

Chạy:
    cd web/scripts/skin-decor
    python3 shop_board_thumbs.py   # -> web/public/art/skins/<id>/shop-board.webp

Cần Pillow.
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'public' / 'art' / 'skins'
OUT_SIZE = 192
SQ = 40  # cỡ một ô khi dựng (sprite gốc 40x40)
VIEW = SQ * 3  # vùng 3x3 ô
# Góc trên trái của vùng cắt, tính bằng px trên bàn 320x320.
CROP = {
    'sakura-blossom': (0, 0),
    'royal-crimson': (0, 0),
    'pet-board': (0, 0),
    'horrorfic-chess': (100, 92),   # huy hiệu giữa bàn
    'sun-moon-goddess': (100, 100),  # trăng khuyết và mặt trời giữa vòng
    'minimalist': (0, 0),
    'picasso': (0, 0),
}
SKINS = list(CROP)


def hexrgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip('#')
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def board(skin: str) -> Image.Image:
    meta = json.loads((ART / skin / 'skin.json').read_text('utf8'))
    full = SQ * 8
    if meta.get('boardImage'):
        img = Image.open(ART / skin / meta['boardImage']).convert('RGBA')
        return img.resize((full, full), Image.NEAREST) if img.size != (full, full) else img
    tokens = meta['board']
    out = Image.new('RGBA', (full, full))
    tiles = {}
    for kind in ('light', 'dark'):
        base = Image.new('RGBA', (SQ, SQ), hexrgb(tokens[f'--sq-{kind}']) + (255,))
        if meta.get('tiles'):
            tile = Image.open(ART / skin / f'{kind}.png').convert('RGBA')
            # background-size 100% 100%: ảnh co giãn đúng một ô; ô lát pixel giữ điểm ảnh sắc (NEAREST),
            # ô lát mịn (Tối Giản, 128px) thu nhỏ mượt.
            resample = Image.NEAREST if tile.size[0] <= SQ else Image.LANCZOS
            base.alpha_composite(tile.resize((SQ, SQ), resample))
        tiles[kind] = base
    for row in range(8):
        for col in range(8):
            out.paste(tiles['light' if (row + col) % 2 == 0 else 'dark'], (col * SQ, row * SQ))
    return out


def main() -> None:
    for skin in SKINS:
        x, y = CROP[skin]
        view = board(skin).crop((x, y, x + VIEW, y + VIEW))
        # 120 -> 192: phóng 8 lần cho đều điểm ảnh rồi thu mượt, để ô nào cũng rộng như nhau.
        big = view.resize((VIEW * 8, VIEW * 8), Image.NEAREST)
        small = big.convert('RGB').resize((OUT_SIZE, OUT_SIZE), Image.LANCZOS)
        path = ART / skin / 'shop-board.webp'
        small.save(path, 'WEBP', quality=90, method=6)
        print(path.relative_to(ROOT), path.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
