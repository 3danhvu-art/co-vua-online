// Pixel logo round 2 (direction B chosen): rook, board emblem, letter W.
// Run from the repo root: node docs/design/art/tools/gen-logo-pixel.mjs
// Writes docs/design/art/logo/{b2-rook,b3-board,b4-letter}/{logo,icon}.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, hex } from './pixel.mjs';
import { drawLayer, capsule, circle, rect, poly, fit } from './vector.mjs';
import { PIECES } from './shapes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '..', 'logo');
const save = (rel, c) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};
const INK = '#3a2a1c';
const HONEY = '#f2c14e', HONEY_H = '#ffe9a6', HONEY_S = '#c8902a';
const IVORY = { H: '#fffdf6', B: '#f0e6cc', S: '#d2c3a0', o: '#35302a' };
const HONEYT = { H: HONEY_H, B: HONEY, S: HONEY_S, o: INK };
const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];

// ---------- 5x7 pixel wordmark (same glyphs as gen-logo.mjs) ----------
const GL = {
  W: ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'XX.XX', 'X...X'],
  E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  I: ['XXX', '.X.', '.X.', '.X.', '.X.', '.X.', 'XXX'],
  R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  C: ['.XXXX', 'X....', 'X....', 'X....', 'X....', 'X....', '.XXXX'],
  H: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
};
const SPARK = ['...X...', '...X...', '..XXX..', 'XXXXXXX', '..XXX..', '...X...', '...X...'];
const SPARK_S = SPARK.slice(1, 6).map((r) => r.slice(1, 6));

function stamp(c, rows, x0, y0, fill, outlineCol = INK) {
  const on = new Set();
  rows.forEach((r, y) => [...r].forEach((ch, x) => ch === 'X' && on.add(`${x},${y}`)));
  for (const k of on) {
    const [x, y] = k.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!on.has(`${x + dx},${y + dy}`)) c.set(x0 + x + dx, y0 + y + dy, outlineCol);
  }
  for (const k of on) {
    const [x, y] = k.split(',').map(Number);
    c.set(x0 + x, y0 + y, fill(x, y));
  }
}
function wordmark(c, W_, y1, y2) {
  const T = new Map(), SH = new Map();
  const line = (str, y0, fill, shade) => {
    const letters = [...str];
    const widths = letters.map((ch) => GL[ch][0].length);
    const total = widths.reduce((a, b) => a + b, 0) + (letters.length - 1);
    let x0 = Math.floor((W_ - total) / 2);
    letters.forEach((ch, i) => {
      GL[ch].forEach((row, y) => [...row].forEach((v, x) => {
        if (v === 'X') {
          T.set(`${x0 + x},${y0 + y}`, fill);
          SH.set(`${x0 + x},${y0 + y + 1}`, shade);
        }
      }));
      x0 += widths[i] + 1;
    });
  };
  line('WEIRD', y1, HONEY, HONEY_S);
  line('CHESS', y2, '#fffdf6', '#d2c3a0');
  const all = new Set([...T.keys(), ...SH.keys()]);
  for (const k of all) {
    const [x, y] = k.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!all.has(`${x + dx},${y + dy}`)) c.set(x + dx, y + dy, INK);
  }
  for (const [k, col] of SH) { const [x, y] = k.split(',').map(Number); c.set(x, y, col); }
  for (const [k, col] of T) { const [x, y] = k.split(',').map(Number); c.set(x, y, col); }
}
// honey app tile 48x48 with an ink frame; `draw` puts the art on it
function icon(draw) {
  const t = new Canvas(48, 48);
  t.rect(0, 0, 47, 47, HONEY);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (Math.min(x, y, 47 - x, 47 - y) < 2) t.set(x, y, INK);
  draw(t);
  return t;
}
const W_ = 72, H_ = 68;

