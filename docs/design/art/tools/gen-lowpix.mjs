// Round 3: low-pixel pieces (20x20 native, shown at 2x = 40px per square),
// hand-drawn pixel maps, ivory vs dark grey, on the two board themes from the owner's references.
// Run: node docs/design/art/tools/gen-lowpix.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, hex } from './pixel.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'lowpix');
fs.mkdirSync(outDir, { recursive: true });
const N = 20;

// o = outline, H = highlight, B = body, S = shadow, . = transparent
// Symmetric pieces list only the centred content of each row.
const BASE = ['oHBBBBBBBBSo', 'oooooooooooooo', 'oHBBBBBBBBBBSo', 'oooooooooooooo']; // rows 15-18
const SYM = {
  p: { top: 3, rows: ['oooo', 'oHBBSo', 'oHBBBBSo', 'oHBBBBSo', 'oHBBSo', 'ooHBBSoo', 'oHHBBBSo', 'ooHBBSoo', 'oHBBSo', 'oHBBSo', 'oHBBBBSo', 'oHBBBBSo'] },
  r: {
    top: 1,
    rows: ['ooo.oooo.ooo', 'oHo.oHSo.oSo', 'oHoooHSoooSo', 'oHHBBBBBBSSo', 'oooooooooooo',
      'oHBBBBBBSo', 'oHBBBBBBSo', 'oHBBBBBBSo', 'oHBBBBBBSo', 'oHBBBBBBSo', 'oHBBBBBBSo', 'oHBBBBBBSo', 'oHBBBBBBSo', 'oooooooooooo'],
  },
  b: {
    top: 1,
    rows: ['oo', 'oHSo', 'oooo', 'oHBBSo', 'oHBBBoSo', 'oHBBoBSo', 'oHBoBBSo', 'oHBBBBSo', 'oHBBSo', 'oooooooo', 'oHBBSo', 'oHBBSo', 'oHBBBBSo', 'oHBBBBSo'],
  },
  q: {
    top: 1,
    rows: ['o.o.oo.o.o', 'oHoHBBSoSo', 'oHBBBBBBSo', 'oooooooooo', 'oHBBBBSo', 'oHBBSo', 'oHBBSo', 'oHBBBBSo', 'oooooooooo', 'oHBBSo', 'oHBBSo', 'oHBBBBSo', 'oHBBBBSo', 'oHBBBBBBSo'],
  },
  k: {
    top: 0,
    rows: ['oooo', 'ooHSoo', 'oHHSSo', 'ooHSoo', 'oHSo', 'oooooooooo', 'oHBBBBBBSo', 'oHBBBBBBSo', 'oHBBBBSo', 'oooooooooo', 'oHBBSo', 'oHBBSo', 'oHBBBBSo', 'oHBBBBSo', 'oHBBBBBBSo'],
  },
};
// knight faces left: full 20-char rows from row 1
const KNIGHT = [
  '.........oo.........',
  '........oHSo........',
  '......ooHBBSo.......',
  '.....oHHBBBBSo......',
  '....oHHBBoBBBSo.....',
  '...oHHBBBBBBBBSo....',
  '..oHHBBBBBBBBBBSo...',
  '.oHHBBBBooHBBBBSo...',
  '.oHBBBoo.oHBBBBSo...',
  '..oooo..oHBBBBBSo...',
  '.......oHBBBBBBSo...',
  '......oHBBBBBBBSo...',
  '.....oHBBBBBBBBSo...',
  '....oHBBBBBBBBBSo...',
];

function grid(type) {
  const g = Array.from({ length: N }, () => '.'.repeat(N));
  const put = (y, content) => {
    if (content.length % 2) throw new Error(`${type} row ${y}: odd width`);
    const lead = (N - content.length) / 2;
    g[y] = '.'.repeat(lead) + content + '.'.repeat(lead);
  };
  if (type === 'n') KNIGHT.forEach((row, i) => {
    if (row.length !== N) throw new Error(`knight row ${i} has ${row.length} chars`);
    g[1 + i] = row;
  });
  else SYM[type].rows.forEach((row, i) => put(SYM[type].top + i, row));
  BASE.forEach((row, i) => put(15 + i, row));
  return g;
}

