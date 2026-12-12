"""Generate Horrorfic's landing, capture and idle sprites at their native 40px size."""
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


IDLE_PULSE = [0, .12, .26, .52, .75, .95, 1, .87, .67, .44, .22, .08]
BISHOP_CRACK = [
    (26, 14), (25, 15), (24, 16), (24, 17), (24, 18), (24, 19),
    (23, 20), (22, 21), (21, 22), (21, 23), (22, 24), (21, 25),
    (20, 26), (20, 27), (20, 28), (20, 29), (19, 30), (18, 31),
]


def idle(side, role, source, frame):
    art = Image.new("RGBA", (SIZE, SIZE))
    _, ember, hot, light = [tuple(bytes.fromhex(token[1:])) for token in PALETTE[side]]
    phase = frame if side == "w" else (frame + 3) % len(IDLE_PULSE)
    pulse = IDLE_PULSE[phase]
    draw = ImageDraw.Draw(art)

    def light_stone(xy, target, strength):
        base = source.getpixel(xy)
        if base[3] and strength > 0:
            draw.point(xy, fill=mix(base, target, min(1, strength)))

    if role == "n":
        # Raise the flame from the ribcage into two tongues, ending at the eye line.
        height = round(4 * pulse)
        mask = Image.new("L", (SIZE, SIZE))
        ImageDraw.Draw(mask).polygon([
            (21, 29), (20, 25), (21, 22), (23, 24), (25, 20 - height), (27, 23 - height),
            (28, 19 - height), (29, 23), (30, 26), (28, 29), (25, 31),
        ], fill=255)
        for y in range(15, 32):
            for x in range(20, 31):
                if mask.getpixel((x, y)):
                    target = light if 24 <= x <= 28 and 22 <= y <= 28 else hot
                    light_stone((x, y), target, pulse * .84)
        for point in [(17, 13), (18, 13), (19, 13), (20, 13), (18, 14)]:
            light_stone(point, light, pulse)
        if 3 <= phase <= 9:
            x, y = 31 + phase // 4, 23 - phase
            draw.point((x, y+1), fill=ember + (255,))
            draw.point((x, y), fill=(light if phase <= 6 else hot) + (255,))
        if 5 <= phase <= 10:
            draw.point((29 + phase // 4, 27 - 2 * (phase - 5)), fill=hot + (255,))
    else:
        # A vein of heat travels down the split stone; the nearby surface catches its light.
        front = phase * 2 - 2
        for i, (x, y) in enumerate(BISHOP_CRACK):
            intensity = pulse * max(.32, 1 - abs(i - front) / 10)
            for offset in (-1, 1):
                light_stone((x + offset, y), hot, intensity * .63)
        for i, (x, y) in enumerate(BISHOP_CRACK):
            intensity = pulse * max(.40, 1 - abs(i - front) / 10)
            light_stone((x, y), light, intensity)
        for point in [(23, 9), (22, 10), (21, 11), (20, 12), (19, 12), (18, 12)]:
            light_stone(point, light, pulse * .82)
        if 4 <= phase <= 9:
            x, y = 26 + phase // 3, 20 + (phase - 4)
            draw.point((x+1, y+1), fill=ember + (255,))
            draw.point((x, y), fill=(light if phase <= 7 else hot) + (255,))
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
                strip = Image.new("RGBA", (SIZE * len(IDLE_PULSE), SIZE))
                for i in range(len(IDLE_PULSE)):
                    strip.paste(idle(side, role, source, i), (i * SIZE, 0))
                strip.save(SKIN / "fx" / f"idle-{side}{role}-strip.png", optimize=True)


if __name__ == "__main__":
    main()
