"""
Redesign the White Queen (wq.png) and Black Queen (bq.png) sprites for sakura-blossom
as a cherry blossom tree with a branching crown and 2 crisp sakura leaves,
matching the exact 40x40 pixel-art style, 2px outline, and pedestal of the set.

Run from repo root:
    python web/scripts/skin-decor/sakura_queen.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SAKURA = ROOT / "web" / "public" / "art" / "skins" / "sakura-blossom"
PIECES = SAKURA / "pieces"
COMPARE_OUT = (
    Path(r"C:\Users\DELL\.gemini\antigravity\brain\ea443908-a5dc-444f-8576-4c2caa564397\scratch")
    / "sakura_queen_compare.png"
)

# 40x40 pixel grid legend:
# '.' = transparent
# 'O' = inner separator outline (wood/gold/petal border)
# 'B'/'b'/'L' = pedestal porcelain/lacquer (highlight, base, shade)
# 'G'/'g'/'D' = royal gold collar & center crown gem (highlight, mid, shade)
# 'W'/'w'/'U' = cherry tree trunk & crown branches (highlight, mid, shade)
# 'P'/'p'/'M' = sakura blossoms on branch tips (highlight, mid, shade)
# 'V'/'v'/'E' = 2 crisp cherry leaves (highlight, mid, shade)

QUEEN_GRID = [
    "........................................",  # 00
    "........................................",  # 01
    "........................................",  # 02
    "...................W....................",  # 03  <- sharp center branch tip
    "...................Ww...................",  # 04
    "..........W........WwU.......W..........",  # 05  <- sharp inner branch tips
    "..........Ww.......WwU......wU..........",  # 06
    "..........WwU......WwU......wU..........",  # 07
    "....W.....WwU.....OWwUO.....wU.....U....",  # 08  <- sharp outer branch tips
    "....Ww....WwU.....PPgPP.....wU....wU....",  # 09
    "....WwU..PPpP....PPGgGPP....PpPM..wU....",  # 10  <- organic 5-petal blossom & petals mid-branch
    ".....WwU..pPM.....ppMpM.....pPM..wU.....",  # 11
    ".....WwU..WwU......WwU......wU...wU.....",  # 12
    "......WwUPPpP......WwU.....PpPM.wU......",  # 13
    "......WwU.pM.......WwU......pM.wU.......",  # 14
    "..VVv..WwU..WWw...WWwUU....wUUwU........",  # 15  <- left cherry leaf + upper trunk
    ".VVvvvE.WWw..WWwwwwwwwUU..wUUwU.........",  # 16
    "..vvvEE..OWWwwwWWwwwwwUUwUUwUO..OVVv....",  # 17  <- right cherry leaf
    "...EE.....OWWWwwwwwwwUUUUO.....OVVvvvE..",  # 18
    "...........OWWWwwwwwUUUUO.......vvvEE...",  # 19
    "............OWWWwwwwUUUO.........EE.....",  # 20
    ".............OWWwwwwUUO.................",  # 21
    ".............OWWwwwwUUO.................",  # 22
    "............OWWWwwwwUUUO................",  # 23
    "............OWWWwwwwwUUO................",  # 24
    "...........OWWWwwwwwwwUUO...............",  # 25
    "...........OGGGGGGGGGGGDO...............",  # 26
    "...........OGgDDDDDDDDDDO...............",  # 27
    "..........OBBBBBBBBBbbbLO...............",  # 28
    ".........OBBBbbbbbbbbbbbLL..............",  # 29
    "........OBBBBBBBBBbbbbbbbLL.............",  # 30
    "........OBBBBbbbbbbbbbbbbLL.............",  # 31
    "........OLbbbLLLLLLLLLLLLLL.............",  # 32
    ".........OLLLLLLLLLLLLLLLL..............",  # 33
    "........................................",  # 34
    "........................................",  # 35
    "........................................",  # 36
    "........................................",  # 37
    "........................................",  # 38
    "........................................",  # 39
]

assert len(QUEEN_GRID) == 40
assert all(len(r) == 40 for r in QUEEN_GRID)


def hex_rgba(h: str) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


WHITE_PALETTE = {
    "O": hex_rgba("#5a2a3e"),
    "B": hex_rgba("#fffaf6"),
    "b": hex_rgba("#fbe3e1"),
    "L": hex_rgba("#e0b4bd"),
    "G": hex_rgba("#fff1b6"),
    "g": hex_rgba("#ffd56f"),
    "D": hex_rgba("#e09a2c"),
    "W": hex_rgba("#c89179"),
    "w": hex_rgba("#9c604e"),
    "U": hex_rgba("#76403b"),
    "P": hex_rgba("#fff0f5"),
    "p": hex_rgba("#ffbcd0"),
    "M": hex_rgba("#e87aa6"),
    "V": hex_rgba("#d6f0b8"),
    "v": hex_rgba("#a5d68e"),
    "E": hex_rgba("#72b078"),
}

BLACK_PALETTE = {
    "O": hex_rgba("#1f0e1d"),
    "B": hex_rgba("#8a5f86"),
    "b": hex_rgba("#5e3556"),
    "L": hex_rgba("#3e2038"),
    "G": hex_rgba("#fff1b6"),
    "g": hex_rgba("#ffd56f"),
    "D": hex_rgba("#e09a2c"),
    "W": hex_rgba("#8c5870"),
    "w": hex_rgba("#643850"),
    "U": hex_rgba("#442139"),
    "P": hex_rgba("#c9649a"),
    "p": hex_rgba("#9c3a6e"),
    "M": hex_rgba("#6e2050"),
    "V": hex_rgba("#7aa072"),
    "v": hex_rgba("#4f7a5a"),
    "E": hex_rgba("#35563f"),
}


def render_queen(palette: dict[str, tuple[int, int, int, int]]) -> Image.Image:
    im = Image.new("RGBA", (40, 40), (0, 0, 0, 0))
    px = im.load()

    filled: set[tuple[int, int]] = set()
    for y, row in enumerate(QUEEN_GRID):
        for x, ch in enumerate(row):
            if ch != ".":
                px[x, y] = palette[ch]
                filled.add((x, y))

    # Crisp 2px rounded outer outline (|dx|+|dy| <= 2)
    outline_col = palette["O"]
    for y in range(40):
        for x in range(40):
            if (x, y) in filled:
                continue
            hit = False
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if abs(dx) + abs(dy) <= 2 and (x + dx, y + dy) in filled:
                        hit = True
                        break
                if hit:
                    break
            if hit:
                px[x, y] = outline_col

    return im


def build_compare_sheet():
    light = Image.open(SAKURA / "light.png").convert("RGBA").resize((40, 40), Image.Resampling.NEAREST)
    dark = Image.open(SAKURA / "dark.png").convert("RGBA").resize((40, 40), Image.Resampling.NEAREST)

    cols = ["wk", "wq", "wp", "bk", "bq", "bp"]
    sheet = Image.new("RGBA", (len(cols) * 40, 80), (0, 0, 0, 0))
    for i, name in enumerate(cols):
        piece = Image.open(PIECES / f"{name}.png").convert("RGBA")
        c_top = light.copy()
        c_top.alpha_composite(piece, (0, 0))
        c_bot = dark.copy()
        c_bot.alpha_composite(piece, (0, 0))
        sheet.alpha_composite(c_top, (i * 40, 0))
        sheet.alpha_composite(c_bot, (i * 40, 40))

    COMPARE_OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.Resampling.NEAREST).save(COMPARE_OUT)


if __name__ == "__main__":
    wq = render_queen(WHITE_PALETTE)
    bq = render_queen(BLACK_PALETTE)
    wq.save(PIECES / "wq.png")
    bq.save(PIECES / "bq.png")
    build_compare_sheet()
    print("Saved wq.png, bq.png, and compare sheet:", COMPARE_OUT)
