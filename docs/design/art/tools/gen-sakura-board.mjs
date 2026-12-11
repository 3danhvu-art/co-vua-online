// Sakura skin, direction C: the whole board is one miniature painting (320x320) that lies under a soft wash,
// with the checker baked in so every square stays readable. No tile repeats.
// Writes only docs/design/art/skins/sakura/board/<scene>/ and docs/design/art/skins/sakura/board/index.html.
// Run from the repo root: node docs/design/art/tools/gen-sakura-board.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './pixel.mjs';
import { PIECE_ORDER, pieceC, frame, FR } from './sakura-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..', '..');
const out = path.join(root, 'docs', 'design', 'art', 'skins', 'sakura', 'board');
const W = 320;

// ---------------- tiny painter ----------------
const rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map((r) => r.map((v) => (v + 0.5) / 16));
const rng = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
class Paint {
  constructor() {
    this.d = new Uint8Array(W * W * 3);
  }
  set(x, y, c) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= W || y >= W) return;
    const i = (y * W + x) * 3;
    this.d[i] = c[0];
    this.d[i + 1] = c[1];
    this.d[i + 2] = c[2];
  }
  get(x, y) {
    x = Math.max(0, Math.min(W - 1, Math.floor(x)));
    y = Math.max(0, Math.min(W - 1, Math.floor(y)));
    const i = (y * W + x) * 3;
    return [this.d[i], this.d[i + 1], this.d[i + 2]];
  }
  fill(test, colour) {
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (test(x + 0.5, y + 0.5)) this.set(x, y, typeof colour === 'function' ? colour(x, y) : colour);
  }
  circle(cx, cy, r, c) {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(W - 1, Math.ceil(cy + r)); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) this.set(x, y, c);
  }
  ell(cx, cy, rx, ry, c) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(W - 1, Math.ceil(cy + ry)); y++)
      for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(W - 1, Math.ceil(cx + rx)); x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.set(x, y, c);
  }
  rect(x0, y0, x1, y1, c) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c);
  }
  poly(pts, c) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(W - 1, Math.ceil(Math.max(...ys))); y++)
      for (let x = 0; x < W; x++) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.set(x, y, c);
      }
  }
  line(x0, y0, x1, y1, t0, c, t1 = t0) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      this.circle(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, (t0 + (t1 - t0) * k) / 2, c);
    }
  }
  // vertical gradient with ordered dithering between the colour stops
  gradient(y0, y1, stops) {
    for (let y = y0; y < y1; y++)
      for (let x = 0; x < W; x++) {
        const pos = ((y - y0) / (y1 - y0 - 1)) * (stops.length - 1);
        const i = Math.min(stops.length - 2, Math.floor(pos));
        this.set(x, y, pos - i > BAYER[y & 3][x & 3] ? stops[i + 1] : stops[i]);
      }
  }
}

