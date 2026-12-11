// Sakura skin: three demo directions (no effects yet). Writes only to docs/design/art/skins/sakura/.
//   A "pieces"  : detailed blossom pieces, plain board
//   B "board"   : detailed blossom board and frame, pieces only recoloured + small pattern
//   C "redrawn" : new piece designs (flower pawn, pagoda rook, bud bishop, blossom-mane knight, bloom queen, tree king)
// Run from the repo root: node docs/design/art/tools/gen-sakura.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { circle, ellipse, rect, poly, capsule, drawLayer } from './vector.mjs';
import { PIECES, PIECE_ORDER, BASE } from './shapes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const out = path.join(root, 'docs', 'design', 'art', 'skins', 'sakura');
const put = (rel, c) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};

// ---------------- palette ----------------
const T = (H, B, S) => ({ H, B, S });
const PAL = {
  body: { w: T('#fffaf6', '#fbe3e1', '#e0b4bd'), b: T('#8a5f86', '#5e3556', '#3e2038') },
  petal: { w: T('#ffe3ec', '#ffa8c4', '#e0609a'), b: T('#e58ab0', '#c2487f', '#8a2a5e') },
  accent: { w: T('#ffd0de', '#ff9bbb', '#e0609a'), b: T('#ffb3cc', '#ff7fa6', '#d4508a') }, // pink details on a body
  leaf: { w: T('#d6f0b8', '#a5d68e', '#72b078'), b: T('#7aa072', '#4f7a5a', '#35563f') },
  wood: { w: T('#b8805a', '#8a5a40', '#5e3a2c'), b: T('#7a4a52', '#533039', '#38202a') },
  gold: { w: T('#fff1b6', '#ffd56f', '#e09a2c'), b: T('#fff1b6', '#ffd56f', '#e09a2c') },
};
const OUT = { w: '#5a2a3e', b: '#1f0e1d' };
const tone = (kind, side) => ({ ...PAL[kind][side], o: OUT[side] });

// ---------------- geometry helpers ----------------
const shapeOf = (p) => (u, v) => p.add.some((f) => f(u, v)) && !(p.cut || []).some((f) => f(u, v));
const both = (f, g) => (u, v) => f(u, v) && g(u, v);
const blossom = (cx, cy, r) => {
  const ps = [0, 1, 2, 3, 4].map((k) => {
    const a = ((-90 + 72 * k) * Math.PI) / 180;
    return circle(cx + r * 0.62 * Math.cos(a), cy + r * 0.62 * Math.sin(a), r * 0.5);
  });
  return (u, v) => ps.some((f) => f(u, v)) || circle(cx, cy, r * 0.42)(u, v);
};
const flower = (cx, cy, r, dist, pr) => {
  const ps = [0, 1, 2, 3, 4].map((k) => {
    const a = ((-90 + 72 * k) * Math.PI) / 180;
    return circle(cx + dist * Math.cos(a), cy + dist * Math.sin(a), pr);
  });
  return (u, v) => ps.some((f) => f(u, v)) || circle(cx, cy, r)(u, v);
};

// ---------------- pieces ----------------
function basePiece(type, side) {
  const c = new Canvas(40, 40);
  drawLayer(c, { ...PIECES[type], tones: tone('body', side), outline: 2 }, { m: 3 });
  return c;
}
// overlay: paint colour only where the piece is (never outside its outline)
function overlay(c, type, side, kind, shapes, flat = true) {
  drawLayer(c, { add: [both((u, v) => shapes.some((f) => f(u, v)), shapeOf(PIECES[type]))], tones: tone(kind, side), flat, outline: 0 }, { m: 3 });
}
const collar = [rect(24, 73, 76, 82, 3)];
function pieceA(type, side) {
  const c = basePiece(type, side);
  overlay(c, type, side, 'accent', collar);
  const d = {
    p: () => overlay(c, type, side, 'petal', [blossom(50, 58, 10)]),
    r: () => {
      overlay(c, type, side, 'petal', [blossom(50, 54, 10)]);
      overlay(c, type, side, 'accent', [rect(20, 8, 80, 18)]);
    },
    b: () => {
      overlay(c, type, side, 'petal', [blossom(50, 54, 9)]);
      overlay(c, type, side, 'accent', [rect(40, 0, 60, 12)]);
    },
    n: () => overlay(c, type, side, 'petal', [blossom(63, 30, 9), blossom(70, 52, 6)]),
    q: () => {
      overlay(c, type, side, 'petal', [circle(15, 21, 6), circle(33, 18, 6), circle(50, 16, 6), circle(67, 18, 6), circle(85, 21, 6)]);
      overlay(c, type, side, 'petal', [blossom(50, 52, 8)]);
    },
    k: () => {
      overlay(c, type, side, 'accent', [rect(32, 6, 41, 18), rect(59, 6, 68, 18)]);
      overlay(c, type, side, 'petal', [blossom(38, 48, 7), blossom(62, 48, 7)]);
    },
  }[type];
  d();
  return c;
}
function pieceB(type, side) {
  const c = basePiece(type, side);
  overlay(c, type, side, 'accent', collar);
  overlay(c, type, side, 'accent', [circle(50, type === 'k' || type === 'q' ? 56 : 58, 4.6)]);
  return c;
}

