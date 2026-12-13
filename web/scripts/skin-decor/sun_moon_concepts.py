"""Sun / Moon Goddess — 2 Mẫu Thiết Kế Nhân Vật (bản nâng cấp chuẩn tỉ lệ & phong cách ảnh mẫu).

Tỉ lệ người cốt lõi bám sát thân người xương Vua Horrorfic (<= +10%: đầu ~8-9px, eo thon 6-8px,
thân cao ~27-30px), chừa không gian rộng hai bên cho phụ kiện & vũ khí đặc trưng:
- Mẫu A (concept-a-statue): TƯỢNG HÌNH NGƯỜI — đá cẩm thạch ngà/vàng vs đá hắc diệu/bạc điêu khắc
  cổ điển trang nghiêm trên bệ mỏng 2px, không mắt hoạt hình, nếp áo tạc đá, vũ khí vàng/bạc.
- Mẫu B (concept-b-goddess): NGƯỜI PIXEL (GODDESS) — phong cách chibi-anime RPG đúng ảnh mẫu:
  eo thon 6-7px, mắt anime 2x2 biểu cảm, tóc bay, tư thế 3/4 sống động (bay có bóng dưới chân,
  cầm đại lưỡi liềm, sách phép bay, thế kiếm & đại thuẫn).

Ghi ra:
  docs/design/art/skins/sun-moon-goddess/concept-a-statue/
  docs/design/art/skins/sun-moon-goddess/concept-b-goddess/
"""
import os
import struct
import zlib
from PIL import Image
import sun_moon as v2

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
BASE_OUT = os.path.join(ROOT, 'docs', 'design', 'art', 'skins', 'sun-moon-goddess')
OUT_A = os.path.join(BASE_OUT, 'concept-a-statue')
OUT_B = os.path.join(BASE_OUT, 'concept-b-goddess')

HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def save_png_raw(img, path):
    rgba = img.convert('RGBA')
    w, h = rgba.size
    raw = rgba.tobytes()
    stride = w * 4
    scanlines = b''.join(b'\x00' + raw[y * stride:(y + 1) * stride] for y in range(h))

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', ihdr) + chunk(b'IDAT', zlib.compress(scanlines, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)


# ==============================================================================
# BẢNG MÀU RIÊNG BIỆT CHO MẪU A (TƯỢNG ĐÁ) & MẪU B (NGƯỜI PIXEL RPG)
# ==============================================================================
# Ký hiệu:
#   O viền ngoài tối
#   s da sáng, S bóng da, e mắt đậm (con ngươi), i lòng trắng mắt / ánh mắt
#   h tóc sáng, H tóc chính, u bóng tóc
#   W vải/đá sáng nhất, L sáng, M trung, D bóng, K bóng sâu
#   a áo choàng/phụ kiện sáng, A phụ kiện chính, d phụ kiện tối (thắt lưng, ủng, găng, khiên)
#   F phép/vũ khí sáng chói, Z sáng rực, Y trung, X đậm (cán/viền vũ khí)
#   B bóng đổ mặt đất cho nhân vật bay

PAL_A = {
    # Mẫu A: Tượng cẩm thạch ngà & vàng cổ vs Tượng hắc diệu & bạc ánh trăng
    'sun': {
        'O': HEX('28160f'),
        's': HEX('faf0d0'), 'S': HEX('dec088'), 'e': HEX('fff9cc'), 'i': HEX('ffe066'),
        'h': HEX('fff9e0'), 'H': HEX('f2daa8'), 'u': HEX('c7995e'),
        'W': HEX('fffff6'), 'L': HEX('f9ebd0'), 'M': HEX('ead09d'), 'D': HEX('c7995e'), 'K': HEX('8a5c34'),
        'a': HEX('f5d799'), 'A': HEX('d49e58'), 'd': HEX('966335'),
        'F': HEX('fffbd6'), 'Z': HEX('ffde64'), 'Y': HEX('f5a82c'), 'X': HEX('c4681c'),
        'B': HEX('3d281e'),
    },
    'moon': {
        'O': HEX('050812'),
        's': HEX('3b5885'), 'S': HEX('1b2b4a'), 'e': HEX('e6f8ff'), 'i': HEX('6ebeff'),
        'h': HEX('678ab8'), 'H': HEX('283e66'), 'u': HEX('121d38'),
        'W': HEX('cde6ff'), 'L': HEX('3a5885'), 'M': HEX('1d2e4f'), 'D': HEX('111c36'), 'K': HEX('080e1f'),
        'a': HEX('2d3e6e'), 'A': HEX('192247'), 'd': HEX('0d1229'),
        'F': HEX('e6f9ff'), 'Z': HEX('6cbdff'), 'Y': HEX('2f79cf'), 'X': HEX('143e78'),
        'B': HEX('0b1020'),
    },
}

