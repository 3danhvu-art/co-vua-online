// Royal Crimson pieces, round 3: chibi court characters with detailed gear (owner refs: fur cloaks, halo crowns,
// gold-trimmed robes). Each piece only needs to evoke its chess symbol. Hand-placed pixels on a 34x38 grid,
// symmetric helpers, automatic left-light shading per material and a 1px outer outline. Output 40x40.
import { Canvas } from './pixel.mjs';

const W = 34, H = 38;
// palette per side: base letters are shaded automatically (hi on the lit left edge, shade on right/bottom edges)
const SIDE = {
  w: {
    o: '#3a1a24', M: '#ebe2cf', W: '#fffaf0', D: '#c4b596',
    r: '#cc3e5c', R: '#f2849a', q: '#982444',
    y: '#e0b040', Y: '#fff0a0', g: '#a8741c',
    F: '#ffffff', f: '#ddd4c6', k: '#2a1a24',
    n: '#c8ccd6', m: '#f2f4f8', N: '#8a90a0',
    h: '#e8c070', I: '#fff0b8', J: '#b88a40',
    s: '#f8d8bc', S: '#e0aa88', e: '#2a1a24', b: '#f2849a',
    c: '#b02a4c', C: '#ffd0dc',
  },
  b: {
    o: '#0a070c', M: '#2e2a36', W: '#56525e', D: '#17141c',
    r: '#68142e', R: '#9a2c4c', q: '#420a1c',
    y: '#d0a034', Y: '#f4d878', g: '#94661a',
    F: '#76727e', f: '#4e4a56', k: '#0a070c',
    n: '#44475a', m: '#6e7286', N: '#262833',
    h: '#2a2230', I: '#4a3e52', J: '#16121a',
    s: '#f0caa8', S: '#cc9474', e: '#0a070c', b: '#d47088',
    c: '#b02a4c', C: '#ffd0dc',
  },
};
// base letter -> [hi, shade]
const SHADE = { M: ['W', 'D'], r: ['R', 'q'], y: ['Y', 'g'], F: ['F', 'f'], n: ['m', 'N'], h: ['I', 'J'], s: ['s', 'S'] };

function grid() {
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const put = (x, y, ch) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; };
  const span = (y, x0, x1, ch) => { for (let x = x0; x <= x1; x++) put(x, y, ch); };
  const sym = (y, x0, x1, ch) => { span(y, x0, x1, ch); span(y, W - 1 - x1, W - 1 - x0, ch); };
  const sp = (x, y, ch) => { put(x, y, ch); put(W - 1 - x, y, ch); };
  return { g, put, span, sym, sp };
}
// chibi head: hair cap + face with big eyes, top row at y
function head(G, y, { hair = 'h', long = 0, eyes = 'e' } = {}) {
  const { sym, sp, span } = G;
  sym(y, 10, 16, hair);
  sym(y + 1, 9, 16, hair);
  sym(y + 2, 8, 10, hair); sym(y + 2, 11, 16, 's');
  sym(y + 3, 8, 9, hair); sym(y + 3, 10, 16, 's');
  sym(y + 4, 8, 9, hair); sym(y + 4, 10, 16, 's'); sp(12, y + 4, eyes); sp(13, y + 4, eyes);
  sym(y + 5, 8, 9, hair); sym(y + 5, 10, 16, 's'); sp(12, y + 5, eyes); sp(13, y + 5, 'C');
  sym(y + 6, 8, 9, hair); sym(y + 6, 10, 16, 's'); sp(11, y + 6, 'b');
  sym(y + 7, 9, 9, hair); sym(y + 7, 10, 16, 's'); span(y + 7, 16, 17, 'S');
  sym(y + 8, 11, 16, 's');
  // fringe
  sp(11, y + 2, hair); sp(14, y + 2, hair); sp(15, y + 2, hair); sp(16, y + 2, hair);
  for (let i = 0; i < long; i++) { sym(y + 8 + i, 7, 9, hair); }
}
function shadeAndRender(g, side) {
  const P = SIDE[side];
  const base = (ch) => (SHADE[ch] ? ch : null);
  const out = g.map((r) => r.slice());
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ch = g[y][x];
      const b = base(ch);
      if (!b) continue;
      const fam = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H ? '.' : g[yy][xx]);
      if (fam(x - 1, y) !== ch || (fam(x, y - 1) !== ch && ch !== 's')) out[y][x] = SHADE[b][0];
      if (fam(x + 1, y) !== ch || fam(x, y + 1) !== ch) out[y][x] = SHADE[b][1];
      if (ch === 's' && fam(x - 1, y) !== ch) out[y][x] = 's';
    }
  const c = new Canvas(40, 40);
  const ox = 3, oy = 2;
  const filled = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g[y][x] !== '.';
  for (let y = -1; y <= H; y++)
    for (let x = -1; x <= W; x++) {
      if (filled(x, y)) c.set(ox + x, oy + y, P[out[y][x]] || '#ff00ff');
      else if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) c.set(ox + x, oy + y, P.o);
    }
  return c;
}