// C: redrawn designs. Each layer is drawn with its own outline, back to front.
const bloom = (cx, cy, r, dist, pr) => flower(cx, cy, r, dist, pr);
const C = {
  p: [
    { kind: 'body', add: BASE },
    { kind: 'leaf', add: [rect(44, 40, 56, 76, 2), poly([[45, 66], [24, 54], [30, 70]]), poly([[55, 62], [76, 52], [70, 68]])] },
    { kind: 'petal', add: [bloom(50, 32, 9, 11, 9)] },
    { kind: 'gold', add: [circle(50, 32, 5)], outline: 1 },
  ],
  r: [
    { kind: 'body', add: [...BASE, rect(28, 54, 72, 76, 2), rect(35, 31, 65, 46, 2), rect(42, 14, 58, 26, 2)] },
    { kind: 'petal', add: [poly([[6, 51], [26, 42], [74, 42], [94, 51], [86, 57], [14, 57]])] },
    { kind: 'petal', add: [poly([[18, 33], [34, 23], [66, 23], [82, 33], [75, 38], [25, 38]])] },
    { kind: 'petal', add: [poly([[32, 15], [50, 3], [68, 15], [61, 19], [39, 19]])] },
  ],
  b: [
    { kind: 'body', add: [poly([[40, 66], [60, 66], [68, 76], [32, 76]]), ...BASE] },
    { kind: 'petal', add: [ellipse(50, 42, 22, 30)], cut: [capsule(64, 18, 50, 42, 7)] },
    { kind: 'gold', add: [circle(50, 9, 5)], outline: 1 },
  ],
  n: [
    { kind: 'body', add: [PIECES.n.add[0], ...BASE], line: PIECES.n.line },
    { kind: 'petal', add: [circle(58, 11, 7), circle(68, 19, 7), circle(76, 31, 7), circle(80, 45, 7), circle(80, 59, 7)] },
  ],
  q: [
    { kind: 'body', add: BASE },
    { kind: 'leaf', add: [poly([[40, 52], [60, 52], [68, 76], [32, 76]])] },
    { kind: 'petal', add: [bloom(50, 32, 10, 16, 13)] },
    { kind: 'gold', add: [circle(50, 32, 8)], outline: 1 },
  ],
  k: [
    { kind: 'body', add: BASE },
    { kind: 'wood', add: [poly([[43, 60], [57, 60], [62, 76], [38, 76]])] },
    { kind: 'petal', add: [circle(27, 46, 15), circle(50, 38, 19), circle(73, 46, 15), circle(50, 56, 14)] },
    { kind: 'gold', add: [rect(46, 0, 54, 24, 1.5), rect(38, 7, 62, 15, 1.5)], outline: 1 },
  ],
};
function pieceC(type, side) {
  const c = new Canvas(40, 40);
  for (const L of C[type]) {
    const tones = tone(L.kind, side);
    drawLayer(c, { add: L.add, cut: L.cut, line: L.line, tones, outline: L.outline ?? 2 }, { m: 3 });
  }
  return c;
}

