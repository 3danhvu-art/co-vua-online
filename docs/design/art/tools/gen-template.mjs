// Round 5: pieces following the owner's template (chunky rounded vector-like set),
// defined as geometry in a 100x100 space and rasterised to pixels at 40 (light pixel) and 20 (stronger pixel).
// Run: node docs/design/art/tools/gen-template.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'template');
fs.mkdirSync(outDir, { recursive: true });

// ---- primitives: (u,v) in 0..100 -> boolean ----
const circle = (cx, cy, r) => (u, v) => (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
const ellipse = (cx, cy, rx, ry) => (u, v) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1;
const rect = (x0, y0, x1, y1, r = 0) => (u, v) => {
  if (u < x0 || u > x1 || v < y0 || v > y1) return false;
  if (!r) return true;
  const cx = Math.min(Math.max(u, x0 + r), x1 - r);
  const cy = Math.min(Math.max(v, y0 + r), y1 - r);
  return (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
};
const poly = (pts) => (u, v) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const capsule = (x0, y0, x1, y1, w) => (u, v) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy)));
  return (u - x0 - t * dx) ** 2 + (v - y0 - t * dy) ** 2 <= (w / 2) ** 2;
};

const BASE = [rect(17, 80, 83, 93, 5), rect(24, 73, 76, 82, 3)];

// add: union, cut: subtracted (outlined gaps), line: detail strokes in outline colour
const PIECES = {
  p: {
    add: [circle(50, 27, 13), rect(32, 41, 68, 49, 4), poly([[40, 48], [60, 48], [62, 58], [67, 68], [72, 75], [28, 75], [33, 68], [38, 58]]), ...BASE],
  },
  r: {
    add: [rect(24, 12, 37, 28, 2), rect(43.5, 12, 56.5, 28, 2), rect(63, 12, 76, 28, 2), rect(24, 22, 76, 34, 3), poly([[30, 33], [70, 33], [73, 75], [27, 75]]), ...BASE],
    line: [[28, 34, 72, 34]],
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
    dot: [circle(44, 31, 3.6)],
  },
  k: {
    add: [rect(43.5, 0, 56.5, 28, 2), rect(32, 6, 68, 18, 2), ellipse(50, 46, 31, 19), poly([[39, 62], [61, 62], [67, 75], [33, 75]]), ...BASE],
    line: [[50, 29, 50, 63]],
  },
  q: {
    add: [
      poly([[15, 23], [29, 47], [33, 20], [42, 45], [50, 18], [58, 45], [67, 20], [71, 47], [85, 23], [76, 67], [24, 67]]),
      circle(15, 21, 6), circle(33, 18, 6), circle(50, 16, 6), circle(67, 18, 6), circle(85, 21, 6),
      rect(26, 62, 74, 71, 3), poly([[34, 70], [66, 70], [70, 76], [30, 76]]), ...BASE,
    ],
    line: [[26, 63, 74, 63]],
  },
};

const TONES = {
  w: { o: '#35302a', H: '#fffdf6', B: '#f0e6cc', S: '#d2c3a0' },
  b: { o: '#141518', H: '#7a7e88', B: '#4a4d55', S: '#34363c' },
};

function rasterise(type, side, R) {
  const def = PIECES[type];
  const m = 1.5 * (R / 20); // margin in px so the outline fits
  const toU = (x) => ((x + 0.5 - m) / (R - 2 * m)) * 100;
  const inAdd = (u, v) => def.add.some((f) => f(u, v)) && !(def.cut || []).some((f) => f(u, v));
  const fill = Array.from({ length: R }, (_, y) => Array.from({ length: R }, (_, x) => inAdd(toU(x), toU(y))));
  const T = R >= 40 ? 2 : 1; // outline thickness
  const strokeW = 160 / R; // detail line width in 0..100 units → about 1.5px
  const lineHit = (u, v) => (def.line || []).some(([a, b, c, d]) => capsule(a, b, c, d, strokeW)(u, v)) || (def.dot || []).some((f) => f(u, v));
  const t = TONES[side];
  const c = new Canvas(R, R);
  const isF = (x, y) => x >= 0 && y >= 0 && x < R && y < R && fill[y][x];
  // row extents for the highlight band
  for (let y = 0; y < R; y++) {
    let x0 = -1;
    let x1 = -1;
    for (let x = 0; x < R; x++) if (fill[y][x]) { if (x0 < 0) x0 = x; x1 = x; }
    for (let x = 0; x < R; x++) {
      if (fill[y][x]) {
        const w = x1 - x0 + 1;
        const k = (x - x0 + 0.5) / w;
        let col = t.B;
        if (w >= 4 && k > 0.14 && k < 0.36) col = t.H;
        if (k > 0.78 || !isF(x, y + 1)) col = t.S;
        if (!isF(x, y - 1) && !isF(x, y + 1)) col = t.B;
        if (lineHit(toU(x), toU(y))) col = t.o;
        c.set(x, y, col);
      } else {
        let near = false;
        for (let dy = -T; dy <= T && !near; dy++)
          for (let dx = -T; dx <= T && !near; dx++) if (dx * dx + dy * dy <= T * T + (T > 1 ? 1 : 0) && isF(x + dx, y + dy)) near = true;
        if (near) c.set(x, y, t.o);
      }
    }
  }
  return c;
}