// ======================= KING: cross crown, ermine fur cloak, crimson robe, gold scepter =======================
function king() {
  const G = grid(); const { sym, sp, span, put } = G;
  // crown with cross
  span(0, 16, 17, 'y'); span(1, 14, 19, 'y'); span(2, 16, 17, 'y');
  sp(9, 3, 'y'); span(3, 16, 17, 'y');
  sym(4, 9, 10, 'y'); sym(4, 15, 16, 'y'); span(4, 16, 17, 'c');
  sym(5, 9, 11, 'y'); sym(5, 14, 16, 'y'); span(5, 16, 17, 'c');
  sym(6, 9, 16, 'y'); sym(7, 9, 16, 'y'); sp(11, 7, 'c'); sp(14, 7, 'c');
  head(G, 8);
  // ermine fur collar, wide over the shoulders
  sym(16, 4, 16, 'F'); sym(17, 3, 16, 'F'); sym(18, 3, 16, 'F');
  for (const x of [6, 10, 14]) sp(x, 17, 'k');
  sym(16, 15, 16, 'y'); span(17, 16, 17, 'c'); // gold clasp with a gem
  // cloak (crimson) flaring to the hem, fur front edges, white robe in the opening with a gold trim
  for (let y = 19; y <= 35; y++) {
    const half = Math.min(16, 12 + Math.floor((y - 19) / 4));
    sym(y, 16 - half, 16, 'r');
    sym(y, 2 + (16 - half) - 2, 2 + (16 - half) - 1, 'F'); // outer fur trim
    sym(y, 12, 13, 'F');
    sym(y, 14, 16, 'M');
    if (y % 3 === 0) sp(12, y, 'k');
  }
  for (let y = 19; y <= 35; y++) { sp(14, y, 'y'); }
  span(25, 15, 18, 'y'); span(26, 16, 17, 'c');
  // gold embroidery on the cloak
  for (const [x, y] of [[7, 24], [8, 25], [6, 25], [7, 26], [6, 31], [7, 32], [5, 32], [6, 33]]) sp(x, y, 'y');
  // fur hem
  sym(35, 1, 16, 'F'); sym(36, 1, 16, 'F'); for (const x of [3, 7, 11, 15]) sp(x, 36, 'k');
  // scepter on the right side: gold rod with a crimson orb
  for (let y = 13; y <= 30; y++) put(29, y, 'y');
  span(11, 28, 30, 'c'); span(12, 28, 30, 'c'); put(29, 10, 'y');
  return G.g;
}

// ======================= QUEEN: halo sun-crown, long hair, mantle over a white gown =======================
function queen() {
  const G = grid(); const { sym, sp, span } = G;
  // sun crown: tall centre spike, side spikes fanning out, gold band with gems
  for (let y = 0; y <= 4; y++) span(y, 16, 17, 'y');
  for (let y = 2; y <= 4; y++) sp(12, y, 'y');
  sp(7, 2, 'y'); sp(8, 3, 'y'); sp(9, 4, 'y'); sp(5, 4, 'y'); sp(6, 5, 'y');
  sp(14, 3, 'y'); sp(14, 4, 'y');
  sym(5, 8, 16, 'y'); sym(6, 9, 16, 'y'); span(5, 16, 17, 'c'); sp(12, 5, 'c');
  head(G, 7, { long: 9 });
  // mantle and gown
  for (let y = 16; y <= 36; y++) {
    const half = Math.min(16, 7 + Math.floor((y - 16) / 1.9));
    sym(y, 16 - half, 16, 'M');
    sym(y, 16 - half, Math.min(13, 16 - half + 3), 'r');
    if (y > 17) sp(Math.min(13, 16 - half + 4), y, 'y');
  }
  sym(16, 10, 16, 'y'); span(17, 16, 17, 'c'); // gold collar + gem
  for (let y = 20; y <= 34; y += 4) { span(y, 16, 17, 'y'); span(y + 1, 16, 17, 'c'); }
  sym(36, 1, 16, 'y');
  return G.g;
}