// ---------------- value noise ----------------
const noise = (seed, scale) => {
  const h = (ix, iy) => {
    const s = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return (x, y) => {
    const fx = x / scale;
    const fy = y / scale;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const ux = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
    const uy = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
    const a = h(ix, iy) * (1 - ux) + h(ix + 1, iy) * ux;
    const b = h(ix, iy + 1) * (1 - ux) + h(ix + 1, iy + 1) * ux;
    return a * (1 - uy) + b * uy;
  };
};

// ---------------- shared scene pieces ----------------
const BLOSSOM = ['#ffe9f0', '#ffc9da', '#ffa3c2', '#ee6fa3', '#c9487f'].map(rgb); // light -> dark
// a clump of blossoms: lit from the upper left
function clump(p, cx, cy, r, rnd) {
  p.circle(cx, cy, r, BLOSSOM[2]);
  p.fill((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r && (x - cx) * 0.55 + (y - cy) * 0.83 > r * 0.42, BLOSSOM[3]);
  p.fill((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r && (x - cx) * 0.55 + (y - cy) * 0.83 > r * 0.78, BLOSSOM[4]);
  p.circle(cx - r * 0.18, cy - r * 0.22, r * 0.68, BLOSSOM[1]);
  p.circle(cx - r * 0.3, cy - r * 0.36, r * 0.38, BLOSSOM[0]);
  for (let i = 0; i < r * 1.2; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * r * 0.92;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d;
    const lit = (x - cx) * 0.55 + (y - cy) * 0.83 < 0;
    p.rect(Math.floor(x), Math.floor(y), Math.floor(x) + 1, Math.floor(y), lit ? BLOSSOM[rnd() < 0.5 ? 0 : 1] : BLOSSOM[rnd() < 0.5 ? 2 : 3]);
  }
}
const TRUNK = ['#b87758', '#8a4a3c', '#5a2a3a'].map(rgb);
function branch(p, pts, t0, t1) {
  for (let i = 0; i < pts.length - 1; i++) {
    const k0 = i / (pts.length - 1);
    const k1 = (i + 1) / (pts.length - 1);
    const a = t0 + (t1 - t0) * k0;
    const b = t0 + (t1 - t0) * k1;
    p.line(pts[i][0] + 1, pts[i][1] + 1, pts[i + 1][0] + 1, pts[i + 1][1] + 1, a, TRUNK[2], b);
    p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], a - 1, TRUNK[1], b - 1);
    p.line(pts[i][0] - a * 0.18, pts[i][1], pts[i + 1][0] - b * 0.18, pts[i + 1][1], Math.max(1, a * 0.3), TRUNK[0], Math.max(1, b * 0.3));
  }
}
function petals(p, rnd, n, bias = 0) {
  const cols = ['#ffb3cb', '#ffdce8', '#ff8fb3', '#fff4f7'].map(rgb);
  for (let i = 0; i < n; i++) {
    const x = Math.floor((bias ? rnd() ** bias : rnd()) * (W - 3));
    const y = 4 + Math.floor(rnd() * (W - 10));
    const c = cols[Math.floor(rnd() * cols.length)];
    const k = rnd();
    if (k < 0.4) {
      p.set(x, y, c);
      p.set(x + 1, y, c);
    } else if (k < 0.75) {
      p.rect(x, y, x + 1, y + 1, c);
      p.set(x + 1, y + 1, cols[2]);
    } else {
      p.set(x, y, c);
      p.set(x + 1, y, c);
      p.set(x + 2, y + 1, c);
    }
  }
}

// ---------------- scene 1: spring lake at dusk ----------------
function lakeScene() {
  const p = new Paint();
  const rnd = rng(7);
  p.gradient(0, 158, ['#d4c6ee', '#e4ccf0', '#f5d4e8', '#fddcdf', '#ffe9d2'].map(rgb));
  // sun and glow
  const sx = 236;
  const sy = 96;
  for (let y = 0; y < 158; y++)
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x + 0.5 - sx, y + 0.5 - sy);
      if (d < 26) p.set(x, y, rgb('#fff7e8'));
      else if (d < 56 && (1 - (d - 26) / 30) * 0.9 > BAYER[y & 3][x & 3]) p.set(x, y, rgb(d < 38 ? '#ffeedd' : '#fde3e2'));
    }
  // clouds
  const cloud = (cx, cy, s) => {
    const parts = [[-0.6, 0, 0.32], [-0.2, -0.18, 0.42], [0.25, -0.08, 0.38], [0.62, 0.04, 0.28]];
    for (const [dx, dy, r] of parts) p.circle(cx + dx * s, cy + dy * s + 2, r * s, rgb('#f3d0e2'));
    for (const [dx, dy, r] of parts) p.circle(cx + dx * s, cy + dy * s, r * s, rgb('#fff5f8'));
    p.rect(Math.floor(cx - s), Math.floor(cy + s * 0.3), Math.floor(cx + s), Math.floor(cy + s * 0.4), rgb('#fddce4'));
  };
  cloud(64, 52, 34);
  cloud(150, 30, 26);
  cloud(290, 40, 24);
  cloud(40, 110, 22);
  // mountains
  const ridge = (f, c, y1 = 160) => p.fill((x, y) => y >= f(x) && y < y1, c);
  ridge((x) => 128 + 9 * Math.sin(x * 0.028 + 1) + 6 * Math.sin(x * 0.07 + 2), rgb('#d9c3e5'));
  p.poly([[100, 152], [172, 104], [194, 80], [216, 80], [238, 102], [316, 152]], rgb('#c5aad9'));
  p.poly([[216, 80], [238, 102], [316, 152], [236, 152], [224, 112]], rgb('#ad90c6'));
  p.poly([[194, 80], [216, 80], [224, 93], [216, 89], [210, 97], [203, 90], [196, 98], [188, 93]], rgb('#fff6fb'));
  p.poly([[216, 80], [224, 93], [216, 89], [214, 84]], rgb('#e9d6f0'));
  ridge((x) => 140 + 7 * Math.sin(x * 0.04) + 4 * Math.sin(x * 0.11 + 1), rgb('#c9b1db'));
  for (let y = 138; y < 154; y++)
    for (let x = 0; x < W; x++) {
      const k = 1 - Math.abs(y - 146) / 8;
      if (k * 0.95 > BAYER[y & 3][x & 3]) p.set(x, y, rgb('#fff1f0'));
    }
  // lake
  p.gradient(152, W, ['#f3dcea', '#e6d6ee', '#d6d6ee', '#c6d0ea', '#b9c6e6'].map(rgb));
  for (let i = 0; i < 520; i++) {
    const y = 156 + Math.floor(rnd() * 160);
    const x = Math.floor(rnd() * W);
    const len = 3 + Math.floor(rnd() * (4 + (y - 152) * 0.12));
    p.rect(x, y, x + len, y, rgb(rnd() < 0.62 ? '#fff1f7' : '#b7bfe3'));
  }
  for (let y = 158; y < 304; y += 2) {
    const w = 3 + (y - 156) * 0.1;
    const x0 = sx + Math.sin(y * 0.5) * 2 - w / 2;
    if (rnd() < 0.8) p.rect(Math.floor(x0 + rnd() * w * 0.3), y, Math.floor(x0 + w * (0.6 + rnd() * 0.4)), y, rgb(y < 200 ? '#fff4de' : '#ffe9d0'));
  }
  // island with a pagoda (echoes the rook)
  p.ell(270, 158, 40, 7, rgb('#7e6a9a'));
  p.ell(270, 156, 38, 5, rgb('#9a86b4'));
  p.rect(262, 140, 277, 152, rgb('#8670a4'));
  p.poly([[250, 140], [262, 133], [277, 133], [289, 140], [283, 144], [256, 144]], rgb('#ee9fbd'));
  p.rect(264, 126, 275, 134, rgb('#8670a4'));
  p.poly([[256, 126], [265, 119], [274, 119], [283, 126], [278, 129], [261, 129]], rgb('#ee9fbd'));
  p.rect(266, 113, 273, 120, rgb('#8670a4'));
  p.poly([[260, 114], [267, 106], [272, 106], [279, 114], [275, 117], [264, 117]], rgb('#ee9fbd'));
  p.rect(269, 96, 270, 107, rgb('#6e5a8a'));
  p.rect(263, 141, 266, 152, rgb('#6e5a8a'));
  for (let y = 160; y < 176; y += 2) p.rect(262 + Math.floor(rnd() * 4), y, 276 - Math.floor(rnd() * 4), y, rgb('#a392bd'));
  // torii standing in the water
  const tor = rgb('#e2647f');
  const toD = rgb('#b4445e');
  p.rect(188, 160, 191, 180, tor);
  p.rect(201, 160, 204, 180, tor);
  p.rect(189, 160, 190, 180, rgb('#f08ea3'));
  p.rect(202, 160, 203, 180, rgb('#f08ea3'));
  p.rect(190, 165, 202, 167, toD);
  p.poly([[183, 159], [208, 159], [210, 154], [181, 154]], tor);
  p.rect(183, 159, 208, 160, toD);
  for (let y = 182; y < 194; y += 2) {
    p.rect(188 + (y % 4 === 0 ? 0 : 1), y, 191, y, rgb('#eba2b4'));
    p.rect(201, y, 204 - (y % 4 === 0 ? 1 : 0), y, rgb('#eba2b4'));
  }
  // grassy bank, lower left
  const bank = [[0, 224], [30, 231], [70, 244], [110, 262], [150, 286], [190, 306], [226, 320], [0, 320]];
  p.poly(bank.map(([x, y]) => [x, y + 3]), rgb('#8fb88a'));
  p.poly(bank, rgb('#bcd9a2'));
  const gn = noise(3, 9);
  p.fill((x, y) => y > 222 && p.get(x, y)[0] === 188 && p.get(x, y)[1] === 217, (x, y) => rgb(gn(x, y) > 0.62 ? '#cfe6b6' : gn(x, y) < 0.34 ? '#a8cc94' : '#bcd9a2'));
  // the tree: canopy behind, trunk and branches in front
  const blobs = [[26, 118, 34], [62, 92, 38], [100, 84, 36], [132, 108, 34], [150, 138, 26], [88, 130, 40], [40, 160, 26], [118, 150, 30], [72, 58, 30], [20, 72, 28], [112, 50, 26], [14, 34, 26], [150, 70, 24], [60, 22, 26], [124, 22, 24], [8, 150, 20], [100, 112, 30]];
  for (const [cx, cy, r] of blobs.sort((a, b) => a[1] - b[1])) clump(p, cx, cy, r, rnd);
  branch(p, [[54, 262], [52, 232], [56, 200], [60, 170], [62, 148]], 14, 8);
  branch(p, [[58, 198], [44, 184], [28, 168]], 6, 3);
  branch(p, [[58, 188], [78, 172], [100, 160]], 6, 3);
  branch(p, [[60, 160], [76, 142], [96, 128]], 5, 3);
  branch(p, [[56, 164], [42, 148], [30, 136]], 4, 2);
  for (const [cx, cy, r] of [[28, 166, 11], [100, 158, 12], [96, 126, 10], [30, 134, 9], [82, 150, 9]]) clump(p, cx, cy, r, rnd);
  // grass tufts and roots
  p.rect(36, 262, 72, 263, rgb('#8fb88a'));
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * 200);
    const y = 238 + Math.floor(rnd() * 80);
    if (p.get(x, y)[1] > 200 && p.get(x, y)[0] < 200) p.rect(x, y, x, y - 1 - Math.floor(rnd() * 2), rgb(rnd() < 0.5 ? '#a0c88c' : '#d8ecc0'));
  }
  petals(p, rnd, 150, 1.6);
  // petals resting on the water
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * W);
    const y = 164 + Math.floor(rnd() * 150);
    const c = p.get(x, y);
    if (c[2] > c[1] + 8 && c[0] > 170) p.rect(x, y, x + 2, y, rgb(rnd() < 0.5 ? '#ffc3d6' : '#ff9fbf'));
  }
  return p;
}

