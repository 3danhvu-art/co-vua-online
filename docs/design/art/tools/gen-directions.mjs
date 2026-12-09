// Exploration round 2: three new art directions compared with the current one.
// Writes docs/design/art/directions/index.html (+ PNGs). Throwaway until one is chosen.
// Run: node docs/design/art/tools/gen-directions.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, Sprite, hex } from './pixel.mjs';
import { buildPiece, PIECE_TYPES } from './pieces.mjs';
import { palFor, ramp, RAMPS } from './theme.mjs';
import { lightTile, darkTile } from './assets.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'directions');
fs.mkdirSync(outDir, { recursive: true });
const C = 40;

// ---------- shared helpers ----------
function flatTile(base, { bevel = 8, dots = null, hatch = null } = {}) {
  const c = new Canvas(C, C);
  const b = hex(base);
  const sh = (k) => [0, 1, 2].map((i) => Math.max(0, Math.min(255, b[i] + k))).concat(255);
  for (let y = 0; y < C; y++)
    for (let x = 0; x < C; x++) {
      let col = sh(0);
      if (hatch && (x + y) % hatch.every === 0) col = hex(hatch.color);
      if (dots && x % 8 === 4 && y % 8 === 4) col = hex(dots);
      if (bevel && (y === 0 || x === 0)) col = sh(bevel);
      if (bevel && (y === C - 1 || x === C - 1)) col = sh(-bevel);
      c.set(x, y, col);
    }
  return c;
}

// mid-game position (rank 8 first), '.' = empty
const POS = [
  'r..qk..r',
  'pp...ppp',
  '..nb.n..',
  '...pp...',
  '.b.P....',
  '..N.PN..',
  'PP...PPP',
  'R.BQKB.R',
];
function board(tiles, sprites) {
  const c = new Canvas(320, 320);
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      c.blit((r + f) % 2 === 0 ? tiles.light : tiles.dark, f * C, r * C);
      const ch = POS[r][f];
      if (ch === '.') continue;
      const code = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase();
      c.blit(sprites[code], f * C, r * C);
    }
  return c;
}

// ---------- D0: current (Antique Gold) ----------
function current() {
  const sprites = {};
  for (const side of ['w', 'b']) for (const t of PIECE_TYPES) sprites[side + t] = buildPiece(t, side).render(palFor(side));
  return { sprites, tiles: { light: lightTile(), dark: darkTile() } };
}

// ---------- D1: Obsidian & Ivory ----------
function obsidian() {
  const pal = (side) => ({
    body: ramp(side === 'w'
      ? ['#7a6448', '#b59a72', '#dcc6a0', '#f1e4c6', '#fffaf0']
      : ['#120a1f', '#21143a', '#352359', '#55398a', '#8f72cc']),
    trim: ramp(RAMPS.gold),
    gem: ramp(side === 'w' ? RAMPS.gold : ['#3a0a24', '#7a1747', '#c22e6f', '#ff5c9e', '#ffd0e4']),
    outline: hex(side === 'w' ? '#2a1d12' : '#07040c'),
    cut: hex(side === 'w' ? '#2a1d12' : '#07040c'),
  });
  const sprites = {};
  for (const side of ['w', 'b']) for (const t of PIECE_TYPES) sprites[side + t] = buildPiece(t, side).render(pal(side));
  return { sprites, tiles: { light: flatTile('#6f6a66', { bevel: 6 }), dark: flatTile('#45403f', { bevel: 6 }) } };
}