PAL_B = {
    # Mẫu B: Người pixel sống động theo đúng gu ảnh mẫu (nhân vật RPG chibi-anime!)
    'sun': {
        'O': HEX('382018'),
        's': HEX('ffecd6'), 'S': HEX('e8b890'), 'e': HEX('52261a'), 'i': HEX('ffffff'),
        'h': HEX('fff6b8'), 'H': HEX('ffca47'), 'u': HEX('d98229'),
        'W': HEX('ffffff'), 'L': HEX('fff9eb'), 'M': HEX('f2e2c6'), 'D': HEX('d4ba92'), 'K': HEX('9e7650'),
        'a': HEX('ffc459'), 'A': HEX('e37c2d'), 'd': HEX('8c472b'),
        'F': HEX('fffdd8'), 'Z': HEX('ffe46e'), 'Y': HEX('ffa62e'), 'X': HEX('c2581d'),
        'B': HEX('3a2622'),
    },
    'moon': {
        'O': HEX('050812'),
        's': HEX('a9bce0'), 'S': HEX('6e82ab'), 'e': HEX('141c3b'), 'i': HEX('82dcff'),
        'h': HEX('4c6ca6'), 'H': HEX('1c2c52'), 'u': HEX('0e1630'),
        'W': HEX('d4eeff'), 'L': HEX('375080'), 'M': HEX('192747'), 'D': HEX('0f1830'), 'K': HEX('080d1c'),
        'a': HEX('43357a'), 'A': HEX('211847'), 'd': HEX('110d29'),
        'F': HEX('e8faff'), 'Z': HEX('70c2ff'), 'Y': HEX('3078cf'), 'X': HEX('143c78'),
        'B': HEX('090d1c'),
    },
}


def render_ascii(rows, pal, outline_mode='full', rim_moon=False, pedestal=False, anchor_bottom=36):
    """Dựng sprite 40x40 từ bản vẽ ASCII; đảm bảo không chạm biên x=0,39 / y=0,39."""
    grid = {}
    h = len(rows)
    w = max(len(r) for r in rows)
    ox = (40 - w) // 2
    oy = (anchor_bottom - 2 if pedestal else anchor_bottom) - h
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch in pal:
                x, y = ox + i, oy + j
                if 1 <= x <= 38 and 1 <= y <= 37:
                    grid[(x, y)] = ch

    if pedestal:
        # Bệ tượng cổ mỏng 2px gọn dưới chân tượng
        xs = [x for (x, y), ch in grid.items() if y >= 27 and ch != 'B']
        if xs:
            x0 = max(6, min(xs) - 1)
            x1 = min(33, max(xs) + 1)
            for x in range(x0, x1 + 1):
                grid[(x, 34)] = 'L' if x < (x0 + x1) // 2 else 'M'
                grid[(x, 35)] = 'D' if x < (x0 + x1) // 2 else 'K'
            mid = (x0 + x1) // 2
            grid[(mid, 34)] = 'Z'
            grid[(mid + 1, 34)] = 'Y'

    if outline_mode == 'full':
        add = []
        for (x, y), ch in grid.items():
            if ch == 'B':
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                qx, qy = x + dx, y + dy
                if (qx, qy) not in grid and 1 <= qx <= 38 and 1 <= qy <= 38:
                    add.append((qx, qy))
        for q in add:
            grid[q] = 'O'
    elif outline_mode == 'soft':
        # Selective / subtle outline giống ảnh mẫu: chỉ viền nhẹ bên ngoài để nhân vật nổi trên bàn cờ mà không bị dày cộp!
        add = []
        for (x, y), ch in grid.items():
            if ch in ('B', 'F'):
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                qx, qy = x + dx, y + dy
                if (qx, qy) not in grid and 1 <= qx <= 38 and 1 <= qy <= 38:
                    # Để ánh phép/mũi lưỡi liềm sáng thanh thoát không bị viền đen dày bao chặt
                    if ch in ('Z', 'Y') and dy < 0:
                        continue
                    add.append((qx, qy))
        for q in add:
            grid[q] = 'O'

    if rim_moon:
        prom = []
        for (x, y), ch in grid.items():
            if ch in ('M', 'D', 'A', 'H', 'd') and (grid.get((x, y - 1)) == 'O' or grid.get((x - 1, y)) == 'O'):
                prom.append((x, y))
        for p in prom:
            grid[p] = 'L' if grid[p] in ('M', 'D', 'H') else 'a'

    im = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    for (x, y), ch in grid.items():
        im.putpixel((x, y), pal[ch] + (255,))
    return im


# ==============================================================================
# MẪU B: NGƯỜI PIXEL (GODDESS) — ĐÚNG PHONG CÁCH CHIBI-ANIME RPG TRONG `image.png`
# Đầu ~8-9px có tóc bồng + mắt anime 2x2 (i+e), eo thon CHỈ 6-7px, tư thế 3/4 sống động!
# ==============================================================================

# 1. HẬU MOON (Nữ Hoàng Mặt Trăng Pháp Sư bay nhẹ + ĐẠI LƯỠI LIỀM MẶT TRĂNG LỚN!)
B_QUEEN_MOON = [
    '...............FF.........ZZZZZ...',
    '..............ZFFZ......ZZFFFFFZ..',
    '........HH.....ZZ......ZFFWWWWFZ..',
    '.......HLLH...........ZFFW...ZFF..',
    '.......HLMhhHHHHhh...ZFFW.....ZZ..',
    '.......hhHHHHHHHHHh..ZFW..........',
    '......hHHHhhHHHHHHHh.ZFW..........',
    '.....uHHHssSssSssHHu.YF...........',
    '.....uHHsieSssiesHHu.X............',
    '.....uHHsiesSsiesHHuX.............',
    '......uHHsssssssHHuX..............',
    '.......uu.aASSSa..X...............',
    '.........aAAFFAAaX................',
    '........aAMMLZMMAX................',
    '....F...AMMLZFMMAX................',
    '...ZFZ..AMMLZZMMAa................',
    '....F..aAMdZZZZdAAa...............',
    '......aAAMMLLLLMMAAa..............',
    '.....aAAMMMLLLLMMMAAa.............',
    '....aAAMMMLLMMLLMMMAAa............',
    '...aAAMMMMLMMMMMLMMMAAa...........',
    '..dAAMMMMMLMMMMMLMMMMAAd..........',
    '...dAAZMMMLLLLLLMMMZAAd...........',
    '.....ddZZZYYYYYYZZZdd.............',
    '........dSd..dSd..................',
    '.........dS..dSd..................',
    '.........dd...d...................',
    '..................................',
    '..................................',
    '........BBBBBBBB..................',
]

