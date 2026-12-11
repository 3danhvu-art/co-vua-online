// Sakura Blossom skin (id: sakura-blossom), the owner's final pick (2026-12-11):
//   pieces  = direction C (redrawn: flower pawn, pagoda rook, bud bishop, blossom-mane knight, bloom queen, tree king)
//   squares = option one (washi paper light, linen dark)
//   frame   = relief frame with twining cherry branches, plum wood palette
// Writes web/public/art/skins/sakura-blossom/ (pieces, light, dark, frame, preview, skin.json).
// Run from the repo root: node docs/design/art/tools/gen-sakura-final.mjs   then   node docs/design/art/tools/verify-skin.mjs sakura-blossom
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { PIECE_ORDER, pieceC } from './sakura-lib.mjs';
import { washi, linen, relief, FRAMES, holeClear } from './sakura-texture-lib.mjs';

const ID = 'sakura-blossom';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const dir = path.join(root, 'web', 'public', 'art', 'skins', ID);
const save = (rel, c) => {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

const pieces = {};
for (const side of ['w', 'b']) for (const t of PIECE_ORDER) pieces[side + t] = pieceC(t, side);
for (const [k, c] of Object.entries(pieces)) save(`pieces/${k}.png`, c);
const light = washi();
const dark = linen();
const frame = relief(FRAMES.soft);
if (!holeClear(frame)) throw new Error('frame hole is not transparent');
save('light.png', light);
save('dark.png', dark);
save('frame.png', frame);

// shop preview, 180x180: the top-left corner of the framed board, 4x4 squares, four pieces
const preview = new Canvas(180, 180);
for (let r = 0; r < 4; r++) for (let f = 0; f < 4; f++) preview.blit((r + f) % 2 === 0 ? light : dark, 20 + f * 40, 20 + r * 40);
for (const [k, f, r] of [['bk', 0, 0], ['bq', 1, 1], ['wn', 2, 1], ['wp', 1, 2], ['wk', 3, 3]]) preview.blit(pieces[k], 20 + f * 40, 20 + r * 40);
for (let y = 0; y < 180; y++) for (let x = 0; x < 180; x++) if (frame.get(x, y)[3] > 0) preview.set(x, y, frame.get(x, y));
save('preview.png', preview);

// board tokens: the flat average of each tile, plus highlight colours that read on both squares
const avg = (c) => {
  const s = [0, 0, 0];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) c.get(x, y).slice(0, 3).forEach((v, i) => (s[i] += v));
  return '#' + s.map((v) => Math.round(v / (c.w * c.h)).toString(16).padStart(2, '0')).join('');
};
const manifest = {
  id: ID,
  rarity: 'common',
  baseTheme: 'light',
  pieces: true,
  tiles: true,
  board: {
    '--sq-light': avg(light),
    '--sq-dark': avg(dark),
    '--sq-sel': '#8fd4a8',
    '--last-light': '#fff0a8',
    '--last-dark': '#e9c46a',
    '--board-frame': `url('/art/skins/${ID}/frame.png')`,
  },
  fx: [],
  preview: 'preview.png',
};
fs.writeFileSync(path.join(dir, 'skin.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('wrote', dir, manifest.board);