// ---------- D2: Ink & Seal (woodcut, 4 colours) ----------
const INK = { paper: '#ece3cf', paperDim: '#c9b994', ink: '#1c1915', seal: '#c23a22' };
function inkRender(s, side) {
  const out = new Canvas(s.w, s.h);
  const paper = hex(INK.paper);
  const ink = hex(INK.ink);
  const seal = hex(INK.seal);
  const ext = new Map();
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const id = s.at(x, y);
      if (!id) continue;
      const k = id + ':' + y;
      const e = ext.get(k) || [x, x];
      e[0] = Math.min(e[0], x);
      e[1] = Math.max(e[1], x);
      ext.set(k, e);
    }
  const W = side === 'w';
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const id = s.at(x, y);
      if (!id) continue;
      const kind = s.parts[id - 1].kind;
      const [x0, x1] = ext.get(id + ':' + y);
      const u = (x - x0 + 0.5) / (x1 - x0 + 1);
      let col;
      if (kind === 'gem') col = seal;
      else if (kind === 'cut') col = W ? ink : paper;
      else if (kind === 'trim') col = W ? ink : paper; // bands invert: ink on white pieces, paper on black
      else {
        col = W ? paper : ink;
        if (W && u > 0.72 && (x + y) % 2 === 0) col = ink; // woodcut shading on the shadow side
        if (!W && u < 0.2 && x1 - x0 > 4 && (x + y) % 2 === 0) col = paper; // light catching the left side
      }
      const up = s.at(x, y - 1);
      if (kind === 'body' && up && up !== id) col = W ? ink : paper; // engraved line between parts
      out.set(x, y, col);
    }
  // ink outline, plus a paper halo around black pieces so they read on dark squares
  const filled = (x, y) => s.at(x, y) !== 0;
  const near = (x, y) => filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1);
  const outline = new Set();
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (!filled(x, y) && near(x, y)) {
        out.set(x, y, ink);
        outline.add(x + ',' + y);
      }
  if (!W)
    for (let y = 0; y < s.h; y++)
      for (let x = 0; x < s.w; x++) {
        if (filled(x, y) || outline.has(x + ',' + y)) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => outline.has(x + dx + ',' + (y + dy)))) out.set(x, y, paper);
      }
  return out;
}
function inkSeal() {
  const sprites = {};
  for (const side of ['w', 'b']) for (const t of PIECE_TYPES) sprites[side + t] = inkRender(buildPiece(t, side), side);
  return {
    sprites,
    tiles: {
      light: flatTile(INK.paper, { bevel: 0 }),
      dark: flatTile('#d6c8a8', { bevel: 0, hatch: { every: 4, color: '#a8966f' } }),
    },
  };
}

