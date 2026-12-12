// WeirdChess Quake: a chess square that keeps shaking. A jagged rift runs across it with branching cracks, its lip
// lit on the upper side and shaded on the lower. Twice a loop the ground jolts: the rift gapes, a ripple runs out
// across the floor, dust bursts out of the cracks and rolls up, pebbles hop round the piece's foot and tremor marks
// shiver at the square's sides. The board's own colour stays visible between the cracks.
// The square is x -20..20, y -40..0. drawBack is the cracks, ripple and dust, under the piece; draw is the
// pebbles at its foot and the tremor marks beside it.
import { fit, rand, rng, clamp, TAU } from "../../core/index.js";

export const meta = {
  name: "Quake floor",
  desc: "A chess square that keeps shaking: a jagged rift with branching cracks gapes on each jolt, a ripple runs out, dust bursts up, pebbles hop.",
  tags: ["weirdchess", "earth", "quake", "tremor", "floor", "tile", "loop"],
  size: [56, 56],
  origin: [28, 48],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "dark",
  options: {
    palette: ["#140d0b", "#33231b", "#5e4430", "#8d6c4b", "#b8966b", "#e0c79a"],
    seed: 3,
    piece: null,
    drawPiece: true,
  },
};

const S = 20, TOP = -40, JOLTS = [0.05, 1.05];
import * as PIECES from "./_pieces.js";
const pieceOf = (o) => (typeof o.piece === "string" ? PIECES[o.piece] : o.piece ?? PIECES.WN);

