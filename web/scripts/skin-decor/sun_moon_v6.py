"""Sun / Moon Goddess — Bộ quân v6 (Dáng quân cờ cổ điển mềm mại, uốn lượn, đẳng cấp Huyền Thoại).

Thiết kế theo yêu cầu chủ dự án:
- Quay lại dáng quân cờ rõ nét 100% ở cỡ 40x40px, KHÔNG vẽ người/mặt robot.
- Xóa bỏ góc cạnh cứng/hộp vuông của v4/v5: mọi quân đều dùng đường cong chữ S (S-curve),
  chân đế tiện tròn bo mềm, vòm cong, vương miện cánh hoa nắng / sừng trăng uốn lượn mượt mà.
- Giữ trọn chất Huyền Thoại: đá cẩm thạch ngà & vàng ròng tỏa nắng (Sun = Trắng) đối đầu
  đá hắc diệu xanh đêm & bạc ánh trăng (Moon = Đen), lõi phát sáng êm dịu nhiều lớp,
  tách phe >= 30 L* trên tất cả 6 cặp quân.

    cd web/scripts/skin-decor && python3 sun_moon_v6.py
"""
import math
import os
import struct
import zlib
from PIL import Image
import sun_moon as v2

OUT = os.path.join(v2.SRC, 'v6')
CODE = {'sun': 'w', 'moon': 'b'}
HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
CX = 19.5

# Bảng màu v6: chuyển sắc êm ái, sang trọng (ngà ấm & vàng mật ong cho Sun; hắc diệu chàm & bạc lam cho Moon)
PAL = {
    'sun': {
        'O': HEX('2e1b13'),  # viền nâu ấm mềm (không đen gắt)
        'G': HEX('8a5c36'),  # bóng sâu ấm
        'S': HEX('c7995e'),  # bóng thân
        'M': HEX('ebd2a2'),  # thân cẩm thạch ngà
        'L': HEX('f7e8c6'),  # sáng mềm
        'H': HEX('fff8e2'),  # mép bắt sáng
        'V': HEX('fffff5'),  # ánh ngọc trai
        'X': HEX('cf7920'),  # vàng hổ phách đậm
        'Y': HEX('f5ae32'),  # vàng mật trời
        'Z': HEX('ffda64'),  # vàng nắng rực
        'W': HEX('fff9cc'),  # tâm sáng dịu
    },
    'moon': {
        'O': HEX('060914'),  # viền đêm sâu
        'G': HEX('0e162b'),  # bóng sâu
        'S': HEX('192745'),  # bóng thân
        'M': HEX('283d63'),  # thân hắc diệu lam
        'L': HEX('476999'),  # sáng bạc lam
        'H': HEX('84a7d1'),  # mép ánh trăng
        'V': HEX('cfe6fc'),  # ánh sao bạc
        'X': HEX('1a4c8c'),  # lam sâu
        'Y': HEX('3786db'),  # ánh trăng xanh
        'Z': HEX('6eb9fa'),  # viền sáng trăng
        'W': HEX('e8f9ff'),  # tâm sao băng
    },
}


def save_png_raw(img, path):
    """Ghi PNG RGBA 8-bit filter=0 tương thích verify-skin.mjs & mọi trình duyệt."""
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


def smooth_profile(y_hw_points):
    """Nội suy cosine mượt mà qua các điểm (y, half_width) để tạo đường cong chữ S tự nhiên, KHÔNG gãy góc!"""
    mask = set()
    for i in range(len(y_hw_points) - 1):
        y0, h0 = y_hw_points[i]
        y1, h1 = y_hw_points[i + 1]
        for y in range(y0, y1 + 1):
            t = 0.0 if y1 == y0 else (y - y0) / (y1 - y0)
            s = 0.5 - 0.5 * math.cos(math.pi * t)  # cosine ease-in-out mượt!
            hw = h0 + (h1 - h0) * s
            x0 = int(round(CX - hw + 0.5))
            x1 = int(round(CX + hw - 0.5))
            for x in range(x0, x1 + 1):
                if 2 <= x <= 37 and 2 <= y <= 36:
                    mask.add((x, y))
    return mask


def ellipse(cx, cy, rx, ry):
    return {
        (x, y)
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2)
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2)
        if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0
    }