// ---------- D3: Toy pieces with eyes ----------
// Chunky, squat pieces with a face. White side: dark pupils. Black side: glowing gold eyes.
function eyes(s, y, lx, rx) {
  const sclera = s.part('sclera', 'sclera');
  const pupil = s.part('pupil', 'pupil');
  s.rect(sclera, lx, y, lx + 2, y + 3);
  s.rect(sclera, rx, y, rx + 2, y + 3);
  s.rect(pupil, lx + 1, y + 1, lx + 2, y + 3);
  s.rect(pupil, rx + 1, y + 1, rx + 2, y + 3);
}
function toyBase(s) {
  const foot = s.part('foot', 'body');
  const band = s.part('band', 'trim');
  s.lathe(band, 31, [9, 10]);
  s.lathe(foot, 33, [11, 12, 11]);
}
const TOY = {
  p(s) {
    const b = s.part('body', 'body');
    s.lathe(b, 22, [7, 8, 9, 9, 10, 10, 10, 10, 10]);
    s.ell(b, 20, 16, 8, 8);
    eyes(s, 14, 15, 21);
  },
  r(s) {
    const b = s.part('body', 'body');
    s.rect(b, 10, 6, 14, 10);
    s.rect(b, 18, 6, 21, 10);
    s.rect(b, 25, 6, 29, 10);
    s.lathe(b, 11, Array(20).fill(10));
    eyes(s, 16, 14, 22);
    const m = s.part('mouth', 'cut');
    s.rect(m, 18, 22, 21, 22);
  },
  b(s) {
    const ball = s.part('ball', 'gem');
    const b = s.part('body', 'body');
    const slit = s.part('slit', 'cut');
    s.ell(b, 20, 18, 9.5, 13);
    s.lathe(b, 26, [9, 10, 10, 10, 10]);
    s.ell(ball, 20, 4.5, 2.2, 2.2);
    for (let i = 0; i < 5; i++) s.px(slit, 25 - i, 8 + i);
    eyes(s, 17, 14, 22);
  },
  q(s) {
    const crown = s.part('crown', 'trim');
    const gem = s.part('gem', 'gem');
    const b = s.part('body', 'body');
    for (const l of [11, 19, 27]) s.poly(crown, [[l - 2, 12], [l + 1, 4], [l + 4, 12]]);
    s.rect(crown, 10, 10, 29, 12);
    for (const l of [11, 19, 27]) s.rect(gem, l, 3, l + 1, 4);
    s.ell(b, 20, 22, 11, 10);
    s.lathe(b, 27, Array(4).fill(11));
    eyes(s, 18, 14, 22);
  },
  k(s) {
    const cross = s.part('cross', 'trim');
    const b = s.part('body', 'body');
    const band = s.part('crownband', 'trim');
    const stache = s.part('stache', 'cut');
    s.rect(cross, 19, 1, 20, 9);
    s.rect(cross, 16, 3, 23, 5);
    s.ell(b, 20, 21, 11, 11);
    s.lathe(b, 27, Array(4).fill(11));
    s.lathe(band, 10, [7, 9]);
    eyes(s, 16, 14, 22);
    s.rect(stache, 15, 22, 18, 22);
    s.rect(stache, 21, 22, 24, 22);
    s.rect(stache, 18, 21, 21, 21);
  },
  n(s) {
    const horse = s.part('horse', 'body');
    const mane = s.part('mane', 'trim');
    const nostril = s.part('nostril', 'cut');
    s.poly(horse, [[29, 32], [31, 22], [29, 13], [26, 6], [25, 1], [21, 5], [15, 7], [9, 12], [5, 18], [5, 24], [9, 27], [15, 26], [18, 28], [14, 32]]);
    s.poly(mane, [[25, 1], [27, 5], [26, 8], [29, 11], [28, 14], [31, 18], [30, 22], [31, 26], [29, 31], [25, 31], [27, 25], [25, 20], [26, 15], [23, 10], [24, 6]]);
    s.rect(nostril, 6, 21, 7, 22);
    const sclera = s.part('sclera', 'sclera');
    const pupil = s.part('pupil', 'pupil');
    s.rect(sclera, 12, 11, 15, 14); // one big eye
    s.rect(pupil, 13, 12, 14, 14);
  },
};
function toy() {
  const pal = (side) => ({
    body: ramp(side === 'w'
      ? ['#8a6a5a', '#c4a08a', '#e8cdb6', '#f8e8d8', '#fffaf4']
      : ['#170d0a', '#2b1913', '#462a20', '#6b4232', '#9a6650']),
    trim: ramp(RAMPS.gold),
    gem: ramp(RAMPS.gold),
    sclera: ramp(side === 'w' ? Array(5).fill('#fffaf4') : Array(5).fill('#f0be3a')),
    pupil: ramp(Array(5).fill(side === 'w' ? '#1b1210' : '#3a1606')),
    outline: hex(side === 'w' ? '#2a1a14' : '#080404'),
    cut: hex(side === 'w' ? '#2a1a14' : '#f0be3a'),
  });
  const sprites = {};
  for (const side of ['w', 'b'])
    for (const t of PIECE_TYPES) {
      const s = new Sprite(C, C);
      TOY[t](s);
      toyBase(s);
      sprites[side + t] = s.render(pal(side));
    }
  return { sprites, tiles: { light: flatTile('#b9c4a7', { bevel: 6 }), dark: flatTile('#7d8a6c', { bevel: 6 }) } };
}

// ---------- page ----------
const DIRS = [
  {
    id: 'd1', fn: obsidian, bg: '#15121a', panel: '#1f1b26',
    name: '1 · Obsidian & Ivory',
    pitch: 'Ngà kem đấu với đá vỏ chai tím. Hai phe khác nhau bằng chất liệu (ngà và đá), không chỉ bằng màu. Bàn xám ấm phẳng, vàng chỉ còn ở viền nhỏ.',
    unique: 'Học điểm mạnh của mẫu 1 (tím và kem) nhưng giữ đổ bóng chi tiết; ngọc trên quân đen màu hồng ruby.',
    sw: ['#15121a', '#45403f', '#6f6a66', '#f1e4c6', '#352359', '#f0be3a'],
  },
  {
    id: 'd2', fn: inkSeal, bg: '#e4dac4', panel: '#ece3cf', light: true,
    name: '2 · Mực & Ấn (tranh khắc gỗ)',
    pitch: 'Chỉ 4 màu: giấy, mực đen, giấy sẫm và một chấm đỏ son như con dấu. Quân trắng là nét khắc rỗng, quân đen là mực đặc có viền giấy. Ô tối là nét gạch chéo.',
    unique: 'Tối giản nhất, rất khác các game cờ khác, hợp chữ Việt và thẻ bài kiểu tranh Đông Hồ. Đỏ son chỉ cho Vua, ngọc và nút chính.',
    sw: ['#ece3cf', '#d6c8a8', '#a8966f', '#1c1915', '#c23a22'],
  },
  {
    id: 'd3', fn: toy, bg: '#1d211b', panel: '#262b24',
    name: '3 · Đồ chơi có mắt',
    pitch: 'Quân mập, lùn, có mặt: Vua có ria, Xe ngậm miệng, Mã mắt to. Phe trắng màu sữa mắt đen, phe đen màu ca cao mắt vàng phát sáng. Bàn xanh xám dịu.',
    unique: 'Đúng chất "Weird": quân có cá tính, sau này mắt chớp, liếc, nhắm khi bị đóng băng được (AI 2 dễ làm biểu cảm cho ability).',
    sw: ['#1d211b', '#7d8a6c', '#b9c4a7', '#f8e8d8', '#462a20', '#f0be3a'],
  },
  {
    id: 'd0', fn: current, bg: '#101115', panel: '#1a1c21',
    name: 'Đối chứng · Antique Gold (hiện tại)',
    pitch: 'Bộ đang có trên nhánh design/ai3-full-set.',
    unique: '',
    sw: ['#101115', '#2f323a', '#838995', '#e4e6ec', '#24262e', '#c98f1f'],
  },
];
const b64 = (c) => 'data:image/png;base64,' + c.png().toString('base64');
const img = (c, scale) => `<img class="px" style="width:${c.w * scale}px" src="${b64(c)}">`;

