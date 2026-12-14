"""
Generate 4 distinct, cinematic pixel-art Key Visual Event Covers (640x300 native grid)
for the anime-game style /events stages and EventsModal splash header.
Completely distinct from the compact 800x120 lobby banners:
  1. cover-sun-moon.png        — Celestial Eclipse Altar (3x Sun/Moon Queens + Sunburst + Shooting Stars)
  2. cover-horrorfic.png       — Lightning-Struck Graveyard Summoning (fx-bolt + 3x Undead King + Mist)
  3. cover-weird-mode.png      — Elemental Void Portal & 5-Card Grimoire Fan + 3x King vs Queen Clash
  4. cover-puzzles-courses.png — Sakura Sunset Academy + Framed 4x4 Checkmate Board + 3x Sakura Queen

Run from repo root:
    python web/scripts/skin-decor/event_covers.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
ART = ROOT / "web" / "public" / "art"
OUT = ART / "events"

W, H = 640, 300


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
        sh = Image.new("RGBA", sp.size, (8, 5, 12, 165))
        sh.putalpha(alpha.point(lambda a: 165 if a > 20 else 0))
        canvas.alpha_composite(sh, (x + 3, y + 4))
    canvas.alpha_composite(sp, (x, y))


def draw_sparkle(
    d: ImageDraw.ImageDraw,
    x: int,
    y: int,
    col: tuple[int, int, int, int],
    size: int = 3,
):
    d.line([(x - size, y), (x + size, y)], fill=col)
    d.line([(x, y - size), (x, y + size)], fill=col)
    d.point((x, y), fill=(255, 255, 244, 255))


def draw_pixel_vgrad(canvas: Image.Image, stops: list[tuple[float, tuple[int, int, int]]]):
    """Stepped pixel-art vertical sky gradient."""
    d = ImageDraw.Draw(canvas)
    for y in range(0, H, 2):
        t = y / (H - 1)
        for i in range(len(stops) - 1):
            t0, c0 = stops[i]
            t1, c1 = stops[i + 1]
            if t0 <= t <= t1:
                u = (t - t0) / max(1e-6, t1 - t0)
                r = int(c0[0] + (c1[0] - c0[0]) * u)
                g = int(c0[1] + (c1[1] - c0[1]) * u)
                b = int(c0[2] + (c1[2] - c0[2]) * u)
                d.rectangle([0, y, W - 1, min(H - 1, y + 1)], fill=(r, g, b, 255))
                break


# =====================================================================
# COVER 1: SUN & MOON GODDESS — Celestial Eclipse Key Visual
# =====================================================================
def make_sun_moon_cover():
    # Deep starry observatory sky + crescent moon goddess pillar on right + mirror lake
    canvas = load("skins/sun-moon-goddess/bg-scene-night.png").crop((0, 40, 640, 340))

    # Radiant eclipse sunburst behind the twin queens (cropped cleanly, warm gold)
    rays = load("skins/sun-moon-goddess/fx-rays-a.png")
    r_px = rays.load()
    gold_rays = Image.new("RGBA", rays.size, (0, 0, 0, 0))
    g_px = gold_rays.load()
    for y in range(rays.height):
        for x in range(rays.width):
            a = r_px[x, y][3]
            if a > 0:
                g_px[x, y] = (255, 218, 108, min(145, a))
    canvas.alpha_composite(gold_rays, (300, 12))

    # Pixel astrolabe / eclipse rings & celestial altar platform
    d = ImageDraw.Draw(canvas)
    cx, cy = 410, 122
    d.ellipse([cx - 64, cy - 64, cx + 64, cy + 64], outline=(245, 174, 50, 170))
    d.ellipse([cx - 48, cy - 48, cx + 48, cy + 48], outline=(110, 185, 250, 190))
    # Golden-silver eclipse disc
    d.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], fill=(245, 174, 50, 220), outline=(255, 245, 200, 255))
    d.ellipse([cx - 18, cy - 24, cx + 22, cy + 16], fill=(10, 16, 36, 255))

    # Elevated celestial stone dais on center-right
    d.ellipse([248, 222, 572, 272], fill=(22, 32, 62, 235), outline=(245, 174, 50, 230))
    d.ellipse([264, 228, 556, 266], outline=(110, 185, 250, 160))

    # Shooting stars & doves in upper sky
    shoot = load("skins/sun-moon-goddess/fx-shooting.png")
    paste_sprite(canvas, shoot, 240, 22, factor=1)
    paste_sprite(canvas, shoot, 456, 38, factor=1)
    dove = load("skins/sun-moon-goddess/fx-dove.png")
    paste_sprite(canvas, dove, 286, 62, factor=2)
    paste_sprite(canvas, dove, 514, 72, factor=2)

    # Moon mist drifting along the lake edge
    fog = load("skins/sun-moon-goddess/fx-fog-moon.png")
    canvas.alpha_composite(fog, (220, 248))

    # Props flanking the altar (2x scale)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/sun-brazier.png"), 256, 194, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/star-crystal.png"), 396, 212, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/props/moon-lantern.png"), 528, 194, factor=2, shadow=True)

    # Towering 3x Sun Queen (wq) & Moon Queen (bq) hero duo!
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/wq.png"), 286, 114, factor=3, shadow=True)
    paste_sprite(canvas, load("skins/sun-moon-goddess/pieces/bq.png"), 416, 114, factor=3, shadow=True)

    # Crisp pixel stars
    star = load("skins/sun-moon-goddess/fx-star.png")
    for sx, sy in [(258, 40), (350, 26), (488, 22), (566, 98)]:
        paste_sprite(canvas, star, sx, sy, factor=1)

    canvas.save(OUT / "cover-sun-moon.png")


# =====================================================================
# COVER 2: HORRORFIC CHESS — Lightning-Struck Graveyard Summoning
# =====================================================================
def make_horrorfic_cover():
    canvas = load("skins/horrorfic-chess/bg-scene-night.png").crop((0, 50, 640, 350))

    # Subtle moonlit cathedral beams
    beams = load("skins/horrorfic-chess/fx-beams.png").crop((0, 50, 640, 350))
    b_px = beams.load()
    soft_beams = Image.new("RGBA", beams.size, (0, 0, 0, 0))
    sb_px = soft_beams.load()
    for y in range(beams.height):
        for x in range(beams.width):
            r, g, b, a = b_px[x, y]
            if a > 0:
                sb_px[x, y] = (r, g, b, min(75, a))
    canvas.alpha_composite(soft_beams, (0, 0))

    d = ImageDraw.Draw(canvas)

    # Glowing spectral-blue summoning circle on the cemetery ground
    cx, cy = 418, 240
    d.ellipse([cx - 128, cy - 26, cx + 128, cy + 26], fill=(14, 24, 42, 210), outline=(120, 208, 255, 235))
    d.ellipse([cx - 98, cy - 18, cx + 98, cy + 18], outline=(207, 156, 105, 190))
    d.ellipse([cx - 56, cy - 10, cx + 56, cy + 10], outline=(120, 208, 255, 220))

    # Real lightning bolt striking straight behind the Undead King!
    bolt = load("skins/horrorfic-chess/fx-bolt.png")
    paste_sprite(canvas, bolt, 374, 0, factor=1)

    # Ground weapons
    paste_sprite(canvas, load("skins/horrorfic-chess/props/planted-sword.png"), 238, 198, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/props/planted-axe.png"), 554, 196, factor=2, shadow=True)

    # Flanking Bone Knight (2x) & Undead Queen (2x)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/wn.png"), 256, 156, factor=2, shadow=True)
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bq.png"), 494, 150, factor=2, shadow=True)

    # Colossal 3x Undead Black King rising in center-right
    paste_sprite(canvas, load("skins/horrorfic-chess/pieces/bk.png"), 358, 114, factor=3, shadow=True)

    # Layered cemetery fog & reaching skeletal hands
    fog = load("skins/horrorfic-chess/fx-fog-night.png")
    canvas.alpha_composite(fog, (200, 252))
    canvas.alpha_composite(fog, (340, 260))
    hand = load("skins/horrorfic-chess/fx-hand.png")
    paste_sprite(canvas, hand, 316, 224, factor=2)
    paste_sprite(canvas, hand, 476, 228, factor=2)

    # Ghosts, wisps, crow & bat in sky
    paste_sprite(canvas, load("skins/horrorfic-chess/fx-ghost.png"), 572, 92, factor=2)
    paste_sprite(canvas, load("skins/horrorfic-chess/fx-wisp.png"), 312, 86, factor=2)
    paste_sprite(canvas, load("skins/horrorfic-chess/fx-wisp.png"), 512, 72, factor=2)
    crow = load("skins/horrorfic-chess/fx-crow.png").crop((0, 0, 16, 12))
    bat = load("skins/horrorfic-chess/fx-bat.png").crop((0, 0, 13, 7))
    paste_sprite(canvas, crow, 444, 42, factor=2)
    paste_sprite(canvas, bat, 276, 48, factor=2)

    for bx, by in [(346, 56), (488, 108), (546, 52)]:
        draw_sparkle(d, bx, by, (120, 208, 255, 255), size=3)

    canvas.save(OUT / "cover-horrorfic.png")


# =====================================================================
# COVER 3: WEIRDCHESS MODE — Elemental Portal & 5-Card Grimoire Clash
# =====================================================================
def make_weird_mode_cover():
    canvas = Image.new("RGBA", (W, H), (16, 12, 24, 255))
    draw_pixel_vgrad(
        canvas,
        [
            (0.0, (14, 10, 26)),
            (0.45, (28, 18, 46)),
            (0.68, (22, 16, 30)),
            (1.0, (12, 9, 16)),
        ],
    )
    d = ImageDraw.Draw(canvas)

    # Perspective arcane battle floor (y=198..300) with crisp pixel grid lines
    d.rectangle([0, 198, W - 1, H - 1], fill=(24, 18, 32, 255))
    d.line([(0, 198), (W - 1, 198)], fill=(242, 193, 78, 200))
    for gy in (216, 238, 266):
        d.line([(0, gy), (W - 1, gy)], fill=(70, 56, 94, 160))
    vanish_x = 400
    for gx in range(-200, W + 300, 72):
        d.line([(vanish_x, 198), (gx, H - 1)], fill=(70, 56, 94, 150))

    # Upper-right Void / Disaster Portal vortex
    px_c, py_c = 420, 86
    for rx, ry, col in [
        (110, 42, (98, 42, 168, 95)),
        (82, 30, (146, 72, 232, 150)),
        (52, 18, (214, 150, 255, 210)),
        (26, 9, (255, 240, 255, 235)),
    ]:
        d.ellipse([px_c - rx, py_c - ry, px_c + rx, py_c + ry], fill=col)

    # Left Ice Age crystal spires + right Lava eruption glow
    for pts, fill_c, edge_c in [
        ([(210, 242), (232, 164), (254, 242)], (72, 174, 238, 195), (190, 240, 255, 235)),
        ([(240, 250), (258, 188), (276, 250)], (52, 140, 210, 190), (160, 224, 255, 225)),
        ([(556, 246), (582, 166), (608, 246)], (218, 72, 28, 205), (255, 194, 86, 235)),
        ([(586, 254), (606, 192), (626, 254)], (178, 44, 18, 200), (255, 146, 56, 225)),
    ]:
        d.polygon(pts, fill=fill_c, outline=edge_c)

    # Fanned arc of ALL 5 real Magic Cards behind the hero duel
    card_specs = [
        ("cards/back.png", 248, 70),
        ("cards/freeze.png", 304, 48),
        ("cards/revive.png", 364, 38),
        ("cards/shield.png", 424, 48),
        ("cards/teleport.png", 482, 70),
    ]
    for path, cx_pos, cy_pos in card_specs:
        paste_sprite(canvas, load(path), cx_pos, cy_pos, factor=1, shadow=True)

    # Weather badges anchored to elemental zones (2x = 48x48)
    paste_sprite(canvas, load("icons/weather/ice.png"), 208, 202, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/lava.png"), 562, 196, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/weather/disaster.png"), 396, 2, factor=1, shadow=True)

    # 3x White King vs 3x Black Queen mid-clash in the foreground
    paste_sprite(canvas, load("pieces/wk.png"), 274, 134, factor=3, shadow=True)
    paste_sprite(canvas, load("pieces/bq.png"), 402, 134, factor=3, shadow=True)

    # Crisp Ability emblems orbiting the clash
    for code, ax, ay in [
        ("shield", 254, 198),
        ("jump", 374, 126),
        ("break", 392, 166),
        ("boom", 378, 208),
        ("zombie", 522, 198),
    ]:
        paste_sprite(canvas, load(f"icons/{code}.png"), ax, ay, factor=1, shadow=True)

    for sx, sy, col in [
        (232, 62, (140, 224, 255, 255)),
        (394, 152, (255, 228, 120, 255)),
        (548, 66, (255, 138, 72, 255)),
    ]:
        draw_sparkle(d, sx, sy, col, size=3)

    canvas.save(OUT / "cover-weird-mode.png")


# =====================================================================
# COVER 4: PUZZLES & COURSES — Sakura Sunset Academy & Checkmate Shrine
# =====================================================================
def make_puzzles_courses_cover():
    canvas = Image.new("RGBA", (W, H), (54, 34, 52, 255))
    draw_pixel_vgrad(
        canvas,
        [
            (0.0, (56, 36, 62)),
            (0.42, (132, 70, 102)),
            (0.75, (222, 146, 168)),
            (1.0, (246, 206, 194)),
        ],
    )

    # Soft tiled sakura sky blossoms
    blossoms = load("skins/sakura-blossom/bg-blossoms.png")
    b_soft = blossoms.copy()
    b_px = b_soft.load()
    for y in range(b_soft.height):
        for x in range(b_soft.width):
            r, g, b, a = b_px[x, y]
            if a > 0:
                b_px[x, y] = (r, g, b, min(95, a))
    for bx in range(0, W, blossoms.width):
        canvas.alpha_composite(b_soft, (bx, 0))

    # Stone lantern & lush sakura meadow along bottom
    lantern = load("skins/sakura-blossom/bg-lantern.png").crop((0, 88, 280, 368))
    canvas.alpha_composite(lantern, (W - 220, 20))

    grass = load("skins/sakura-blossom/bg-grass.png")
    for gx in range(0, W, grass.width):
        canvas.alpha_composite(grass, (gx, H - grass.height))

    # Overhanging cherry bough top-right
    branch = load("skins/sakura-blossom/bg-branch.png").crop((30, 0, 260, 130))
    canvas.alpha_composite(branch, (W - branch.width, 0))

    # Framed 4x4 Sakura Tactical Checkmate Board at (284, 72)
    sq_l = load("skins/sakura-blossom/light.png").resize((36, 36), Image.Resampling.NEAREST)
    sq_d = load("skins/sakura-blossom/dark.png").resize((36, 36), Image.Resampling.NEAREST)
    bx0, by0 = 286, 86
    d = ImageDraw.Draw(canvas)
    # Ornate wooden-gold pixel board frame
    d.rectangle([bx0 - 8, by0 - 8, bx0 + 152, by0 + 152], fill=(64, 30, 44, 255), outline=(255, 213, 111, 255))
    d.rectangle([bx0 - 4, by0 - 4, bx0 + 148, by0 + 148], outline=(232, 122, 166, 255))
    for r in range(4):
        for c in range(4):
            tile = sq_l if (r + c) % 2 == 0 else sq_d
            canvas.alpha_composite(tile, (bx0 + c * 36, by0 + r * 36))

    # Highlight checkmate squares (Queen delivers mate at (2, 1) supported by Bishop at (1, 2))
    for col_i, row_i, hcol in [
        (2, 1, (255, 213, 111, 165)),
        (3, 0, (226, 85, 58, 125)),
    ]:
        hl = Image.new("RGBA", (36, 36), hcol)
        canvas.alpha_composite(hl, (bx0 + col_i * 36, by0 + row_i * 36))

    # Crisp 36px pieces inside the mini checkmate board
    for rel, col_i, row_i in [
        ("skins/sakura-blossom/pieces/bk.png", 3, 0),
        ("skins/sakura-blossom/pieces/bp.png", 2, 0),
        ("skins/sakura-blossom/pieces/bp.png", 3, 1),
        ("skins/sakura-blossom/pieces/wq.png", 2, 1),
        ("skins/sakura-blossom/pieces/wb.png", 1, 2),
        ("skins/sakura-blossom/pieces/wk.png", 0, 3),
    ]:
        sp = load(rel).resize((36, 36), Image.Resampling.NEAREST)
        canvas.alpha_composite(sp, (bx0 + col_i * 36, by0 + row_i * 36))

    # Brilliant !! badge cleanly tucked in upper-right corner of the mating square
    paste_sprite(canvas, load("analysis/brilliant.png"), bx0 + 96, by0 + 26, factor=1, shadow=True)

    # Towering 3x redesigned Sakura Tree-Crown Queen beside the board!
    paste_sprite(canvas, load("skins/sakura-blossom/pieces/wq.png"), 474, 134, factor=3, shadow=True)

    # Academy emblems: Opening Book, Trophy & Verified Checkmark
    paste_sprite(canvas, load("analysis/book.png"), 466, 66, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/winner.png"), 534, 52, factor=2, shadow=True)
    paste_sprite(canvas, load("icons/pixel/correct.png"), 584, 108, factor=2, shadow=True)

    # Drifting sakura petals
    for p_rel, px, py in [
        ("skins/sakura-blossom/fx-petal-1.png", 256, 120),
        ("skins/sakura-blossom/fx-petal-2.png", 448, 224),
        ("skins/sakura-blossom/fx-petal-3.png", 588, 228),
    ]:
        paste_sprite(canvas, load(p_rel), px, py, factor=2)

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