def shade_soft(grid, mask, glow_center=None, glow_r=0.0):
    """Đánh khối tròn mềm kiểu điêu khắc tiện tròn (ánh sáng từ trái-trên, chuyển nấc êm không răng cưa)."""
    if not mask:
        return
    xs = [p[0] for p in mask]
    ys = [p[1] for p in mask]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    # Tính bán kính từng hàng để đánh khối trụ tròn 3D mượt thật sự!
    row_span = {}
    for x, y in mask:
        if y not in row_span:
            row_span[y] = [x, x]
        else:
            row_span[y][0] = min(row_span[y][0], x)
            row_span[y][1] = max(row_span[y][1], x)

    for (x, y) in mask:
        rx0, rx1 = row_span[y]
        rmid = (rx0 + rx1) / 2.0
        rhw = max(1.0, (rx1 - rx0) / 2.0)
        # Tọa độ trụ chuẩn hóa nx in [-1, 1]; ánh sáng lệch trái (-0.38) tạo bóng tròn mềm!
        nx = (x - rmid) / rhw
        ny = (y - (y0 + y1) / 2.0) / max(1.0, (y1 - y0) / 2.0)
        # Độ sáng hình trụ mềm
        lit = -0.62 * nx - 0.22 * ny + 0.24 * (1.0 - nx * nx)
        if (x, y - 1) not in mask:
            role = 'H' if nx < 0.35 else 'L'
        elif (x, y + 1) not in mask:
            role = 'G' if nx > -0.35 else 'S'
        elif lit > 0.56:
            role = 'H'
        elif lit > 0.24:
            role = 'L'
        elif lit > -0.18:
            role = 'M'
        elif lit > -0.52:
            role = 'S'
        else:
            role = 'G'
        # Phản chiếu nhẹ ánh sáng từ lõi phép gần đó
        if glow_center and glow_r > 0:
            d = math.hypot(x - glow_center[0], y - glow_center[1])
            if d < glow_r and role in ('M', 'S'):
                role = 'L' if role == 'M' else 'M'
        grid[(x, y)] = role


def stamp(grid, x0, y0, art, over=True):
    for j, line in enumerate(art):
        for i, ch in enumerate(line):
            if ch not in '. ':
                if over or (x0 + i, y0 + j) not in grid:
                    grid[(x0 + i, y0 + j)] = ch


def turned_base(grid, hw_foot=12.2, hw_neck=7.5, y_top=30, side='sun'):
    """Chân đế tiện tròn cổ điển bo mềm (KHÔNG phải hình chữ nhật 90 độ!):
    cổ chân thắt cong -> gờ tròn nổi -> chân đế bo góc mềm.
    """
    prof = smooth_profile([
        (y_top, hw_neck),
        (y_top + 1, hw_neck + 1.8),
        (y_top + 2, hw_foot - 1.5),
        (y_top + 3, hw_foot),
        (y_top + 4, hw_foot),
        (y_top + 5, hw_foot - 0.8),
    ])
    shade_soft(grid, prof)
    # Đường chỉ vàng / bạc mảnh uốn theo gờ cong của đế
    for x in range(int(CX - hw_foot + 3), int(CX + hw_foot - 2)):
        if (x, y_top + 2) in prof:
            grid[(x, y_top + 2)] = 'H' if x < CX + 1 else 'L'
    # Viên ngọc nhỏ khảm mềm ở giữa chân đế
    grid[(19, y_top + 3)] = 'W'
    grid[(20, y_top + 3)] = 'Z'
    grid[(18, y_top + 3)] = 'Z' if side == 'sun' else 'H'
    grid[(21, y_top + 3)] = 'Y' if side == 'sun' else 'L'
    return prof


def soft_outline(grid):
    """Viền 1px ngoài cùng sạch sẽ, đảm bảo không chạm biên x=0,39 / y=0,39."""
    add = []
    for (x, y) in grid:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            qx, qy = x + dx, y + dy
            if (qx, qy) not in grid and 1 <= qx <= 38 and 1 <= qy <= 38:
                add.append((qx, qy))
    for q in add:
        grid[q] = 'O'


def rim_moon(grid):
    """Ánh trăng viền mảnh ở mép trên-trái cho Moon để luôn nổi mượt trên ô tối."""
    prom = []
    for (x, y), r in grid.items():
        if r in ('M', 'S', 'G') and (grid.get((x, y - 1)) == 'O' or grid.get((x - 1, y)) == 'O'):
            prom.append((x, y))
    for p in prom:
        grid[p] = 'L' if grid[p] in ('M', 'S') else 'M'


