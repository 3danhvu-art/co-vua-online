// Round 4: 20x20 pieces redrawn as solid silhouettes. Outline and light are computed from
// the silhouette edge (no inner outlines, no vertical stripes). Two finishes: flat and soft.
// Run: node docs/design/art/tools/gen-pieces20.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, hex } from './pixel.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'pieces20');
fs.mkdirSync(outDir, { recursive: true });
const N = 20;

// '#' fill, 'x' crease (drawn in the deep tone), 'e' eye/detail (outline colour), '.' empty.
// Symmetric pieces: centred content per row, starting at row `top`.
const SYM = {
  p: { top: 6, rows: ['####', '######', '######', '######', '####', '########', '####', '######', '######', '########', '##########', '##########'] },
  r: { top: 3, rows: ['##..##..##', '##########', '##########', '########', '########', '########', '########', '########', '########', '########', '##########', '##########', '############', '############', '############'] },
  b: { top: 2, rows: ['##', '##', '####', '####x#', '###x##', '##x###', '######', '####', '########', '####', '####', '######', '######', '########', '##########', '##########'] },
  q: { top: 2, rows: ['#..#..#..#', '##.####.##', '##########', '########', '######', '######', '########', '######', '######', '######', '########', '########', '##########', '############', '############', '############'] },
  k: { top: 1, rows: ['##', '######', '##', '########', '##########', '##########', '########', '######', '########', '######', '######', '######', '########', '########', '##########', '############', '############'] },
};
const KNIGHT = {
  top: 2,
  rows: [
    '...........##.......',
    '.........#####......',
    '........#######.....',
    '......##########....',
    '.....####e#######...',
    '....#############...',
    '...##############...',
    '..###############...',
    '..######.########...',
    '...####..########...',
    '.........########...',
    '........#########...',
    '.......##########...',
    '......###########...',
    '....############....',
    '....############....',
  ],
};

function grid(type) {
  const g = Array.from({ length: N }, () => Array(N).fill('.'));
  if (type === 'n') {
    KNIGHT.rows.forEach((row, i) => {
      if (row.length !== N) throw new Error(`knight row ${i}: ${row.length}`);
      [...row].forEach((ch, x) => (g[KNIGHT.top + i][x] = ch));
    });
  } else {
    const { top, rows } = SYM[type];
    rows.forEach((row, i) => {
      if (row.length % 2) throw new Error(`${type} row ${i} odd`);
      const lead = (N - row.length) / 2;
      [...row].forEach((ch, x) => (g[top + i][lead + x] = ch));
    });
  }
  return g;
}

const TONES = {
  w: { o: '#2b2118', H: '#fffaf0', B: '#efe2c2', S: '#cdb78d', D: '#a68f64' },
  b: { o: '#0b0c0e', H: '#70747f', B: '#3c3f48', S: '#2b2d34', D: '#1d1f24' },
};

function render(type, side, finish) {
  const g = grid(type);
  const t = TONES[side];
  const c = new Canvas(N, N);
  const full = (x, y) => x >= 0 && y >= 0 && x < N && y < N && g[y][x] !== '.';
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const ch = g[y][x];
      if (ch === '.') {
        if (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1)) c.set(x, y, t.o);
        continue;
      }
      if (ch === 'e') {
        c.set(x, y, t.o);
        continue;
      }
      if (ch === 'x') {
        c.set(x, y, t.D);
        continue;
      }
      let col = t.B;
      const rightOpen = !full(x + 1, y);
      const downOpen = !full(x, y + 1);
      const leftOpen = !full(x - 1, y);
      const upOpen = !full(x, y - 1);
      if (finish === 'flat') {
        if (rightOpen || downOpen) col = t.S;
      } else {
        if (rightOpen || downOpen) col = t.S;
        else if (!full(x + 2, y)) col = t.S; // 2px shadow on the right: reads as a round body
        if (leftOpen || upOpen) col = t.H;
        if ((leftOpen || upOpen) && (rightOpen || downOpen)) col = t.B; // thin bits stay mid-tone
      }
      c.set(x, y, col);
    }
  return c;
}

const THEMES = [
  { id: 'dark', name: 'Nền tối (ảnh 1)', bg: '#17120f', text: '#e8dcc4', frame: ['#0b0806', '#6b4f2c', '#a7834a', '#3a2a18'], light: '#8a8692', dark: '#5b5865' },
  { id: 'cream', name: 'Nền kem, bàn xanh lá (ảnh 2)', bg: '#f3e9d6', text: '#3a2a1c', frame: ['#3a2416', '#8a5a34', '#b07a4a', '#5c3a22'], light: '#b9d68f', dark: '#84b664' },
];
const PIECES = ['k', 'q', 'r', 'b', 'n', 'p'];
const POS = ['r..qk..r', 'pp...ppp', '..nb.n..', '...pp...', '.b.P....', '..N.PN..', 'PP...PPP', 'R.BQKB.R'];

function board(th, sprites) {
  const F = 4;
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

const b64 = (c) => 'data:image/png;base64,' + c.png().toString('base64');
const img = (c, s) => `<img class="px" style="width:${c.w * s}px" src="${b64(c)}">`;
let html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WeirdChess · quân 20×20 vẽ lại</title>
<style>body{margin:0;background:#0d0d10;color:#ddd;font:15px/1.5 system-ui,sans-serif;padding:20px}
.px{image-rendering:pixelated;display:block}section{border-radius:12px;padding:20px;margin:20px 0}
h1{font-size:22px;margin:0}h2{font-size:18px;margin:0 0 10px}.row{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}
.cap{font-size:12px;opacity:.7;margin-bottom:4px}.sheet{display:grid;grid-template-columns:repeat(6,auto);gap:6px;justify-content:start}</style>
<h1>Quân 20×20 vẽ lại: bóng đặc, sáng theo cạnh</h1>
<p style="max-width:780px;color:#aaa">Không còn viền đen bên trong quân, không còn sọc sáng tối. Mỗi quân có chiều cao riêng, đế gọn. Hai cách hoàn thiện: Phẳng (1 tông bóng, gần chess.com) và Khối mềm (thêm tông sáng).</p>`;
for (const finish of ['flat', 'soft']) {
  const sprites = {};
  for (const side of ['w', 'b']) for (const t of PIECES) sprites[side + t] = render(t, side, finish);
  for (const k of Object.keys(sprites)) fs.writeFileSync(path.join(outDir, `${finish}-${k}.png`), sprites[k].png());
  for (const th of THEMES) {
    const b = board(th, sprites);
    html += `<section style="background:${th.bg};color:${th.text}"><h2>${finish === 'flat' ? 'Phẳng' : 'Khối mềm'} · ${th.name}</h2><div class="row">
<div><div class="cap">Điện thoại (ô 40px)</div>${img(b, 2)}</div><div><div class="cap">Máy tính (ô 80px)</div>${img(b, 4)}</div>
<div><div class="cap">Bộ quân ô 80px</div><div class="sheet">${['w', 'b']
      .map((side) => PIECES.map((t, i) => `<div style="background:${(i + (side === 'b' ? 1 : 0)) % 2 ? th.dark : th.light}">${img(sprites[side + t], 4)}</div>`).join(''))
      .join('')}</div></div></div></section>`;
  }
}
fs.writeFileSync(path.join(outDir, 'index.html'), html + '</html>');
console.log('ok');
