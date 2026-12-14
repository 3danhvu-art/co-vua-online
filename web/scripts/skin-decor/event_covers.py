"""
Generate 4 dedicated large pixel-art Event Cover backgrounds (640x260 native grid)
for the anime-game style /events and /events/:id Event Stages.
Pure nearest-neighbor pixel composition from WeirdChess's real scenes, boards, pieces,
cards, props, and icons (zero AI slop).

Run from repo root:
    python web/scripts/skin-decor/event_covers.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
ART = ROOT / "web" / "public" / "art"
OUT = ART / "events"

W, H = 640, 260


def load(rel: str) -> Image.Image:
    return Image.open(ART / rel).convert("RGBA")


def scale(im: Image.Image, factor: int) -> Image.Image:
    if factor == 1:
        return im.copy()
    return im.resize((im.width * factor, im.height * factor), Image.Resampling.NEAREST)


def paste_sprite(
    canvas: Image.Image,
    im: Image.Image,
    x: int,
    y: int,
    factor: int = 1,
    shadow: bool = False,
):
    sp = scale(im, factor)
    if shadow:
        alpha = sp.getchannel("A")
        sh = Image.new("RGBA", sp.size, (8, 5, 10, 155))
        sh.putalpha(alpha.point(lambda a: 155 if a > 20 else 0))
        canvas.alpha_composite(sh, (x + 2, y + 3))
    canvas.alpha_composite(sp, (x, y))


def tile_area(
    canvas: Image.Image,
    light: Image.Image,
    dark: Image.Image,
    y0: int,
    rows: int,
    sq: int,
):
    lt = light.resize((sq, sq), Image.Resampling.NEAREST)
    dk = dark.resize((sq, sq), Image.Resampling.NEAREST)
    cols = W // sq + 2
    for r in range(rows):
        for c in range(cols):
            tile = lt if (r + c) % 2 == 0 else dk
            px = c * sq
            py = y0 + r * sq
            if py < H and px < W:
                canvas.alpha_composite(tile, (px, py))


def draw_sparkle(
    d: ImageDraw.ImageDraw,
    x: int,
    y: int,
    col: tuple[int, int, int, int],
    size: int = 3,
):
    d.line([(x - size, y), (x + size, y)], fill=col)
    d.line([(x, y - size), (x, y + size)], fill=col)
    d.point((x, y), fill=(255, 255, 240, 255))


def split_jagged(
    canvas: Image.Image,
    left_im: Image.Image,
    right_im: Image.Image,
    x_center: int,
    half_w: int = 10,
):
    px_l = left_im.load()
    px_r = right_im.load()
    out = canvas.load()
    for y in range(H):
        jag = ((y // 7) * 9) % 17 - 8
        split = x_center + jag
        for x in range(W):
            if x < split - half_w:
                out[x, y] = px_l[x, y]
            elif x > split + half_w:
                out[x, y] = px_r[x, y]
            else:
                if ((x // 2) + (y // 2)) % 2 == 0 and x < split:
                    out[x, y] = px_l[x, y]
                elif x >= split and ((x // 2) + (y // 2)) % 2 == 1:
                    out[x, y] = px_r[x, y]
                else:
                    out[x, y] = px_l[x, y] if x < split else px_r[x, y]


# =====================================================================
# COVER 1: SUN & MOON GODDESS (Dual-Realm Day & Night Observatory)
# =====================================================================
def make_sun_moon_cover():
    day_bg = load("skins/sun-moon-goddess/bg-scene-day.png").crop((0, 75, 640, 335))
    night_bg = load("skins/sun-moon-goddess/bg-scene-night.png").crop((0, 75, 640, 335))

    canvas = Image.new("RGBA", (W, H), (12, 16, 32, 255))
    split_jagged(canvas, day_bg, night_bg, x_center=332, half_w=10)

    # Subtle lower pedestal strip from sun-moon-goddess/board.png
    sm_board = load("skins/sun-moon-goddess/board.png")
    strip = sm_board.crop((0, 146, 320, 198))
    floor = Image.new("RGBA", (W, 52), (0, 0, 0, 0))
    floor.alpha_composite(strip, (0, 0))
    floor.alpha_composite(strip, (320, 0))
    floor.alpha_composite(Image.new("RGBA", (W, 52), (10, 12, 24, 60)))
    canvas.alpha_composite(floor, (0, H - 52))

    d = ImageDraw.Draw(canvas)
    d.line([(0, H - 52), (W, H - 52)], fill=(245, 174, 50, 210))

    # Crisp eclipse rift energy line (gold left, silver-blue right)
    for y in range(2, H - 2, 2):
        jag = ((y // 7) * 9) % 17 - 8
        sx = 332 + jag
        d.point((sx - 1, y), fill=(255, 218, 100, 235))
        d.point((sx, y), fill=(110, 185, 250, 235))

    # Center-right hero showcase (leaves top-left clear for text)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/sun-brazier.png"), 216, 168, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/star-crystal.png"), 388, 172, factor=1)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/moon-lantern.png"), 568, 168, factor=1)

    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/wk.png"), 252, 118, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/wq.png"), 324, 114, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/bq.png"), 406, 114, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/bk.png"), 480, 118, factor=2, shadow=True)

    for sx, sy, col in [
        (246, 98, (255, 218, 100, 255)),
        (366, 86, (255, 249, 204, 255)),
        (518, 92, (110, 185, 250, 255)),
    ]:
        draw_sparkle(d, sx, sy, col, size=3)

    canvas.save(OUT / "cover-sun-moon.png")


# =====================================================================
# COVER 2: HORRORFIC CHESS (Gothic Day & Undead Night)
# =====================================================================
def make_horrorfic_cover():
    day_bg = load("skins/horrorfic-chess/bg-scene-day.png").crop((0, 90, 640, 350))
    night_bg = load("skins/horrorfic-chess/bg-scene-night.png").crop((0, 90, 640, 350))

    canvas = Image.new("RGBA", (W, H), (14, 10, 18, 255))
    split_jagged(canvas, day_bg, night_bg, x_center=312, half_w=10)

    # Real Horrorfic stone board ground along bottom (54px)
    board = load("skins/horrorfic-chess/board.png")
    floor_band = board.crop((0, 0, 320, 54))
    floor = Image.new("RGBA", (W, 54), (0, 0, 0, 0))
    floor.alpha_composite(floor_band, (0, 0))
    floor.alpha_composite(floor_band, (320, 0))
    floor.alpha_composite(Image.new("RGBA", (W, 54), (10, 6, 14, 70)))
    canvas.alpha_composite(floor, (0, H - 54))

    d = ImageDraw.Draw(canvas)
    d.line([(0, H - 54), (W, H - 54)], fill=(207, 156, 105, 195))

    for y in range(2, H - 2, 2):
        jag = ((y // 7) * 9) % 17 - 8
        sx = 312 + jag
        d.point((sx - 1, y), fill=(243, 139, 97, 235))
        d.point((sx, y), fill=(120, 208, 255, 235))

    # Ground props
    for prop, px, py in [
        ("skins/horrorfic-chess/props/planted-sword.png", 174, 184),
        ("skins/horrorfic-chess/props/bones-folded.png", 316, 202),
        ("skins/horrorfic-chess/props/planted-spear.png", 392, 180),
        ("skins/horrorfic-chess/props/planted-axe.png", 582, 182),
    ]:
        paste_sprite(canvas, load(prop), px, py, factor=1)

    # Hero bone & undead pieces (top-left kept open for text)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wq.png"), 198, 120, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wk.png"), 264, 114, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bk.png"), 346, 114, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bq.png"), 424, 118, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bn.png"), 500, 122, factor=2, shadow=True)

    # Atmospheric FX sprites
    wisp = load("skins/horrorfic-chess/fx-wisp.png")
    ghost = load("skins/horrorfic-chess/fx-ghost.png")
    crow = load("skins/horrorfic-chess/fx-crow.png").crop((0, 0, 16, 12))
    paste_sprite(canvas, ghost, 576, 86, factor=2)
    paste_sprite(canvas, wisp, 344, 72, factor=2)
    paste_sprite(canvas, wisp, 488, 66, factor=2)
    paste_sprite(canvas, crow, 418, 56, factor=2)

    for ex, ey in [(238, 92), (288, 76), (304, 148)]:
        draw_sparkle(d, ex, ey, (243, 139, 97, 255), size=3)
    for bx, by in [(388, 74), (470, 96), (552, 62)]:
        draw_sparkle(d, bx, by, (120, 208, 255, 255), size=3)

    canvas.save(OUT / "cover-horrorfic.png")


# =====================================================================
# COVER 3: WEIRDCHESS MODE (Ice vs Lava Arena + Magic Cards + Duel)
# =====================================================================
def make_weird_mode_cover():
    canvas = Image.new("RGBA", (W, H), (20, 15, 18, 255))
    sq_l = load("board/light.png")
    sq_d = load("board/dark.png")
    tile_area(canvas, sq_l, sq_d, y0=0, rows=9, sq=32)

    canvas.alpha_composite(Image.new("RGBA", (W, H), (16, 12, 22, 115)))
    d = ImageDraw.Draw(canvas)

    # Left-bottom Ice zone
    for rx, ry in [(32, 128), (64, 160), (96, 128), (128, 160), (64, 192), (160, 192)]:
        frost = Image.new("RGBA", (32, 32), (80, 175, 240, 100))
        fd = ImageDraw.Draw(frost)
        fd.rectangle([0, 0, 31, 31], outline=(180, 232, 255, 200))
        fd.line([(5, 8), (16, 8)], fill=(235, 250, 255, 215))
        fd.line([(16, 22), (26, 22)], fill=(235, 250, 255, 190))
        canvas.alpha_composite(frost, (rx, ry))

    # Right Lava & Disaster zone
    for rx, ry in [(480, 64), (512, 96), (544, 64), (576, 96), (512, 160), (576, 160), (544, 192)]:
        lava = Image.new("RGBA", (32, 32), (220, 78, 28, 105))
        ld = ImageDraw.Draw(lava)
        ld.rectangle([0, 0, 31, 31], outline=(255, 176, 70, 200))
        ld.line([(4, 24), (14, 14), (26, 18)], fill=(255, 224, 110, 230))
        canvas.alpha_composite(lava, (rx, ry))

    # Center spotlight gold arena
    for rx, ry in [(288, 96), (320, 96), (352, 96), (384, 96), (320, 128), (352, 128)]:
        canvas.alpha_composite(Image.new("RGBA", (32, 32), (242, 193, 78, 55)), (rx, ry))

    # Magic Cards fanned dramatically (1.5x -> crisp 2x or 1x: use 1x cards nicely layered on left/right)
    paste_sprite(canvas, load("cards/back.png"), 184, 110, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/freeze.png"), 216, 118, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/shield.png"), 470, 116, factor=1, shadow=True)
    paste_sprite(canvas, load("cards/teleport.png"), 504, 108, factor=1, shadow=True)

    # Weather emblems (2x = 48x48)
    paste_sprite(canvas, load("icons/weather/ice.png"), 76, 134, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/wall.png"), 126, 168, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/lava.png"), 566, 76, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/collapse.png"), 556, 146, factor=2, shadow=True)

    # Hero pieces battling in the center-right (3x = 120x120!)
    paste_sprite(canvas, load("pieces/wk.png"), 264, 82, factor=3, shadow=True)
    paste_sprite(canvas, load("pieces/bq.png"), 370, 82, factor=3, shadow=True)

    # Ability badges orbiting the duel
    for code, ax, ay in [
        ("jump", 342, 60),
        ("quick", 384, 56),
        ("break", 358, 124),
        ("boom", 376, 166),
        ("shield", 254, 164),
        ("zombie", 448, 162),
    ]:
        paste_sprite(canvas, load(f"icons/{code}.png"), ax, ay, factor=1, shadow=True)

    for sx, sy, col in [
        (166, 114, (140, 224, 255, 255)),
        (366, 86, (255, 224, 110, 255)),
        (540, 64, (255, 130, 66, 255)),
    ]:
        draw_sparkle(d, sx, sy, col, size=3)

    canvas.save(OUT / "cover-weird-mode.png")


# =====================================================================
# COVER 4: PUZZLES & COURSES (Sakura Canopy + Tactical Fork Board)
# =====================================================================
def make_puzzles_courses_cover():
    canvas = Image.new("RGBA", (W, H), (58, 42, 28, 255))

    # Full Day grass chessboard across the canvas
    sq_l = load("board/day/light.png")
    sq_d = load("board/day/dark.png")
    tile_area(canvas, sq_l, sq_d, y0=0, rows=7, sq=40)

    branch = load("skins/sakura-blossom/bg-branch.png")
    # Crop blossoming tips from bg-branch and place on top-right corner
    b_crop = branch.crop((40, 0, 260, 120))
    canvas.alpha_composite(b_crop, (W - b_crop.width, 0))

    d = ImageDraw.Draw(canvas)

    # Tactical Knight Fork highlight squares (centered-right)
    for hx, hy, col in [
        (240, 160, (255, 217, 112, 165)),  # origin
        (320, 120, (255, 217, 112, 210)),  # fork landing square
        (440, 80, (226, 85, 58, 135)),     # forked Black King
        (480, 120, (226, 85, 58, 135)),    # forked Black Rook
    ]:
        sq = Image.new("RGBA", (40, 40), col)
        ImageDraw.Draw(sq).rectangle([0, 0, 39, 39], outline=(58, 42, 28, 200))
        canvas.alpha_composite(sq, (hx, hy))

    # Crisp green tactical L-arrow (260, 180) -> (260, 140) -> (338, 140)
    arrow_edge = (24, 52, 24, 255)
    arrow_fill = (127, 211, 106, 255)
    d.rectangle([255, 135, 265, 182], fill=arrow_edge)
    d.rectangle([255, 135, 328, 145], fill=arrow_edge)
    d.rectangle([257, 137, 263, 180], fill=arrow_fill)
    d.rectangle([257, 137, 326, 143], fill=arrow_fill)
    d.polygon([(322, 128), (338, 140), (322, 152)], fill=arrow_fill, outline=arrow_edge)

    # Dashed gold fork attack rays
    for t in range(0, 9):
        d.rectangle([368 + t * 8, 132 - t * 3, 372 + t * 8, 135 - t * 3], fill=(255, 248, 220, 235))
        d.rectangle([376 + t * 11, 140, 380 + t * 11, 143], fill=(255, 248, 220, 235))

    # Real pieces + new Sakura Queen emblem
    paste_sprite(canvas, load("pieces/wk.png"), 120, 120, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wb.png"), 160, 160, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/wn.png"), 312, 98, factor=2, shadow=True)
    paste_sprite(canvas, load("pieces/bk.png"), 440, 82, factor=1, shadow=True)
    paste_sprite(canvas, load("pieces/br.png"), 480, 120, factor=1, shadow=True)
    paste_sprite(canvas, load("skins/sakura-blossom/pieces/wq.png"), 540, 118, factor=2, shadow=True)

    # Real pixel Analysis & Puzzle badges
    paste_sprite(canvas, load("analysis/brilliant.png"), 396, 86, factor=2, shadow=True)
    paste_sprite(canvas, load("analysis/book.png"), 532, 76, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/correct.png"), 584, 48, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/winner.png"), 208, 114, factor=1, shadow=True)

    for sx, sy in [(300, 92), (434, 72), (516, 130)]:
        draw_sparkle(d, sx, sy, (255, 245, 190, 255), size=3)

    canvas.save(OUT / "cover-puzzles-courses.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    make_sun_moon_cover()
    make_horrorfic_cover()
    make_weird_mode_cover()
    make_puzzles_courses_cover()
    for name in [
        "cover-sun-moon.png",
        "cover-horrorfic.png",
        "cover-weird-mode.png",
        "cover-puzzles-courses.png",
    ]:
        p = OUT / name
        im = Image.open(p)
        print(f"Generated {name}: {im.size}, {p.stat().st_size:,} bytes")