# 1b. HẬU SUN (Nữ Hoàng Mặt Trời Pháp Sư đội vương miện tia nắng, bay nhẹ + SÁCH PHÉP BAY nghiêng kiểu ảnh mẫu!)
B_QUEEN_SUN = [
    '............FF....................',
    '.......Z...ZFFZ...Z...............',
    '........Y..ZFFZ..Y................',
    '......Z.YYZFFFFZYY.Z..............',
    '.......hHHZZZZZZHHh...............',
    '.....hhHHHHHHHHHHHHhh.............',
    '....hHHHhhHHHHHHhhHHHh............',
    '...uHHHHhsssssssshhHHu............',
    '...uHHHhsiesSsieshHHHu............',
    '...uHHHhsiesSsieshHHHu............',
    '....uHHhhssssssshhHHu.....XXXX....',
    '.....uuu..aSSSa..uuu.....XAAAAX...',
    '......u..aAZFFZa........XAAFFAAX..',
    '........aALLLLLAa.......XAAFFAAX..',
    '.......aALLLZZLLAa......XAZFFZAX..',
    '......aALLLZFFZLLAa......XWWWWX...',
    '......aALdZZZZZZdLa.......YYYY....',
    '.....aAALLLWWWWLLLAa..............',
    '....aAALLLLWWWWLLLLAa.............',
    '...aAALLLLWWLLWWLLLLAa............',
    '..aAALLLLWLLWWLLWLLLLAa...........',
    '..dAALLLLWLLWWLLWLLLLAd...........',
    '...dAAZLLLWWWWWWLLLZAd............',
    '.....ddZZZYYYYYYZZZdd.............',
    '.........dS..dSd..................',
    '.........dS..dd...................',
    '..........d.......................',
    '..................................',
    '..................................',
    '........BBBBBBBB..................',
]

# 2. VUA SUN (Nhật Hoàng 3/4: vương miện thập tự vàng, tóc vàng sáng, áo choàng gọn bay sau vai, chống Thánh Kiếm!)
B_KING_SUN = [
    '............FF....................',
    '...........ZFFZ...................',
    '........ZZZFFFFZZZ................',
    '...........ZFFZ...................',
    '.......ZZYZZFFZZYZZ...............',
    '.......hHHHHHHHHHHh...............',
    '......hHHhHHHHHHhHHh..............',
    '.....uHHhssssssssHHu..............',
    '.....uHHsiesSsiesHHu..............',
    '.....uHHsiesSsiesHHu.......Z......',
    '......uHhssssssshHu.......ZFZ.....',
    '......aAuuSSSSSSuuAa.....ZFFFZ....',
    '.....aAAZaALLLLAaZAAa....ZFWFZ....',
    '....aAAaALWWFFWWLAaAAa....ZFW.....',
    '....aAA.ALWWFFWWLA.AAa....ZFW.....',
    '...aAA..ALWWZZWWLA..AA....ZFW.....',
    '...aAA..ALdZZZZdLA..aA....ZFW.....',
    '...aAA..aALWWWWLAa..aA...YZZZY....',
    '...aAA..aALWWWWLAa........XYX.....',
    '...dAA..aALWLLWLAa........XYX.....',
    '...dAA..aALWLLWLAa........XY......',
    '....dA..dALW..WLAa........XY......',
    '....dd...dLW..WLd.........XY......',
    '.........dAd..dAd.........XY......',
    '.........dAd..dAd.........XY......',
    '.........dAd..dAd.........XY......',
    '........ddAd..dAdd........X.......',
    '........dAAd..dAAd................',
]

# 2b. VUA MOON (Nguyệt Hoàng 3/4: vương miện thập tự + trăng khuyết, áo choàng đêm sao gọn vai, chống Kiếm Nhật Thực!)
B_KING_MOON = [
    '............FF....................',
    '...........ZFFZ...................',
    '.......ZZZ.FFFF.ZZZ...............',
    '......ZFF..ZFFZ..FFZ..............',
    '.......ZZZHHFFHHZZZ...............',
    '.......hHHHHHHHHHHh...............',
    '......hHHhHHHHHHhHHh..............',
    '.....uHHhssssssssHHu..............',
    '.....uHHsiesSsiesHHu..............',
    '.....uHHsiesSsiesHHu.......Z......',
    '......uHhssssssshHu.......ZFZ.....',
    '......aAuuSSSSSSuuAa.....ZFFFZ....',
    '.....aAAZaALLLLAaZAAa....ZFWFZ....',
    '....aAAaALZFOOFZLAaAAa....ZFW.....',
    '....aAA.ALZFOOFZLA.AAa....ZFW.....',
    '...aAA..ALZZFFZZLA..AA....ZFW.....',
    '...aAAZ.ALdZZZZdLA..aA....ZFW.....',
    '...aAA..aALMMMMMAa..aA...YZZZY....',
    '...aAA..aALMMMMMAa........XYX.....',
    '...dAAZ.aALMLLMMAa........XYX.....',
    '...dAA..aALMLLMMAa........XY......',
    '....dA..dALM..MMAa........XY......',
    '....dd...dLM..MMd.........XY......',
    '.........dAd..dAd.........XY......',
    '.........dAd..dAd.........XY......',
    '.........dAd..dAd.........XY......',
    '........ddAd..dAdd........X.......',
    '........dAAd..dAAd................',
]

