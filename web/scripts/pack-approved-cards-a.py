"""Bake terrain shots at 25 fps from the pinned V3/V2 archives.

Manual art build only; Node 22+, Python 3.12, NumPy 2.3.5, Pillow 13.
No browser, network, gameplay data, counters, targets or sprite files needed.
"""
from contextlib import chdir
from functools import partial
from hashlib import sha256
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import sys

from PIL import Image

WEB = Path(__file__).resolve().parents[1]
ARCHIVES = WEB.parent / 'docs/design/vfx/card-vfx-approved'
HASHES = {
    'doi-o': '0a17cfee4901e6dfbac1c084e25bf4c86e8b41c0ab58f8b01abac218f80fd965',
    'rut-ngan': '8593d15f7f3f96b3f2f43a4cb55012ba51f5d67829bb829525010d2f52b8e144',
    'pha-o': '05f49ed94cba7d26e62c8b7dd7ade334dec64b2c94b2069f102684bb0ff308af',
}
KINDS = ['wall', 'carpet', 'chill', 'quake', 'collapse']
sheet = Image.new('RGBA', (24 * 40, 19 * 80))


def bake(folder, pack, script):
    archive = ARCHIVES / pack / 'source.zip'
    if sha256(archive.read_bytes()).hexdigest() != HASHES[pack]:
        raise ValueError(f'Review the source before regenerating {pack}')
    dest = folder / pack
    with ZipFile(archive) as source:
        source.extractall(dest)
    (dest / 'raw').mkdir(exist_ok=True)
    (dest / 'res').mkdir(exist_ok=True)
    # The game layers actual visible pieces in real time. Never bake example
    # sprites or their frost outlines into the weather texture.
    for blank in ['knight.rgba', 'br.rgba']:
        (dest / 'res' / blank).write_bytes(bytes(40 * 40 * 4))
    run(['node', script], cwd=dest, check=True)
    sys.path.insert(0, str(dest))
    return dest


def pair(directory, name):
    return [Image.frombytes('RGBA', (40, 40), (directory / f'{name}-{layer}.rgba').read_bytes())
            for layer in ('back', 'front')]


def put(slot, frame, layers):
    for i, image in enumerate(layers):
        assert image.size == (40, 40)
        sheet.paste(image, (frame * 40, (slot * 2 + i) * 40))


def build(work):
    move = bake(work, 'doi-o', 'bake-v3.mjs') / 'raw'
    from card_wall import draw_wall
    from card_quake import draw_quake
    from card_materials import draw

    for i, kind in enumerate(KINDS[:4]):
        render = {'wall': draw_wall, 'quake': draw_quake}.get(kind, partial(draw, kind))
        tiles = [*pair(move, f'{kind}-from-0'), *pair(move, f'{kind}-to-0')]
        for frame in range(24):
            layers = [Image.new('RGBA', (80, 40)) for _ in range(2)]
            render(*layers, frame / 25, (0, 0), (40, 0), *tiles)
            if frame < 9:
                put(i, frame, [im.crop((0, 0, 40, 40)) for im in layers])
            put(4 + i, frame, [im.crop((40, 0, 80, 40)) for im in layers])

    timer = bake(work, 'rut-ngan', 'bake-v2.mjs') / 'res'
    from clock_v2 import clock
    from fire_expiry import expiry as fire
    from rut_ngan_cold import expiry as cold
    from rut_ngan_earth import expiry as earth

    for frame in range(18):
        put(8, frame, [clock(frame / 25)])
    for i, kind in enumerate(KINDS):
        render = {'wall': cold, 'chill': cold, 'carpet': fire}.get(kind, earth)
        for frame in range(23):
            t = frame / 25
            native = min(5, (8 + frame) * 8 // 25)
            layers = pair(timer, f'{kind}-d4-{native}')
            if t >= .35:
                layers = render(kind, *layers, t, False)
            layers[0].alpha_composite(clock(t))
            put(9 + i, frame, layers)

    destroy = bake(work, 'pha-o', 'bake.mjs')
    from break_fx import chisel_break

    # Keep hit_fx itself; omit the board compositing and GIF writer.
    with chdir(destroy):
        header, sep, _ = Path('render-v2.py').read_text(encoding='utf8').partition('def board_frame(')
        assert sep and 'def hit_fx(' in header
        Path('pha_stamps.py').write_text(header, encoding='utf8')
        from pha_stamps import hit_fx

    for i, kind in enumerate(KINDS):
        # The first two original materials reuse the same empty stock tiles.
        render = chisel_break if i < 2 else hit_fx
        for frame in range(19):
            tiles = pair(timer if i < 2 else destroy / 'res', f'{kind}-d4-3')
            put(14 + i, frame, render(kind, *tiles, frame / 25))


if __name__ == '__main__':
    with TemporaryDirectory() as scratch:
        build(Path(scratch))
    sheet.save(WEB / 'src/vfx/approvedTerrain.png', optimize=True)
