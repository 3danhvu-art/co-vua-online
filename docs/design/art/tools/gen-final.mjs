// Final art set, "template" style chosen by the owner (2026-12-09):
// chunky rounded pieces with a thick outline, light pixel level (40x40 native squares).
// Writes web/public/art/** and docs/design/art/preview.html.
// Run from the repo root: node docs/design/art/tools/gen-final.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, hex } from './pixel.mjs';
import { circle, ring, ellipse, rect, poly, capsule, fit, drawLayer } from './vector.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const art = path.join(root, 'web', 'public', 'art');
const save = (rel, c) => {
  const f = path.join(art, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

// ---------------- palette ----------------
export const INK = '#3a2a1c';
const T = (H, B, S, o = INK) => ({ H, B, S, o });
export const TONES = {
  pieceW: T('#fffdf6', '#f0e6cc', '#d2c3a0', '#35302a'),
  pieceB: T('#7a7e88', '#4a4d55', '#34363c', '#141518'),
  ivory: T('#fffdf6', '#f0e6cc', '#d2c3a0'),
  honey: T('#ffe9a6', '#f2c14e', '#c8902a'),
  ice: T('#f2fbff', '#a9daf2', '#6fb4d8'),
  stone: T('#eee6d6', '#cfc3ae', '#a89a82'),
  wood: T('#c99a66', '#9a6a3e', '#6e4627'),
  darkwood: T('#6e4627', '#5c3a22', '#432a18'),
  lava: T('#ffd27a', '#ff8a2a', '#e0521a'),
  cloud: T('#ffffff', '#eef2f6', '#c8d2dc'),
  greenL: T('#d4ebb0', '#b9d68f', '#93bd6a'),
  greenD: T('#a3cc82', '#84b664', '#679a4b'),
};
export const THEMES = {
  day: { bg: '#f3e9d6', light: '#b9d68f', dark: '#84b664', frame: { edge: '#2a1a10', bevel: '#c08a56', wood: '#8a5a34', grain: '#7a4e2c', inner: '#5c3a22', lip: '#3a2416' } },
  night: { bg: '#17120f', light: '#8a8692', dark: '#5b5865', frame: { edge: '#0b0806', bevel: '#a7834a', wood: '#4a3620', grain: '#3e2c1a', inner: '#6b4f2c', lip: '#1c140c' } },
};

// ---------------- pieces (geometry in 0..100) ----------------
const BASE = [rect(17, 80, 83, 93, 5), rect(24, 73, 76, 82, 3)];
const sw = 4; // detail stroke width (units) at 40px ≈ 1.6px
export const PIECES = {
  p: { add: [circle(50, 27, 13), rect(32, 41, 68, 49, 4), poly([[40, 48], [60, 48], [62, 58], [67, 68], [72, 75], [28, 75], [33, 68], [38, 58]]), ...BASE] },
  r: {
    add: [rect(24, 12, 37, 28, 2), rect(43.5, 12, 56.5, 28, 2), rect(63, 12, 76, 28, 2), rect(24, 22, 76, 34, 3), poly([[30, 33], [70, 33], [73, 75], [27, 75]]), ...BASE],
    line: [capsule(28, 34, 72, 34, sw)],
  },
  b: {
    add: [circle(50, 42, 19), poly([[50, 5], [67, 34], [33, 34]]), rect(40, 58, 60, 66, 3), poly([[38, 65], [62, 65], [68, 75], [32, 75]]), ...BASE],
    cut: [capsule(64, 16, 49, 40, 7)],
  },
  n: {
    add: [
      poly([[50, 14], [55, 3], [62, 13], [72, 22], [79, 37], [81, 54], [78, 68], [75, 76], [29, 76], [32, 67], [41, 59], [47, 53], [42, 52], [33, 55], [23, 57], [15, 52], [14, 45], [19, 38], [29, 28], [40, 19]]),
      ...BASE,
    ],
    line: [circle(44, 31, 3.6)],
  },
  k: {
    add: [rect(43.5, 0, 56.5, 28, 2), rect(32, 6, 68, 18, 2), ellipse(50, 46, 31, 19), poly([[39, 62], [61, 62], [67, 75], [33, 75]]), ...BASE],
    line: [capsule(50, 29, 50, 63, sw)],
  },
  q: {
    add: [
      poly([[15, 23], [29, 47], [33, 20], [42, 45], [50, 18], [58, 45], [67, 20], [71, 47], [85, 23], [76, 67], [24, 67]]),
      circle(15, 21, 6), circle(33, 18, 6), circle(50, 16, 6), circle(67, 18, 6), circle(85, 21, 6),
      rect(26, 62, 74, 71, 3), poly([[34, 70], [66, 70], [70, 76], [30, 76]]), ...BASE,
    ],
    line: [capsule(26, 63, 74, 63, sw)],
  },
};
export const PIECE_ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];
export function pieceSprite(type, side) {
  return drawLayer(new Canvas(40, 40), { ...PIECES[type], tones: side === 'w' ? TONES.pieceW : TONES.pieceB, outline: 2 }, { m: 3 });
}
// a piece shape placed inside another illustration's 0..100 space
const placed = (type, box) => ({
  add: PIECES[type].add.map((f) => fit(f, box)),
  cut: (PIECES[type].cut || []).map((f) => fit(f, box)),
  line: (PIECES[type].line || []).map((f) => fit(f, box)),
});

// ---------------- board ----------------
function tile(col) {
  const c = new Canvas(40, 40);
  c.rect(0, 0, 39, 39, col);
  return c;
}
function frame(th) {
  const S = 360;
  const F = 20;
  const p = th.frame;
  const c = new Canvas(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (d >= F) continue;
      let col;
      if (d === 0 || d >= 18) col = p.edge;
      else if (d <= 2) col = p.bevel;
      else if (d <= 14) {
        // wood grain runs along each side
        const along = d === Math.min(x, S - 1 - x) ? y : x;
        const n = Math.abs(Math.sin(along * 0.37 + d * 2.1) * 43758.5453) % 1;
        col = n < 0.12 ? p.grain : p.wood;
      } else if (d === 15) col = p.inner;
      else col = p.lip;
      c.set(x, y, col);
    }
  // brass studs in the corners
  for (const [gx, gy] of [[10, 10], [S - 11, 10], [10, S - 11], [S - 11, S - 11]])
    drawLayer(c, { add: [circle(50, 50, 40)], tones: TONES.honey, outline: 1 }, { box: [gx - 4, gy - 4, 9, 9] });
  return c;
}

// ---------------- cards (48x64) ----------------
const CARD_BG = { teleport: '#cfeccf', shield: '#ffe7a3', freeze: '#d3ebf7', revive: '#f9d8c4' };
function cardChrome(windowColor) {
  const c = new Canvas(48, 64);
  // outline with rounded corners
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 48; x++) {
      const cx = Math.min(Math.max(x, 3), 44);
      const cy = Math.min(Math.max(y, 3), 60);
      if ((x - cx) ** 2 + (y - cy) ** 2 <= 10) c.set(x, y, INK);
    }
  for (let y = 2; y < 62; y++)
    for (let x = 2; x < 46; x++) {
      const cx = Math.min(Math.max(x, 4), 43);
      const cy = Math.min(Math.max(y, 4), 59);
      if ((x - cx) ** 2 + (y - cy) ** 2 <= 4) c.set(x, y, '#fbf3e1');
    }
  c.rect(4, 2, 43, 2, '#fffdf6');
  c.rect(4, 61, 43, 61, '#e2cfa8');
  const plate = (x0, y0, x1, y1, fill) => {
    c.rect(x0 - 1, y0 - 1, x1 + 1, y1 + 1, INK);
    c.rect(x0, y0, x1, y1, fill);
  };
  plate(7, 8, 40, 41, windowColor);
  plate(7, 46, 40, 52, '#f3e3c3');
  plate(7, 56, 40, 59, '#f3e3c3');
  return c;
}
const ART = {
  teleport: [
    { add: [rect(6, 54, 44, 92, 5)], tones: TONES.greenL, outline: 1 },
    { add: [rect(56, 8, 94, 46, 5)], tones: TONES.greenD, outline: 1 },
    { ...placed('p', [10, 50, 40, 92]), tones: TONES.ivory, outline: 1 },
    {
      add: [
        ...Array.from({ length: 12 }, (_, i) => {
          const a0 = Math.PI + (i / 12) * (Math.PI / 2);
          const a1 = Math.PI + ((i + 1) / 12) * (Math.PI / 2);
          return capsule(56 + 30 * Math.cos(a0), 52 + 30 * Math.sin(a0), 56 + 30 * Math.cos(a1), 52 + 30 * Math.sin(a1), 8);
        }),
        poly([[50, 12], [50, 34], [66, 23]]),
      ],
      tones: TONES.honey, outline: 1,
    },
  ],
  shield: [
    { add: [poly([[14, 8], [86, 8], [86, 48], [50, 94], [14, 48]])], tones: TONES.honey, outline: 2 },
    { add: [poly([[25, 19], [75, 19], [75, 46], [50, 80], [25, 46]])], tones: TONES.ivory, outline: 1 },
    { add: [circle(50, 42, 10)], tones: TONES.honey, outline: 1 },
  ],
  freeze: [
    {
      add: [
        ...[0, 60, 120, 180, 240, 300].flatMap((deg) => {
          const a = (deg * Math.PI) / 180 - Math.PI / 2;
          const p = (r) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
          const br = (r, s) => {
            const [bx, by] = p(r);
            return [-1, 1].map((k) => capsule(bx, by, bx + s * Math.cos(a + k * 1.05), by + s * Math.sin(a + k * 1.05), 7));
          };
          return [capsule(50, 50, ...p(42), 9), ...br(24, 15), ...br(36, 9)];
        }),
      ],
      tones: TONES.ice, outline: 1,
    },
    { add: [circle(50, 50, 10)], tones: TONES.cloud, outline: 1 },
  ],
  revive: [
    { add: [ring(50, 48, 44, 8)], tones: TONES.honey, outline: 1 },
    { ...placed('p', [24, 18, 76, 96]), tones: TONES.ivory, outline: 1 },
    ...[[14, 16], [86, 22], [84, 80], [14, 78]].map(([x, y]) => ({
      add: [poly([[x, y - 9], [x + 3, y - 3], [x + 9, y], [x + 3, y + 3], [x, y + 9], [x - 3, y + 3], [x - 9, y], [x - 3, y - 3]])],
      tones: TONES.honey, outline: 1,
    })),
  ],
};
function card(code) {
  const c = cardChrome(CARD_BG[code]);
  const ill = new Canvas(34, 34);
  for (const layer of ART[code]) drawLayer(ill, layer, { m: 1 });
  c.blit(ill, 7, 8);
  return c;
}
function cardBack() {
  const c = cardChrome('#9a6a3e');
  for (const y of [46, 47, 48, 49, 50, 51, 52, 56, 57, 58, 59]) c.rect(7, y, 40, y, '#9a6a3e');
  const ill = new Canvas(34, 34);
  drawLayer(ill, { add: [circle(50, 50, 46)], tones: TONES.honey, outline: 1 }, { m: 1 });
  drawLayer(ill, { add: [circle(50, 50, 34)], tones: TONES.darkwood, outline: 1, flat: true }, { m: 1 });
  drawLayer(ill, { ...placed('n', [22, 18, 78, 88]), tones: TONES.ivory, outline: 1 }, { m: 1 });
  c.blit(ill, 7, 8);
  return c;
}

