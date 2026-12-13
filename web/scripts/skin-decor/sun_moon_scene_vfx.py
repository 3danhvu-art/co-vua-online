"""Sun / Moon Goddess (Epic) — VFX Khung bàn cờ (360x360) & Nền bàn cờ (320x320) chiếm màu thắng/thua.

Kiến trúc chuẩn Horrorfic (để Dev/Role 1 nối thẳng vào lớp ground-vfx & frame-vfx):
1. Khung bàn cờ (mỗi khung 360x360, lỗ giữa 20..339 trong suốt 100%, lưới 6x4 = 24 khung -> 2160x1440):
   - frame-vfx.png       : nhịp ánh sao nửa Moon (trên) & ánh nắng nửa Sun (dưới), loop 24 khung (130ms/khung).
   - frame-win-sun.png   : sóng Nhật Quang từ nửa dưới tràn lên CHIẾM MÀU toàn bộ nửa khung Moon (24 khung, 90ms, holdFinal).
   - frame-win-moon.png  : sóng Nguyệt Thực từ nửa trên tràn xuống CHIẾM MÀU toàn bộ nửa khung Sun (24 khung, 90ms, holdFinal).

2. Nền bàn cờ (mỗi khung 320x320, nằm giữa board.png và props-layer.png, alpha nhị phân 0/255):
   - idle-ground.png     : lưới 8x4 = 32 khung (2560x1280, 140ms/khung, loop) — vành Hoàng Đạo thở sáng, 12 cung & 12 neo prop lấp lánh.
   - win-white.png       : lưới 6x4 = 24 khung (1920x1280, 90ms/khung, holdFinal) — Sun thắng: sóng Nhật Quang vàng ròng tràn lên CHIẾM MÀU toàn bộ Nguyệt Giới!
   - win-black.png       : lưới 6x4 = 24 khung (1920x1280, 90ms/khung, holdFinal) — Moon thắng: sóng Nguyệt Thực bạc lam tràn xuống CHIẾM MÀU toàn bộ Nhật Giới!

3. Xuất ground-vfx.json (đúng schema Horrorfic + thêm mục frameVfx cho idle/white/black).

Chạy:
    cd web/scripts/skin-decor && python3 sun_moon_scene_vfx.py
"""
import json
import math
import os
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SKIN_DIR = os.path.join(ROOT, 'web', 'public', 'art', 'skins', 'sun-moon-goddess')
FX_DIR = os.path.join(SKIN_DIR, 'fx')
os.makedirs(FX_DIR, exist_ok=True)

TAU = math.pi * 2.0
BAYER4 = (
    (0, 8, 2, 10),
    (12, 4, 14, 6),
    (3, 11, 1, 9),
    (15, 7, 13, 5),
)

HEX = lambda h: tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# Bảng màu chiếm lĩnh Sun (vàng ròng/hổ phách ấm) & Moon (bạc lam/chàm tinh tú)
SUN_DARK   = HEX('6e3c16')
SUN_MID    = HEX('c98324')
SUN_BRIGHT = HEX('f7c852')
SUN_HOT    = HEX('fff6c2')
SUN_TILE_L = HEX('8a735c')  # ô sáng bị chiếm sắc Nhật Giới ấm
SUN_TILE_D = HEX('362319')  # ô tối bị chiếm sắc Nhật Giới ấm

MOON_DARK   = HEX('0f2247')
MOON_MID    = HEX('2b69bd')
MOON_BRIGHT = HEX('7cc2fa')
MOON_HOT    = HEX('eaf9ff')
MOON_TILE_L = HEX('55658a')  # ô sáng bị chiếm sắc Nguyệt Giới lạnh
MOON_TILE_D = HEX('0e1630')  # ô tối bị chiếm sắc Nguyệt Giới lạnh


