"""Generate Horrorfic's landing, capture and idle sprites at their native 40px size."""
from math import pi, sin
from pathlib import Path

from PIL import Image, ImageDraw

SKIN = Path(__file__).resolve().parents[2] / "public/art/skins/horrorfic-chess"
SIZE = 40
FRAMES = {"move": 7, "capture": 9}
PALETTE = {
    "w": ["#5d3a36", "#b25543", "#f38b61", "#ffcc9e"],
    "b": ["#243d60", "#4a77af", "#7bbfe8", "#bfefff"],
}
LANDING = [(8, 31), (12, 34), (17, 35), (21, 35), (27, 34), (32, 31)]
SHARDS = [
    (-9, 2, -1.55, -0.85), (-8, -1, -1.55, -1.65),
    (-5, -4, -1.5, -2.2), (-4, -6, -1.1, -2.65),
    (-2, -5, -0.65, -2.8), (4, -6, 1.0, -2.7),
    (6, -3, 1.3, -2.45), (8, -1, 1.6, -1.8),
    (9, 2, 1.65, -1.25), (6, 3, 1.4, -0.55),
]
CRACKS = [
    [(7, 33), (5, 31), (5, 28), (2, 27)],
    [(11, 35), (8, 36), (6, 38)],
    [(28, 35), (31, 36), (34, 36), (36, 38)],
    [(33, 33), (35, 31), (35, 28), (38, 26)],
]


def mix(start, end, strength):
    return tuple(round(a + (b - a) * strength) for a, b in zip(start[:3], end[:3])) + (255,)


def landing(side, frame):
    art = Image.new("RGBA", (SIZE, SIZE))
    if frame == FRAMES["move"] - 1:
        return art
    soot, ember, hot, light = PALETTE[side]
    draw = ImageDraw.Draw(art)
    spread = frame // 2
    for i, (x, y) in enumerate(LANDING):
        if frame >= 4 and i % 2 == frame % 2:
            continue
        x += spread * (-1 if x < 20 else 1)
        y += spread // 2
        shade = [ember, hot, hot, ember, soot, soot][frame]
        draw.line((x - 1, y + 1, x + 2, y + 1), fill=soot)
        draw.line((x, y, x + 2, y), fill=shade)
        if frame in (1, 2) and i in (0, 2, 3, 5):
            draw.point((x + 1, y), fill=light)
    for i, (x, y, direction) in enumerate([(7, 30, -1), (9, 34, -1), (30, 32, 1), (33, 29, 1)]):
        age = frame - i % 2
        if 0 <= age < 5:
            draw.point((x + direction * age, y - age), fill=ember if age < 3 else soot)
    return art


def capture(side, frame):
    art = Image.new("RGBA", (SIZE, SIZE))
    if frame == FRAMES["capture"] - 1:
        return art
    soot, ember, hot, light = PALETTE[side]
    draw = ImageDraw.Draw(art)
    for i, crack in enumerate(CRACKS):
        if frame >= 5 and (frame + i) % 2:
            continue
        draw.line(crack, fill=[ember, hot, hot, ember, ember, soot, soot, soot][frame])
        if frame < 3:
            draw.point(crack[0], fill=light)
    for i, (x, y, vx, vy) in enumerate(SHARDS):
        age = frame - i % 2
        if age < 0 or age > 6 or (age > 4 and i % 3 == 1):
            continue
        px = round(20 + x + age * vx)
        py = round(24 + y + age * vy + 0.17 * age * age)
        if not (2 <= px <= 37 and 2 <= py <= 36):
            continue
        shade = hot if age < 3 else ember if age < 5 else soot
        draw.point((px, py), fill=shade)
        if age < 4:
            direction = -1 if vx < 0 else 1
            draw.line((px, py, px - direction, py + 1), fill=shade)
            draw.point((px - direction, py + 2), fill=soot)
            if i % 2 == 0 and age < 3:
                draw.point((px, py), fill=light)
    return art


KNIGHT = [(18, 13), (19, 13), (23, 29), (25, 27), (26, 25), (27, 24)]
BISHOP = [(23, 9), (20, 12), (24, 19), (22, 21), (21, 22), (22, 24), (20, 26)]


def idle(side, role, source, frame):
    art = source.copy()
    _, _, hot, light = [tuple(bytes.fromhex(token[1:])) for token in PALETTE[side]]
    phase = frame + (5 if side == "b" else 0)
    draw = ImageDraw.Draw(art)
    points = KNIGHT if role == "n" else BISHOP
    for i, xy in enumerate(points):
        base = source.getpixel(xy)
        if base[3] == 0:
            continue
        wave = max(0, sin(2 * pi * (phase - i * 1.6) / 24))
        strength = wave * (0.68 if i < 2 else 0.52)
        draw.point(xy, fill=mix(base, light if i < 2 else hot, strength))
    return art


def main():
    for side in PALETTE:
        for kind, paint in [("move", landing), ("capture", capture)]:
            strip = Image.new("RGBA", (SIZE * FRAMES[kind], SIZE))
            for frame in range(FRAMES[kind]):
                strip.paste(paint(side, frame), (frame * SIZE, 0))
            strip.save(SKIN / "fx" / f"{kind}-{side}.png", optimize=True)
        for role in ("n", "b"):
            with Image.open(SKIN / "pieces" / f"{side}{role}.png") as source:
                frames = [idle(side, role, source, i) for i in range(24)]
            frames[0].save(SKIN / "fx" / f"idle-{side}{role}.png", save_all=True,
                           append_images=frames[1:], duration=100, loop=0, disposal=0, blend=0,
                           optimize=True)


if __name__ == "__main__":
    main()