// ---------------- board ----------------
const hash = (n) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;
function tilePlain(col) {
  const c = new Canvas(40, 40);
  c.rect(0, 0, 39, 39, col);
  return c;
}
function tilePetals(base, soft, deep, seed) {
  const c = tilePlain(base);
  const bloom7 = (x, y) => {
    drawLayer(c, { add: [flower(50, 50, 16, 27, 21)], tones: { H: soft, B: soft, S: soft, o: soft }, flat: true, outline: 0 }, { box: [x, y, 7, 7] });
    c.set(x + 3, y + 3, deep);
  };
  const j = (n) => Math.round((hash(seed + n) - 0.5) * 2);
  bloom7(4 + j(1), 4 + j(2));
  bloom7(28 + j(3), 27 + j(4));
  for (const [x, y] of [[30, 6], [8, 30], [20, 20]]) {
    c.rect(x, y, x + 1, y + 1, soft);
    c.set(x + 1, y + 1, base);
  }
  return c;
}
function flowerSprite(size, tones, ink) {
  const c = new Canvas(size, size);
  drawLayer(c, { add: [flower(50, 50, 16, 27, 21)], tones: { ...tones, o: ink }, outline: 1 }, { box: [1, 1, size - 2, size - 2] });
  const m = (size - 1) / 2;
  c.set(Math.round(m), Math.round(m), '#ffd56f');
  return c;
}
function frame(p, { branches = false, studs = 'round' } = {}) {
  const S = 360;
  const F = 20;
  const c = new Canvas(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (d >= F) continue;
      let col;
      if (d === 0 || d >= 18) col = p.edge;
      else if (d <= 2) col = p.bevel;
      else if (d <= 14) {
        const along = d === Math.min(x, S - 1 - x) ? y : x;
        const n = Math.abs(Math.sin(along * 0.37 + d * 2.1) * 43758.5453) % 1;
        col = n < 0.12 ? p.grain : p.wood;
      } else if (d === 15) col = p.inner;
      else col = p.lip;
      c.set(x, y, col);
    }
  const inBand = (x, y) => Math.min(x, y, S - 1 - x, S - 1 - y) < F - 2 && Math.min(x, y, S - 1 - x, S - 1 - y) > 2;
  if (branches) {
    // blossoming branches: top edge and left edge from the top-left corner, bottom and right edge from the bottom-right
    const branch = (pts, thick) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const f = capsule(x0, y0, x1, y1, thick);
        for (let y = Math.min(y0, y1) - 4; y <= Math.max(y0, y1) + 4; y++)
          for (let x = Math.min(x0, x1) - 4; x <= Math.max(x0, x1) + 4; x++) {
            if (!inBand(x, y) || !f(x, y)) continue;
            c.set(x, y, f(x, y - 1) && f(x - 1, y) ? p.trunk : p.trunkHi);
          }
      }
    };
    const flip = (pts) => pts.map(([x, y]) => [S - 1 - x, S - 1 - y]);
    const top = [[6, 10], [34, 9], [62, 11], [92, 9], [124, 11], [156, 9], [190, 10], [222, 9]];
    const left = [[10, 6], [9, 36], [11, 66], [9, 98], [10, 130], [9, 160]];
    for (const path of [top, left, flip(top), flip(left)]) branch(path, 4);
    const twigs = [[[62, 11], [70, 15]], [[124, 11], [134, 6]], [[190, 10], [198, 15]], [[11, 66], [16, 72]], [[10, 130], [15, 136]]];
    for (const t of twigs) for (const path of [t, flip(t)]) branch(path, 2);
    const fl = [[20, 10, 13], [47, 9, 11], [76, 12, 13], [104, 8, 11], [134, 8, 13], [166, 11, 11], [198, 14, 13], [226, 9, 11],
      [10, 46, 11], [12, 80, 13], [10, 112, 11], [14, 138, 13], [10, 164, 11]];
    for (const [fx, fy, sz] of fl) for (const [x, y] of [[fx, fy], [S - 1 - fx, S - 1 - fy]]) c.blit(flowerSprite(sz, PAL.petal.w, p.ink), x - (sz >> 1), y - (sz >> 1));
    // buds and drifting petals
    const bud = [[58, 6], [118, 14], [172, 7], [214, 6], [8, 58], [7, 124], [9, 150]];
    for (const [bx, by] of bud) for (const [x, y] of [[bx, by], [S - 1 - bx, S - 1 - by]]) {
      c.rect(x, y, x + 1, y + 1, PAL.petal.w.S);
      c.set(x, y, PAL.petal.w.H);
    }
    const drift = [[9, 200, 0], [11, 236, 1], [8, 270, 0], [350, 90, 1], [348, 124, 0], [351, 158, 1], [10, 300, 1], [100, 351, 1], [260, 8, 0]];
    for (const [x, y, k] of drift) {
      c.set(x, y, k ? PAL.petal.w.H : PAL.petal.w.B);
      c.set(x + 1, y, PAL.petal.w.B);
      c.set(x, y + 1, PAL.petal.w.S);
    }
  }
  const stud = (gx, gy) => {
    if (studs === 'blossom') c.blit(flowerSprite(15, PAL.petal.w, p.ink), gx - 7, gy - 7);
    else drawLayer(c, { add: [circle(50, 50, 40)], tones: { ...PAL.accent.w, o: p.ink }, outline: 1 }, { box: [gx - 4, gy - 4, 9, 9] });
  };
  for (const [gx, gy] of [[10, 10], [S - 11, 10], [10, S - 11], [S - 11, S - 11]]) stud(gx, gy);
  return c;
}
const FR = {
  plum: { edge: '#2a1020', bevel: '#d99ab0', wood: '#7a4258', grain: '#6a3649', inner: '#4a2234', lip: '#2a1020', ink: '#2a1020', trunk: '#4a2230', trunkHi: '#8a4a3c' },
  rose: { edge: '#1e0a14', bevel: '#e8a0b8', wood: '#5a2a3e', grain: '#4c2234', inner: '#3a1828', lip: '#1e0a14', ink: '#2a1020', trunk: '#2a1220', trunkHi: '#8a5a52' },
};

