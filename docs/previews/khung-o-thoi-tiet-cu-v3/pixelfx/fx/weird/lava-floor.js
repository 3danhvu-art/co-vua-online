// WeirdChess Fire Carpet: a chess square whose floor has broken into dark basalt slabs, glowing lava seeping and
// pulsing through the cracks, small flames licking up from them (most round the piece's foot), embers rising and a
// warm glow pooled on the square. The square is x -20..20, y -40..0 (y = 0 is its bottom edge).
// drawBack is the floor, under the piece; draw is the flames and embers in front of it.
import { rng, rand, clamp, mix, hex, TAU, WHITE, tileFbm } from "../../core/index.js";
import { noiseFor, looped, flameTongue, hotFirst, ember, BACK_LAYERS } from "../fire/_lib.js";
import * as PIECES from "./_pieces.js";
const pieceOf = (o) => (typeof o.piece === "string" ? PIECES[o.piece] : o.piece ?? PIECES.WN);

export const meta = {
  name: "Lava floor",
  desc: "A chess square cracked into dark basalt slabs, lava glowing and flowing in the cracks, flames licking up round the piece's foot, embers rising.",
  tags: ["weirdchess", "fire", "lava", "floor", "tile", "loop"],
  size: [64, 72],
  origin: [32, 56],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "dark",
  options: {
    palette: ["#3a0c08", "#6e1a0e", "#b0300f", "#e8561a", "#ff8a2a", "#ffc23d", "#ffe680", "#fff6c8", "#ffffff"],
    rock: ["#0f0b13", "#1f1822", "#30262f", "#4a3b45"],
    seed: 4,
    piece: null,
    drawPiece: true,
  },
};

const S = 20, TOP = -40;
// Slab seeds: a jittered 3 x 3 grid, so slabs are about a third of the square and every square differs by seed.
function seedsFor(seed) {
  const r = rng(seed, 77), pts = [];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) pts.push([-S + (i + 0.5) * 20 + r.range(-5, 5), TOP + (j + 0.5) * 20 + r.range(-5, 5)]);
  pts.push([r.range(-6, 6), TOP + 20 + r.range(-6, 6)]);
  // seeds just outside the square, so slabs break at its edges too
  for (const [x, y] of [[-27, -20], [27, -20], [0, -47], [0, 7]]) pts.push([x + r.range(-4, 4), y + r.range(-4, 4)]);
  return pts;
}
// The floor as a map, worked out once per seed: for every pixel, how deep into a crack it is (0 slab .. 1 heart of
// the crack), which slab it's in and how close to that slab's lit (upper left) or shaded edge.
const cache = new Map();
function floorMap(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const pts = seedsFor(seed), N = 40 * 40, crack = new Float32Array(N), slab = new Int8Array(N), edge = new Float32Array(N), side = new Float32Array(N);
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const px = x - S + 0.5, py = y + TOP + 0.5;
      // wobble the cracks so they read as broken stone, not a diagram
      const wx = px + tileFbm(px * 0.14, py * 0.14, 0, 0, seed + 3) * 2.2, wy = py + tileFbm(px * 0.14 + 9, py * 0.14, 0, 0, seed + 5) * 2.2;
      let a = Infinity, b = Infinity, ai = 0, bi = 0;
      pts.forEach(([sx, sy], k) => {
        const d = Math.hypot(wx - sx, wy - sy);
        if (d < a) (b = a), (bi = ai), (a = d), (ai = k);
        else if (d < b) (b = d), (bi = k);
      });
      const gap = (b - a) * 0.5, i = y * 40 + x;
      crack[i] = clamp(1 - gap / 1.15);
      slab[i] = ai;
      edge[i] = gap;
      // which way the nearest crack lies: cracks up and to the left light this pixel's edge, down-right shade it
      const [sx, sy] = pts[ai], [tx, ty] = pts[bi];
      side[i] = ((tx - sx) * -0.6 + (ty - sy) * -0.8) / Math.max(1, Math.hypot(tx - sx, ty - sy));
    }
  // a few points along the cracks for flames and glow
  const vents = [];
  for (let i = 0; i < N; i++) if (crack[i] > 0.8 && rand(i, seed, 3) < 0.09) vents.push([(i % 40) - S + 0.5, ((i / 40) | 0) + TOP + 0.5]);
  // foot vents: the crack pixels nearest four points round the piece's base, so flames always lick its foot
  const foot = [[-11, -4], [-4, -2], [4, -2], [11, -4]].map(([fx, fy]) => {
    let best = null, bd = Infinity;
    for (let i = 0; i < N; i++) {
      if (crack[i] < 0.6) continue;
      const x = (i % 40) - S + 0.5, y = ((i / 40) | 0) + TOP + 0.5, d = Math.hypot(x - fx, (y - fy) * 1.4);
      if (d < bd) (bd = d), (best = [x, y]);
    }
    return bd < 9 ? best : [fx, fy];
  });
  const m = { crack, slab, edge, side, vents, foot };
  cache.set(seed, m);
  return m;
}