def render(side, grid):
    im = Image.new('RGBA', (40, 40), (0, 0, 0, 0))
    pal = PAL[side]
    for (x, y), role in grid.items():
        if 1 <= x <= 38 and 1 <= y <= 38:
            im.putpixel((x, y), pal[role] + (255,))
    return im


# ==============================================================================
# 1. VUA (wk / bk) — VƯƠNG ẤN NHẬT HOÀNG / NGUYỆT HOÀNG (Đường cong bầu tròn mềm mại!)
# ==============================================================================
def king(side):
    g = {}
    # 1. Thập tự hoàng gia thanh thoát, bo mềm góc giao (y=2..9)
    cross = {(x, y) for y in range(2, 10) for x in (19, 20)} | {(x, y) for y in (4, 5) for x in range(16, 24)}
    shade_soft(g, cross)
    stamp(g, 19, 2, ['ZZ', 'WW', 'WW', 'WW', 'ZZ', 'YY'])
    if side == 'sun':
        for p in ((17, 4), (22, 4), (17, 5), (22, 5)):
            g[p] = 'Z'
    else:
        # Vòng trăng khuyết bạc mảnh uốn cong đỡ dưới chân chữ thập
        for x, y in ((14, 7), (14, 8), (15, 9), (16, 9), (25, 7), (25, 8), (24, 9), (23, 9)):
            g[(x, y)] = 'H' if x < 20 else 'L'
        g[(14, 7)] = 'V'
        g[(25, 7)] = 'H'

    # 2. Thân Vua uốn lượn chữ S mềm mại (cổ thon -> vai bầu tròn uy nghi -> eo thắt -> chân đế tiện tròn!)
    body = smooth_profile([
        (9,  4.2),
        (11, 5.2),
        (13, 10.6),
        (16, 12.2),
        (20, 10.4),
        (24, 7.6),
        (27, 8.6),
        (30, 10.5),
    ])
    shade_soft(g, body, glow_center=(CX, 17.5), glow_r=7.5)

    for x in range(15, 25):
        g[(x, 10)] = 'H' if x < 21 else 'L'
        g[(x, 11)] = 'S'
    g[(19, 10)] = 'W'
    g[(20, 10)] = 'Z'

    for y in range(13, 24):
        dy = (y - 18.0) / 5.5
        dx = round(6.5 * math.sqrt(max(0.0, 1.0 - dy * dy)))
        if dx >= 2:
            if (round(CX - dx), y) in body:
                g[(round(CX - dx), y)] = 'H' if y < 18 else 'L'
            if (round(CX + dx), y) in body:
                g[(round(CX + dx), y)] = 'S'

    # Ấn Thần phát sáng tròn dịu có viền đá nổi tinh xảo ở tâm ngực (y=14..21)
    halo = ellipse(CX, 17.5, 4.6, 4.6)
    for p in halo:
        if p in body:
            g[p] = 'G' if side == 'sun' else 'O'
    if side == 'sun':
        stamp(g, 16, 14, [
            '...XX...',
            '..XZZX..',
            '.XZWWZX.',
            'XZWWWWZX',
            'XZWWWWZX',
            '.XZWWZX.',
            '..XZZX..',
            '...XX...',
        ])
    else:
        stamp(g, 16, 14, [
            '..YYYY..',
            '.YWWWWY.',
            'YWWGGWWY',
            'YWG..GWY',
            'YWG..GWY',
            'YWWGGWWY',
            '.YWWWWY.',
            '..YYYY..',
        ])

    for x in range(13, 27):
        if (x, 25) in body:
            g[(x, 25)] = 'H' if x < 20 else 'M'
        if (x, 26) in body:
            g[(x, 26)] = 'S' if x < 22 else 'G'
    g[(19, 25)] = 'Z'
    g[(20, 25)] = 'Y'

    turned_base(g, hw_foot=12.4, hw_neck=8.2, y_top=30, side=side)
    return g


