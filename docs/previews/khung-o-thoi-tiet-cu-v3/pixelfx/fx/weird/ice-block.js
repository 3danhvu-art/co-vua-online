// WeirdChess Ice Wall: the square's piece sealed in a block of ice. A chunky block with softly rounded corners,
// seen a little from above (a bright top face, a translucent front), split by inner fracture planes, lit from the
// top left. Frost has crept over the piece itself in ragged patches with rime ticks on its outline, ice chunks
// have grown at the block's foot, a glint slides across the faces and points of light twinkle.
// The square is x -20..20, y -40..0 (y = 0 is its bottom edge). drawBack is the block's back half and the frosted
// floor, under the piece; draw is the frost on the piece, the front glass, edges, chunks and glints.
// The glass and frost recipes (iceOf recoloring, translucent panes, lit edges) follow the library's ice/freeze,
// adapted from Sprite Fusion's open-source ice (https://www.spritefusion.com/pixel-art-vfx/ice), MIT License,
// Copyright (c) 2026 Hugo Duprez.
import { fit, rand, clamp, mix, luma, TAU, WHITE, tileFbm, crystal, sparkle } from "../../core/index.js";
import * as PIECES from "./_pieces.js";
const pieceOf = (o) => (typeof o.piece === "string" ? PIECES[o.piece] : o.piece ?? PIECES.WN);

export const meta = {
  name: "Ice block",
  desc: "A chess piece sealed in a chunky, softly rounded block of ice: frost patches and rime on the piece, fracture planes, ice chunks at the foot, a sliding glint.",
  tags: ["weirdchess", "ice", "freeze", "block", "tile", "loop"],
  size: [56, 56],
  origin: [28, 48],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "dark",
  options: {
    palette: ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"],
    seed: 3,
    piece: null,
    drawPiece: true,
  },
};

// the block: x L..R, front face from FT down to B, top face from TT to FT; corners rounded by RAD
const L = -18, R = 18, TT = -39, FT = -33, B = -1, RAD = 4;
const inRound = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x, cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5;
};
const inBlock = (x, y) => inRound(x, y, L, TT, R, B, RAD);
// the top face: a band across the top, its lower edge tilted a touch so the block isn't a perfect box
const topEdge = (x) => FT + Math.round((x - L) / 14);

const cache = new Map();
function blockMap(seed) {
  if (cache.has(seed)) return cache.get(seed);
  // fracture planes: a few seeds inside the front face, each plane its own shade of glass
  const r = (k) => rand(seed, k, 17);
  const pts = [[-10 + r(1) * 5, -26 + r(2) * 5], [6 + r(3) * 6, -28 + r(4) * 5], [-12 + r(5) * 5, -10 + r(6) * 5], [2 + r(7) * 5, -14 + r(8) * 5], [12 + r(9) * 4, -6 + r(10) * 4]];
  const lit = [0.85, 0.55, 0.6, 0.35, 0.2];
  const W = 40, H = 40, plane = new Int8Array(W * H).fill(-1), seam = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const px = x - 20, py = y - 40;
      if (!inBlock(px, py) || py < topEdge(px)) continue;
      const wx = px + tileFbm(px * 0.2, py * 0.2, 0, 0, seed + 3) * 3.2, wy = py + tileFbm(px * 0.2 + 7, py * 0.2, 0, 0, seed + 4) * 3.2;
      let a = Infinity, b = Infinity, ai = 0;
      pts.forEach(([sx, sy], k) => {
        const d = Math.hypot(wx - sx, (wy - sy) * 0.9);
        if (d < a) (b = a), (a = d), (ai = k);
        else if (d < b) b = d;
      });
      plane[y * W + x] = ai;
      seam[y * W + x] = b - a < 0.7 ? 1 : 0;
    }
  const m = { plane, seam, lit };
  cache.set(seed, m);
  return m;
}

