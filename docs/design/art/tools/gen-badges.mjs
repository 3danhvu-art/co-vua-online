// Ability badges (11) and weather icons (3) in the "sticker" style of the move-judgement icons:
// dark ink outline + cream outer ring, saturated 3-tone fills, light from the left.
//   24x24: web/public/art/icons/<code>.png         (desktop, 2x squares)
//   12x12: web/public/art/icons/small/<code>.png   (phone, 1x squares; abilities only)
// Colour = ability category (buff green, turn blue, attack red, range gold); the SHAPE names the ability.
// Run from the repo root: node docs/design/art/tools/gen-badges.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { circle, ellipse, rect, poly, capsule, drawLayer } from './vector.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const art = path.join(root, 'web', 'public', 'art');
const save = (rel, c) => {
  const f = path.join(art, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

export const INK = '#251a28'; // same ink and ring as art/analysis/*.png
export const RING = '#f6e8c5';
const T = (H, B, S) => ({ H, B, S, o: INK });
const TONES = {
  green: T('#c9f7b4', '#7fd18b', '#3f9a5a'),
  blue: T('#d5edff', '#659dfa', '#315fcf'),
  red: T('#ffb09c', '#ee5a4a', '#a82a3a'),
  gold: T('#fff1b6', '#ffd56f', '#e09a2c'),
  cream: T('#fffaf0', '#fff1d0', '#e8d4a8'),
  wood: T('#e0b078', '#b9763e', '#7e4a26'),
  soil: T('#a07a5e', '#76523c', '#4e3428'),
  iron: T('#eee9f6', '#b9b0c8', '#867c9a'),
  fire: T('#ffe27a', '#ff8a2a', '#e0521a'),
  ice: T('#f2fbff', '#a9daf2', '#5fa8e0'),
  void: T('#8a5ad0', '#5a38a0', '#3a2470'),
  violet: T('#f3e6ff', '#c58cff', '#8a43e0'),
  rock: T('#9a8aa8', '#6e5e80', '#463a58'),
};

// ---------------- 24x24 sticker (geometry) ----------------
// fill area is the 18x18 box at (3,3): ink outline 1px outside it, cream ring 2px outside that.
function ring(c, r) {
  const solid = [];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (c.get(x, y)[3] > 0) solid.push([x, y]);
  const out = [];
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (c.get(x, y)[3] > 0) continue;
      if (solid.some(([sx, sy]) => (sx - x) ** 2 + (sy - y) ** 2 <= r * r + 1)) out.push([x, y]);
    }
  for (const [x, y] of out) c.set(x, y, RING);
}
const chev = (y) => poly([[50, y], [96, y + 40], [96, y + 58], [50, y + 18], [4, y + 58], [4, y + 40]]);
const GLYPH = {
  shield: [
    { add: [poly([[4, 6], [50, 0], [96, 6], [96, 48], [82, 74], [50, 100], [18, 74], [4, 48]])], tones: TONES.blue },
    { add: [rect(42, 16, 58, 80), rect(24, 34, 76, 50)], tones: TONES.cream, flat: true, outline: 0 },
  ],
  break: [
    { add: [capsule(16, 94, 60, 44, 16)], tones: TONES.wood },
    { add: [poly([[34, 10], [92, 30], [82, 62], [24, 42]])], tones: TONES.red },
  ],
  jump: [
    { add: [rect(34, 70, 60, 100, 3)], tones: TONES.iron },
    { add: [(u, v) => v <= 66 && Math.hypot(u - 44, v - 66) <= 42 && Math.hypot(u - 44, v - 66) >= 26, poly([[56, 56], [100, 56], [78, 90]])], tones: TONES.gold },
  ],
  boom: [
    { add: [capsule(60, 36, 76, 22, 9)], tones: TONES.cream, outline: 1 },
    { add: [circle(42, 62, 34)], line: [], tones: TONES.rock },
    { add: [rect(26, 24, 58, 36, 3)], tones: TONES.red, outline: 1 },
    { add: [circle(28, 52, 6)], tones: TONES.cream, flat: true, outline: 0 },
    { add: [poly([[84, 0], [89, 9], [98, 14], [89, 19], [84, 28], [79, 19], [70, 14], [79, 9]])], tones: TONES.gold, outline: 1 },
  ],
  confident: [
    { add: [chev(40)], tones: TONES.green },
    { add: [chev(2)], tones: TONES.green },
  ],
  zombie: [
    { add: [ellipse(50, 100, 54, 20)], tones: TONES.soil },
    { add: [rect(30, 54, 70, 92, 6), capsule(18, 62, 8, 44, 13)], tones: TONES.red },
    { add: [capsule(34, 52, 34, 16, 13)], tones: TONES.red },
    { add: [capsule(50, 52, 50, 6, 13)], tones: TONES.red },
    { add: [capsule(66, 52, 66, 14, 13)], tones: TONES.red },
    { add: [rect(24, 98, 76, 100)], tones: TONES.soil, outline: 0 },
  ],
  castle: [
    { add: [rect(16, 36, 84, 98, 4), rect(16, 6, 34, 42, 3), rect(41, 6, 59, 42, 3), rect(66, 6, 84, 42, 3)], line: [rect(38, 62, 62, 100, 12)], tones: TONES.blue },
  ],
  struggle: [
    { add: [poly([[4, 32], [28, 58], [50, 18], [72, 58], [96, 32], [88, 88], [12, 88]])], tones: TONES.blue },
    { add: [circle(6, 30, 8), circle(50, 14, 9), circle(94, 30, 8)], tones: TONES.cream, flat: true },
    { add: [rect(12, 72, 88, 92, 3)], tones: TONES.gold },
  ],
  quick: [
    { add: [poly([[62, 0], [18, 56], [44, 56], [30, 100], [86, 38], [58, 38], [80, 0]])], tones: TONES.gold },
  ],
  fear: [
    {
      add: [circle(50, 42, 38), rect(12, 42, 88, 88), circle(25, 86, 13), circle(50, 86, 13), circle(75, 86, 13)],
      cut: [poly([[32, 100], [38, 86], [44, 100]]), poly([[56, 100], [62, 86], [68, 100]])],
      line: [ellipse(35, 42, 7, 10), ellipse(65, 42, 7, 10), ellipse(50, 68, 8, 9)],
      tones: TONES.green,
    },
  ],
  bash: [
    { add: [poly([[0, 36], [40, 36], [40, 12], [78, 50], [40, 88], [40, 64], [0, 64]])], tones: TONES.red },
    { add: [rect(84, 8, 100, 92, 3)], tones: TONES.iron },
  ],
  ice: [
    { add: [capsule(6, 50, 94, 50, 18), capsule(28, 12, 72, 88, 18), capsule(72, 12, 28, 88, 18), circle(50, 50, 18)], tones: TONES.ice },
    { add: [circle(50, 50, 9)], tones: TONES.cream, flat: true, outline: 0 },
  ],
  lava: [
    { add: [poly([[2, 98], [34, 34], [66, 34], [98, 98]])], tones: TONES.rock },
    { add: [ellipse(50, 34, 21, 9), capsule(43, 36, 41, 70, 10), capsule(60, 36, 62, 58, 9)], tones: TONES.fire },
    { add: [circle(36, 16, 9), circle(50, 8, 9), circle(64, 17, 8)], tones: TONES.fire },
  ],
  portal: [
    { add: [ellipse(50, 50, 38, 48)], tones: TONES.violet },
    { add: [ellipse(50, 50, 24, 36)], tones: TONES.void },
    { add: [ellipse(50, 50, 10, 18)], tones: TONES.cream, outline: 1 },
    { add: [poly([[88, 8], [91, 15], [98, 18], [91, 21], [88, 28], [85, 21], [78, 18], [85, 15]])], tones: TONES.cream, flat: true, outline: 0 },
  ],
};
function big(code) {
  const c = new Canvas(24, 24);
  for (const layer of GLYPH[code]) drawLayer(c, { outline: 1, ...layer }, { box: [3, 3, 18, 18] });
  ring(c, 2);
  return c;
}

// ---------------- 12x12 sticker (hand-pixelled, 8x8 fill) ----------------
// h b s = category light/base/shadow, k ink, c cream, g gold, w wood, W dark wood, d soil, D dark soil, y/Y yellow
const SMALL = {
  shield: ['hhhbbbbb', 'hhhbbbbs', 'hcchbbbs', 'hchhbbbs', '.hhbbbs.', '.hhbbbs.', '..hbbs..', '...bs...'],
  break: ['hhbbbbss', 'hhbbbbss', 'hhbbbbss', '...wW...', '...wW...', '...wW...', '...wW...', '...wW...'],
  jump: ['..hhbb..', '.hhbbbs.', 'hhb..bbs', 'hb....bs', 'hb.ii.bs', 'hb.ii.bs', 'hs.iI.bs', 'hs.iI.bs'],
  boom: ['....cyy.', '...c....', '..bbbb..', '.qrrrrR.', 'qqrrrrRR', 'qrrrrrRR', 'qrrrrrRR', '.RRRRRR.'],
  confident: ['...hb...', '..hhbb..', '.hhhbbs.', 'hhhhbbss', '..hhbb..', '..hhbb..', '..hhbb..', '..hhbb..'],
  zombie: ['.b.b.b..', '.b.b.bb.', 'hbbbbbbs', 'hbbbbbbs', '.hbbbbs.', 'dddddddd', 'DDDDDDDD', 'DDDDDDDD'],
  castle: ['bb.bb.bb', 'hbbbbbbs', 'hbbbbbbs', 'hbbkkbbs', 'hbbkkbbs', 'hbbkkbbs', 'hbbkkbbs', 'ssssssss'],
  struggle: ['h..bb..s', 'hb.bb.bs', 'hhbbbbbs', 'hhhbbbbs', 'hbbbbbbs', 'gggggggG', 'GGGGGGGG', '........'],
  quick: ['....hbbs', '...hbbs.', '..hbbs..', '.hbbbbbs', '...bbbs.', '..bbs...', '..bs....', '.b......'],
  fear: ['..hhbb..', '.hhbbbbs', 'hhkhbkbs', 'hhkhbkbs', 'hhhbbbbs', 'hhhbkbbs', 'hbbbbbbs', 'hb.bb.bs'],
  bash: ['....h..w', '....hb.w', 'hhhhbbbw', 'hhbbbbbw', 'hhbbbbbw', '....sb.w', '....s..w', '.......w'],
};
const SMALL_CAT = { shield: 'blue', break: 'red', jump: 'gold', boom: 'red', confident: 'green', zombie: 'red', castle: 'blue', struggle: 'blue', quick: 'gold', fear: 'green', bash: 'red' };
function small(code) {
  const t = TONES[SMALL_CAT[code]];
  const key = { h: t.H, b: t.B, s: t.S, k: INK, c: '#fffaf0', g: '#ffd56f', G: '#e09a2c', w: TONES.wood.B, W: TONES.wood.S, d: TONES.soil.B, D: TONES.soil.S, y: '#ffe27a', Y: '#e09a2c', i: '#d9d2e6', I: '#867c9a', q: '#9a8aa8', r: '#6e5e80', R: '#463a58' };
  const rows = SMALL[code];
  const c = new Canvas(12, 12);
  rows.forEach((row, y) => {
    if (row.length !== 8) throw new Error(`${code} row ${y} is ${row.length} wide`);
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      if (!key[ch]) throw new Error(`${code}: unknown key ${ch}`);
      c.set(x + 2, y + 2, key[ch]);
    });
  });
  // ink outline (4-neighbour) then 1px cream ring (8-neighbour)
  const solid = (x, y) => x >= 0 && y >= 0 && x < 12 && y < 12 && c.get(x, y)[3] > 0;
  const ink = [];
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (!solid(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => solid(x + dx, y + dy))) ink.push([x, y]);
  for (const [x, y] of ink) c.set(x, y, INK);
  const ringPx = [];
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (!solid(x, y) && [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => solid(x + dx, y + dy)))) ringPx.push([x, y]);
  for (const [x, y] of ringPx) c.set(x, y, RING);
  return c;
}