# 3. XE (Đấu Sĩ Trọng Giáp 3/4 — học TRỰC TIẾP thế kiếm chéo sắc nét & khiên lớn của chiến binh bên phải ảnh mẫu!)
B_ROOK_SUN = [
    '........HH..HH..HH................',
    '........HLWWLLWWLH................',
    '........HLLLLLLLLH................',
    '.......hHHhHHHHhHHh...............',
    '......uHHhsssssshHHu..............',
    '......uHHsiesSiesHHu..............',
    '......uHHsiesSiesHHu..............',
    '.......uHhsssssshHu...............',
    '........uuSSSSSSuu................',
    '.......LLLWWWWWWLLL.....ZZZZ......',
    '......LLWWLLZZLLWWLL...ZWWWWZ.....',
    '.....DLLWWLZFFZLWWLLD..ZWWWWWZ....',
    '....dDLLWWLLZZLLWWLLDdZWWZZZWWZ...',
    '...dAd.LWWWWWWWWWWL.dAZWZFFFZWZ...',
    '..dX...LWWdZZZZdWWL..dZWZFFFZWZ...',
    '...dX..FFWWWWWLLWWL..dZWWZZZWWZ...',
    '....dX.dKFFFFWWWWWWL..ZWWWWWWWZ...',
    '.....d..LLKKFFFFWWWWWWZWWWWWWZ....',
    '.......LLWWLLKKFFFFWWWWWZWWWZ.....',
    '.......DLWWL..LWWKKFFFFFZZZZ......',
    '........DLLL..LLLD..KKFFF.........',
    '........dAAd..dAAd................',
    '........dAAd..dAAd................',
    '.......ddAAd..dAAdd...............',
    '.......dAAAd..dAAAd...............',
    '.......dAAAd..dAAAd...............',
]

B_ROOK_MOON = [
    '........HH..HH..HH................',
    '........HLMMLLMMMH................',
    '........HLLLLLLLLH................',
    '.......hHHhHHHHhHHh...............',
    '......uHHhsssssshHHu..............',
    '......uHHsiesSiesHHu..............',
    '......uHHsiesSiesHHu..............',
    '.......uHhsssssshHu...............',
    '........uuSSSSSSuu................',
    '.......LLLMMMMMMLLL.....ZZZZ......',
    '......LLMMLLZZLLMMLL...ZMMMMZ.....',
    '.....DLLMMLZFFZLMMLLD..ZMMMMMZ....',
    '....dDLLMMLLZZLLMMLLDdZMMZZZMMZ...',
    '...dAd.LMMMMMMMMMML.dAZMZFFMMMZ...',
    '..dX...LMMdZZZZdMML..dZMZFMMMMZ...',
    '...dX..FFWWWWWLLMML..dZMMZZZMMZ...',
    '....dX.dLFFFFWWWWWWL..ZMMMMMMMZ...',
    '.....d..LLMMLLFFFFWWWWZMMMMMMZ....',
    '.......LLMMLLLLLLFFFFWWZMMMMZ.....',
    '.......DLMML..LMML..FFFFZZZZ......',
    '........DLLL..LLLD....FFF.........',
    '........dAAd..dAAd................',
    '........dAAd..dAAd................',
    '.......ddAAd..dAAdd...............',
    '.......dAAAd..dAAAd...............',
    '.......dAAAd..dAAAd...............',
]

# 4. TƯỢNG (Đại Pháp Sư mũ chóp phù thủy nghiêng + tóc che nửa mắt kiểu ảnh mẫu + Trượng Mặt Trời / Trăng Sao!)
B_BISHOP_SUN = [
    '...........FF.....................',
    '..........ZFFZ............FF......',
    '.........aAAAAa..........ZFFZ.....',
    '........aAAAAAAa........YZFFZY....',
    '.......aAAAaAAAAa........ZFFZ.....',
    '.....aaAAAAZZAAAAaa.......YY......',
    '....aAAAAAAZZAAAAAAa......XY......',
    '...dAAAAhHHHHHHhAAAAd.....XY......',
    '......hHHhHHHHhhHHh.......XY......',
    '.....uHHHssssssshHHu......XY......',
    '.....uHHhhsiesSssHHu......XY......',
    '......uHHhsssssshHu.......XY......',
    '.......uu.aSSSa..u........XY......',
    '.........aAZFFZa.........aXY......',
    '........aALLLLLAa.......aAXY......',
    '.......aALLLZZLLAa.....aAAXY......',
    '.......aALdZZZZdLAa...aA..XY......',
    '......aAALLLWWLLLLAa......XY......',
    '......aAALLLZZLLLLAa......XY......',
    '.....aAALLLWZZWLLLLAa.....XY......',
    '.....aAALLLWZZWLLLLAa.....XY......',
    '....dAALLLWWZZWWLLLAAd....XY......',
    '.....ddALLZZYYZZLLAdd.....XY......',
    '........dAAd..dAAd........XY......',
    '........dAAd..dAAd........XY......',
    '.......ddAAd..dAAdd.......X.......',
    '.......dAAAd..dAAAd...............',
]