// ---------------- compose ----------------
const SETS = {
  a: {
    name: 'A. Blossom pieces',
    note: 'Pieces carry the detail: pink blossoms, petal collar, flowered crown balls. Board stays plain pink on plum wood.',
    piece: pieceA,
    light: tilePlain('#ffeef2'),
    dark: tilePlain('#f2b2c8'),
    frame: frame(FR.plum, { studs: 'round' }),
  },
  b: {
    name: 'B. Blossom board',
    note: 'The board carries the detail: scattered petals on every square, a flowering branch around the frame, blossom corners. Pieces only recoloured, with a pink collar and one petal dot.',
    piece: pieceB,
    light: tilePetals('#fff3f5', '#ffc9da', '#f08fb0', 3),
    dark: tilePetals('#f1a3bd', '#ffd3e2', '#d9718f', 8),
    frame: frame(FR.rose, { branches: true, studs: 'blossom' }),
  },
  c: {
    name: 'C. Redrawn pieces',
    note: 'New piece designs: flower pawn, pagoda rook, bud bishop, horse with a blossom mane, bloom queen, cherry-tree king. Board is calm and plain.',
    piece: pieceC,
    light: tilePlain('#fdf0f1'),
    dark: tilePlain('#dba2bd'),
    frame: frame(FR.plum, { studs: 'round' }),
  },
};

// 1.e4 e5 2.Nf3 Nc6 3.Bb5
const POS = ['r.bqkbnr', 'pppp.ppp', '..n.....', '.B..p...', '....P...', '.....N..', 'PPPP.PPP', 'RNBQK..R'];
function boardImg(set, pieces, framed) {
  const off = framed ? 20 : 0;
  const c = new Canvas(320 + 2 * off, 320 + 2 * off);
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      c.blit((r + f) % 2 === 0 ? set.light : set.dark, off + f * 40, off + r * 40);
      const ch = POS[r][f];
      if (ch !== '.') c.blit(pieces[(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()], off + f * 40, off + r * 40);
    }
  if (framed) c.blit(set.frame, 0, 0);
  return c;
}
const lstar = (hexc) => {
  const n = parseInt(hexc.slice(1), 16);
  const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};