// ---------------- export ----------------
export const ABILITIES = Object.keys(SMALL);
export const WEATHER = ['ice', 'lava', 'portal'];
const sheet = [];
for (const code of [...ABILITIES, ...WEATHER]) {
  const b = big(code);
  save(`icons/${code}.png`, b);
  sheet.push({ code, big: b.png().toString('base64'), small: null });
}
for (const code of ABILITIES) {
  const s = small(code);
  save(`icons/small/${code}.png`, s);
  sheet.find((e) => e.code === code).small = s.png().toString('base64');
}

// preview page: both sizes, on both board colours, at 1x/2x/6x
const bgs = ['#8a8692', '#5b5865', '#b9d68f', '#84b664'];
const cell = (e, k, z) => `<img src="data:image/png;base64,${e[k]}" style="zoom:${z};image-rendering:pixelated">`;
const html = `<!doctype html><meta charset="utf-8"><title>Badges</title>
<body style="font:13px system-ui;background:#17120f;color:#e8dcc4;margin:16px">
<h2>Ability badges and weather icons (sticker style)</h2>
<p>24x24 desktop (shown 6x), 12x12 phone (shown 12x). Then both sizes at their real scale on the four board squares.</p>
<div style="display:flex;flex-wrap:wrap;gap:10px">${sheet.map((e) => `<div style="text-align:center"><div style="background:#5b5865;padding:6px">${cell(e, 'big', 6)}</div>${e.small ? `<div style="background:#5b5865;padding:6px;margin-top:4px">${cell(e, 'small', 12)}</div>` : ''}${e.code}</div>`).join('')}</div>
<h3>Real size on squares</h3>
<div style="display:flex;gap:0">${bgs.map((bg) => `<div style="background:${bg};padding:8px;display:flex;flex-wrap:wrap;gap:6px;width:240px">${sheet.map((e) => cell(e, 'big', 2)).join('')}</div>`).join('')}</div>
<div style="display:flex;gap:0;margin-top:8px">${bgs.map((bg) => `<div style="background:${bg};padding:8px;display:flex;flex-wrap:wrap;gap:4px;width:240px">${sheet.filter((e) => e.small).map((e) => cell(e, 'small', 1)).join('')}</div>`).join('')}</div>`;
fs.mkdirSync(path.join(root, 'docs', 'design', 'art', 'badges'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs', 'design', 'art', 'badges', 'index.html'), html);
console.log(`wrote ${sheet.length} icons (24px) and ${ABILITIES.length} small icons (12px)`);