let html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WeirdChess · hướng art vòng 2</title>
<style>
body{margin:0;background:#0d0d10;color:#d8d8de;font:15px/1.55 system-ui,sans-serif;padding:20px}
h1{font-size:22px;margin:0 0 6px}p.lead{max-width:820px;color:#a4a4b0}
section{border-radius:12px;padding:20px;margin:22px 0}
h2{font-size:19px;margin:0 0 6px}.pitch{max-width:820px;margin:0 0 4px}.uniq{max-width:820px;opacity:.75;font-size:13px;margin:0 0 10px}
.px{image-rendering:pixelated;display:block}.row{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}
.sw{display:inline-block;width:30px;height:30px;border-radius:4px;margin-right:4px;border:1px solid #0005}
.cap{font-size:12px;opacity:.65;margin-bottom:4px}
.sheet{display:grid;grid-template-columns:repeat(6,auto);gap:4px;justify-content:start}
.sheet div{border-radius:6px;padding:2px}
</style>
<h1>WeirdChess · 3 hướng art mới</h1>
<p class="lead">Cùng một thế cờ giữa ván, ô 40×40, bàn 320px (điện thoại, 1×) và 640px (máy tính, 2×). Chỉ thay quân và bàn; khung, thẻ và biểu tượng sẽ theo hướng được chọn.</p>`;
for (const d of DIRS) {
  const { sprites, tiles } = d.fn();
  const b = board(tiles, sprites);
  fs.writeFileSync(path.join(outDir, d.id + '-board.png'), b.png());
  const color = d.light ? '#1c1915' : '#d8d8de';
  html += `<section style="background:${d.bg};color:${color}"><h2>${d.name}</h2><p class="pitch">${d.pitch}</p><p class="uniq">${d.unique}</p>
<div style="margin-bottom:12px">${d.sw.map((c) => `<span class="sw" style="background:${c}"></span>`).join('')}</div>
<div class="row"><div><div class="cap">Điện thoại 1× (320px)</div>${img(b, 1)}</div><div><div class="cap">Máy tính 2×</div>${img(b, 2)}</div>
<div><div class="cap">Bộ quân 2×</div><div class="sheet">${['w', 'b']
    .map((side) => PIECE_TYPES.map((t, i) => `<div style="background:${i % 2 === (side === 'w' ? 0 : 1) ? b64bg(tiles.light) : b64bg(tiles.dark)}">${img(sprites[side + t], 2)}</div>`).join(''))
    .join('')}</div></div></div></section>`;
}
function b64bg(tile) {
  const p = tile.get(20, 20);
  return `rgb(${p[0]},${p[1]},${p[2]})`;
}
html += `<p class="lead">Hướng nào bạn thích, hoặc muốn ghép (ví dụ: quân có mắt của 3 nhưng màu của 1), cứ nói. Sau khi chọn tôi vẽ lại cả bộ, khung, thẻ và biểu tượng theo hướng đó.</p></html>`;
fs.writeFileSync(path.join(outDir, 'index.html'), html);
console.log('ok');