const THEMES = [
  { name: 'Nền kem, bàn xanh lá', bg: '#f3e9d6', text: '#3a2a1c', frame: ['#3a2416', '#8a5a34', '#b07a4a', '#5c3a22'], light: '#b9d68f', dark: '#84b664' },
  { name: 'Nền tối', bg: '#17120f', text: '#e8dcc4', frame: ['#0b0806', '#6b4f2c', '#a7834a', '#3a2a18'], light: '#8a8692', dark: '#5b5865' },
];
const ORDER = ['k', 'q', 'r', 'b', 'n', 'p'];
const POS = ['r..qk..r', 'pp...ppp', '..nb.n..', '...pp...', '.b.P....', '..N.PN..', 'PP...PPP', 'R.BQKB.R'];
function board(th, sprites, R) {
  const F = R / 5;
  const S = 8 * R + 2 * F;
  const c = new Canvas(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (d < F) c.set(x, y, th.frame[Math.min(3, Math.floor((d * 4) / F))]);
    }
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      c.rect(F + f * R, F + r * R, F + f * R + R - 1, F + r * R + R - 1, (r + f) % 2 === 0 ? th.light : th.dark);
      const ch = POS[r][f];
      if (ch !== '.') c.blit(sprites[(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()], F + f * R, F + r * R);
    }
  return c;
}
const b64 = (c) => 'data:image/png;base64,' + c.png().toString('base64');
const img = (c, s) => `<img class="px" style="width:${c.w * s}px" src="${b64(c)}">`;
let html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WeirdChess · quân theo mẫu</title><style>body{margin:0;background:#0d0d10;color:#ddd;font:15px/1.5 system-ui,sans-serif;padding:20px}
.px{image-rendering:pixelated;display:block}section{border-radius:12px;padding:20px;margin:20px 0}h1{font-size:22px;margin:0}h2{font-size:18px;margin:0 0 10px}
.row{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}.cap{font-size:12px;opacity:.7;margin-bottom:4px}.sheet{display:grid;grid-template-columns:repeat(6,auto);gap:6px;justify-content:start}</style>
<h1>Quân theo mẫu bạn gửi, hai mức pixel</h1>`;
for (const R of [40, 20]) {
  const sprites = {};
  for (const side of ['w', 'b']) for (const t of ORDER) {
    sprites[side + t] = rasterise(t, side, R);
    fs.writeFileSync(path.join(outDir, `${R}-${side}${t}.png`), sprites[side + t].png());
  }
  const k = 40 / R; // phone scale so a square is 40px
  for (const th of THEMES) {
    const b = board(th, sprites, R);
    html += `<section style="background:${th.bg};color:${th.text}"><h2>${R === 40 ? 'Pixel nhẹ (gốc 40×40)' : 'Pixel rõ (gốc 20×20, phóng ×2)'} · ${th.name}</h2><div class="row">
<div><div class="cap">Điện thoại (ô 40px)</div>${img(b, k)}</div><div><div class="cap">Máy tính (ô 80px)</div>${img(b, 2 * k)}</div>
<div><div class="cap">Bộ quân ô 80px</div><div class="sheet">${['w', 'b'].map((side) => ORDER.map((t, i) => `<div style="background:${(i + (side === 'b' ? 1 : 0)) % 2 ? th.dark : th.light}">${img(sprites[side + t], 2 * k)}</div>`).join('')).join('')}</div></div></div></section>`;
  }
}
fs.writeFileSync(path.join(outDir, 'index.html'), html + '</html>');
console.log('ok');