B_BISHOP_MOON = [
    '...........FF.....................',
    '..........ZFFZ...........ZZZ......',
    '.........aAAAAa.........ZFFW......',
    '........aAAAAAAa.......ZFF..F.....',
    '.......aAAAaAAAAa.......ZFFW......',
    '.....aaAAAAZZAAAAaa......ZZ.......',
    '....aAAAAAAZZAAAAAAa......XY......',
    '...dAAAAhHHHHHHhAAAAd.....XY......',
    '......hHHhHHHHhhHHh.......XY......',
    '.....uHHHssssssshHHu......XY......',
    '.....uHHhhsiesSssHHu......XY......',
    '......uHHhsssssshHu.......XY......',
    '.......uu.aSSSa..u........XY......',
    '.........aAZFFZa.........aXY......',
    '........aALLLLLAa.......aAXY......',
    '.......aALLLZZLLAa.....aAAXY......',
    '.......aALdZZZZdLAa...aA..XY......',
    '......aAALLLMMLLLLAa......XY......',
    '......aAALLLZZLLLLAa......XY......',
    '.....aAALLLMZZMLLLLAa.....XY......',
    '.....aAALLLMZZMLLLLAa.....XY......',
    '....dAALLLMMZZMMLLLAAd....XY......',
    '.....ddALLZZYYZZLLAdd.....XY......',
    '........dAAd..dAAd........XY......',
    '........dAAd..dAAd........XY......',
    '.......ddAAd..dAAdd.......X.......',
    '.......dAAAd..dAAAd...............',
]

# 6. TỐT B (Tiểu Hộ Vệ Chibi nhỏ nhắn 21px — mặc áo choàng mũ trùm cầm Đuốc Mặt Trời / Đèn Trăng mini!)
B_PAWN_SUN = [
    '................FF................',
    '......hHHH.....ZFFZ...............',
    '....hhHHHHhh..YZFFZY..............',
    '...hHHssssHHh..YZZY...............',
    '...uHiesSiesHu..XY................',
    '...uHsssssssHu..XY................',
    '....uuSSSSSuu...XY................',
    '....aALLLLAa...aXY................',
    '...aALWZZWLAa.aAXY................',
    '...aALWFFWLAaAAaXY................',
    '...aALLZZLLAa...XY................',
    '...aALLLLLLAa...XY................',
    '..dAALLLLLLAAd..X.................',
    '...ddLZZZZLdd.....................',
    '....dAA..AAd......................',
    '....dAA..AAd......................',
    '...ddAA..AAdd.....................',
]

B_PAWN_MOON = [
    '...............ZZZ................',
    '......hHHH....ZFFW................',
    '....hhHHHHhh.ZFF.F................',
    '...hHHssssHHh.ZFFW................',
    '...uHiesSiesHu.ZZ.................',
    '...uHsssssssHu..XY................',
    '....uuSSSSSuu...XY................',
    '....aALLLLAa...aXY................',
    '...aALMZZMLAa.aAXY................',
    '...aALMFFMLAaAAaXY................',
    '...aALLZZLLAa...XY................',
    '...aALLLLLLAa...XY................',
    '..dAALLLLLLAAd..X.................',
    '...ddLZZZZLdd.....................',
    '....dAA..AAd......................',
    '....dAA..AAd......................',
    '...ddAA..AAdd.....................',
]


# ==============================================================================
# MẪU A: TƯỢNG HÌNH NGƯỜI (Mythic Classical Marble/Obsidian Statues — KHÔNG mắt anime,
# nếp áo điêu khắc, mũ/khăn trùm bí ẩn, Xe là Tượng Đài Chiến Thần uy nghiêm!)
# ==============================================================================

A_KING_SUN = [
    '.............FF...................',
    '............ZFFZ..................',
    '.........ZZZFFFFZZZ...............',
    '............ZFFZ..................',
    '........ZZYZZFFZZYZZ..............',
    '........LWWWWWWWWWWL..............',
    '.......LMLLLLLLLLLLML.............',
    '......LMKKeLMMLeKKML..............',
    '......LMKKiLMMMiKKML.......Z......',
    '.......LMLLLLLLLLML.......ZFZ.....',
    '......LLMMDDDDDDMMLL.....ZFFFZ....',
    '....LLMMMMZZZZZZMMMMLL...ZFWFZ....',
    '...LMMMLLLZFFFFZLLLMMML...ZFW.....',
    '..LMMML.LLZFFFFZLL.LMMML..ZFW.....',
    '..LMML..LLLZZZZLLL..LMML..ZFW.....',
    '..LMML..LLLLLLLLLL..LMML..ZFW.....',
    '..LMML..LLMMZZMMLL..LMML.YZZZY....',
    '..DMML..LLMMFFMMLL..LMMD..XYX.....',
    '..DMM...LLMMZZMMLL...MMD..XY......',
    '...DM...LLMMLLMMLL...MD...XY......',
    '...DM..LLLMMLLMMLLL..MD...XY......',
    '.......LLLMMLLMMLLL.......XY......',
    '......DLLLMMLLMMLLLD......XY......',
    '......DLLLMMLLMMLLLD......XY......',
    '......DLLLLLZZLLLLLD......XY......',
    '.......DDLLL..LLLDD.......XY......',
    '........DDMM..MMDD........X.......',
    '........DDMM..MMDD................',
]