// =====================================================================
// B2. Rook: ivory rook, a lit honey window, sparks.
// =====================================================================
function rookArt() {
  const s = drawLayer(new Canvas(40, 40), { ...PIECES.r, tones: IVORY, outline: 2 }, { m: 3 });
  // lit window: honey slot with an ink frame, in the tower body
  const wx = 18, wy = 19;
  for (let y = -1; y <= 6; y++) for (let x = -1; x <= 4; x++) s.set(wx + x, wy + y, INK);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) s.set(wx + x, wy + y, y < 2 ? HONEY_H : HONEY);
  s.set(wx, wy + 5, HONEY_S); s.set(wx + 1, wy + 5, HONEY_S); s.set(wx + 2, wy + 5, HONEY_S); s.set(wx + 3, wy + 5, HONEY_S);
  return s;
}
{
  const c = new Canvas(W_, H_);
  c.blit(rookArt(), 16, 1);
  stamp(c, SPARK, 54, 6, (x, y) => (x + y < 6 ? HONEY_H : HONEY));
  stamp(c, SPARK_S, 8, 24, () => HONEY);
  wordmark(c, W_, 46, 57);
  save('b2-rook/logo.png', c);
  save('b2-rook/icon.png', icon((t) => t.blit(rookArt(), 4, 5)));
}

// =====================================================================
// B3. Board emblem (no piece): a 3x3 board whose centre square jumps out of place.
// =====================================================================
function boardArt() {
  const s = new Canvas(40, 40);
  const cell = 11, ox = 3, oy = 7;
  const LIGHT = ['#fffdf6', '#f0e6cc', '#d2c3a0'];
  const DARK = ['#8a8e98', '#6a6d77', '#4a4d55'];
  // ink slab behind the whole board
  s.rect(ox - 2, oy - 2, ox + 3 * cell + 1, oy + 3 * cell + 1, '#35302a');
  for (let r = 0; r < 3; r++)
    for (let q = 0; q < 3; q++) {
      if (q === 1 && r === 1) continue;
      const t = (q + r) % 2 ? DARK : LIGHT;
      const x0 = ox + q * cell, y0 = oy + r * cell;
      s.rect(x0, y0, x0 + cell - 1, y0 + cell - 1, t[1]);
      s.rect(x0, y0, x0 + cell - 1, y0, t[0]);
      s.rect(x0, y0, x0, y0 + cell - 1, t[0]);
      s.rect(x0, y0 + cell - 1, x0 + cell - 1, y0 + cell - 1, t[2]);
      s.rect(x0 + cell - 1, y0, x0 + cell - 1, y0 + cell - 1, t[2]);
    }
  // the empty hole where the centre square was: dark well
  const hx = ox + cell, hy = oy + cell;
  s.rect(hx, hy, hx + cell - 1, hy + cell - 1, '#1f1a16');
  // the centre square floats up and out, tilted by a one-pixel stair
  const fx = hx + 1, fy = hy - 8;
  s.rect(fx - 1, fy - 1, fx + cell, fy + cell, INK);
  s.rect(fx, fy, fx + cell - 1, fy + cell - 1, HONEY);
  s.rect(fx, fy, fx + cell - 1, fy, HONEY_H);
  s.rect(fx, fy, fx, fy + cell - 1, HONEY_H);
  s.rect(fx, fy + cell - 1, fx + cell - 1, fy + cell - 1, HONEY_S);
  s.rect(fx + cell - 1, fy, fx + cell - 1, fy + cell - 1, HONEY_S);
  // a tiny knight-hop mark on the floating square: an L of ink pixels
  for (const [x, y] of [[3, 2], [3, 3], [3, 4], [3, 5], [4, 5], [5, 5]]) s.set(fx + x, fy + y, INK);
  s.set(fx + 6, fy + 5, INK); s.set(fx + 7, fy + 5, INK);
  // soft contact shadow in the well
  s.rect(hx + 2, hy + 6, hx + cell - 3, hy + 7, '#2e2823');
  return s;
}
{
  const c = new Canvas(W_, H_);
  c.blit(boardArt(), 16, 1);
  stamp(c, SPARK, 54, 6, (x, y) => (x + y < 6 ? HONEY_H : HONEY));
  stamp(c, SPARK_S, 9, 12, () => HONEY);
  wordmark(c, W_, 46, 57);
  save('b3-board/logo.png', c);
  save('b3-board/icon.png', icon((t) => t.blit(boardArt(), 4, 5)));
}