// the frost on the piece: which of its pixels are frosted (patches growing from the foot and the outline) and
// where rime ticks stand off its outline
const frostCache = new WeakMap();
function frostMap(piece, seed) {
  let byS = frostCache.get(piece);
  if (!byS) frostCache.set(piece, (byS = new Map()));
  if (byS.has(seed)) return byS.get(seed);
  const { w, h, pixels } = piece, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && pixels[y * w + x] !== 0;
  let top = h, bot = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) (top = Math.min(top, y)), (bot = Math.max(bot, y));
  const frost = new Uint8Array(w * h), ticks = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      const rim = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1);
      const low = (y - top) / Math.max(1, bot - top); // 0 at the crown, 1 at the foot
      const n = tileFbm(x * 0.32, y * 0.32, 0, 0, seed + 41);
      const cap = !on(x, y - 1) || !on(x, y - 2); // snow-like ice caps on every upward surface
      const v = n * 1.15 + low * 0.5 + (rim ? 0.3 : 0) + (!on(x - 1, y) ? 0.15 : 0);
      frost[y * w + x] = cap && n > 0.25 ? 3 : v > 0.95 ? 2 : v > 0.66 ? 1 : 0; // 3 ice cap, 2 thick frost, 1 light rime
      if (rim && v > 0.6 && rand(x, y, seed + 5) < 0.3 && y < bot - 1) {
        const dx = !on(x - 1, y) ? -1 : !on(x + 1, y) ? 1 : 0, dy = !on(x, y - 1) ? -1 : 0;
        if (dx || dy) ticks.push([x + dx, y + dy, dx, dy, 1 + Math.floor(rand(x, y, seed + 9) * 2.4)]);
      }
    }
  const f = { frost, ticks };
  byS.set(seed, f);
  return f;
}

function iceTone(c, C) {
  const l = luma(c);
  return C[clamp(Math.round(3 + l * 4), 3, 7)];
}

function drawPiece(p, piece) {
  for (let y = 0; y < piece.h; y++)
    for (let x = 0; x < piece.w; x++) {
      const c = piece.pixels[y * piece.w + x];
      if (c) p.px(x - 20, y - 40, c);
    }
}

export function drawBack(p, t, o) {
  const C = fit(o.palette, 8), m = blockMap(o.seed);
  // floor under the block: frosted, a white crust at its rim
  for (let x = L - 1; x <= R + 1; x++) {
    const h = rand(x, o.seed, 2);
    p.px(x, 0, h < 0.4 ? WHITE : C[6]);
    p.px(x, -1, C[5]);
  }
  // the back of the block, seen through the front: a cold dark tint and its back edges, all behind the piece
  for (let y = TT; y <= B; y++)
    for (let x = L; x <= R; x++) {
      if (!inBlock(x, y)) continue;
      p.blend(x, y, y < topEdge(x) ? C[4] : C[2], 0.3);
    }
  // back edge where the top face meets the back wall, a faint line
  for (let x = L + RAD; x <= R - RAD; x++) p.blend(x, TT + 2, C[6], 0.35);
  if (o.drawPiece) drawPiece(p, pieceOf(o));
  void m;
}