// ======================= ROOK: tower-helm guard with a big crimson tower shield =======================
function rook() {
  const G = grid(); const { sym, sp, span } = G;
  // battlemented great helm
  sym(2, 8, 10, 'n'); span(2, 15, 18, 'n'); sym(3, 8, 10, 'n'); span(3, 15, 18, 'n');
  sym(4, 8, 16, 'n'); sym(5, 8, 16, 'n');
  sym(6, 8, 16, 'y');
  for (let y = 7; y <= 13; y++) sym(y, 8, 16, 'n');
  sym(9, 10, 15, 'o'); sp(12, 9, 'C'); // eye slit with a glint
  sym(11, 15, 16, 'o'); sym(12, 15, 16, 'o'); // breathing holes
  // pauldrons and body armour
  sym(14, 4, 16, 'n'); sym(15, 3, 16, 'n'); sym(14, 4, 6, 'y');
  for (let y = 16; y <= 33; y++) sym(y, 5, 16, 'M');
  // big tower shield in front: battlement top, crimson field, gold rim and a gold tower emblem
  for (const x0 of [8, 13, 18, 23]) { span(16, x0, x0 + 2, 'y'); span(17, x0, x0 + 2, 'y'); }
  for (let y = 18; y <= 33; y++) { span(y, 7, 26, 'y'); }
  for (let y = 19; y <= 32; y++) { span(y, 8, 25, 'r'); }
  span(22, 13, 20, 'y'); span(23, 13, 20, 'y');
  for (let y = 24; y <= 30; y++) span(y, 14, 19, 'y');
  span(21, 13, 13, 'y'); span(21, 16, 17, 'y'); span(21, 20, 20, 'y');
  span(28, 16, 17, 'q'); span(29, 16, 17, 'q'); span(30, 16, 17, 'q');
  // boots
  sym(34, 9, 13, 'M'); sym(35, 8, 13, 'M'); sym(36, 8, 13, 'y');
  return G.g;
}

// ======================= BISHOP: tall mitre with gold cross and slit, robe with a gold stole, crozier =======================
function bishop() {
  const G = grid(); const { sym, sp, span, put } = G;
  // mitre
  span(0, 16, 17, 'y');
  for (let y = 1; y <= 10; y++) { const half = Math.min(6, 1 + Math.floor(y * 0.6)); sym(y, 16 - half, 16, 'M'); }
  for (let y = 2; y <= 9; y++) span(y, 16, 17, 'y'); span(5, 14, 19, 'y');
  for (let y = 2; y <= 6; y++) put(20 - y, y + 1, 'r'); // the bishop's slit, crimson
  sym(10, 10, 16, 'y'); sym(11, 10, 16, 'y');
  head(G, 11);
  // robe
  for (let y = 20; y <= 36; y++) { const half = Math.min(14, 8 + Math.floor((y - 20) / 2.5)); sym(y, 16 - half, 16, 'M'); }
  sym(20, 9, 16, 'r'); sym(21, 8, 16, 'r'); // crimson cape (mozzetta)
  for (let y = 22; y <= 36; y++) { sp(13, y, 'y'); sp(14, y, 'y'); }
  for (const y of [26, 31]) { span(y, 15, 18, 'y'); span(y - 1, 16, 17, 'y'); span(y + 1, 16, 17, 'y'); }
  sym(36, 3, 16, 'y');
  // crozier on the left
  for (let y = 9; y <= 36; y++) put(3, y, 'y');
  span(5, 2, 4, 'y'); put(1, 6, 'y'); put(1, 7, 'y'); put(2, 8, 'y'); put(5, 6, 'y'); put(5, 7, 'y');
  return G.g;
}

