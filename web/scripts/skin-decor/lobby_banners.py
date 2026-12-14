"""
Generate 4 authentic full-bleed pixel-art lobby banners (800x120 native 20:3 grid)
strictly composed from WeirdChess's real skin, piece, board, card, and icon assets.
Zero AI slop, zero anti-aliased blur, pure nearest-neighbor pixel craft.
Wide 20:3 aspect keeps crowns, cards, and badges completely unclipped even on
compact laptop viewports (120-156px display height).

Run from repo root:
    python web/scripts/skin-decor/lobby_banners.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
ART = ROOT / "web" / "public" / "art"
OUT = ART / "banners"

W, H = 800, 120


def load(rel: str) -> Image.Image:
    return Image.open(ART / rel).convert("RGBA")


def scale(im: Image.Image, factor: int) -> Image.Image:
    if factor == 1:
        return im.copy()
    return im.resize((im.width * factor, im.height * factor), Image.Resampling.NEAREST)


def paste_sprite(canvas: Image.Image, im: Image.Image, x: int, y: int, factor: int = 1, shadow: bool = False):
    sp = scale(im, factor)
    if shadow:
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
    lw, rw = left_im.width, right_im.width
    for y in range(H):
        jag = ((y // 6) * 7) % 15 - 7
        split = x_center + jag
        for x in range(W):
            lx = min(x, lw - 1)
            rx = max(0, min(x - (W - rw), rw - 1))
            if x < split - half_w:
                out[x, y] = px_l[lx, y]
            elif x > split + half_w:
                out[x, y] = px_r[rx, y]
            else:
                if ((x // 2) + (y // 2)) % 2 == 0 and x < split:
                    out[x, y] = px_l[lx, y]
                elif x >= split and ((x // 2) + (y // 2)) % 2 == 1:
                    out[x, y] = px_r[rx, y]
                else:
                    out[x, y] = px_l[lx, y] if x < split else px_r[rx, y]


# =====================================================================
# BANNER 1: HORRORFIC CHESS SKIN (Full-bleed real Day/Night scenes + pieces)
# =====================================================================
def make_horrorfic_banner():
    # Each scene is 640px wide: left uses x=0..420 of Day, right uses x=220..640 of Night (zero stretch!)
    day_bg = load("skins/horrorfic-chess/bg-scene-day.png").crop((0, 170, 640, 290))
    night_bg = load("skins/horrorfic-chess/bg-scene-night.png").crop((0, 165, 640, 285))

    canvas = Image.new("RGBA", (W, H), (16, 12, 20, 255))
    draw_checker_dither_band(canvas, x_center=400, half_w=10, left_im=day_bg, right_im=night_bg)

    # Real Horrorfic board ground strip at bottom (34px tall)
    board = load("skins/horrorfic-chess/board.png")
    floor = Image.new("RGBA", (W, 34), (0, 0, 0, 0))
    floor_band = board.crop((0, 0, 320, 34))
    floor.alpha_composite(floor_band, (0, 0))
    floor.alpha_composite(floor_band, (320, 0))
    floor.alpha_composite(floor_band.crop((0, 0, 160, 34)), (640, 0))
    floor.alpha_composite(Image.new("RGBA", (W, 34), (12, 8, 16, 75)))
    canvas.alpha_composite(floor, (0, H - 34))
    d = ImageDraw.Draw(canvas)
    d.line([(0, H - 34), (W, H - 34)], fill=(207, 156, 105, 190))

    # Crisp 1px ember/ghost rift line
    for y in range(4, H - 4, 2):
        jag = ((y // 6) * 7) % 15 - 7
        sx = 400 + jag
        d.point((sx - 1, y), fill=(243, 139, 97, 230))
        d.point((sx, y), fill=(120, 208, 255, 230))

    # Real Horrorfic props along the ground
    for prop, px, py in [
        ("skins/horrorfic-chess/props/planted-sword.png", 34, 72),
        ("skins/horrorfic-chess/props/bones-folded.png", 352, 86),
        ("skins/horrorfic-chess/props/planted-spear.png", 422, 68),
        ("skins/horrorfic-chess/props/planted-axe.png", 734, 70),
    ]:
        paste_sprite(canvas, load(prop), px, py, factor=1, shadow=False)

    # Real Horrorfic White (Day/Bone) pieces on left-center (y >= 16 safe margin, evenly spaced)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wr.png"), 72, 26, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wn.png"), 150, 22, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wq.png"), 230, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wk.png"), 312, 16, factor=2, shadow=True)

    # Real Horrorfic Black (Night/Undead) pieces on right-center
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bk.png"), 424, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bq.png"), 506, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bn.png"), 588, 22, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/br.png"), 666, 26, factor=2, shadow=True)

    # Real atmospheric Horrorfic FX sprites (ghost, wisps, crow)
    wisp = load("skins/horrorfic-chess/fx-wisp.png")
    ghost = load("skins/horrorfic-chess/fx-ghost.png")
    crow = load("skins/horrorfic-chess/fx-crow.png").crop((0, 0, 16, 12))
    paste_sprite(canvas, ghost, 744, 18, factor=2)
    paste_sprite(canvas, wisp, 422, 16, factor=2)
    paste_sprite(canvas, wisp, 594, 14, factor=2)
    paste_sprite(canvas, crow, 498, 14, factor=2)
    paste_sprite(canvas, crow, 686, 14, factor=1)

    for ex, ey in [(64, 22), (156, 18), (242, 20), (376, 30), (382, 62), (118, 78)]:
        draw_sparkle(d, ex, ey, (243, 139, 97, 255), size=2)
    for bx, by in [(448, 16), (576, 22), (710, 32), (766, 58)]:
        draw_sparkle(d, bx, by, (120, 208, 255, 255), size=2)

    draw_pixel_border(canvas, (30, 20, 26, 255), (207, 156, 105, 255))
    canvas.save(OUT / "horrorfic-skin.png")


# =====================================================================
# BANNER 2: WEIRDCHESS NEW MODE (Board + 11 Abilities + Weather + Cards)
# =====================================================================
def make_weird_mode_banner():
    canvas = Image.new("RGBA", (W, H), (23, 18, 15, 255))
    sq_l = load("board/light.png")
    sq_d = load("board/dark.png")
    tile_strip(canvas, sq_l, sq_d, y0=0, rows=4, sq=32)

    canvas.alpha_composite(Image.new("RGBA", (W, H), (18, 13, 22, 110)))
    d = ImageDraw.Draw(canvas)

    # Left weather zone: Ice Age tiles
    for rx, ry in [(0, 0), (32, 32), (0, 64), (64, 64), (96, 32), (128, 64), (32, 96)]:
        frost = Image.new("RGBA", (32, 32), (80, 175, 240, 95))
        fd = ImageDraw.Draw(frost)
        fd.rectangle([0, 0, 31, 31], outline=(180, 232, 255, 190))
        fd.line([(4, 6), (14, 6)], fill=(235, 250, 255, 210))
        fd.line([(18, 22), (26, 22)], fill=(235, 250, 255, 190))
        canvas.alpha_composite(frost, (rx, ry))

    # Right weather zone: Lava & Disaster tiles
    for rx, ry in [(640, 32), (672, 64), (704, 32), (736, 64), (768, 32), (672, 0), (736, 96)]:
        lava = Image.new("RGBA", (32, 32), (220, 78, 28, 105))
        ld = ImageDraw.Draw(lava)
        ld.rectangle([0, 0, 31, 31], outline=(255, 176, 70, 195))
        ld.line([(4, 24), (14, 14), (26, 18)], fill=(255, 224, 110, 230))
        ld.line([(10, 6), (22, 12)], fill=(255, 120, 42, 220))
        canvas.alpha_composite(lava, (rx, ry))

    # Center spotlight gold halo
    for rx, ry in [(320, 32), (352, 32), (384, 32), (416, 32), (448, 32)]:
        canvas.alpha_composite(Image.new("RGBA", (32, 32), (242, 193, 78, 55)), (rx, ry))

    # Real Magic Cards fanned cleanly with safe vertical margins
    paste_sprite(canvas, load("cards/back.png"), 178, 20, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/freeze.png"), 214, 24, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/shield.png"), 520, 24, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/teleport.png"), 558, 20, factor=1, shadow=True)

    # Real Weather icons on wings
    paste_sprite(canvas, load("icons/weather/ice.png"), 26, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/wall.png"), 96, 56, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/lava.png"), 722, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/collapse.png"), 650, 56, factor=2, shadow=True)

    # Hero pieces battling in the center (2x = 80x80, centered y=18..98)
    paste_sprite(canvas, load("pieces/wk.png"), 292, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("pieces/bq.png"), 424, 18, factor=2, shadow=True)

    # Real Ability sticker icons orbiting the duel
    ability_positions = [
        ("shield", 276, 68),
        ("quick", 356, 16),
        ("jump", 386, 14),
        ("break", 402, 46),
        ("bash", 374, 76),
        ("boom", 418, 76),
        ("confident", 482, 16),
        ("zombie", 494, 68),
    ]
    for code, ax, ay in ability_positions:
        paste_sprite(canvas, load(f"icons/{code}.png"), ax, ay, factor=1, shadow=True)

    for sx, sy, col in [
        (158, 26, (140, 224, 255, 255)),
        (398, 30, (255, 224, 110, 255)),
        (634, 26, (255, 130, 66, 255)),
    ]:
        draw_sparkle(d, sx, sy, col, size=3)

    draw_pixel_border(canvas, (35, 25, 18, 255), (242, 193, 78, 255))
    canvas.save(OUT / "weird-mode.png")


# =====================================================================
# BANNER 3: COURSES & PUZZLES (Real Day grass board + Tactical Fork + Icons)
# =====================================================================
def make_courses_puzzles_banner():
    canvas = Image.new("RGBA", (W, H), (58, 42, 28, 255))
    sq_l = load("board/day/light.png")
    sq_d = load("board/day/dark.png")
    tile_strip(canvas, sq_l, sq_d, y0=0, rows=4, sq=40)

    d = ImageDraw.Draw(canvas)
    canvas.alpha_composite(Image.new("RGBA", (W, 10), (58, 42, 28, 85)), (0, 0))
    canvas.alpha_composite(Image.new("RGBA", (W, 12), (58, 42, 28, 95)), (0, H - 12))

    # Highlight squares for Knight Fork puzzle (centered nicely in 800px width)
    # Knight starts at (240, 80) -> leaps to (320, 40) forking Black King (440, 0) & Black Rook (480, 40)
    for hx, hy, col in [
        (240, 80, (255, 217, 112, 165)),
        (320, 40, (255, 217, 112, 210)),
        (440, 0, (226, 85, 58, 125)),
        (480, 40, (226, 85, 58, 125)),
    ]:
        sq = Image.new("RGBA", (40, 40), col)
        ImageDraw.Draw(sq).rectangle([0, 0, 39, 39], outline=(58, 42, 28, 200))
        canvas.alpha_composite(sq, (hx, hy))

    # Crisp pixel green tactical L-arrow from (260, 100) -> (260, 60) -> (336, 60)
    arrow_edge = (24, 52, 24, 255)
    arrow_fill = (127, 211, 106, 255)
    d.rectangle([255, 55, 265, 102], fill=arrow_edge)
    d.rectangle([255, 55, 328, 65], fill=arrow_edge)
    d.rectangle([257, 57, 263, 100], fill=arrow_fill)
    d.rectangle([257, 57, 326, 63], fill=arrow_fill)
    d.polygon([(322, 48), (338, 60), (322, 72)], fill=arrow_fill, outline=arrow_edge)

    # Dashed attack rays from landing knight to King & Rook
    for t in range(0, 9):
        d.rectangle([368 + t * 8, 52 - t * 3, 372 + t * 8, 55 - t * 3], fill=(255, 248, 220, 230))
        d.rectangle([376 + t * 11, 60, 380 + t * 11, 63], fill=(255, 248, 220, 230))

    # Real pieces across the board
    paste_sprite(canvas, load("pieces/wr.png"), 40, 40, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wk.png"), 80, 40, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wp.png"), 120, 80, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wb.png"), 160, 40, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wn.png"), 312, 18, factor=2, shadow=True)   # Hero jumping Knight!
    paste_sprite(canvas, load("pieces/bk.png"), 440, 8, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/br.png"), 480, 40, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/bp.png"), 520, 10, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wq.png"), 604, 22, factor=2, shadow=True)   # Course Queen emblem

    # Real pixel Analysis & Puzzle badges
    paste_sprite(canvas, load("icons/pixel/winner.png"), 194, 16, factor=1, shadow=True)
    paste_sprite(canvas, load("analysis/brilliant.png"), 404, 12, factor=1, shadow=True)
    paste_sprite(canvas, load("analysis/book.png"), 556, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/correct.png"), 700, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("analysis/great.png"), 712, 74, factor=1, shadow=True)

    for sx, sy in [(296, 18), (420, 24), (596, 20), (690, 66)]:
        draw_sparkle(d, sx, sy, (255, 245, 190, 255), size=2)

    draw_pixel_border(canvas, (58, 42, 28, 255), (242, 193, 78, 255))
    canvas.save(OUT / "courses-puzzles.png")


# =====================================================================
# BANNER 4: NEW UPDATE & EVENTS (Sun & Moon Goddess + Multi-Skin Showcase)
# =====================================================================
def make_update_news_banner():
    canvas = Image.new("RGBA", (W, H), (6, 9, 20, 255))

    sm_board = load("skins/sun-moon-goddess/board.png")
    # Left wing (0..200): Royal Crimson velvet + damask
    d_bg = ImageDraw.Draw(canvas)
    d_bg.rectangle([0, 0, 199, H - 1], fill=(42, 17, 27, 255))
    crimson_tile = load("skins/royal-crimson/bg-damask.png")
    for y in range(0, H, 96):
        for x in (0, 96, 192):
            canvas.alpha_composite(crimson_tile, (x, y))

    # Center + right wings (200..800): Sun & Moon Observatory board strip
    sm_slice = sm_board.crop((0, 100, 320, 220))
    canvas.alpha_composite(sm_slice, (200, 0))
    canvas.alpha_composite(sm_slice, (520, 0))

    d = ImageDraw.Draw(canvas)
    for dx in (200, 600):
        d.line([(dx - 1, 0), (dx - 1, H)], fill=(6, 9, 20, 255))
        d.line([(dx, 0), (dx, H)], fill=(245, 174, 50, 255))
        d.line([(dx + 1, 0), (dx + 1, H)], fill=(255, 218, 100, 200))

    # Left wing (0..200): Royal Crimson rework + Sakura preview
    paste_sprite(canvas, load("skins/royal-crimson/pieces/wk.png"), 26, 22, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sakura-blossom/pieces/wq.png"), 108, 24, factor=2, shadow=True)

    # Center spotlight (200..600): Legendary Sun & Moon Goddess!
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/sun-brazier.png"), 214, 76, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/star-crystal.png"), 396, 78, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/moon-lantern.png"), 552, 76, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/wk.png"), 246, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/wq.png"), 324, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/bq.png"), 406, 16, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/bk.png"), 484, 18, factor=2, shadow=True)

    # Right wing (600..800): Horrorfic + Trophy + Weird update icons
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bk.png"), 620, 20, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/winner.png"), 712, 18, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/disaster.png"), 708, 74, factor=1, shadow=True)
    paste_sprite(canvas, load("icons/struggle.png"), 744, 74, factor=1, shadow=True)

    for sx, sy, col in [
        (96, 16, (255, 218, 100, 255)),
        (238, 18, (255, 218, 100, 255)),
        (400, 16, (255, 249, 204, 255)),
        (560, 18, (110, 185, 250, 255)),
        (696, 18, (232, 249, 255, 255)),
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