# ==============================================================================
# 2. HẬU (wq / bq) — VƯƠNG MIỆN CÁNH SEN NẮNG XÒE MỀM / SỪNG TRĂNG ÔM SAO!
# ==============================================================================
def queen(side):
    g = {}
    # 1. Vương miện Nữ Thần xòe duyên dáng, có khe thoáng mềm mại (y=2..14)
    if side == 'sun':
        # 5 cánh hoa sen nắng xòe cong ra ngoài (có khe thoáng rõ giữa các cánh -> siêu thanh thoát!)
        crown = smooth_profile([(11, 8.8), (13, 7.6), (15, 5.4)])
        # 5 tia cánh cong xòe từ vòng mũ (11..12) hướng lên & tỏa ra
        spires = [
            # (x_tip, y_tip, x_base, y_base, r_tip)
            (19.5, 3.2, 19.5, 11.0, 1.5),
            (13.2, 4.8, 15.8, 11.2, 1.3),
            (25.8, 4.8, 23.2, 11.2, 1.3),
            (7.8,  7.6, 12.6, 12.0, 1.3),
            (31.2, 7.6, 26.4, 12.0, 1.3),
        ]
        for xt, yt, xb, yb, rt in spires:
            for s in range(18):
                t = s / 17.0
                px = xt + (xb - xt) * t
                py = yt + (yb - yt) * t
                rad = rt * (0.95 + 0.35 * t)
                crown |= ellipse(px, py, rad, rad * 0.9)
        shade_soft(g, crown)
        # Ngọc nắng lung linh trên 5 đỉnh cánh hoa & viền vàng ấm ở vành mũ
        for (x, y) in ((19, 2), (20, 2), (13, 4), (26, 4), (7, 7), (32, 7)):
            g[(x, y)] = 'W'
            g[(x, y + 1)] = 'Z'
        for x in range(14, 26):
            if (x, 11) in crown:
                g[(x, 11)] = 'Y' if x % 2 == 0 else 'Z'
    else:
        # Đôi sừng Trăng Khuyết cong tròn mềm ôm Ngôi Sao Bắc Đẩu lung linh!
        outer = ellipse(CX, 9.2, 11.8, 7.6)
        inner = ellipse(CX, 7.2, 7.8, 6.4)
        cres = {p for p in (outer - inner) if 3 <= p[1] <= 15}
        cres |= smooth_profile([(12, 7.2), (15, 5.5)])
        shade_soft(g, cres)
        for (x, y) in cres:
            if y < 12 and ((x + 1, y) not in cres if x < CX else (x - 1, y) not in cres):
                g[(x, y)] = 'V' if x < CX else 'H'
        stamp(g, 16, 3, [
            '...WW...',
            '..ZWWZ..',
            '.ZWWWWZ.',
            'ZZWWWWZZ',
            '.ZWWWWZ.',
            '..ZWWZ..',
            '...ZZ...',
        ])

    # 2. Thân Hậu đồng hồ cát uốn lượn thanh thoát nhất bàn cờ! (y=14..30)
    body = smooth_profile([
        (14, 5.8),
        (16, 4.6),
        (19, 6.2),
        (22, 5.5),
        (26, 7.8),
        (30, 10.2),
    ])
    shade_soft(g, body, glow_center=(CX, 14.0), glow_r=6.0)

    # Ngọc Trái Tim Nữ Thần có viền khắc nổi mềm ở cổ/ngực
    if side == 'sun':
        stamp(g, 17, 12, [
            '..XX..',
            '.XZWWX',
            'XZWWZX',
            '.XZZX.',
            '..XX..',
        ])
    else:
        stamp(g, 17, 12, [
            '..YY..',
            '.YWWY.',
            'YWWWWY',
            '.YWWY.',
            '..YY..',
        ])

    for y in range(18, 30):
        g[(19, y)] = 'H' if side == 'sun' else 'L'
        g[(20, y)] = 'L' if side == 'sun' else 'M'
        if y >= 23:
            off = round((y - 21) * 0.45)
            if (19 - off, y) in body:
                g[(19 - off, y)] = 'S'
            if (20 + off, y) in body:
                g[(20 + off, y)] = 'S'

    turned_base(g, hw_foot=11.6, hw_neck=7.6, y_top=30, side=side)
    return g