A_KING_MOON = [
    '.............FF...................',
    '............ZFFZ..................',
    '........ZZZ.FFFF.ZZZ..............',
    '.......ZFF..ZFFZ..FFZ.............',
    '........ZZZLLFFLLZZZ..............',
    '........LWWWWWWWWWWL..............',
    '.......LMLLLLLLLLLLML.............',
    '......LMKKeLMMLeKKML..............',
    '......LMKKiLMMMiKKML.......Z......',
    '.......LMLLLLLLLLML.......ZFZ.....',
    '......LLMMDDDDDDMMLL.....ZFFFZ....',
    '....LLMMMMZZZZZZMMMMLL...ZFWFZ....',
    '...LMMMLLLZFOOFZLLLMMML...ZFW.....',
    '..LMMML.LLZFOOFZLL.LMMML..ZFW.....',
    '..LMML..LLLZZZZLLL..LMML..ZFW.....',
    '..LMML..LLLLLLLLLL..LMML..ZFW.....',
    '..LMML..LLMMZZMMLL..LMML.YZZZY....',
    '..DMML..LLMMFFMMLL..LMMD..XYX.....',
    '..DMM...LLMMZZMMLL...MMD..XY......',
    '...DM...LLMMLLMMLL...MD...XY......',
    '...DM..LLLMMLLMMLLL..MD...XY......',
    '.......LLLMMLLMMLLL.......XY......',
    '......DLLLMMLLMMLLLD......XY......',
    '......DLLLMMLLMMLLLD......XY......',
    '......DLLLLLZZLLLLLD......XY......',
    '.......DDLLL..LLLDD.......XY......',
    '........DDMM..MMDD........X.......',
    '........DDMM..MMDD................',
]

A_QUEEN_MOON = [
    '.............FF..........ZZZZZ....',
    '............ZFFZ.......ZZFFFFFZ...',
    '......WW.....ZZ.......ZFFWWWWFZ...',
    '.....WLLW............ZFFW...ZFF...',
    '.....WLMLLLLLLLL....ZFFW.....ZZ...',
    '......LLLLLLLLLLL...ZFW...........',
    '.....LMMKKeMMeKKML..ZFW...........',
    '.....LMMKKiMMiKKML..YF............',
    '......LMLLLLLLLLML..X.............',
    '.......LLDDDDDDLL..X..............',
    '......LLMMZFFZMMLLX...............',
    '.....LMMMMZFFZMMMMX...............',
    '....LMMLLLLZZLLLLMX...............',
    '....LMMLLLZZZZLLLMX...............',
    '...LMMMLLLZFFZLLLML...............',
    '...LMMMLLLLZZLLLLML...............',
    '..LMMMMLLLLLLLLLLMMML.............',
    '..LMMMMLLMMLLMMLLMMML.............',
    '..DMMMMLLMMLLMMLLMMMD.............',
    '..DMMMMLLMMLLMMLLMMMD.............',
    '...DMMMLLMMLLMMLLMMD..............',
    '...DMMMLLMMLLMMLLMMD..............',
    '....DMMLLMMLLMMLLMD...............',
    '....DMMLLZZYYZZLLMD...............',
    '.....DDMMLLLLLLMMDD...............',
    '......DDMMMMMMMMDD................',
    '.......DDMMMMMMDD.................',
]

A_QUEEN_SUN = [
    '............FF....................',
    '.......Z...ZFFZ...Z...............',
    '........Y..ZFFZ..Y.........FF.....',
    '.....Z..YYZFFFFZYY..Z.....ZFFZ....',
    '......Y.LLZZZZZZLL.Y......ZYYZ....',
    '.......LLLLLLLLLLLL........YY.....',
    '......LMMKKeMMeKKML........XY.....',
    '......LMMKKiMMiKKML........XY.....',
    '.......LMLLLLLLLLML........XY.....',
    '........LLDDDDDDLL.........XY.....',
    '.......LLMMZFFZMMLL........XY.....',
    '..ZZZ..LMMMZZZZMMML...L....XY.....',
    '.ZFFFZ.LMMLLLLLLMMML.LL...XY......',
    '.ZFZZF.LMMLLZZLLMMMLMLL..XY.......',
    '.ZFFFZ.LMMMZFFZMMMLLML...XY.......',
    '..ZZZ..LMMMZZZZMMMML.....XY.......',
    '......LMMMMLLLLMMMMLL....XY.......',
    '.....LMMMMLLMMLLMMMML....XY.......',
    '....LMMMMMLLMMLLMMMMML...XY.......',
    '....DMMMMMLLMMLLMMMMMD...XY.......',
    '....DMMMMMLLMMLLMMMMMD...XY.......',
    '.....DMMMMLLMMLLMMMMD....XY.......',
    '.....DMMMMLLMMLLMMMMD....XY.......',
    '.....DMMMLLZZYYZZMMMD....XY.......',
    '......DDMMLLLLLLMMDD.....XY.......',
    '.......DDMMMMMMMMDD......X........',
    '........DDMMMMMMDD................',
]