// ---------------- scene 2: koi pond from above ----------------
function pondScene() {
  const p = new Paint();
  const rnd = rng(21);
  const g1 = noise(5, 26);
  const g2 = noise(9, 9);
  const greens = ['#d3e8b8', '#c0dba6', '#aecf98', '#9bc08a'].map(rgb);
  p.fill(() => true, (x, y) => {
    const v = g1(x, y) * 0.7 + g2(x, y) * 0.3;
    const pos = v * 3;
    const i = Math.min(2, Math.floor(pos));
    return pos - i > BAYER[y & 3][x & 3] ? greens[i + 1] : greens[i];
  });
  const cx = 166;
  const cy = 172;
  const R = (th) => 118 * (1 + 0.1 * Math.sin(3 * th + 1) + 0.07 * Math.sin(5 * th + 2) + 0.05 * Math.sin(7 * th));
  const depth = (x, y) => {
    const dx = (x - cx) / 1.04;
    const dy = (y - cy) / 0.94;
    const d = Math.hypot(dx, dy);
    return 1 - d / R(Math.atan2(dy, dx));
  };
  const water = ['#dbf0f0', '#bfe2ec', '#9ccbe3', '#80b3d8', '#6a9fcf'].map(rgb);
  const wn = noise(11, 14);
  p.fill((x, y) => depth(x, y) > 0, (x, y) => {
    const d = depth(x, y);
    const pos = Math.min(3.99, Math.max(0, d * 5.2 + (wn(x, y) - 0.5) * 0.9));
    const i = Math.floor(pos);
    return pos - i > BAYER[y & 3][x & 3] ? water[i + 1] : water[i];
  });
  // bright sky patches and ripples on the water
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rnd() * W);
    const y = Math.floor(rnd() * W);
    if (depth(x, y) > 0.12) p.rect(x, y, x + 2 + Math.floor(rnd() * 8), y, rgb(rnd() < 0.7 ? '#e6f6f8' : '#7eb0d8'));
  }
  // rim stones
  const stones = [];
  for (let a = 0; a < Math.PI * 2; a += 0.07) {
    const r = R(a) + 2 + rnd() * 2;
    stones.push([cx + Math.cos(a) * r * 1.04, cy + Math.sin(a) * r * 0.94, 4 + rnd() * 3.5]);
  }
  for (const [x, y, r] of stones) {
    p.ell(x + 1, y + 2, r * 1.25, r, rgb('#8f9a86'));
  }
  for (const [x, y, r] of stones) {
    p.ell(x, y, r * 1.25, r, rgb('#b3a8c4'));
    p.ell(x - 0.8, y - 1, r * 1.0, r * 0.75, rgb('#d9d0e4'));
    p.set(x - 1.5, y - 1.5, rgb('#f6f0fa'));
  }
  // lily pads and lotus
  const pads = [[112, 140, 12], [214, 128, 10], [236, 206, 12], [128, 226, 11], [186, 236, 9], [90, 192, 9], [250, 150, 8]];
  for (const [x, y, r] of pads) {
    const under = p.get(x, y);
    p.ell(x + 1, y + 2, r, r * 0.86, rgb('#4f8f72'));
    p.ell(x, y, r, r * 0.86, rgb('#7ec08c'));
    p.ell(x - r * 0.2, y - r * 0.2, r * 0.62, r * 0.5, rgb('#9bd6a0'));
    const a = rnd() * Math.PI * 2;
    p.poly([[x, y], [x + Math.cos(a - 0.22) * (r + 3), y + Math.sin(a - 0.22) * (r + 3)], [x + Math.cos(a + 0.22) * (r + 3), y + Math.sin(a + 0.22) * (r + 3)]], under);
  }
  for (const [x, y] of [[236, 206], [112, 140], [186, 236]]) {
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
      p.circle(x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, 2.5, rgb(k % 2 ? '#ffc3d6' : '#ffa3c2'));
    }
    p.circle(x, y, 2, rgb('#ffe27a'));
  }
  // stepping stones across the pond
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    const x = 40 + k * 232 + (rnd() - 0.5) * 8;
    const y = 262 - k * 170 + Math.sin(k * 5) * 10;
    p.ell(x + 1, y + 3, 11, 8, rgb('#7d8aa0'));
    p.ell(x, y, 11, 8, rgb('#cfc6dd'));
    p.ell(x - 1, y - 1, 8, 5, rgb('#e8e1f0'));
    p.set(x - 4, y - 3, rgb('#fbf8ff'));
    p.set(x + 3, y + 2, rgb('#9fc08a'));
  }
  // koi
  const koi = (x, y, h, bend, pal, len = 9) => {
    const pts = [];
    let a = h;
    let px = x;
    let py = y;
    for (let i = 0; i < len; i++) {
      pts.push([px, py]);
      px += Math.cos(a) * 4.6;
      py += Math.sin(a) * 4.6;
      a += bend;
    }
    const radii = [4.2, 5.4, 6, 5.8, 5.1, 4.3, 3.4, 2.5, 1.7].slice(0, len);
    const last = pts[pts.length - 1];
    const ta = a - bend;
    // tail fin
    p.poly([[last[0], last[1]], [last[0] + Math.cos(ta - 0.55) * 11, last[1] + Math.sin(ta - 0.55) * 11], [last[0] + Math.cos(ta) * 7, last[1] + Math.sin(ta) * 7], [last[0] + Math.cos(ta + 0.55) * 11, last[1] + Math.sin(ta + 0.55) * 11]], rgb(pal.fin));
    pts.forEach(([x2, y2], i) => p.circle(x2 + 1.2, y2 + 1.8, radii[i], rgb('#5f8fb8')));
    pts.forEach(([x2, y2], i) => p.circle(x2, y2, radii[i], rgb(pal.base)));
    pal.patches.forEach(([i, c, r]) => p.circle(pts[i][0] - 0.3, pts[i][1] - 0.4, radii[i] * r, rgb(c)));
    const hd = pts[0];
    const ha = h;
    p.set(hd[0] + Math.cos(ha - 1.1) * 3.4 + Math.cos(ha) * 1.2, hd[1] + Math.sin(ha - 1.1) * 3.4 + Math.sin(ha) * 1.2, rgb('#2a1a2a'));
    p.set(hd[0] + Math.cos(ha + 1.1) * 3.4 + Math.cos(ha) * 1.2, hd[1] + Math.sin(ha + 1.1) * 3.4 + Math.sin(ha) * 1.2, rgb('#2a1a2a'));
    const f = pts[2];
    for (const s of [-1, 1]) p.poly([[f[0], f[1]], [f[0] + Math.cos(h + s * 1.9) * 7 - Math.cos(h) * 2, f[1] + Math.sin(h + s * 1.9) * 7 - Math.sin(h) * 2], [f[0] + Math.cos(h + s * 1.4) * 3, f[1] + Math.sin(h + s * 1.4) * 3]], rgb(pal.fin));
  };
  koi(126, 176, 0.3, 0.12, { base: '#fff4ea', fin: '#ffe0c4', patches: [[1, '#ff8a3a', 0.9], [2, '#e8452e', 0.8], [4, '#ff8a3a', 0.85]] });
  koi(204, 172, 3.5, -0.1, { base: '#ff9a45', fin: '#ffd0a0', patches: [[2, '#fff4ea', 0.8], [5, '#fff4ea', 0.8]] });
  koi(150, 112, 1.2, 0.09, { base: '#fff4ea', fin: '#ffe0c4', patches: [[0, '#e8452e', 0.9], [3, '#2e2a3a', 0.7], [5, '#e8452e', 0.8]] });
  koi(190, 214, -2.2, 0.1, { base: '#ffcf5a', fin: '#fff0b8', patches: [[2, '#fff4ea', 0.7], [4, '#ff8a3a', 0.8]] });
  koi(76, 232, 0.6, 0.11, { base: '#fff4ea', fin: '#ffe0c4', patches: [[1, '#ff8a3a', 0.9], [3, '#ff8a3a', 0.8]] }, 8);
  // ripple rings
  for (const [x, y, r] of [[150, 190, 10], [214, 146, 8], [100, 160, 12]]) {
    for (let a = 0; a < Math.PI * 2; a += 0.08) if (Math.sin(a * 3 + x) > -0.4) p.set(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, rgb('#e6f6f8'));
  }
  // canopies overhanging two corners, casting soft shadows
  const corner = [[16, 18, 36], [58, 8, 30], [10, 66, 28], [86, 40, 26], [40, 52, 30], [292, 306, 40], [262, 316, 32], [318, 262, 30], [244, 288, 26], [284, 270, 30], [312, 20, 22], [300, 6, 24]];
  for (const [x, y, r] of corner) {
    for (let yy = Math.max(0, y - r + 8); yy < Math.min(W, y + r + 10); yy++)
      for (let xx = Math.max(0, x - r + 8); xx < Math.min(W, x + r + 10); xx++)
        if ((xx - x - 8) ** 2 + (yy - y - 10) ** 2 <= r * r) p.set(xx, yy, lerp(p.get(xx, yy), rgb('#5a4a7a'), 0.22));
  }
  for (const [x, y, r] of corner.sort((a, b) => a[1] - b[1])) clump(p, x, y, r, rnd);
  petals(p, rnd, 200);
  return p;
}