# ==============================================================================
# 3. XE (wr / br) — THÁP THÁNH ĐIỆN EO CONG MỀM + CỔNG VÒM TRÒN (Không hộp 90 độ!)
# ==============================================================================
def rook(side):
    g = {}
    mer = set()
    for x0 in (8, 17, 26):
        w = 6 if x0 == 17 else 5
        for y in range(4, 9):
            for x in range(x0, x0 + w):
                if y == 4 and (x == x0 or x == x0 + w - 1):
                    continue
                mer.add((x, y))
    tower = smooth_profile([
        (8,  11.8),
        (10, 11.4),
        (12, 9.6),
        (19, 8.8),
        (26, 9.8),
        (30, 11.2),
    ])
    shade_soft(g, mer)
    shade_soft(g, tower, glow_center=(CX, 20.0), glow_r=7.0)

    for x in range(9, 31):
        if (x, 9) in tower:
            g[(x, 9)] = 'H' if x < 21 else 'L'
        if (x, 11) in tower:
            g[(x, 11)] = 'S' if x < 21 else 'G'

    arch = ellipse(CX, 18.0, 5.2, 5.2) | {(x, y) for y in range(18, 29) for x in range(15, 25)}
    for p in arch:
        if p in tower:
            g[p] = 'G' if side == 'sun' else 'O'
    for p in arch:
        if p in tower and ((p[0], p[1] - 1) not in arch or (p[0] - 1, p[1]) not in arch):
            if p[1] <= 20:
                g[p] = 'S'

    if side == 'sun':
        stamp(g, 16, 16, [
            '..YYYY..',
            '.YZWWZY.',
            'YZWWWWZY',
            'YWWWWWWY',
            'YWWWWWWY',
            'YZWWWWZY',
            '.YZWWZY.',
            '..YYYY..',
        ])
    else:
        # Trăng khuyết tách rõ với ngôi sao nhỏ (không dính mũi thành chữ G!)
        stamp(g, 16, 16, [
            '..ZZZZ..',
            '.ZWWY...',
            'ZWW.....',
            'ZWW...W.',
            'ZWW.....',
            'ZWWY....',
            '.ZWWZZ..',
            '..YYYY..',
        ])

    for cx0 in (10, 19, 28):
        g[(cx0, 5)] = 'Z' if cx0 != 19 else 'W'

    turned_base(g, hw_foot=12.4, hw_neck=8.8, y_top=30, side=side)
    return g


# ==============================================================================
# 4. TƯỢNG (wb / bb) — THIÊN CẦU MẶT TRỜI / ĐẠI TRĂNG KHUYẾT TRÊN TRỤ CỜ UỐN LƯỢN!
# ==============================================================================
def bishop(side):
    g = {}
    pillar = smooth_profile([
        (19, 6.2),
        (21, 3.6),
        (24, 4.4),
        (27, 5.8),
        (30, 8.8),
    ])
    shade_soft(g, pillar, glow_center=(CX, 13.0), glow_r=9.0)
    for x in range(15, 25):
        if (x, 19) in pillar:
            g[(x, 19)] = 'Z' if 18 <= x <= 21 else ('H' if x < 20 else 'L')
    g[(19, 24)] = 'Z'
    g[(20, 24)] = 'Y'

    if side == 'sun':
        orb = ellipse(CX, 11.5, 6.3, 6.3)
        for (x, y) in orb:
            d = math.hypot(x - (CX - 1.2), y - 10.2)
            if d < 3.0:
                g[(x, y)] = 'W'
            elif d < 4.8:
                g[(x, y)] = 'Z'
            elif d < 5.8:
                g[(x, y)] = 'Y'
            else:
                g[(x, y)] = 'X'
        for k in range(8):
            a = k * math.pi / 4.0
            for r in (6.5, 7.6, 8.5):
                rx, ry = round(CX + r * math.cos(a)), round(11.5 + r * math.sin(a))
                if 2 <= rx <= 37 and 2 <= ry <= 20:
                    g[(rx, ry)] = 'W' if r < 7.2 else ('Z' if r < 8.2 else 'Y')
    else:
        # Đại Trăng Khuyết tạc bằng đá hắc diệu-lam sâu + viền trong phát ánh trăng bạc -> nổi khối 3D & chênh >= 31 L*!
        outer = ellipse(CX - 0.5, 11.5, 8.4, 8.2)
        inner = ellipse(CX + 3.2, 10.4, 6.3, 6.2)
        cres = outer - inner
        for (x, y) in cres:
            if 2 <= x <= 37 and 2 <= y <= 21:
                d_in = math.hypot(x - (CX + 3.2), y - 10.4)
                if d_in < 7.1:
                    g[(x, y)] = 'W' if y < 14 else 'Z'
                elif d_in < 8.1:
                    g[(x, y)] = 'Y' if y < 15 else 'X'
                elif d_in < 9.3:
                    g[(x, y)] = 'M' if x < CX else 'S'
                else:
                    g[(x, y)] = 'L' if x < CX - 3 else 'S'
        stamp(g, 21, 8, [
            '..Y..',
            '..W..',
            'YZWWY',
            '..W..',
            '..Y..',
        ])

    turned_base(g, hw_foot=10.8, hw_neck=7.0, y_top=30, side=side)
    return g