// the rift and its branches as polylines, worked out once per seed
const cache = new Map();
function cracks(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const r = rng(seed, 3), lines = [];
  const walk = (x, y, a, len, w, step = 3, to = null) => {
    const pts = [[x, y]];
    for (let d = 0; d < len; d += step) {
      // jag about, but steer towards the end point if there is one
      const aim = to ? Math.atan2(to[1] - y, to[0] - x) : a;
      a = aim + r.range(-0.7, 0.7);
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      pts.push([x, y]);
    }
    lines.push({ pts, w });
    return pts;
  };
  // the rift: across the square, corner to corner-ish, so it reads at a glance
  const flip = r.chance(0.5) ? 1 : -1;
  const main = walk(-23 * flip, r.range(-17, -13), 0, 54, 1.3, 3, [23 * flip, r.range(-9, -6)]);
  // cracks reaching in from the four corners, so the square reads as shaken even round a big piece
  for (const [cx, cy] of [[-20, -40], [19, -40], [-20, -1], [19, -1]]) walk(cx, cy, Math.atan2(-20 - cy, -cx), r.range(9, 14), 0.7, 2);
  for (let i = 0; i < 4; i++) {
    const [x, y] = main[1 + Math.floor(r.range(0, main.length - 2))];
    walk(x, y, r.range(0, TAU), r.range(6, 13), 0.55, 2);
  }
  cache.set(seed, lines);
  return lines;
}
// how far (x, y) is from a crack, and on which side of it (+1 upper left, -1 lower right)
function nearest(lines, x, y) {
  let best = Infinity, side = 0, w = 1;
  for (const L of lines)
    for (let i = 1; i < L.pts.length; i++) {
      const [x0, y0] = L.pts[i - 1], [x1, y1] = L.pts[i], dx = x1 - x0, dy = y1 - y0;
      const u = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)), px = x0 + dx * u - x, py = y0 + dy * u - y;
      const d = Math.hypot(px, py) - L.w;
      if (d < best) (best = d), (side = px * 0.6 + py * 0.8 > 0 ? 1 : -1), (w = L.w);
    }
  return [best, side, w];
}
// the distance map, once per seed: [distance, side, width] for every pixel of the square
const maps = new Map();
function distMap(seed) {
  if (maps.has(seed)) return maps.get(seed);
  const lines = cracks(seed), m = [];
  for (let y = TOP; y < 0; y++) for (let x = -S; x < S; x++) m.push(nearest(lines, x + 0.5, y + 0.5));
  maps.set(seed, m);
  return m;
}
// the strength of the shaking at t: a kick at each jolt that dies away
function jolt(t) {
  let j = 0, age = Infinity;
  for (const t0 of JOLTS) {
    const a = (((t - t0) % meta.duration) + meta.duration) % meta.duration;
    if (a < age) age = a;
  }
  j = Math.exp(-age / 0.12);
  return [j, age];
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
  const C = fit(o.palette, 6), lines = cracks(o.seed), dm = distMap(o.seed), [j, age] = jolt(t);
  const open = 0.2 + 1.1 * j; // the rift gapes on a jolt
  for (let y = TOP; y < 0; y++)
    for (let x = -S; x < S; x++) {
      // the ground shows through the square: an earthy film, darker on a jolt, a dusty rim
      const e = Math.min(x + S, S - 1 - x, y - TOP, -1 - y);
      p.blend(x, y, e < 1 ? C[2] : C[3], (e < 1 ? 0.5 : 0.22) + 0.12 * j);
      const [d, side, w] = dm[(y - TOP) * 40 + x + S], gape = w > 1 ? open : open * 0.4;
      if (d < gape - 0.6) p.px(x, y, d < gape - 1.6 ? C[0] : C[1]);
      else if (d < gape + 0.6) p.px(x, y, side > 0 ? C[4] : C[2]);
      else if (d < gape + 1.6 && side < 0) p.blend(x, y, C[1], 0.45);
    }
  // a ripple running out over the floor from the middle of the rift after each jolt
  if (age < 0.5) {
    const R = 6 + age * 70, k = 1 - age / 0.5;
    for (let y = TOP; y < 0; y++)
      for (let x = -S; x < S; x++) {
        const d = Math.hypot(x + 0.5, (y + 20.5) * 1.5);
        if (Math.abs(d - R) < 0.7) p.blend(x, y, C[5], 0.4 * k);
        else if (Math.abs(d - R + 2) < 0.6) p.blend(x, y, C[1], 0.3 * k);
      }
  }
  // dust bursting up out of the rift on each jolt, rolling up and thinning
  const main = lines[0].pts;
  JOLTS.forEach((t0, n) => {
    const a = (((t - t0) % meta.duration) + meta.duration) % meta.duration;
    if (a > 0.9) return;
    const r = rng(o.seed, 40 + n);
    for (let i = 0; i < 6; i++) {
      const [x0, y0] = main[1 + Math.floor(r.next() * (main.length - 2))], vx = r.range(-8, 8), rise = r.range(8, 16);
      const u = a / 0.9, x = clamp(x0 + vx * u, -14, 14), y = Math.max(TOP + 7, y0 - rise * Math.sqrt(u)), rad = 2 + 4 * u;
      p.disc(x, y, rad, (dd) => (dd < 0.5 ? C[5] : C[4]), (dd) => (1 - u) * (dd < 0.5 ? 0.35 : 0.2));
    }
  });
  if (o.drawPiece) drawPiece(p, pieceOf(o));
}

export function draw(p, t, o) {
  const C = fit(o.palette, 6), [j, age] = jolt(t);
  // pebbles round the piece's foot, hopping on each jolt
  for (let i = 0; i < 6; i++) {
    const x = Math.round(-15 + i * 6 + rand(i, o.seed) * 3), y0 = -2 - Math.floor(rand(i, o.seed, 2) * 3);
    const hop = age < 0.32 ? Math.round(Math.sin((age / 0.32) * Math.PI) * (2 + rand(i, o.seed, 5) * 3)) : 0;
    const big = rand(i, o.seed, 9) < 0.5, y = y0 - hop;
    p.px(x, y, C[4]);
    if (big) {
      p.px(x + 1, y, C[3]);
      p.px(x, y + 1, C[3]);
      p.px(x + 1, y + 1, C[2]);
    } else p.px(x, y + 1, C[2]);
  }
  // tremor marks shivering at the square's sides while it shakes
  if (j > 0.15) {
    const s = Math.floor(t * 30) % 2;
    for (const [x, sx] of [[-19, 1], [18, -1]])
      for (let k = 0; k < 2; k++) {
        const xx = x + sx * k * 2 + (s ? sx : 0);
        for (let y = -26 + k * 3; y < -16 - k * 3; y++) p.px(xx, y, k ? C[3] : C[5]);
      }
  }
}