// ---------------- wash + checker ----------------
const VEIL = rgb('#fff3f7');
const WHITE = [255, 255, 255];
const SHADE = rgb('#7a5a9a');
// light squares are lifted toward white, dark squares are dimmed with a violet tint: the painting keeps its hues
const liftSquare = (c, k) => lerp(c, WHITE, k);
const dimSquare = (c, k) => lerp([c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k)], SHADE, 0.16);
function finish(p, { veil = 0.18, light = 0.36, dark = 0.2 } = {}) {
  const scene = new Canvas(W, W);
  const board = new Canvas(W, W);
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const base = lerp(p.get(x, y), VEIL, veil);
      scene.set(x, y, [...base.map(Math.round), 255]);
      const lit = (Math.floor(x / 40) + Math.floor(y / 40)) % 2 === 0;
      const c = lit ? liftSquare(base, light) : dimSquare(base, dark);
      board.set(x, y, [...c.map(Math.round), 255]);
    }
  return { scene, board };
}

// ---------------- compose ----------------
const POS = ['r.bqkbnr', 'pppp.ppp', '..n.....', '.B..p...', '....P...', '.....N..', 'PPPP.PPP', 'RNBQK..R'];
const pieces = {};
for (const side of ['w', 'b']) for (const t of PIECE_ORDER) pieces[side + t] = pieceC(t, side);
const fr = frame(FR.plum, { studs: 'blossom' });
const withPieces = (board, framed) => {
  const off = framed ? 20 : 0;
  const c = new Canvas(320 + 2 * off, 320 + 2 * off);
  c.blit(board, off, off);
  for (let r = 0; r < 8; r++)
    for (let f = 0; f < 8; f++) {
      const ch = POS[r][f];
      if (ch !== '.') c.blit(pieces[(ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase()], off + f * 40, off + r * 40);
    }
  if (framed) c.blit(fr, 0, 0);
  return c;
};
const save = (rel, c) => {
  const f = path.join(out, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, c.png());
};
const lum = (c) => {
  const lin = c.slice(0, 3).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};
const SCENES = {
  lake: { name: '1. Hồ xuân lúc hoàng hôn', note: 'Núi, mặt trời, hồ phản chiếu, đảo có chùa (nhắc quân Xe), cổng torii, cây anh đào lớn bên trái.', paint: lakeScene },
  pond: { name: '2. Ao cá koi nhìn từ trên', note: 'Nhìn thẳng từ trên xuống như một tấm bản đồ: ao, cá koi, sen, đá bước, tán anh đào phủ hai góc.', paint: pondScene },
};
const b64 = (c) => c.png().toString('base64');
const cards = [];
for (const [id, s] of Object.entries(SCENES)) {
  const { scene, board } = finish(s.paint());
  save(`${id}/scene.png`, scene);
  save(`${id}/board.png`, board);
  save(`${id}/frame.png`, fr);
  const framed = withPieces(board, true);
  const phone = withPieces(board, false);
  save(`${id}/preview.png`, framed);
  // measure how well the squares separate
  let ls = 0;
  let ds = 0;
  let nl = 0;
  let nd = 0;
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const v = lum(board.get(x, y));
      if ((Math.floor(x / 40) + Math.floor(y / 40)) % 2 === 0) { ls += v; nl++; } else { ds += v; nd++; }
    }
  console.log(`${id}: mean L* light ${(ls / nl).toFixed(0)}, dark ${(ds / nd).toFixed(0)} (diff ${(ls / nl - ds / nd).toFixed(0)}, need >=12)`);
  cards.push({ id, s, scene: b64(scene), board: b64(board), framed: b64(framed), phone: b64(phone) });
}
const img = (b, z = 1) => `<img src="data:image/png;base64,${b}" style="image-rendering:pixelated;zoom:${z};display:block">`;
const html = `<!doctype html><meta charset="utf-8"><title>Sakura: painted board</title>
<body style="font:14px/1.5 system-ui;background:#fff7f9;color:#3a1426;margin:20px;max-width:1500px">
<h1 style="margin:0 0 4px">Sakura C: bàn cờ là một bức tranh</h1>
<p style="max-width:900px;margin:0 0 16px">Cả bàn 320×320 là một tranh duy nhất, không lặp họa tiết theo ô. Tranh nằm dưới lớp phủ mờ, bàn cờ ca-rô được nướng sẵn vào tranh nên mọi ô vẫn thấy rõ. Quân là bộ C đã chọn.</p>
<div style="display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start">
${cards.map((c) => `<div><h2 style="font-size:18px;margin:0">${c.s.name}</h2><p style="margin:0 0 8px;max-width:360px">${c.s.note}</p>${img(c.framed)}</div>`).join('')}
</div>
<h2>Tranh gốc (chưa phủ ca-rô) và bàn đã nướng ca-rô, không quân</h2>
<div style="display:flex;gap:16px;flex-wrap:wrap">${cards.map((c) => `<div>${img(c.scene)}<small>${c.id}: tranh sau lớp phủ</small></div><div>${img(c.board)}<small>${c.id}: bàn (ca-rô nướng sẵn)</small></div>`).join('')}</div>
<h2>Bản điện thoại (320px, không khung)</h2>
<div style="display:flex;gap:16px;flex-wrap:wrap">${cards.map((c) => img(c.phone)).join('')}</div>
</body>`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('wrote', out);