// ---------------- icons (24x24) ----------------
const ICONS = {
  range: [
    {
      add: [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([dx, dy]) => {
        const tx = 50 + 46 * dx;
        const ty = 50 + 46 * dy;
        return [capsule(50, 50, 50 + 30 * dx, 50 + 30 * dy, 13), poly([[tx, ty], [tx - 30 * dx, ty], [tx, ty - 30 * dy]])];
      }),
      tones: TONES.honey,
    },
    { add: [rect(34, 34, 66, 66, 5)], tones: TONES.ivory },
  ],
  block: [
    {
      add: [rect(6, 16, 94, 88, 7)],
      line: [capsule(8, 40, 92, 40, 6), capsule(8, 64, 92, 64, 6), capsule(50, 18, 50, 40, 6), capsule(28, 40, 28, 64, 6), capsule(72, 40, 72, 64, 6), capsule(50, 64, 50, 86, 6)],
      tones: TONES.stone,
    },
  ],
  slow: [
    { add: [poly([[26, 16], [74, 16], [55, 50], [74, 84], [26, 84], [45, 50]])], tones: TONES.cloud },
    { add: [poly([[34, 22], [66, 22], [50, 42]]), poly([[50, 60], [68, 80], [32, 80]]), capsule(50, 42, 50, 62, 5)], tones: TONES.honey, outline: 0 },
    { add: [rect(16, 4, 84, 18, 5), rect(16, 82, 84, 96, 5)], tones: TONES.wood },
  ],
  drag: [
    {
      add: [circle(50, 42, 36), rect(28, 58, 72, 94, 8)],
      line: [circle(35, 46, 10), circle(65, 46, 10), poly([[50, 58], [43, 70], [57, 70]]), capsule(41, 78, 41, 92, 5), capsule(59, 78, 59, 92, 5)],
      tones: TONES.ivory,
    },
  ],
  fur: [
    { add: [poly([[30, 12], [70, 12], [95, 36], [84, 54], [72, 45], [72, 92], [28, 92], [28, 45], [16, 54], [5, 36]])], tones: TONES.ice },
    { add: [circle(36, 16, 11), circle(50, 13, 11), circle(64, 16, 11), circle(10, 44, 10), circle(90, 44, 10), rect(24, 80, 76, 97, 7)], tones: TONES.cloud },
    { add: [circle(50, 40, 5), circle(50, 58, 5)], tones: TONES.honey, outline: 0 },
  ],
  boots: [
    { add: [poly([[2, 97], [6, 62], [16, 76], [22, 42], [34, 70], [40, 97]])], tones: TONES.lava },
    { add: [poly([[34, 8], [66, 8], [66, 54], [90, 60], [97, 78], [97, 92], [34, 92]])], tones: TONES.wood },
    { add: [rect(30, 4, 70, 22, 5)], tones: TONES.honey },
    { add: [rect(32, 84, 98, 97, 4)], tones: TONES.darkwood, flat: true },
  ],
  blizzard: [
    { add: [circle(28, 42, 20), circle(52, 32, 25), circle(74, 44, 19), rect(10, 42, 90, 62, 10)], tones: TONES.cloud },
    ...[[22, 82], [50, 90], [78, 80]].map(([x, y]) => ({ add: [capsule(x - 9, y, x + 9, y, 8), capsule(x, y - 9, x, y + 9, 8)], tones: TONES.ice })),
  ],
};
function icon(code) {
  const c = new Canvas(24, 24);
  for (const layer of ICONS[code]) drawLayer(c, { outline: 1, ...layer }, { m: 1 });
  return c;
}