# Tượng Đài Đấu Sĩ Trọng Giáp (Xe Mẫu A — Tượng đài chiến thần cổ đại ôm Đại Thuẫn Tháp Thành!)
A_ROOK_STATUE = [
    '.......WW..WW..WW.................',
    '.......WLMMLMMLMW.................',
    '.......WLLLLLLLLW.................',
    '......LMMKKeKeKKML................',
    '......LMMKKiKiKKML................',
    '.......LMLLLLLLML.................',
    '....LLLLLLLLLLLLLLLL.....ZZZZ.....',
    '...LMMMMMMZZZZMMMMMML...ZWWWWZ....',
    '..LMMLLMMMZFFZMMMLLMML..ZWWWWWZ...',
    '..DMMLLMMMMZZMMMMLLMMD.ZWWZZZWWZ..',
    '..DMMLLMMMMMMMMMMLLMMD.ZWZFFFZWZ..',
    '..DMML.LMMMMMMMMML.LMD.ZWZFFFZWZ..',
    '..DML..LMMZZZZZMML..MD.ZWWZZZWWZ..',
    '..DML..LMMLLLLLMML..MD..ZWWWWWZ...',
    '..DM...LMMLLLLLMML..MD..ZWWWWZ....',
    '.......LMMLLLLLMML......ZWWWWZ....',
    '......DLMMLLMMLLMMD......ZZZZ.....',
    '......DLMMLLMMLLMMD...............',
    '......DLMMLLMMLLMMD...............',
    '......DLMMLLMMLLMMD...............',
    '......DLLL..LL..LLD...............',
    '.......DDD..DD..DDD...............',
    '.......DMM..MM..MMD...............',
    '.......DMM..MM..MMD...............',
    '......DDMM..MM..MMDD..............',
]

A_BISHOP_STATUE = [
    '............FF....................',
    '...........ZFFZ..........FF.......',
    '..........LLLLLL........ZFFZ......',
    '.........LLZZZZLL......YZFFZY.....',
    '........LLLMZZMLLL......ZFFZ......',
    '.......LLMMKKeKMMLL......YY.......',
    '.......LLMMKKiKMMLL......XY.......',
    '........LMLLLLLLML.......XY.......',
    '.........LLDDDDLL........XY.......',
    '........LLMMZZMMLL.......XY.......',
    '.......LMMMZZZZMMML.....LXY.......',
    '......LMMLLZFFZLLMMML..LLXY.......',
    '......LMMLLLZZLLLMMML.LL.XY.......',
    '.....LMMMLLLZZLLLMMMML...XY.......',
    '.....LMMMLLLZZLLLMMMML...XY.......',
    '....LMMMMLLLZZLLLMMMMML..XY.......',
    '....DMMMMLLLZZLLLMMMMMD..XY.......',
    '....DMMMMLLLZZLLLMMMMMD..XY.......',
    '....DMMMMLLLZZLLLMMMMMD..XY.......',
    '.....DMMMLLLZZLLLMMMMD...XY.......',
    '.....DMMMLLZZZZLLMMMMD...XY.......',
    '......DDMMLLLLLLMMDD.....XY.......',
    '.......DDMM....MMDD......X........',
    '........DDM....MDD................',
]

# Tượng Tiểu Hộ Vệ ôm Đuốc / Trăng (Tốt Mẫu A — giữ dáng gọn gàng & tinh thần v5!)
A_PAWN_SUN = [
    '.........FF.........',
    '........ZFFZ........',
    '.......YZFFZY.......',
    '......LLZZZZLL......',
    '.....LMKKeKeKML.....',
    '.....LMKKiKiKML.....',
    '......LMLLLLML......',
    '...ZZ.LLMMMMLL.ZZ...',
    '..ZYYLMMZFFZMMLYYZ..',
    '...ZZLMMMZZMMMLZZ...',
    '.....LMMMMMMMMML....',
    '....DMMMMMMMMMMMD...',
    '....DMMMZZZZMMMMD...',
    '.....DDMM..MMDD.....',
    '......DDM..MDD......',
]

A_PAWN_MOON = [
    '.......ZZZZ.........',
    '......ZFFWW..F......',
    '......ZFF...ZFZ.....',
    '.......ZFFWW.F......',
    '.....LLZZZZZZLL.....',
    '....LMKKeKeKKML.....',
    '....LMKKiKiKKML.....',
    '.....LMLLLLLLML.....',
    '...HH.LLMMMMLL.HH...',
    '..HLLMMLZFFZLMMLLH..',
    '...HHLMMLZZLMMLHH...',
    '.....LMMMMMMMMML....',
    '....DMMMMMMMMMMMD...',
    '....DMMMZZZZMMMMD...',
    '.....DDMM..MMDD.....',
    '......DDM..MDD......',
]