export const LOWPIX_PALETTE = {
  w: { o: '#2b2118', H: '#fffaf0', B: '#efe2c2', S: '#c9b38a' }, // ivory (kept from the references)
  b: { o: '#0c0d10', H: '#6b6f7b', B: '#3a3d46', S: '#24262d' }, // dark grey (replaces purple)
};
function piece(type, side) {
  const c = new Canvas(N, N);
  const pal = LOWPIX_PALETTE[side];
  grid(type).forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && c.set(x, y, pal[ch])));
  return c;
}

function tile(col, edge) {
  const c = new Canvas(N, N);
  c.rect(0, 0, N - 1, N - 1, col);
  if (edge) {
    c.rect(0, N - 1, N - 1, N - 1, edge);
  }
  return c;
}

const THEMES = [
  {
    id: 'dark', name: 'Nền ảnh 1 · tối, đấu trường', bg: '#17120f', text: '#e8dcc4', frame: ['#0b0806', '#6b4f2c', '#a7834a', '#3a2a18'],
    light: '#8a8692', dark: '#5b5865',
  },
  {
    id: 'cream', name: 'Nền ảnh 2 · kem, bàn xanh lá', bg: '#f3e9d6', text: '#3a2a1c', frame: ['#3a2416', '#8a5a34', '#b07a4a', '#5c3a22'],
    light: '#b9d68f', dark: '#84b664',
  },
];
const PIECES = ['k', 'q', 'r', 'b', 'n', 'p'];
const POS = ['r..qk..r', 'pp...ppp', '..nb.n..', '...pp...', '.b.P....', '..N.PN..', 'PP...PPP', 'R.BQKB.R'];

function board(th, sprites) {
  const F = 4; // native frame width (8px on phone, desktop only in production)
  const S = 8 * N + 2 * F;
  const c = new Canvas(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (d < F) c.set(x, y, th.frame[d]);
    }
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      c.rect(F + f * N, F + r * N, F + f * N + N - 1, F + r * N + N - 1, (r + f) % 2 === 0 ? th.light : th.dark);
      const ch = POS[r][f];
      if (ch !== '.') c.blit(sprites[(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()], F + f * N, F + r * N);
    }
  return c;
}

const sprites = {};
for (const side of ['w', 'b'])
  for (const t of PIECES) {
    sprites[side + t] = piece(t, side);
    fs.writeFileSync(path.join(outDir, side + t + '.png'), sprites[side + t].png());
  }

const b64 = (c) => 'data:image/png;base64,' + c.png().toString('base64');
const img = (c, s) => `<img class="px" style="width:${c.w * s}px" src="${b64(c)}">`;
let html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WeirdChess · quân ít pixel</title>
<style>body{margin:0;background:#0d0d10;color:#ddd;font:15px/1.5 system-ui,sans-serif;padding:20px}
.px{image-rendering:pixelated;display:block}section{border-radius:12px;padding:20px;margin:20px 0}
h1{font-size:22px;margin:0}h2{font-size:18px;margin:0 0 10px}.row{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}
.cap{font-size:12px;opacity:.7;margin-bottom:4px}.sheet{display:grid;grid-template-columns:repeat(6,auto);gap:6px;justify-content:start}
</style><h1>Quân cờ ít pixel (gốc 20×20, hiển thị 40px)</h1>
<p style="max-width:820px;color:#aaa">Mỗi quân vẽ tay từng pixel, 3 tông + viền. Trắng ngà giữ nguyên, đen đổi từ tím sang xám đen. Cùng một bộ quân đặt trên hai nền lấy từ hai ảnh bạn gửi.</p>`;
for (const th of THEMES) {
  const b = board(th, sprites);
  fs.writeFileSync(path.join(outDir, th.id + '-board.png'), b.png());
  html += `<section style="background:${th.bg};color:${th.text}"><h2>${th.name}</h2><div class="row">
<div><div class="cap">Điện thoại (2×, ô 40px)</div>${img(b, 2)}</div>
<div><div class="cap">Máy tính (4×, ô 80px)</div>${img(b, 4)}</div>
<div><div class="cap">Bộ quân 4× trên ô sáng / tối</div><div class="sheet">${['w', 'b']
    .map((side) => PIECES.map((t, i) => `<div style="background:${(i + (side === 'b' ? 1 : 0)) % 2 ? th.dark : th.light}">${img(sprites[side + t], 4)}</div>`).join(''))
    .join('')}</div></div></div></section>`;
}
html += '</html>';
fs.writeFileSync(path.join(outDir, 'index.html'), html);
console.log('ok');
