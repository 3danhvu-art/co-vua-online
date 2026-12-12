// Royal Crimson skin (id: royal-crimson), owner brief 2026-12-12: royal court, crimson velvet + gold.
//   pieces  = default silhouettes with gold trim and crimson gems (white = ivory, black = onyx)
//   squares = cream marble (light), crimson velvet (dark)
//   frame   = dark mahogany rail with a gold bead chain, corner rosettes and mid-side gems
// Writes web/public/art/skins/royal-crimson/ (pieces, light, dark, frame, preview, skin.json).
// Run from the repo root: node docs/design/art/tools/gen-royal.mjs   then   node docs/design/art/tools/verify-skin.mjs royal-crimson
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { circle, ellipse, rect, poly, capsule, drawLayer } from './vector.mjs';
import { PIECES, PIECE_ORDER } from './shapes.mjs';
import { rgb, mix, plus, grain, tnoise, gridTile, disc, rail, loop, holeClear, S } from './sakura-texture-lib.mjs';

const ID = 'royal-crimson';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const dir = path.join(root, 'web', 'public', 'art', 'skins', ID);
const save = (rel, c) => {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

// ---------------- palette ----------------
const T = (H, B, S_) => ({ H, B, S: S_ });
export const PAL = {
  body: { w: T('#fffaf0', '#f0e4cc', '#cdb894'), b: T('#46424f', '#1f1c26', '#0f0d14') },
  gold: { w: T('#fff0a0', '#e0b040', '#a8741c'), b: T('#f4d878', '#d0a034', '#94661a') },
  red: { w: T('#e0607e', '#b02a4c', '#801a36'), b: T('#e0607e', '#b02a4c', '#801a36') },
};
const OUT = { w: '#4a2030', b: '#120c14' };
const tone = (kind, side) => ({ ...PAL[kind][side], o: OUT[side] });

// ---------------- pieces ----------------
const P = PIECES;
const body = (t) => ({ kind: 'body', add: P[t].add, cut: P[t].cut, line: P[t].line });
const G = (...add) => ({ kind: 'gold', add, outline: 1 });
const R = (...add) => ({ kind: 'red', add, outline: 1 });
const rim = G(rect(24, 73, 76, 82, 3));
const LAYERS = {
  p: [body('p'), G(rect(32, 41, 68, 49, 4)), R(circle(50, 25, 4.5)), rim],
  r: [body('r'), G(rect(24, 22, 76, 34, 3)), R(rect(46, 46, 54, 62, 3)), rim],
  b: [{ ...body('b'), cut: [] }, R(capsule(64, 16, 49, 40, 7)), G(circle(50, 6, 5)), G(rect(40, 58, 60, 66, 3)), rim],
  n: [body('n'), R(poly([[50, 13], [52, 1], [62, 10], [58, 16]])), G(circle(30, 48, 3.6)), G(rect(29, 66, 76, 73, 2)), rim],
  k: [body('k'), G(rect(43.5, 0, 56.5, 28, 2), rect(32, 6, 68, 18, 2)), R(circle(50, 47, 6)), G(rect(32, 60, 68, 66, 2)), rim],
  q: [body('q'), G(circle(15, 21, 5), circle(33, 18, 5), circle(50, 16, 5), circle(67, 18, 5), circle(85, 21, 5)), G(rect(26, 62, 74, 71, 3)), R(circle(50, 50, 5)), rim],
};
export function piece(type, side) {
  const c = new Canvas(40, 40);
  for (const L of LAYERS[type]) drawLayer(c, { add: L.add, cut: L.cut, line: L.line, tones: tone(L.kind, side), outline: L.outline ?? 2 }, { m: 3 });
  return c;
}

// ---------------- squares ----------------
export const marbleTile = () => {
  const n1 = tnoise(11, 3), n2 = tnoise(12, 7);
  return gridTile(
    (x, y) => {
      const v = n1(x, y) * 0.65 + n2(x, y) * 0.35;
      const c = mix(rgb('#e9dccb'), v < 0.5 ? rgb('#d6c6b3') : rgb('#f6ede0'), Math.abs(v - 0.5) * 1.6);
      return plus(c, grain(x, y, 5));
    },
    (g) => {
      // two faint veins
      for (let i = 0; i < 14; i++) { g[(6 + i) % 40][(3 + Math.round(i * 1.7)) % 40] = rgb('#cdbba4'); g[(25 + i) % 40][(30 - Math.round(i * 1.2) + 40) % 40] = rgb('#d4c3ad'); }
    },
  );
};
export const velvetTile = () => {
  const n1 = tnoise(21, 3), n2 = tnoise(22, 6);
  return gridTile(
    (x, y) => {
      const v = n1(x, y) * 0.6 + n2(x, y) * 0.4;
      let c = mix(rgb('#8c2240'), v < 0.5 ? rgb('#74182f') : rgb('#a23052'), Math.abs(v - 0.5) * 1.5);
      if ((x + y) % 4 === 0) c = plus(c, 7); // woven pile
      return plus(c, grain(x, y, 5));
    },
    () => {},
  );
};

// ---------------- frame: mahogany rail, gold beads, rosettes, gems ----------------
const FRAME = { edge: '#1c0810', bevel: '#d8a838', wood: '#4c1622', grain: '#3c0e1a', inner: '#8a6a24', lip: '#2a0a12' };
const goldTones = { H: '#fff0a0', B: '#e0b040', S: '#a8741c' };
function bead(c, x, y, r) {
  disc(c, x + 1.3, y + 1.6, r + 1, '#1e0812');
  disc(c, x, y, r + 1, '#2a0c14');
  disc(c, x, y, r, goldTones.S);
  disc(c, x - 0.4, y - 0.4, r - 0.7, goldTones.B);
  disc(c, x - 0.9, y - 1, Math.max(0.6, r * 0.35), goldTones.H);
}
function gem(c, x, y, rs, rg) {
  bead(c, x, y, rs);
  disc(c, x, y, rg, '#801a36');
  disc(c, x - 0.3, y - 0.3, rg - 0.8, '#b02a4c');
  c.set(Math.round(x - 1), Math.round(y - 1), '#e0607e');
}
export function royalFrame() {
  const c = rail(FRAME);
  const { pts } = loop(11, 10);
  const corners = [[11, 11], [S - 12, 11], [11, S - 12], [S - 12, S - 12]];
  const mids = [[180, 11], [S - 12, 180], [180, S - 12], [11, 180]];
  const near = (pt, list, d) => list.some(([x, y]) => Math.hypot(pt.x - x, pt.y - y) < d);
  // bead chain
  for (let i = 0; i < pts.length; i += 16) {
    const pt = pts[i];
    if (near(pt, corners, 22) || near(pt, mids, 14)) continue;
    bead(c, pt.x, pt.y, 2.3);
  }
  for (const [x, y] of mids) gem(c, x, y, 5.5, 3.2);
  // corner rosettes: four gold lobes around a crimson gem
  for (const [x, y] of corners) {
    for (const [dx, dy] of [[-4.5, 0], [4.5, 0], [0, -4.5], [0, 4.5]]) bead(c, x + dx, y + dy, 3.4);
    gem(c, x, y, 4.6, 3);
  }
  for (let y = 20; y < S - 20; y++) for (let x = 20; x < S - 20; x++) c.set(x, y, [0, 0, 0, 0]);
  return c;
}

// ---------------- write ----------------
const pieces = {};
for (const side of ['w', 'b']) for (const t of PIECE_ORDER) pieces[side + t] = piece(t, side);
for (const [k, c] of Object.entries(pieces)) save(`pieces/${k}.png`, c);
const light = marbleTile();
const dark = velvetTile();
const frame = royalFrame();
if (!holeClear(frame)) throw new Error('frame hole is not transparent');
save('light.png', light);
save('dark.png', dark);
save('frame.png', frame);

const preview = new Canvas(180, 180);
for (let r = 0; r < 4; r++) for (let f = 0; f < 4; f++) preview.blit((r + f) % 2 === 0 ? light : dark, 20 + f * 40, 20 + r * 40);
for (const [k, f, r] of [['bk', 0, 0], ['bq', 1, 1], ['wn', 2, 1], ['wp', 1, 2], ['wk', 3, 3]]) preview.blit(pieces[k], 20 + f * 40, 20 + r * 40);
for (let y = 0; y < 180; y++) for (let x = 0; x < 180; x++) if (frame.get(x, y)[3] > 0) preview.set(x, y, frame.get(x, y));
save('preview.png', preview);

const avg = (c) => {
  const s = [0, 0, 0];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) c.get(x, y).slice(0, 3).forEach((v, i) => (s[i] += v));
  return '#' + s.map((v) => Math.round(v / (c.w * c.h)).toString(16).padStart(2, '0')).join('');
};
const manifest = {
  id: ID,
  rarity: 'rare',
  baseTheme: 'dark',
  pieces: true,
  tiles: true,
  board: {
    '--sq-light': avg(light),
    '--sq-dark': avg(dark),
    '--sq-sel': '#e0b040',
    '--last-light': '#f4dc8a',
    '--last-dark': '#c8902a',
    '--board-frame': `url('/art/skins/${ID}/frame.png')`,
  },
  fx: [],
  preview: 'preview.png',
};
fs.writeFileSync(path.join(dir, 'skin.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('wrote', dir);