// ---------------- export ----------------
const pieces = {};
for (const side of ['w', 'b'])
  for (const t of PIECE_ORDER) {
    pieces[side + t] = pieceSprite(t, side);
    save(`pieces/${side + t}.png`, pieces[side + t]);
  }
const boards = {};
for (const [id, th] of Object.entries(THEMES)) {
  const dir = id === 'night' ? 'board' : 'board/day'; // night is the default theme
  const b = { light: tile(th.light), dark: tile(th.dark), frame: frame(th) };
  for (const k of ['light', 'dark', 'frame']) save(`${dir}/${k}.png`, b[k]);
  boards[id] = b;
}
const cards = {};
for (const code of Object.keys(CARD_BG)) save(`cards/${code}.png`, (cards[code] = card(code)));
save('cards/back.png', (cards.back = cardBack()));
const icons = {};
for (const code of Object.keys(ICONS)) save(`icons/${code}.png`, (icons[code] = icon(code)));

// ---------------- preview ----------------
const START = ['rnbqkbnr', 'pppppppp', '........', '........', '....P...', '........', 'PPPP.PPP', 'RNBQKBNR'];
function boardImg(b, framed) {
  const off = framed ? 20 : 0;
  const c = new Canvas(320 + 2 * off, 320 + 2 * off);
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      c.blit((r + f) % 2 === 0 ? b.light : b.dark, off + f * 40, off + r * 40);
      const ch = START[r][f];
      if (ch !== '.') c.blit(pieces[(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()], off + f * 40, off + r * 40);
    }
  if (framed) c.blit(b.frame, 0, 0);
  return c;
}
const b64 = (c) => 'data:image/png;base64,' + c.png().toString('base64');
const img = (c, s) => `<img class="px" style="width:${c.w * s}px" src="${b64(c)}">`;
const fig = (c, s, label, bg) => `<figure style="background:${bg}">${img(c, s)}<figcaption>${label}</figcaption></figure>`;
let html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WeirdChess art set</title><style>
body{margin:0;background:#efe4cf;color:#3a2a1c;font:14px/1.5 system-ui,sans-serif;padding:24px}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:28px 0 8px}
.px{image-rendering:pixelated;display:block}.row{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}
figure{margin:0;text-align:center;border-radius:6px;padding:6px}figcaption{font-size:11px;opacity:.7;margin-top:2px}
.night{background:#17120f;color:#e8dcc4;padding:16px;border-radius:10px}
</style>
<h1>WeirdChess art set</h1><p>Template style, 40×40 squares. Generated by docs/design/art/tools/gen-final.mjs.</p>
<h2>Night theme (default, board/): phone board without frame at 1×, desktop board with frame at 2×</h2>
<div class="night row">${img(boardImg(boards.night, false), 1)}${img(boardImg(boards.night, true), 2)}</div>
<h2>Pieces at 2×</h2><div class="row">${['w', 'b'].map((s) => PIECE_ORDER.map((t, i) => fig(pieces[s + t], 2, s + t, i % 2 ? THEMES.day.dark : THEMES.day.light)).join('')).join('')}</div>
<h2>Cards 48×64 at 2× and 1×</h2><div class="row">${[...Object.keys(CARD_BG), 'back'].map((k) => fig(cards[k], 2, k, 'transparent')).join('')}</div>
<div class="row">${[...Object.keys(CARD_BG), 'back'].map((k) => fig(cards[k], 1, k, 'transparent')).join('')}</div>
<h2>Icons 24×24 at 3× and 1×</h2><div class="row">${Object.keys(icons).map((k) => fig(icons[k], 3, k, '#fbf3e1')).join('')}</div>
<div class="row">${Object.keys(icons).map((k) => fig(icons[k], 1, k, '#fbf3e1')).join('')}</div>
<h2>Day theme (option in settings, board/day/)</h2>
<div class="row">${img(boardImg(boards.day, false), 1)}${img(boardImg(boards.day, true), 2)}</div>
</html>`;
fs.writeFileSync(path.join(root, 'docs', 'design', 'art', 'preview.html'), html);
console.log('exported to', art);