// =====================================================================
// B4. Letter: a chunky W of four hops, lit from the left, on a checker strip.
// =====================================================================
function letterArt() {
  const s = new Canvas(40, 40);
  const W = {
    add: [capsule(10, 14, 29, 84, 19), capsule(29, 84, 50, 36, 19), capsule(50, 36, 71, 84, 19), capsule(71, 84, 90, 14, 19)],
    tones: HONEYT, flat: true, outline: 2,
  };
  const body = drawLayer(new Canvas(40, 32), W, { m: 3 });
  // edge shading: lit from the left/top, shaded right/bottom
  for (let y = 0; y < body.h; y++)
    for (let x = 0; x < body.w; x++) {
      const p = body.get(x, y);
      if (!same(p, hex(HONEY))) continue;
      const out = (dx, dy) => { const n = x + dx >= 0 && y + dy >= 0 && x + dx < body.w && y + dy < body.h ? body.get(x + dx, y + dy) : [0, 0, 0, 0]; return same(n, hex(INK)); };
      if (out(-1, 0) || out(0, -1)) body.set(x, y, HONEY_H);
      else if (out(1, 0) || out(0, 1)) body.set(x, y, HONEY_S);
    }
  s.blit(body, 0, 0);
  // checker strip under the W: 5 squares, alternating ivory and dark grey
  const y0 = 33;
  for (let i = 0; i < 5; i++) {
    const x0 = 4 + i * 6;
    const col = i % 2 ? '#6a6d77' : '#f0e6cc';
    s.rect(x0 - 1, y0 - 1, x0 + 6, y0 + 5, '#35302a');
    s.rect(x0, y0, x0 + 5, y0 + 4, col);
    s.rect(x0, y0, x0 + 5, y0, i % 2 ? '#8a8e98' : '#fffdf6');
  }
  return s;
}
{
  const c = new Canvas(W_, H_);
  c.blit(letterArt(), 16, 1);
  stamp(c, SPARK, 56, 6, (x, y) => (x + y < 6 ? HONEY_H : HONEY));
  stamp(c, SPARK_S, 8, 14, () => HONEY);
  wordmark(c, W_, 46, 57);
  save('b4-letter/logo.png', c);
  const ic = new Canvas(48, 48);
  ic.rect(0, 0, 47, 47, '#35302a');
  ic.rect(2, 2, 45, 45, '#f0e6cc');
  ic.rect(2, 2, 45, 3, '#fffdf6');
  ic.blit(letterArt(), 4, 5);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (Math.min(x, y, 47 - x, 47 - y) < 2) ic.set(x, y, INK);
  save('b4-letter/icon.png', ic);
}

// =====================================================================
// Round 3 (owner: rook / board / W did not fit yet). Critique of round 2:
//  - rook: a plain rook with a door; nothing ownable, no "weird".
//  - board: too many parts (slab, well, tile, L); the L read as a clock.
//  - W: glossy candy letter, generic; repeats the W of the wordmark.
// Fixes: one idea each, fewer parts, bigger shapes.
// =====================================================================
// R-A. Wizard rook: the tower wears a honey wizard hat with a bent tip, one window lit ("a rook with magic").
function hybridArt() {
  const tower = drawLayer(new Canvas(40, 40), {
    add: [rect(24, 40, 76, 50, 3), poly([[30, 49], [70, 49], [73, 79], [27, 79]]), rect(17, 80, 83, 93, 5), rect(24, 74, 76, 82, 3)],
    line: [capsule(28, 76, 72, 76, 3.4)],
    tones: IVORY, outline: 2,
  }, { m: 3 });
  const hat = drawLayer(new Canvas(40, 40), {
    add: [poly([[26, 44], [38, 18], [50, 6], [64, -4], [66, 6], [62, 22], [74, 44]]), rect(16, 38, 84, 50, 5)],
    tones: HONEYT, outline: 2,
  }, { m: 3 });
  tower.blit(hat, 0, 0);
  // lit window
  const wx = 18, wy = 22;
  for (let y = -1; y <= 5; y++) for (let x = -1; x <= 4; x++) tower.set(wx + x, wy + y, INK);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) tower.set(wx + x, wy + y, y < 2 ? HONEY_H : HONEY);
  return tower;
}
{
  const c = new Canvas(W_, H_);
  c.blit(hybridArt(), 16, 1);
  stamp(c, SPARK, 54, 6, (x, y) => (x + y < 6 ? HONEY_H : HONEY));
  stamp(c, SPARK_S, 8, 24, () => HONEY);
  wordmark(c, W_, 46, 57);
  save('r3-wizard/logo.png', c);
  save('r3-wizard/icon.png', icon((t) => t.blit(hybridArt(), 4, 5)));
}