export function draw(p, t, o) {
  const C = fit(o.palette, 8), m = blockMap(o.seed), ph = t / meta.duration, piece = pieceOf(o);

  // 1. frost on the piece: thick patches turned to ice, a light rime tinting the rest, ticks standing off it
  if (piece) {
    const f = frostMap(piece, o.seed);
    for (let y = 0; y < piece.h; y++)
      for (let x = 0; x < piece.w; x++) {
        const k = f.frost[y * piece.w + x], c = piece.pixels[y * piece.w + x];
        if (!k || !c) continue;
        const edge = !f.frost[(y - 1) * piece.w + x] || !f.frost[y * piece.w + x - 1];
        if (k === 3) p.px(x - 20, y - 40, edge ? WHITE : C[6]);
        else if (k === 2) p.px(x - 20, y - 40, edge ? C[6] : iceTone(c, C));
        else p.px(x - 20, y - 40, mix(c, C[5], 0.4));
        // a shaded lip under thick frost, so the patches read as crusts sitting on the piece
        const below = f.frost[(y + 1) * piece.w + x];
        if (k >= 2 && y + 1 < piece.h && piece.pixels[(y + 1) * piece.w + x] && below < 2) p.px(x - 20, y - 39, C[3]);
      }
    for (const [x, y, dx, dy, n] of f.ticks)
      for (let j = 0; j < n; j++) p.px(x - 20 + dx * j, y - 40 + dy * j, j === n - 1 ? WHITE : C[6]);
  }

  // 2. the glass: each fracture plane its own tint, the top face brighter, seams between planes
  for (let y = TT; y <= B; y++)
    for (let x = L; x <= R; x++) {
      if (!inBlock(x, y)) continue;
      if (y < topEdge(x)) {
        p.blend(x, y, C[6], 0.3);
        continue;
      }
      const i = (y + 40) * 40 + (x + 20), k = m.plane[i];
      if (k < 0) continue;
      const lit = x > R - 4 ? 0 : m.lit[k];
      p.blend(x, y, C[3 + Math.round(lit * 3)], 0.12 + 0.14 * lit);
      if (m.seam[i]) p.blend(x, y, C[7], 0.32);
    }

  // 3. edges: lit white on the top and left, deep blue on the right and bottom, the top face's front edge bright
  for (let y = TT - 1; y <= B + 1; y++)
    for (let x = L - 1; x <= R + 1; x++) {
      if (!inBlock(x, y)) continue;
      const up = !inBlock(x, y - 1), lf = !inBlock(x - 1, y), dn = !inBlock(x, y + 1), rt = !inBlock(x + 1, y);
      if (up || lf) p.px(x, y, up && x < 4 ? WHITE : C[6]);
      else if (dn || rt) p.px(x, y, C[2]);
      else if (!inBlock(x - 2, y) || !inBlock(x, y - 2)) p.blend(x, y, C[7], 0.35);
      else if (!inBlock(x + 2, y)) p.blend(x, y, C[1], 0.35);
      else if (x === R - 4 && y > topEdge(x)) p.blend(x, y, C[6], 0.5); // where the front turns into the side
    }
  for (let x = L + 1; x < R; x++) {
    const y = topEdge(x);
    if (inBlock(x, y)) p.px(x, y, x < 2 ? WHITE : C[6]);
    if (inBlock(x, y + 1)) p.blend(x, y + 1, C[3], 0.5);
  }

  // 4. chunks of ice grown at the foot of the block, crystals leaning out, and a lump on the top face
  const chunks = [[-17, 0, 9, 7, -2], [-12, 0, 5, 5, -1], [16, 0, 8, 6, 2], [12, 0, 4, 4, 1]];
  chunks.forEach(([x, base, h, w, lean], k) => {
    const g = 0.5 + 0.5 * Math.sin((ph + k * 0.23) * TAU);
    crystal(p, x, base, h, w, lean, o.palette, { glint: g > 0.85 ? (g - 0.85) * 6 : -1 });
  });

  // 5. a glint sliding across the faces once a loop: a narrow diagonal band of light
  const s = -46 + ((ph * 1.6) % 1.6) * 70;
  for (let y = TT; y <= B; y++)
    for (let x = L; x <= R; x++) {
      if (!inBlock(x, y)) continue;
      const d = x + (y + 20) * 0.6 - s;
      if (d >= 0 && d < 2) p.blend(x, y, WHITE, 0.4);
      else if (d >= 3 && d < 4) p.blend(x, y, WHITE, 0.22);
    }

  // 6. points of light that twinkle on the edges
  const stars = [[-14, -37], [9, -31], [-17, -18], [3, -36]];
  stars.forEach(([x, y], k) => {
    const v = Math.sin((ph * 2 + k * 0.29) * TAU);
    if (v > 0.55) sparkle(p, x, y, v > 0.85 ? 2 : 1, WHITE, C[6], 0.5);
  });
  p.glow(-8, -24, 20, C[5], 0.06);
}