def build_knight(side, style):
    """Dùng giải phẫu chiến mã sắc nét từ v2/v5 (đã rất đẹp!), phối màu & bệ theo đúng Mẫu A hoặc Mẫu B."""
    g = v2.load(side, 'n')
    for p in list(g):
        if p[1] >= 30 or p[0] <= 1 or p[0] >= 38 or p[1] <= 1:
            del g[p]
    # Chuyển vai màu v2 sang ký hiệu bảng màu Mẫu A / Mẫu B
    role_map = {'O': 'O', 'G': 'K', 'S': 'D', 'M': 'M', 'L': 'L', 'H': 'W', 'V': 'W', 'X': 'X', 'Y': 'Y', 'Z': 'Z', 'W': 'F'}
    grid = {p: role_map[r] for p, r in g.items()}

    # Thêm vương miện tia nắng (Sun) hoặc sừng trăng bạc (Moon)
    crest = [
        ('F', 11, 5), ('Z', 12, 6), ('F', 13, 6), ('Z', 13, 7), ('Y', 14, 7), ('Z', 14, 8), ('F', 15, 8)
    ] if side == 'sun' else [
        ('F', 9, 4), ('Z', 9, 5), ('F', 10, 5), ('Z', 10, 6), ('Z', 11, 6), ('W', 11, 7), ('Z', 12, 7), ('W', 12, 8)
    ]
    for ch, x, y in crest:
        grid[(x, y)] = ch
    # Mắt chiến mã biểu cảm
    grid[(16, 12)] = 'O'
    grid[(17, 12)] = 'O'
    grid[(16, 13)] = 'O'
    grid[(17, 13)] = 'i' if style == 'B' else 'F'
    grid[(18, 13)] = 'e' if style == 'B' else 'Z'
    grid[(17, 14)] = 'O'

    # Chân ngựa chiến / bệ tượng
    if style == 'A':
        # Mẫu A: Tượng chiến mã trên bệ đá mỏng gọn
        for y in (30, 31, 32, 33):
            for x in range(10, 30):
                grid[(x, y)] = 'L' if x < 18 else ('M' if x < 26 else 'D')
        for x in range(8, 32):
            grid[(x, 34)] = 'W' if x < 20 else 'M'
            grid[(x, 35)] = 'D' if x < 20 else 'K'
        grid[(19, 34)] = 'Z'
        grid[(20, 34)] = 'Y'
    else:
        # Mẫu B: Chiến mã sống động có giáp cổ + vó trước bước năng động!
        for y in (30, 31):
            for x in range(10, 29):
                grid[(x, y)] = 'L' if x < 18 else ('M' if x < 25 else 'D')
        # Đôi chân chiến mã vững chãi (không hộp đế cờ!)
        for y in range(32, 36):
            for x in (10, 11, 12, 13, 24, 25, 26, 27):
                grid[(x, y)] = 'A' if y < 34 else 'd'
            grid[(10, y)] = 'a' if y < 34 else 'A'
            grid[(24, y)] = 'a' if y < 34 else 'A'
        # Đai giáp cổ phát sáng
        for x in range(13, 25):
            grid[(x, 29)] = 'Z' if x in (18, 19) else 'a'
            grid[(x, 30)] = 'A'

    # Viền ngoài sạch
    add = []
    for (x, y) in grid:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if (qx, qy) not in grid and 1 <= qx <= 38 and 1 <= qy <= 38:
                add.append((qx, qy))
    for q in add:
        grid[q] = 'O'

    if side == 'moon':
        prom = []
        for (x, y), ch in grid.items():
            if ch in ('M', 'D', 'A', 'd') and (grid.get((x, y - 1)) == 'O' or grid.get((x - 1, y)) == 'O'):
                prom.append((x, y))
        for p in prom:
            grid[p] = 'L'

    pal = PAL_A[side] if style == 'A' else PAL_B[side]
    im = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    for (x, y), ch in grid.items():
        if 1 <= x <= 38 and 1 <= y <= 38:
            im.putpixel((x, y), pal[ch] + (255,))
    return im


def build_concepts():
    os.makedirs(OUT_A, exist_ok=True)
    os.makedirs(OUT_B, exist_ok=True)

    # --- Mẫu A: Tượng hình người ---
    map_a = {
        'wk': A_KING_SUN,      'bk': A_KING_MOON,
        'wq': A_QUEEN_SUN,     'bq': A_QUEEN_MOON,
        'wr': A_ROOK_STATUE,   'br': A_ROOK_STATUE,
        'wb': A_BISHOP_STATUE, 'bb': A_BISHOP_STATUE,
        'wp': A_PAWN_SUN,      'bp': A_PAWN_MOON,
    }
    for code, art in map_a.items():
        side = 'sun' if code[0] == 'w' else 'moon'
        im = render_ascii(art, PAL_A[side], outline_mode='full', rim_moon=(side == 'moon'), pedestal=True)
        save_png_raw(im, os.path.join(OUT_A, f'{code}.png'))
    for side, code in (('sun', 'wn'), ('moon', 'bn')):
        save_png_raw(build_knight(side, 'A'), os.path.join(OUT_A, f'{code}.png'))

    # --- Mẫu B: Người pixel (Goddess) ---
    map_b = {
        'wk': B_KING_SUN,    'bk': B_KING_MOON,
        'wq': B_QUEEN_SUN,   'bq': B_QUEEN_MOON,
        'wr': B_ROOK_SUN,    'br': B_ROOK_MOON,
        'wb': B_BISHOP_SUN,  'bb': B_BISHOP_MOON,
        'wp': B_PAWN_SUN,    'bp': B_PAWN_MOON,
    }
    for code, art in map_b.items():
        side = 'sun' if code[0] == 'w' else 'moon'
        im = render_ascii(art, PAL_B[side], outline_mode='soft', rim_moon=(side == 'moon'), pedestal=False)
        save_png_raw(im, os.path.join(OUT_B, f'{code}.png'))
    for side, code in (('sun', 'wn'), ('moon', 'bn')):
        save_png_raw(build_knight(side, 'B'), os.path.join(OUT_B, f'{code}.png'))

    print('ok ->', OUT_A)
    print('ok ->', OUT_B)


if __name__ == '__main__':
    build_concepts()