def dither(x, y, prob):
    if prob <= 0.0:
        return False
    if prob >= 1.0:
        return True
    return prob > (BAYER4[y & 3][x & 3] + 0.5) / 16.0


def hsh(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 0xffff


def put_star(px, w, h, cx, cy, r, col_hot, col_mid, clip_hole=False):
    ix, iy = int(round(cx)), int(round(cy))
    pts = [(ix, iy, col_hot)]
    for d in range(1, r + 1):
        c = col_hot if d == 1 else col_mid
        pts.extend([(ix - d, iy, c), (ix + d, iy, c), (ix, iy - d, c), (ix, iy + d, c)])
    for x, y, c in pts:
        if 0 <= x < w and 0 <= y < h:
            if clip_hole and (20 <= x < 340 and 20 <= y < 340):
                continue
            px[x, y] = c + (255,)


# ==============================================================================
# 1. KHUNG BÀN CỜ 360x360 (6x4 = 24 khung -> 2160x1440)
#    Phân tích frame.png để tô sáng / chiếm màu chính xác trên từng thanh viền, góc & vương miện!
# ==============================================================================
def precompute_frame_data():
    fr = Image.open(os.path.join(SKIN_DIR, 'frame.png')).convert('RGBA')
    fpx = fr.load()
    # Lưu sẵn bản đồ pixel của khung: phân loại pixel viền (border), kim loại (metal), lõi đá (stone)
    border_pts = []  # (x, y, is_metal, is_bright, is_ink, k_depth)
    for y in range(360):
        for x in range(360):
            if 20 <= x < 340 and 20 <= y < 340:
                continue
            r, g, b, a = fpx[x, y]
            if a == 0:
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            is_ink = lum < 24
            is_bright = lum > 165
            is_metal = lum > 78
            k = min(x, 359 - x, y, 359 - y)
            border_pts.append((x, y, is_metal, is_bright, is_ink, k))
    return border_pts


def build_frame_idle(border_pts):
    """frame-vfx.png (2160x1440, 24 khung loop): đốm sáng tuần hoàn quanh viền khung, 4 góc & 4 vương miện."""
    cols, rows = 6, 4
    sheet = Image.new('RGBA', (360 * cols, 360 * rows), (0, 0, 0, 0))

    # Đường chạy chu vi khung (k=9.5, từ góc trên-trái đi theo chiều kim đồng hồ: 4 cạnh * 340 = 1360px)
    def perim_xy(u):
        p = (u % 1.0) * 1360.0
        if p < 340:
            return (10 + p, 10)
        if p < 680:
            return (350, 10 + (p - 340))
        if p < 1020:
            return (350 - (p - 680), 350)
        return (10, 350 - (p - 1020))

    for fi in range(24):
        frame = Image.new('RGBA', (360, 360), (0, 0, 0, 0))
        px = frame.load()
        phase = fi / 24.0
        pulse_moon = 0.5 + 0.5 * math.sin(phase * TAU)
        pulse_sun = 0.5 + 0.5 * math.sin(phase * TAU + math.pi)

        # A. Thở sáng dịu trên 4 phù điêu góc & 4 huy hiệu Vương Miện
        for (x, y, is_metal, is_bright, is_ink, k) in border_pts:
            if not is_bright:
                continue
            in_corner = (x < 20 or x >= 340) and (y < 20 or y >= 340)
            in_crown = (153 <= x <= 207 and (y < 20 or y >= 340)) or (153 <= y <= 207 and (x < 20 or x >= 340))
            if not (in_corner or in_crown):
                continue
            is_sun = y >= 180
            p_val = pulse_sun if is_sun else pulse_moon
            if dither(x, y, p_val * 0.65):
                px[x, y] = (SUN_HOT if is_sun else MOON_HOT) + (255,)

        # B. 4 luồng ánh sáng (2 sao bạc ở nửa Moon, 2 tia nắng vàng ở nửa Sun) trượt dọc viền khung
        for k_idx in range(4):
            u = (phase + k_idx * 0.25) % 1.0
            for trail in range(6):
                tu = (u - trail * 0.0055) % 1.0
                sx, sy = perim_xy(tu)
                is_sun = sy >= 180
                hot = SUN_HOT if is_sun else MOON_HOT
                mid = SUN_BRIGHT if is_sun else MOON_BRIGHT
                if trail == 0:
                    put_star(px, 360, 360, sx, sy, 2, hot, mid, clip_hole=True)
                elif trail <= 2:
                    put_star(px, 360, 360, sx, sy, 1, hot, mid, clip_hole=True)
                else:
                    ix, iy = int(round(sx)), int(round(sy))
                    if not (20 <= ix < 340 and 20 <= iy < 340):
                        px[ix, iy] = mid + (255,)

        # C. Tia sáng nháy nhẹ ở 2 giao điểm Nhật Thực cạnh trái & phải (y=180)
        if fi % 6 in (0, 1):
            r = 2 if fi % 6 == 0 else 1
            put_star(px, 360, 360, 10, 180, r, SUN_HOT, MOON_BRIGHT, clip_hole=True)
            put_star(px, 360, 360, 350, 180, r, SUN_HOT, MOON_BRIGHT, clip_hole=True)

        sheet.paste(frame, ((fi % cols) * 360, (fi // cols) * 360))

    out = os.path.join(FX_DIR, 'frame-vfx.png')
    sheet.save(out, optimize=True)
    return out


def build_monochrome_frame(winner):
    """Dựng 1 bản khung 360x360 hoàn chỉnh ĐỒNG MÀU 100% của bên thắng (không còn pixel nào của bên thua)."""
    is_sun = (winner == 'sun')
    fr = Image.open(os.path.join(SKIN_DIR, 'frame.png')).convert('RGBA')
    fpx = fr.load()
    out = Image.new('RGBA', (360, 360), (0, 0, 0, 0))
    opx = out.load()

    INK = HEX('060811')
    # Thang độ sáng 7 nấc đồng nhất cho toàn khung bên thắng (từ đá tối -> đá sáng -> kim loại đậm -> trắng sáng)
    if is_sun:
        RAMP = [INK, HEX('201518'), HEX('342326'), HEX('543a38'), HEX('8a571c'), HEX('cf9238'), HEX('f5d682'), HEX('fff8cc')]
    else:
        RAMP = [INK, HEX('101629'), HEX('1d2845'), HEX('334570'), HEX('385d91'), HEX('6d9bd1'), HEX('b8d9f8'), HEX('eaf8ff')]

    for y in range(360):
        for x in range(360):
            if 20 <= x < 340 and 20 <= y < 340:
                continue
            r, g, b, a = fpx[x, y]
            if a == 0:
                continue
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            if lum < 18:
                col = RAMP[0]
            elif lum < 34:
                col = RAMP[1]
            elif lum < 54:
                col = RAMP[2]
            elif lum < 80:
                col = RAMP[3]
            elif lum < 115:
                col = RAMP[4]
            elif lum < 162:
                col = RAMP[5]
            elif lum < 215:
                col = RAMP[6]
            else:
                col = RAMP[7]
            opx[x, y] = col + (255,)
    return out


def build_frame_win(border_pts, winner):
    """frame-win-sun.png / frame-win-moon.png (2160x1440, 24 khung, holdFinal):
    Sóng màu từ sân bên thắng quét qua toàn bộ khung và PHỦ KÍN 100% bằng khung đồng màu bên thắng.
    """
    cols, rows = 6, 4
    sheet = Image.new('RGBA', (360 * cols, 360 * rows), (0, 0, 0, 0))
    is_sun_win = (winner == 'sun')

    c_hi = SUN_BRIGHT if is_sun_win else MOON_BRIGHT
    c_hot = SUN_HOT if is_sun_win else MOON_HOT
    mono_frame = build_monochrome_frame(winner)
    mpx = mono_frame.load()

    for fi in range(24):
        frame = Image.new('RGBA', (360, 360), (0, 0, 0, 0))
        px = frame.load()
        t = max(0.0, min(1.0, (fi - 1) / 16.0))
        et = 1.0 - (1.0 - t) ** 2.4
        front_y = (225.0 - et * 255.0) if is_sun_win else (135.0 + et * 255.0)
        flash = 1.0 if fi in (17, 18) else (0.5 if fi == 19 else 0.0)

        for (x, y, is_metal, is_bright, is_ink, k) in border_pts:
            signed_d = (y - front_y) if is_sun_win else (front_y - y)
            if signed_d < -6.0:
                continue
            if signed_d <= 10.0 and fi <= 18:
                if not is_ink:
                    band = 1.0 - abs(signed_d - 2.0) / 8.0
                    if dither(x, y, band * 1.15):
                        px[x, y] = (c_hot if abs(signed_d - 2.0) < 3.5 else c_hi) + (255,)
                    else:
                        px[x, y] = mpx[x, y]
                else:
                    px[x, y] = mpx[x, y]
            else:
                # ĐÃ BỊ CHIẾM: phủ kín 100% bằng khung đồng màu bên thắng (KHÔNG lọt 1 pixel màu bên thua!)
                if flash > 0.3 and is_bright:
                    px[x, y] = c_hot + (255,)
                else:
                    px[x, y] = mpx[x, y]

        if 1 <= fi <= 17 and 4 <= front_y <= 355:
            put_star(px, 360, 360, 10, front_y, 3, c_hot, c_hi, clip_hole=True)
            put_star(px, 360, 360, 350, front_y, 3, c_hot, c_hi, clip_hole=True)
        if fi >= 16:
            gy = 10 if is_sun_win else 350
            r_star = 3 if fi in (17, 18) else 2
            put_star(px, 360, 360, 10, gy, r_star, c_hot, c_hi, clip_hole=True)
            put_star(px, 360, 360, 350, gy, r_star, c_hot, c_hi, clip_hole=True)
            put_star(px, 360, 360, 180, gy, r_star, c_hot, c_hi, clip_hole=True)

        sheet.paste(frame, ((fi % cols) * 360, (fi // cols) * 360))

    fname = 'frame-win-sun.png' if is_sun_win else 'frame-win-moon.png'
    out = os.path.join(FX_DIR, fname)
    sheet.save(out, optimize=True)
    return out


# ==============================================================================
# 2. NỀN BÀN CỜ 320x320 (idle-ground.png 32 khung & win-white / win-black 24 khung)
# ==============================================================================
def load_prop_anchors():
    with open(os.path.join(SKIN_DIR, 'placements.json'), 'r', encoding='utf-8') as f:
        data = json.load(f)
    return [(p['vfxAnchorOnBoardPx']['x'], p['vfxAnchorOnBoardPx']['y']) for p in data['placements']]


def build_ground_idle(anchors):
    """idle-ground.png (2560x1280, 8x4 = 32 khung loop, 140ms/khung):
    Hiệu ứng nền cực dịu trên Thánh Điện Song Giới:
    - Vòng Hoàng Đạo nạm vàng (dưới) / bạc (trên) có 2 điểm sáng chạy chậm đối xứng nhau.
    - Tâm Nhật Thực thở ánh sáng nhẹ.
    - 12 neo di tích lấp lánh đốm nắng/sao theo pha lệch nhau.
    """
    cols, rows = 8, 4
    sheet = Image.new('RGBA', (320 * cols, 320 * rows), (0, 0, 0, 0))
    cx = cy = 159.5

    for fi in range(32):
        frame = Image.new('RGBA', (320, 320), (0, 0, 0, 0))
        px = frame.load()
        phase = fi / 32.0

        for offset in (0.0, 0.5):
            ang = (phase + offset) * TAU
            for tail in range(14):
                ta = ang - tail * 0.032
                tx = cx + 100.0 * math.cos(ta)
                ty = cy + 100.0 * math.sin(ta)
                is_sun = ty >= 160.0
                col = (SUN_HOT if tail < 3 else SUN_BRIGHT) if is_sun else (MOON_HOT if tail < 3 else MOON_BRIGHT)
                prob = max(0.0, 1.0 - tail / 14.0) * 0.72
                ix, iy = int(round(tx)), int(round(ty))
                if 0 <= ix < 320 and 0 <= iy < 320 and dither(ix, iy, prob):
                    px[ix, iy] = col + (255,)
            hx, hy = cx + 100.0 * math.cos(ang), cy + 100.0 * math.sin(ang)
            is_sun = hy >= 160.0
            put_star(px, 320, 320, hx, hy, 1, SUN_HOT if is_sun else MOON_HOT, SUN_BRIGHT if is_sun else MOON_BRIGHT)

        breath = 0.5 + 0.5 * math.sin(phase * TAU)
        if breath > 0.25:
            steps = 72
            for i in range(steps):
                a = (i / steps) * TAU
                rx = int(round(cx + 27.0 * math.cos(a)))
                ry = int(round(cy + 27.0 * math.sin(a)))
                is_sun = ry >= 160
                if dither(rx, ry, (breath - 0.25) * 0.65):
                    px[rx, ry] = (SUN_BRIGHT if is_sun else MOON_BRIGHT) + (255,)

        for idx, (ax, ay) in enumerate(anchors):
            local_p = (phase + idx * 0.13) % 1.0
            if local_p < 0.35:
                is_sun = ay >= 160
                hot = SUN_HOT if is_sun else MOON_HOT
                mid = SUN_BRIGHT if is_sun else MOON_BRIGHT
                u = local_p / 0.35
                sy = ay - round(u * 4)
                sx = ax + (1 if (idx % 2 == 0 and u > 0.5) else 0)
                if u < 0.4:
                    put_star(px, 320, 320, sx, sy, 1, hot, mid)
                elif 0 <= sx < 320 and 0 <= sy < 320:
                    px[sx, sy] = mid + (255,)

        sheet.paste(frame, ((fi % cols) * 320, (fi // cols) * 320))

    out = os.path.join(FX_DIR, 'idle-ground.png')
    sheet.save(out, optimize=True)
    return out


def build_monochrome_board(winner):
    """Dựng 1 tấm mặt bàn 320x320 hoàn chỉnh ĐỒNG NHẤT 100% MÀU BÊN THẮNG (cả 64 ô, vành Hoàng Đạo,
    4 cung góc và phù điêu tâm đĩa) để không bao giờ bị dính màu bên thua sau khi sóng chiếm qua!
    """
    import sun_moon_board as sb

    is_sun = (winner == 'sun')
    lt_col = sb.SUN_LIGHT if is_sun else sb.MOON_LIGHT
    dk_col = sb.SUN_DARK if is_sun else sb.MOON_DARK
    realm = 'sun' if is_sun else 'moon'
    metal = (242, 198, 96) if is_sun else (142, 200, 252)

    board = Image.new('RGBA', (320, 320))
    for by in range(8):
        for bx in range(8):
            even = (bx + by) % 2 == 0
            sb.paint_tile(board, bx * 40, by * 40, lt_col if even else dk_col, 300 + by * 17 + bx, realm)

    px = board.load()
    cx = cy = 159.5

    def engrave(x, y, mode='groove'):
        if not (0 <= x < 320 and 0 <= y < 320):
            return
        r, g, b, _ = px[x, y]
        is_light = ((x // 40) + (y // 40)) % 2 == 0
        if mode == 'groove':
            f = 0.72 if is_light else 0.52
            nr, ng, nb = sb.clamp(r * f), sb.clamp(g * f), sb.clamp(b * f)
        elif mode == 'inlay':
            amt = 0.44 if is_light else 0.38
            nr, ng, nb = sb.mix((r, g, b), metal, amt)
        elif mode == 'inlay_bright':
            amt = 0.62 if is_light else 0.55
            nr, ng, nb = sb.mix((r, g, b), metal, amt)
        elif mode == 'band':
            amt = 0.11 if is_light else 0.10
            nr, ng, nb = sb.mix((r, g, b), metal, amt)
        else:
            amt = 0.36 if is_light else 0.32
            nr, ng, nb = sb.mix((r, g, b), metal, amt)
        px[x, y] = (nr, ng, nb, 255)

    for y in range(320):
        for x in range(320):
            dist = math.hypot(x - cx, y - cy)
            if 87.0 <= dist <= 113.0 or dist <= 42.0:
                engrave(x, y, 'band')

    def draw_circle(rad, mode):
        seen = set()
        steps = int(rad * 14)
        for i in range(steps):
            a = (i / steps) * TAU
            x, y = round(cx + rad * math.cos(a)), round(cy + rad * math.sin(a))
            if (x, y) not in seen:
                seen.add((x, y))
                engrave(x, y, mode)

    for rad in (114, 86, 43):
        draw_circle(rad, 'groove')
        draw_circle(rad - 1, 'inlay')
    draw_circle(28, 'groove')
    draw_circle(27, 'inlay_bright')
    draw_circle(26, 'inlay')

    GLYPHS = [
        ['..#..', '.###.', '#####', '.###.', '..#..'],
        ['.###.', '##...', '##...', '##...', '.###.'],
        ['..#..', '..#..', '#####', '..#..', '..#..'],
        ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
        ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
        ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'],
    ]
    for i in range(12):
        ang = i * (TAU / 12.0)
        for s in range(87, 114):
            gx, gy = round(cx + s * math.cos(ang)), round(cy + s * math.sin(ang))
            engrave(gx, gy, 'groove')
            engrave(gx + 1, gy, 'inlay')
        mid_a = ang + math.pi / 12.0
        mx, my = round(cx + 100.0 * math.cos(mid_a)), round(cy + 100.0 * math.sin(mid_a))
        for j, row in enumerate(GLYPHS[i % len(GLYPHS)]):
            for k, ch in enumerate(row):
                if ch == '#':
                    engrave(mx + k - 2, my + j - 2, 'glyph')

    for idx in range(8):
        ang = idx * (math.pi / 4.0)
        r0 = 45 if idx % 2 == 0 else 56
        r1 = 84 if idx % 2 == 0 else 76
        for s in range(r0, r1):
            gx, gy = round(cx + s * math.cos(ang)), round(cy + s * math.sin(ang))
            engrave(gx, gy, 'groove')
            engrave(gx + (0 if abs(math.cos(ang)) > 0.5 else 1), gy + (1 if abs(math.cos(ang)) > 0.5 else 0), 'inlay')

    # Phù điêu tâm bàn: Mặt Trời 12 tia rực rỡ (Sun thắng) hoặc Đại Trăng Khuyết + Sao (Moon thắng)
    if is_sun:
        for k in range(12):
            a = k * (TAU / 12.0)
            for s in range(9, 25):
                rx, ry = round(cx + s * math.cos(a)), round(cy + s * math.sin(a))
                engrave(rx, ry, 'inlay_bright')
        for y in range(149, 171):
            for x in range(149, 171):
                if math.hypot(x - cx, y - cy) <= 8.5:
                    engrave(x, y, 'inlay_bright')
    else:
        for y in range(136, 184):
            for x in range(136, 184):
                d1 = math.hypot(x - (cx - 1.5), y - cy)
                d2 = math.hypot(x - (cx + 6.5), y - (cy - 3.0))
                if 10.0 <= d1 <= 19.0 and d2 > 13.0:
                    engrave(x, y, 'inlay_bright')
        for dx, dy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1), (-2, 0), (2, 0), (0, -2), (0, 2), (-3, 0), (3, 0), (0, -3), (0, 3)):
            engrave(round(cx + 8 + dx), round(cy - 3 + dy), 'inlay_bright')

    # Đường xích đạo & 4 góc bàn đồng nhất 1 màu bên thắng
    for x in range(6, 314):
        if abs(x - cx) > 116:
            engrave(x, 158, 'groove')
            engrave(x, 159, 'inlay')
            engrave(x, 160, 'inlay')
            engrave(x, 161, 'groove')
    for kx, ky in ((0, 0), (319, 0), (0, 319), (319, 319)):
        for y in range(max(0, ky - 36), min(320, ky + 37)):
            for x in range(max(0, kx - 36), min(320, kx + 37)):
                d = math.hypot(x - kx, y - ky)
                if 27.5 <= d <= 28.8 or 34.5 <= d <= 35.5:
                    engrave(x, y, 'inlay')
                elif 28.8 < d <= 29.8:
                    engrave(x, y, 'groove')
    return board


def build_ground_win(winner):
    """win-white.png (Sun thắng) & win-black.png (Moon thắng) — lưới 6x4 = 24 khung (1920x1280, 90ms, holdFinal):
    Sóng chiếm màu quét qua TOÀN BỘ 8 hàng và PHỦ KÍN 100% OPAQUE bằng mặt bàn đồng màu bên thắng,
    loại bỏ hoàn toàn hiện tượng lọt pixel màu đối phương ở các ô chuyển sắc hoặc sân địch!
    """
    cols, rows = 6, 4
    sheet = Image.new('RGBA', (320 * cols, 320 * rows), (0, 0, 0, 0))
    is_sun = (winner == 'sun')
    cx = cy = 159.5

    c_mid = SUN_MID if is_sun else MOON_MID
    c_hi = SUN_BRIGHT if is_sun else MOON_BRIGHT
    c_hot = SUN_HOT if is_sun else MOON_HOT

    mono_board = build_monochrome_board(winner)
    mpx = mono_board.load()

    for fi in range(24):
        frame = Image.new('RGBA', (320, 320), (0, 0, 0, 0))
        px = frame.load()

        # Quét rộng từ vùng chuyển sắc sân nhà (y=240 cho Sun / y=80 cho Moon) tràn hết tới biên đối diện (-30 / 350)
        t_wave = max(0.0, min(1.0, (fi - 1.0) / 16.0))
        ew = 1.0 - (1.0 - t_wave) ** 2.2
        base_front = (240.0 - ew * 275.0) if is_sun else (80.0 + ew * 275.0)

        for y in range(320):
            for x in range(320):
                arch_bonus = (1.0 - ((x - cx) / 160.0) ** 2) * 20.0
                ripple = math.sin(x * 0.11 + fi * 0.6) * 3.0
                front_y = (base_front - arch_bonus + ripple) if is_sun else (base_front + arch_bonus + ripple)
                signed_d = (y - front_y) if is_sun else (front_y - y)

                if signed_d < -4.0:
                    continue

                if signed_d <= 12.0 and fi <= 19:
                    # Dải mặt sóng năng lượng rực sáng đang đẩy lùi màu đối phương!
                    if -2.0 <= signed_d <= 3.0:
                        px[x, y] = c_hot + (255,)
                    elif signed_d <= 7.5:
                        px[x, y] = (c_hi if dither(x, y, 0.82) else mpx[x, y][:3]) + (255,)
                    else:
                        prob = 0.55 * (1.0 - (signed_d - 7.5) / 5.0)
                        px[x, y] = (c_mid if dither(x, y, prob) else mpx[x, y][:3]) + (255,)
                else:
                    # VÙNG ĐÃ BỊ CHIẾM: PHỦ KÍN 100% OPAQUE bằng đúng mặt bàn đồng màu bên thắng!
                    px[x, y] = mpx[x, y]

        # Đốm sao / tia nắng rải dọc mặt sóng đang tràn
        if 1 <= fi <= 18:
            for k in range(7):
                sx = 24 + k * 45 + ((fi * 7 + k * 13) % 19) - 9
                arch_bonus = (1.0 - ((sx - cx) / 160.0) ** 2) * 20.0
                sy = (base_front - arch_bonus) if is_sun else (base_front + arch_bonus)
                if 6 <= sy <= 314:
                    put_star(px, 320, 320, sx, sy, 2 if k % 2 == 0 else 1, c_hot, c_hi)

        sheet.paste(frame, ((fi % cols) * 320, (fi // cols) * 320))

    fname = 'win-white.png' if is_sun else 'win-black.png'
    out = os.path.join(FX_DIR, fname)
    sheet.save(out, optimize=True)
    return out


def write_ground_vfx_json():
    meta = {
        'nativeFramePx': [320, 320],
        'originPx': [20, 20],
        'layers': ['board.png', 'ground-vfx', 'props-layer.png', 'pieces', 'frame.png', 'frame-vfx'],
        'effects': {
            'idle': {
                'file': 'idle-ground.png',
                'columns': 8,
                'frames': 32,
                'frameMs': 140,
                'loop': True,
                'still': 8,
            },
            'white': {
                'file': 'win-white.png',
                'columns': 6,
                'frames': 24,
                'frameMs': 90,
                'loop': False,
                'still': 23,
                'holdFinal': True,
                'description': 'Sun thắng: sóng Nhật Quang vàng ròng tràn lên chiếm màu toàn bộ Nguyệt Giới.',
            },
            'black': {
                'file': 'win-black.png',
                'columns': 6,
                'frames': 24,
                'frameMs': 90,
                'loop': False,
                'still': 23,
                'holdFinal': True,
                'description': 'Moon thắng: sóng Nguyệt Thực bạc lam tràn xuống chiếm màu toàn bộ Nhật Giới.',
            },
        },
        'frameVfx': {
            'nativeFramePx': [360, 360],
            'holePx': [20, 20, 320, 320],
            'effects': {
                'idle': {
                    'file': 'frame-vfx.png',
                    'columns': 6,
                    'frames': 24,
                    'frameMs': 130,
                    'loop': True,
                    'still': 0,
                },
                'white': {
                    'file': 'frame-win-sun.png',
                    'columns': 6,
                    'frames': 24,
                    'frameMs': 90,
                    'loop': False,
                    'still': 23,
                    'holdFinal': True,
                    'description': 'Sun thắng: sóng vàng tràn dọc 2 cạnh chiếm trọn nửa khung Moon.',
                },
                'black': {
                    'file': 'frame-win-moon.png',
                    'columns': 6,
                    'frames': 24,
                    'frameMs': 90,
                    'loop': False,
                    'still': 23,
                    'holdFinal': True,
                    'description': 'Moon thắng: sóng bạc lam tràn dọc 2 cạnh chiếm trọn nửa khung Sun.',
                },
            },
        },
    }
    out = os.path.join(FX_DIR, 'ground-vfx.json')
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
        f.write('\n')
    return out


def main():
    border_pts = precompute_frame_data()
    anchors = load_prop_anchors()
    print('frame idle ->', build_frame_idle(border_pts))
    print('frame sun  ->', build_frame_win(border_pts, 'sun'))
    print('frame moon ->', build_frame_win(border_pts, 'moon'))
    print('ground idle->', build_ground_idle(anchors))
    print('ground sun ->', build_ground_win('sun'))
    print('ground moon->', build_ground_win('moon'))
    print('manifest   ->', write_ground_vfx_json())


if __name__ == '__main__':
    main()