// R-B. The jumping square: a 2x2 board, one square has leapt out and left a hole.
function jumpArt() {
  const s = new Canvas(40, 40);
  const cell = 12, ox = 4, oy = 14;
  const LIGHT = ['#fffdf6', '#f0e6cc', '#d2c3a0'];
  const DARK = ['#8a8e98', '#6a6d77', '#4a4d55'];
  const tile = (x0, y0, t, n = cell) => {
    s.rect(x0 - 1, y0 - 1, x0 + n, y0 + n, '#35302a');
    s.rect(x0, y0, x0 + n - 1, y0 + n - 1, t[1]);
    s.rect(x0, y0, x0 + n - 1, y0, t[0]);
    s.rect(x0, y0, x0, y0 + n - 1, t[0]);
    s.rect(x0, y0 + n - 1, x0 + n - 1, y0 + n - 1, t[2]);
    s.rect(x0 + n - 1, y0, x0 + n - 1, y0 + n - 1, t[2]);
  };
  tile(ox, oy, LIGHT);
  tile(ox, oy + cell + 1, DARK);
  tile(ox + cell + 1, oy + cell + 1, LIGHT);
  // the hole where the 4th square was
  const hx = ox + cell + 1, hy = oy;
  s.rect(hx - 1, hy - 1, hx + cell, hy + cell, '#35302a');
  s.rect(hx, hy, hx + cell - 1, hy + cell - 1, '#1f1a16');
  // the honey square, mid-air, up and to the right
  tile(hx + 7, hy - 9, [HONEY_H, HONEY, HONEY_S]);
  // shadow it casts in the hole
  s.rect(hx + 2, hy + 4, hx + cell - 3, hy + 6, '#2e2823');
  return s;
}
{
  const c = new Canvas(W_, H_);
  c.blit(jumpArt(), 16, 1);
  stamp(c, SPARK, 56, 4, (x, y) => (x + y < 6 ? HONEY_H : HONEY));
  wordmark(c, W_, 46, 57);
  save('r3-jump/logo.png', c);
  save('r3-jump/icon.png', icon((t) => t.blit(jumpArt(), 4, 5)));
}

// R-C. Hops: the W of the name is five landing squares joined by four knight hops (1 across, 2 down).
function hopsArt() {
  const s = new Canvas(40, 40);
  const cs = 8, ox = 0, oy = 9;
  s.rect(ox - 1 + 0, oy - 1, ox + 40, oy + 24, '#35302a');
  for (let q = 0; q < 5; q++)
    for (let r = 0; r < 3; r++) s.rect(ox + q * cs, oy + r * cs, ox + q * cs + cs - 1, oy + r * cs + cs - 1, (q + r) % 2 ? '#5b5865' : '#4a4d55');
  const land = [[0, 0], [1, 2], [2, 0], [3, 2], [4, 0]];
  const ctr = ([q, r]) => [ox + q * cs + cs / 2, oy + r * cs + cs / 2];
  // hop lines, 3px thick, honey
  for (let i = 0; i < 4; i++) {
    const [x0, y0] = ctr(land[i]);
    const [x1, y1] = ctr(land[i + 1]);
    const n = 40;
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
      for (let dx = -2; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) s.set(Math.floor(x) + dx, Math.floor(y) + dy, HONEY);
    }
  }
  for (const [q, r] of land) {
    const x0 = ox + q * cs, y0 = oy + r * cs;
    s.rect(x0, y0, x0 + cs - 1, y0 + cs - 1, HONEY);
    s.rect(x0, y0, x0 + cs - 1, y0, HONEY_H);
    s.rect(x0, y0, x0, y0 + cs - 1, HONEY_H);
    s.rect(x0, y0 + cs - 1, x0 + cs - 1, y0 + cs - 1, HONEY_S);
    s.rect(x0 + cs - 1, y0, x0 + cs - 1, y0 + cs - 1, HONEY_S);
  }
  return s;
}
{
  const c = new Canvas(W_, H_);
  c.blit(hopsArt(), 16, 1);
  stamp(c, SPARK, 56, 2, (x, y) => (x + y < 6 ? HONEY_H : HONEY));
  wordmark(c, W_, 46, 57);
  save('r3-hops/logo.png', c);
  const ic = new Canvas(48, 48);
  ic.rect(0, 0, 47, 47, '#35302a');
  ic.rect(2, 2, 45, 45, '#f0e6cc');
  ic.rect(2, 2, 45, 3, '#fffdf6');
  ic.blit(hopsArt(), 4, 4);
  save('r3-hops/icon.png', ic);
}
console.log('pixel logo rounds 2-3 written to', out);