const page = [];
for (const [id, set] of Object.entries(SETS)) {
  const pieces = {};
  for (const side of ['w', 'b']) for (const t of PIECE_ORDER) pieces[side + t] = set.piece(t, side);
  for (const [k, v] of Object.entries(pieces)) put(`${id}/pieces/${k}.png`, v);
  put(`${id}/light.png`, set.light);
  put(`${id}/dark.png`, set.dark);
  put(`${id}/frame.png`, set.frame);
  const framed = boardImg({ ...set }, pieces, true);
  const phone = boardImg({ ...set }, pieces, false);
  put(`${id}/board.png`, framed);
  put(`${id}/board-phone.png`, phone);
  const strip = new Canvas(40 * 12, 40);
  ['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'].forEach((k, i) => strip.blit(pieces[k], i * 40, 0));
  put(`${id}/strip.png`, strip);
  const wL = lstar(PAL.body.w.B);
  const bL = lstar(PAL.body.b.B);
  const sL = lstar(id === 'b' ? '#fff3f5' : id === 'a' ? '#ffeef2' : '#fdf0f1');
  const sD = lstar(id === 'b' ? '#f3a9c1' : id === 'a' ? '#f2b2c8' : '#dba2bd');
  console.log(`${id}: white body L*=${wL.toFixed(0)}, black body L*=${bL.toFixed(0)} (diff ${(wL - bL).toFixed(0)}, need >=35); squares L* ${sL.toFixed(0)} / ${sD.toFixed(0)} (diff ${(sL - sD).toFixed(0)}, need >=12)`);
  page.push({ id, set, framed: framed.png().toString('base64'), phone: phone.png().toString('base64'), strip: strip.png().toString('base64') });
}

// current default set for comparison
const defStrip = new Canvas(40 * 12, 40);
['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'].forEach((k, i) => {
  const f = path.join(root, 'web', 'public', 'art', 'pieces', `${k}.png`);
  // decode via the generator's own pieces is unnecessary: embed the PNG file directly in the page instead
  void i;
  void f;
});
const defImgs = ['wk', 'wq', 'wr', 'wb', 'wn', 'wp', 'bk', 'bq', 'br', 'bb', 'bn', 'bp'].map((k) => fs.readFileSync(path.join(root, 'web', 'public', 'art', 'pieces', `${k}.png`)).toString('base64'));

const img = (b64, z = 1) => `<img src="data:image/png;base64,${b64}" style="image-rendering:pixelated;zoom:${z};display:block">`;
const html = `<!doctype html><meta charset="utf-8"><title>Sakura skin: 3 directions</title>
<body style="font:14px/1.5 system-ui;background:#fff7f9;color:#3a1426;margin:20px;max-width:1500px">
<h1 style="margin:0 0 4px">Sakura: three directions (no effects yet)</h1>
<p style="margin:0 0 16px;max-width:900px">Mood: dreamy and healing, a calm contrast to the battle and survival feel of the rest of the game. Light base theme, pink on plum. Same position in all three (1.e4 e5 2.Nf3 Nc6 3.Bb5), framed board at its real size (360px). Sources: <code>docs/design/art/skins/sakura/&lt;a|b|c&gt;/</code>.</p>
<div style="display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start">
${page.map((p) => `<div style="width:360px"><h2 style="font-size:18px;margin:0 0 4px">${p.set.name}</h2><p style="margin:0 0 8px;min-height:64px">${p.set.note}</p>${img(p.framed)}</div>`).join('')}
</div>
<h2>Pieces at 3x (king, queen, rook, bishop, knight, pawn; white then black)</h2>
<div style="background:#ffeef2;padding:8px;display:inline-block"><b>Current default set</b><div style="display:flex">${defImgs.map((b) => img(b, 2)).join('')}</div></div>
${page.map((p) => `<div style="background:#ffeef2;padding:8px;margin-top:8px;display:inline-block"><b>${p.set.name}</b>${img(p.strip, 2)}</div>`).join('<br>')}
<h2>Same set on a phone (320px board, no frame)</h2>
<div style="display:flex;gap:20px;flex-wrap:wrap">${page.map((p) => `<div>${img(p.phone)}</div>`).join('')}</div>
</body>`;
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('wrote', out);