function drawPiece(p, piece) {
  if (!piece) return;
  for (let y = 0; y < piece.h; y++)
    for (let x = 0; x < piece.w; x++) {
      const c = piece.pixels[y * piece.w + x];
      if (c) p.px(x - S, y + TOP, c);
    }
}

export function drawBack(p, t, o) {
  const F = o.palette, H = hotFirst(F.map(hex)), RK = o.rock.map(hex), D = meta.duration, ph = t / D, m = floorMap(o.seed);
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const i = y * 40 + x, px = x - S, py = y + TOP, c = m.crack[i];
      if (c > 0) {
        // lava: a flowing, pulsing heat along the crack; white-yellow at the heart, red at the lips
        const flow = tileFbm(px * 0.22 + ph * 16, py * 0.22, 16, 0, o.seed + 11);
        const pulse = 0.5 + 0.5 * Math.sin((ph + rand(m.slab[i], o.seed) * 0.4) * TAU * 2);
        const heat = c * (0.8 + 0.25 * flow + 0.12 * pulse);
        const k = heat > 1 ? 1 : heat > 0.88 ? 2 : heat > 0.7 ? 3 : heat > 0.5 ? 4 : heat > 0.3 ? 6 : 7;
        p.px(px, py, H[k]);
        if (c > 0.85 && (x + y) % 3 === 0) p.light(px, py, H[3], 0.18 + 0.12 * pulse);
        continue;
      }
      // basalt slabs: a flat top face, a lit rim where the slab's edge faces up-left (warm where lava lights it),
      // a thick dark lip on the down-right edge, and a few big flat patches of wear, no speckle
      const e = m.edge[i], s = m.side[i], wear = tileFbm(px * 0.2, py * 0.2, 0, 0, o.seed + 31 + m.slab[i]);
      let col = wear > 0.25 ? RK[3] : RK[2];
      if (e < 1.6) col = s > 0 ? mix(RK[3], H[4], 0.45) : RK[0];
      else if (e < 2.8) col = s > 0 ? RK[3] : RK[1];
      p.px(px, py, col);
    }
  // the square glows warm from below
  p.glow(0, -20, 26, H[4], 0.07);
  for (const [vx, vy] of m.vents) p.glow(vx, vy, 6, H[3], 0.16);
  // embers rising off the cracks, behind the piece
  looped(t, D, 9, o.seed + 91, (r) => {
    const v = m.vents[Math.floor(r.next() * m.vents.length)] ?? [0, -10];
    return { x: v[0], y: v[1], vx: r.range(-5, 5), vy: -r.range(12, 22), life: r.range(0.7, 1.3), ph: r.range(0, TAU), size: r.chance(0.25) ? 2 : 1 };
  }, (q, age) => {
    const k = 1 - age / q.life, x = q.x + q.vx * age + Math.sin(q.ph + age * 6) * 1.2, y = q.y + q.vy * age;
    if (y < TOP - 6) return;
    ember(p, Math.round(x), Math.round(y), k, q.size, [H[1], H[3], H[5], H[7]], q.ph + age * 20);
  });
  flames(p, t, o, false);
  if (o.drawPiece) drawPiece(p, pieceOf(o));
}

// small flames: low flickers from the cracks all over the square (in drawBack, behind the piece), taller tongues
// from the cracks round the piece's foot (in draw, in front of it)
function flames(p, t, o, foot) {
  const F = o.palette.map(hex), H = hotFirst(F), D = meta.duration, N = noiseFor(D), m = floorMap(o.seed);
  const Nt = (rate, seed, off = 0) => N(t, rate, seed, off);
  const list = foot ? m.foot.map((v, k) => [v, k + m.vents.length]) : m.vents.map((v, k) => [v, k]);
  for (const [[vx, vy], k] of list) {
    const life = 0.5 + 0.5 * Nt(1.5, o.seed + k * 7);
    const h = (foot ? 7 : 2.5) * life + 0.5;
    if (h < 2) continue;
    flameTongue(p, Math.round(vx), Math.round(vy), h, foot ? 2.2 : 1.4, Nt(1, k + 40) * 1.5, Nt, o.seed + k * 13, H, foot ? undefined : BACK_LAYERS, 0.4, 0.8);
    p.glow(vx, vy - h * 0.4, foot ? 6 : 8 + h, H[3], (foot ? 0.08 : 0.2) * life);
  }
}

export function draw(p, t, o) {
  flames(p, t, o, true);
}