# ==============================================================================
# 5. MÃ (wn / bn) — CHIẾN MÃ UỐN LƯỢN MỀM MẠI + BỜM SÓNG LỤA + CHÂN ĐẾ TIỆN TRÒN!
# ==============================================================================
def knight(side):
    g = v2.load(side, 'n')
    for p in list(g):
        if p[1] >= 30 or p[0] <= 1 or p[0] >= 38 or p[1] <= 1:
            del g[p]
    # Làm mềm sống mũi, bờm và thêm điểm nhấn vương giả nhẹ nhàng (không gai góc!)
    g[(16, 12)] = 'O'
    g[(17, 12)] = 'O'
    g[(16, 13)] = 'O'
    g[(17, 13)] = 'W'
    g[(18, 13)] = 'Z'
    g[(17, 14)] = 'O'
    if side == 'sun':
        # Chóp vàng cong mềm nhỏ trên trán chiến mã + ánh sáng bờm lửa mượt
        stamp(g, 13, 6, ['.W.', 'ZW.', '.ZY'])
        for p in ((28, 11), (29, 15), (30, 19)):
            if p in g:
                g[p] = 'W'
    else:
        # Sừng trăng bạc uốn cong thanh mảnh trên trán + 3 chấm sao dịu trong bờm
        stamp(g, 10, 5, ['W....', '.ZW..', '..ZZ.', '...HH'])
        for p in ((28, 10), (30, 15), (29, 20)):
            if p in g:
                g[p] = 'W'

    # Chân đế tiện tròn bo mềm đồng bộ 100% với cả bộ (thay cho bệ chữ nhật cứng!)
    turned_base(g, hw_foot=12.0, hw_neck=9.2, y_top=30, side=side)
    return g


# ==============================================================================
# 6. TỐT (wp / bp) — ĐÀI SEN LỬA MỀM MẠI / ĐÀI TRĂNG MINI TRÒN TRỊA (Nhỏ gọn, thanh thoát!)
# ==============================================================================
def pawn(side):
    g = {}
    # Thân đài sen nhỏ gọn, uốn cong mềm (y=21..30, nhỏ hơn hẳn tất cả quân lớn!)
    cup = smooth_profile([
        (20, 6.2),   # miệng đài sen bo cong mềm
        (22, 5.4),
        (24, 3.0),   # cổ chân thon
        (27, 3.8),
        (30, 6.4),
    ])
    shade_soft(g, cup, glow_center=(CX, 16.5), glow_r=6.5)
    for x in range(15, 25):
        if (x, 20) in cup:
            g[(x, 20)] = 'H' if x < 21 else 'L'
    g[(19, 21)] = 'Z'
    g[(20, 21)] = 'Y'

    if side == 'sun':
        # Ngọn lửa giọt nước tròn mềm ấm áp (không răng cưa sắc cạnh!)
        stamp(g, 15, 11, [
            '....Z.....',
            '...ZYZ....',
            '..YZWWY...',
            '..YWWWY...',
            '.XYWWWYX..',
            '.XYWWWYX..',
            '..YWWWY...',
            '..XZWWX...',
            '...XYYX...',
        ])
    else:
        # Vầng trăng khuyết nhỏ tròn mượt + 1 chấm sao tinh tế nằm gọn trong đài
        stamp(g, 14, 12, [
            '..ZZZ.......',
            '.ZWWWH......',
            'ZWW.....W...',
            'ZWW....ZWZ..',
            'ZWW.....W...',
            '.ZWWWH......',
            '..ZWWWHZZ...',
            '...ZZZZZZ...',
        ])

    turned_base(g, hw_foot=8.8, hw_neck=5.8, y_top=30, side=side)
    return g


BUILDERS = {'k': king, 'q': queen, 'r': rook, 'b': bishop, 'n': knight, 'p': pawn}


def build_all(out_dir=OUT):
    os.makedirs(out_dir, exist_ok=True)
    for side in ('sun', 'moon'):
        for piece, fn in BUILDERS.items():
            g = fn(side)
            soft_outline(g)
            if side == 'moon':
                rim_moon(g)
            save_png_raw(render(side, g), os.path.join(out_dir, f'{CODE[side]}{piece}.png'))
    print('ok ->', out_dir)


if __name__ == '__main__':
    build_all()
