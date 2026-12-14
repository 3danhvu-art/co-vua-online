"""
Generate 4 authentic full-bleed pixel-art lobby banners (640x120 native pixel grid)
strictly composed from WeirdChess's real skin, piece, board, card, and icon assets.
Zero AI slop, zero anti-aliased blur, pure nearest-neighbor pixel craft.

Run from repo root:
    python web/scripts/skin-decor/lobby_banners.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
ART = ROOT / "web" / "public" / "art"
OUT = ART / "banners"

W, H = 640, 120


def load(rel: str) -> Image.Image:
    return Image.open(ART / rel).convert("RGBA")


def scale(im: Image.Image, factor: int) -> Image.Image:
    if factor == 1:
        return im.copy()
    return im.resize((im.width * factor, im.height * factor), Image.Resampling.NEAREST)


def paste_sprite(canvas: Image.Image, im: Image.Image, x: int, y: int, factor: int = 1, shadow: bool = False):
    sp = scale(im, factor)
    if shadow:
        # Crisp 2px pixel drop shadow
        alpha = sp.getchannel("A")
        sh = Image.new("RGBA", sp.size, (8, 5, 10, 150))
        sh.putalpha(alpha.point(lambda a: 150 if a > 20 else 0))
        canvas.alpha_composite(sh, (x + 2, y + 3))
    canvas.alpha_composite(sp, (x, y))


def tile_strip(canvas: Image.Image, light: Image.Image, dark: Image.Image, y0: int, rows: int, sq: int, x_offset: int = 0):
    lt = light.resize((sq, sq), Image.Resampling.NEAREST)
    dk = dark.resize((sq, sq), Image.Resampling.NEAREST)
    cols = W // sq + 2
    for r in range(rows):
        for c in range(cols):
            tile = lt if (r + c) % 2 == 0 else dk
            px = c * sq - x_offset
            py = y0 + r * sq
            if py < H and px < W:
                canvas.alpha_composite(tile, (px, py))


def draw_pixel_border(canvas: Image.Image, outer: tuple[int, int, int, int], inner: tuple[int, int, int, int]):
    d = ImageDraw.Draw(canvas)
    d.rectangle([0, 0, W - 1, H - 1], outline=outer)
    d.rectangle([1, 1, W - 2, H - 2], outline=outer)
    d.rectangle([3, 3, W - 4, H - 4], outline=inner)
    # 4 corner studs
    for cx, cy in [(4, 4), (W - 7, 4), (4, H - 7), (W - 7, H - 7)]:
        d.rectangle([cx, cy, cx + 2, cy + 2], fill=inner)


def draw_sparkle(d: ImageDraw.ImageDraw, x: int, y: int, col: tuple[int, int, int, int], size: int = 2):
    d.line([(x - size, y), (x + size, y)], fill=col)
    d.line([(x, y - size), (x, y + size)], fill=col)
    d.point((x, y), fill=(255, 255, 240, 255))


def draw_checker_dither_band(canvas: Image.Image, x_center: int, half_w: int, left_im: Image.Image, right_im: Image.Image):
    """Crisp jagged pixel rift blending left_im into right_im with zero soft blur."""
    px_l = left_im.load()
    px_r = right_im.load()
    out = canvas.load()
    for y in range(H):
        # Stepped lightning jaggedness
        jag = ((y // 6) * 7) % 15 - 7
        split = x_center + jag
        for x in range(W):
            if x < split - half_w:
                out[x, y] = px_l[x, y]
            elif x > split + half_w:
                out[x, y] = px_r[x, y]
            else:
                # 2px Bayer-like checkerboard transition
                if ((x // 2) + (y // 2)) % 2 == 0 and x < split:
                    out[x, y] = px_l[x, y]
                elif x >= split and ((x // 2) + (y // 2)) % 2 == 1:
                    out[x, y] = px_r[x, y]
                else:
                    out[x, y] = px_l[x, y] if x < split else px_r[x, y]


# =====================================================================
# BANNER 1: HORRORFIC CHESS SKIN (Full-bleed real Day/Night scenes + pieces)
# =====================================================================
def make_horrorfic_banner():
    day_bg = load("skins/horrorfic-chess/bg-scene-day.png").crop((0, 170, 640, 290))
    night_bg = load("skins/horrorfic-chess/bg-scene-night.png").crop((0, 165, 640, 285))

    canvas = Image.new("RGBA", (W, H), (16, 12, 20, 255))
    draw_checker_dither_band(canvas, x_center=318, half_w=10, left_im=day_bg, right_im=night_bg)

    # Real Horrorfic board ground strip at bottom (34px tall)
    board = load("skins/horrorfic-chess/board.png")
    floor = Image.new("RGBA", (W, 36), (0, 0, 0, 0))
    floor_band = board.crop((0, 0, 320, 36))
    floor.alpha_composite(floor_band, (0, 0))
    floor.alpha_composite(floor_band, (320, 0))
    # Dim floor slightly for contrast with pieces
    tint = Image.new("RGBA", (W, 36), (12, 8, 16, 75))
    floor.alpha_composite(tint)
    canvas.alpha_composite(floor, (0, H - 36))
    d = ImageDraw.Draw(canvas)
    d.line([(0, H - 36), (W, H - 36)], fill=(207, 156, 105, 190))

    # Diagonal rift energy line (subtle 1px ember left, ghost blue right)
    for y in range(4, H - 4, 2):
        jag = ((y // 6) * 7) % 15 - 7
        sx = 318 + jag
        d.point((sx - 1, y), fill=(243, 139, 97, 230))
        d.point((sx, y), fill=(120, 208, 255, 230))

    # Real Horrorfic props along the ground
    for prop, px, py in [
        ("skins/horrorfic-chess/props/planted-sword.png", 18, 70),
        ("skins/horrorfic-chess/props/bones-folded.png", 268, 86),
        ("skins/horrorfic-chess/props/planted-axe.png", 580, 68),
        ("skins/horrorfic-chess/props/planted-spear.png", 342, 66),
    ]:
        paste_sprite(canvas, load(prop), px, py, factor=1, shadow=False)

    # Real Horrorfic White (Day/Bone) pieces on left-center
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wr.png"), 64, 26, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wn.png"), 136, 20, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wk.png"), 212, 14, factor=2, shadow=True)

    # Real Horrorfic Black (Night/Undead) pieces on right-center
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bk.png"), 354, 14, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bq.png"), 432, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bn.png"), 506, 22, factor=2, shadow=True)

    # Real atmospheric Horrorfic FX sprites (ghost, wisps, crow)
    wisp = load("skins/horrorfic-chess/fx-wisp.png")
    ghost = load("skins/horrorfic-chess/fx-ghost.png")
    crow_strip = load("skins/horrorfic-chess/fx-crow.png")
    crow = crow_strip.crop((0, 0, 16, 12))
    paste_sprite(canvas, ghost, 594, 16, factor=2)
    paste_sprite(canvas, wisp, 344, 14, factor=2)
    paste_sprite(canvas, wisp, 496, 10, factor=2)
    paste_sprite(canvas, crow, 412, 10, factor=2)
    paste_sprite(canvas, crow, 558, 8, factor=1)

    # Crisp ember pixels on left side
    for ex, ey in [(48, 22), (118, 16), (200, 18), (288, 30), (296, 62), (96, 78)]:
        draw_sparkle(d, ex, ey, (243, 139, 97, 255), size=2)
    for bx, by in [(364, 12), (468, 22), (576, 34), (608, 56)]:
        draw_sparkle(d, bx, by, (120, 208, 255, 255), size=2)

    draw_pixel_border(canvas, (30, 20, 26, 255), (207, 156, 105, 255))
    canvas.save(OUT / "horrorfic-skin.png")


# =====================================================================
# BANNER 2: WEIRDCHESS NEW MODE (Board + 11 Abilities + Weather + Cards)
# =====================================================================
def make_weird_mode_banner():
    canvas = Image.new("RGBA", (W, H), (23, 18, 15, 255))
    # Full-bleed dark stone pixel board across the whole banner
    sq_l = load("board/light.png")
    sq_d = load("board/dark.png")
    tile_strip(canvas, sq_l, sq_d, y0=0, rows=4, sq=32)

    # Subtle rich dark wash so sprites & weather zones pop cleanly
    wash = Image.new("RGBA", (W, H), (18, 13, 22, 110))
    canvas.alpha_composite(wash)

    d = ImageDraw.Draw(canvas)

    # Left weather zone: Ice Age tiles (crisp blue frost squares)
    for rx, ry in [(0, 0), (32, 32), (0, 64), (64, 64), (32, 96), (96, 32)]:
        frost = Image.new("RGBA", (32, 32), (80, 175, 240, 95))
        fd = ImageDraw.Draw(frost)
        fd.rectangle([0, 0, 31, 31], outline=(180, 232, 255, 190))
        fd.line([(4, 6), (14, 6)], fill=(235, 250, 255, 210))
        fd.line([(18, 22), (26, 22)], fill=(235, 250, 255, 190))
        canvas.alpha_composite(frost, (rx, ry))

    # Right weather zone: Lava & Disaster cracks (crisp orange-red squares)
    for rx, ry in [(512, 32), (544, 64), (576, 32), (608, 64), (544, 0), (576, 96)]:
        lava = Image.new("RGBA", (32, 32), (220, 78, 28, 105))
        ld = ImageDraw.Draw(lava)
        ld.rectangle([0, 0, 31, 31], outline=(255, 176, 70, 195))
        ld.line([(4, 24), (14, 14), (26, 18)], fill=(255, 224, 110, 230))
        ld.line([(10, 6), (22, 12)], fill=(255, 120, 42, 220))
        canvas.alpha_composite(lava, (rx, ry))

    # Center spotlight warm gold halo squares
    for rx, ry in [(256, 32), (288, 32), (320, 32), (352, 32)]:
        hi = Image.new("RGBA", (32, 32), (242, 193, 78, 55))
        canvas.alpha_composite(hi, (rx, ry))

    # Real Magic Cards fanned on left-mid & right-mid
    paste_sprite(canvas, load("cards/back.png"), 138, 18, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/freeze.png"), 166, 26, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/shield.png"), 428, 26, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/teleport.png"), 462, 18, factor=1, shadow=True)

    # Real Weather icons on left & right zones (2x = 48x48)
    paste_sprite(canvas, load("icons/weather/ice.png"), 18, 14, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/wall.png"), 72, 58, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/lava.png"), 572, 14, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/collapse.png"), 520, 58, factor=2, shadow=True)

    # Hero pieces battling in the center (2x = 80x80)
    paste_sprite(canvas, load("pieces/wk.png"), 222, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("pieces/bq.png"), 334, 16, factor=2, shadow=True)

    # Real Ability sticker icons orbiting the duel (24x24 crisp)
    ability_positions = [
        ("shield", 214, 68),
        ("jump", 296, 12),
        ("break", 316, 44),
        ("boom", 332, 74),
        ("bash", 290, 74),
        ("zombie", 404, 68),
        ("quick", 268, 14),
        ("confident", 392, 12),
    ]
    for code, ax, ay in ability_positions:
        paste_sprite(canvas, load(f"icons/{code}.png"), ax, ay, factor=1, shadow=True)

    # Pixel sparkles
    for sx, sy, col in [
        (124, 24, (140, 224, 255, 255)),
        (316, 28, (255, 224, 110, 255)),
        (506, 26, (255, 130, 66, 255)),
    ]:
        draw_sparkle(d, sx, sy, col, size=3)

    draw_pixel_border(canvas, (35, 25, 18, 255), (242, 193, 78, 255))
    canvas.save(OUT / "weird-mode.png")


# =====================================================================
# BANNER 3: COURSES & PUZZLES (Real Day grass board + Tactical Fork + Icons)
# =====================================================================
def make_courses_puzzles_banner():
    canvas = Image.new("RGBA", (W, H), (58, 42, 28, 255))
    # Full-bleed Day grass board (real board/day/light.png & dark.png)
    sq_l = load("board/day/light.png")
    sq_d = load("board/day/dark.png")
    tile_strip(canvas, sq_l, sq_d, y0=0, rows=4, sq=40)

    # Slight warm vignette around edges only (full board clearly visible!)
    d = ImageDraw.Draw(canvas)
    top_bar = Image.new("RGBA", (W, 12), (58, 42, 28, 95))
    bot_bar = Image.new("RGBA", (W, 14), (58, 42, 28, 110))
    canvas.alpha_composite(top_bar, (0, 0))
    canvas.alpha_composite(bot_bar, (0, H - 14))

    # Highlight squares for a real Knight Fork puzzle!
    # Knight starts at (200, 80) -> leaps to (280, 40) forking Black King (360, 0) & Black Rook (400, 80)
    for hx, hy, col in [
        (200, 80, (255, 217, 112, 165)),  # origin
        (280, 40, (255, 217, 112, 210)),  # landing square (brilliant!)
        (360, 0, (226, 85, 58, 125)),     # forked king
        (400, 40, (226, 85, 58, 125)),    # forked rook
    ]:
        sq = Image.new("RGBA", (40, 40), col)
        sd = ImageDraw.Draw(sq)
        sd.rectangle([0, 0, 39, 39], outline=(58, 42, 28, 200))
        canvas.alpha_composite(sq, (hx, hy))

    # Crisp pixel green tactical L-arrow from (220, 100) -> (220, 60) -> (296, 60)
    arrow_edge = (24, 52, 24, 255)
    arrow_fill = (127, 211, 106, 255)
    d.rectangle([215, 55, 225, 102], fill=arrow_edge)
    d.rectangle([215, 55, 288, 65], fill=arrow_edge)
    d.rectangle([217, 57, 223, 100], fill=arrow_fill)
    d.rectangle([217, 57, 286, 63], fill=arrow_fill)
    # Arrowhead pointing right into (280, 40)
    d.polygon([(282, 48), (298, 60), (282, 72)], fill=arrow_fill, outline=arrow_edge)

    # Attack rays from landing knight square to King & Rook (dashed gold)
    for t in range(0, 8):
        d.rectangle([308 + t * 8, 52 - t * 4, 312 + t * 8, 55 - t * 4], fill=(255, 248, 220, 230))
        d.rectangle([314 + t * 11, 60, 318 + t * 11, 63], fill=(255, 248, 220, 230))

    # Real pieces across the board
    paste_sprite(canvas, load("pieces/wk.png"), 40, 40, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wp.png"), 80, 80, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wb.png"), 120, 40, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wn.png"), 272, 16, factor=2, shadow=True)   # Hero jumping Knight!
    paste_sprite(canvas, load("pieces/bk.png"), 360, 6, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/br.png"), 400, 40, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/bp.png"), 440, 6, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wq.png"), 500, 22, factor=2, shadow=True)   # Course Queen emblem

    # Real pixel Analysis & Puzzle badges (2x = 48x48 and 1x = 24x24)
    paste_sprite(canvas, load("analysis/brilliant.png"), 334, 8, factor=1, shadow=True)
    paste_sprite(canvas, load("analysis/book.png"), 468, 12, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/correct.png"), 576, 14, factor=2, shadow=True)
    paste_sprite(canvas, load("analysis/great.png"), 584, 72, factor=1, shadow=True)
    paste_sprite(canvas, load("icons/pixel/winner.png"), 154, 14, factor=1, shadow=True)

    for sx, sy in [(258, 16), (344, 22), (496, 18), (568, 66)]:
        draw_sparkle(d, sx, sy, (255, 245, 190, 255), size=2)

    draw_pixel_border(canvas, (58, 42, 28, 255), (242, 193, 78, 255))
    canvas.save(OUT / "courses-puzzles.png")


# =====================================================================
# BANNER 4: NEW UPDATE & EVENTS (Sun & Moon Goddess + Multi-Skin Showcase)
# =====================================================================
def make_update_news_banner():
    canvas = Image.new("RGBA", (W, H), (6, 9, 20, 255))

    # Full-bleed Dual-Realm Sun & Moon Observatory board across the center
    sm_board = load("skins/sun-moon-goddess/board.png")
    # Rich Royal Crimson velvet background on left wing (0..160) behind damask pattern
    d_bg = ImageDraw.Draw(canvas)
    d_bg.rectangle([0, 0, 159, H - 1], fill=(42, 17, 27, 255))
    crimson_tile = load("skins/royal-crimson/bg-damask.png")
    for y in range(0, H, 96):
        canvas.alpha_composite(crimson_tile, (0, y))
        canvas.alpha_composite(crimson_tile, (96, y))
    # Sun-Moon board strip in center-right (y=100..220 captures the exact Moon/Sun horizon border!)
    sm_slice = sm_board.crop((0, 100, 320, 220))
    canvas.alpha_composite(sm_slice, (160, 0))
    canvas.alpha_composite(sm_slice, (480, 0))

    # Soft dark astronomical starfield wash on far left & right edges
    d = ImageDraw.Draw(canvas)
    # Crisp vertical gold dividers separating Update Highlights
    for dx in (160, 480):
        d.line([(dx - 1, 0), (dx - 1, H)], fill=(6, 9, 20, 255))
        d.line([(dx, 0), (dx, H)], fill=(245, 174, 50, 255))
        d.line([(dx + 1, 0), (dx + 1, H)], fill=(255, 218, 100, 200))

    # Left wing (0..160): Royal Crimson rework + Sakura preview
    paste_sprite(canvas, load("skins/royal-crimson/pieces/wk.png"), 18, 22, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sakura-blossom/pieces/wq.png"), 84, 24, factor=2, shadow=True)

    # Center spotlight (160..480): BRAND NEW Legendary Sun & Moon Goddess!
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/sun-brazier.png"), 172, 74, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/moon-lantern.png"), 432, 74, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/star-crystal.png"), 302, 76, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/wk.png"), 198, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/wq.png"), 264, 14, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/bq.png"), 334, 14, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/bk.png"), 396, 16, factor=2, shadow=True)

    # Right wing (480..640): WeirdChess update badges + Trophy + Horrorfic
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bk.png"), 494, 20, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/winner.png"), 572, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/disaster.png"), 568, 74, factor=1, shadow=True)
    paste_sprite(canvas, load("icons/struggle.png"), 598, 74, factor=1, shadow=True)

    # Golden & moonlight pixel stars across the whole sky
    for sx, sy, col in [
        (76, 14, (255, 218, 100, 255)),
        (192, 16, (255, 218, 100, 255)),
        (318, 14, (255, 249, 204, 255)),
        (456, 18, (110, 185, 250, 255)),
        (556, 16, (232, 249, 255, 255)),
    ]:
        draw_sparkle(d, sx, sy, col, size=3)

    draw_pixel_border(canvas, (14, 22, 43, 255), (245, 174, 50, 255))
    canvas.save(OUT / "update-news.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    make_horrorfic_banner()
    make_weird_mode_banner()
    make_courses_puzzles_banner()
    make_update_news_banner()
    for name in ["horrorfic-skin.png", "weird-mode.png", "courses-puzzles.png", "update-news.png"]:
        p = OUT / name
        im = Image.open(p)
        print(f"Generated {name}: {im.size}, {p.stat().st_size:,} bytes")