// ======================= KNIGHT: barded warhorse bust, gold chanfron, crimson plume and caparison =======================
function knight() {
  const G = grid(); const { span, put } = G;
  const rows = [
    // head facing left, drawn as spans [x0, x1] per row from y=2
    [17, 19], [16, 21], [15, 23], [13, 24], [11, 25], [9, 26], [7, 26], [5, 27], [3, 27], [2, 27], [2, 27], [3, 28], [5, 28],
    [9, 28], [13, 29], [15, 29], [16, 30], [16, 30], [15, 30], [14, 31], [13, 31], [12, 31], [11, 32], [10, 32], [9, 32],
  ];
  rows.forEach(([a, b], i) => span(i + 2, a, b, 'M'));
  // ear and plume
  span(0, 18, 19, 'M'); span(1, 17, 20, 'M');
  for (const [x, y] of [[22, 0], [23, 0], [21, 1], [22, 1], [23, 1], [24, 1], [24, 2], [25, 2], [25, 3], [26, 3]]) put(x, y, 'r');
  // gold chanfron (face plate) down the nose
  for (let y = 4; y <= 13; y++) { const x0 = Math.max(3, 16 - y); span(y, x0, x0 + 2, 'y'); }
  span(8, 13, 15, 'n'); span(9, 12, 14, 'n');
  // eye with a gold guard ring
  span(6, 16, 18, 'y'); span(7, 16, 16, 'y'); span(7, 18, 18, 'y'); put(17, 7, 'e'); span(8, 16, 18, 'y');
  put(4, 11, 'o'); put(3, 13, 'o'); // nostril, mouth
  // braided mane on the back of the neck
  for (let y = 3; y <= 18; y += 2) { put(26 + Math.min(3, Math.floor(y / 6)), y, 'r'); put(27 + Math.min(3, Math.floor(y / 6)), y + 1, 'r'); }
  // crimson caparison with gold border and tassels
  for (let y = 22; y <= 33; y++) span(y, 8 - Math.floor((y - 22) / 3), 33, 'r');
  span(22, 8, 33, 'y'); for (const x of [10, 15, 20, 25, 30]) { put(x, 26, 'y'); put(x - 1, 27, 'y'); put(x + 1, 27, 'y'); put(x, 28, 'y'); }
  span(34, 4, 33, 'y'); span(35, 4, 33, 'y');
  for (const x of [6, 12, 18, 24, 30]) put(x, 36, 'y');
  return G.g;
}

// ======================= PAWN: foot soldier, kettle helm, crimson tabard, spear =======================
function pawn() {
  const G = grid(); const { sym, sp, span, put } = G;
  sym(8, 11, 16, 'n'); sym(9, 9, 16, 'n'); sym(10, 9, 16, 'n');
  sym(11, 6, 16, 'y'); // gold helm brim
  head(G, 10);
  sym(19, 9, 16, 'y'); // gorget
  for (let y = 20; y <= 33; y++) { const half = Math.min(11, 7 + Math.floor((y - 20) / 4)); sym(y, 16 - half, 16, 'M'); }
  for (let y = 20; y <= 33; y++) sym(y, 13, 16, 'r');
  span(24, 15, 18, 'y'); span(25, 16, 17, 'y'); span(23, 16, 17, 'y'); // gold emblem
  sym(28, 13, 16, 'y');
  sym(34, 8, 12, 'M'); sym(35, 7, 12, 'M'); sym(36, 7, 12, 'y');
  // spear on the right
  for (let y = 6; y <= 36; y++) put(28, y, 'J' === 'J' ? 'h' : 'h');
  put(28, 2, 'n'); span(3, 27, 29, 'n'); span(4, 27, 29, 'n'); put(28, 5, 'y');
  return G.g;
}

const DESIGNS = { k: king, q: queen, r: rook, b: bishop, n: knight, p: pawn };
export function royalChar(type, side) {
  // drop one near-duplicate hem row so the 1px outline keeps a clear cell margin on top and bottom
  const g = DESIGNS[type]();
  g.splice(35, 1);
  g.push(Array(W).fill('.'));
  return shadeAndRender(g, side);
}
