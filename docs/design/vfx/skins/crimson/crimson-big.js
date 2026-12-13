// Royal Crimson board skin, the longer moments (option `kind`). Board-skin rules: one 40x40 square, opaque pixels
// only, 4 colours plus the outline, 12 fps, over the piece, the middle 20x20 clear from frame 3 (the mate's crown
// is the piece's own crown leaving, so it may cross it).
//   promote  gold beams rise up both edges of the square, a ring of light at the foot, glints raining down, a
//            laurel of glints closing over the head (12 frames)
//   mate     the king's crown pops off, spins as it arcs to the side and clatters down at the square's edge (12)
//   win      gold fireworks of glints and coins burst round the square's top, confetti flutters down (24)
//   lose     wine drapes fall in from the top corners, a few drips, the gold trim dulls (24)
//   draw     a silver sword and a gold sword cross over the head and part, a calm ring of glints (24)
// The square is x -20..19, y -40..-1.
import { rng, TAU } from "../../core/index.js";
import { GOLD, SILVER } from "./crimson.js";

export const LEN = { promote: 12, mate: 12, win: 24, lose: 24, draw: 24 };

export const meta = {
  name: "Royal Crimson skin moments",
  desc: "Board-skin promotion, checkmate and game result effects in gold and wine: rising gold beams, a crown knocked off, gold fireworks, wine drapes, crossed swords.",
  tags: ["weirdchess", "skin", "crimson", "promote", "result", "one-shot"],
  size: [40, 40],
  origin: [20, 40],
  duration: 2,
  loop: false,
  fps: 12,
  bg: "ground",
  options: { kind: "promote", seed: 6 },
};

function guard(p, fr, free) {
  return (x, y, c) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < -20 || x > 19 || y < -40 || y > -1) return;
    if (!free && fr >= 3 && x >= -10 && x <= 9 && y >= -30 && y <= -11) return;
    p.px(x, y, c);
  };
}

function glint(P, x, y, s, C) {
  P(x, y, C[4]);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let i = 1; i <= s; i++) P(x + a * i, y + b * i, i === s ? C[2] : C[3]);
    if (s > 1) P(x + a * (s + 1), y + b * (s + 1), C[0]);
  }
}

function confetti(P, x, y, k, C) {
  const t = k % 3;
  if (t === 0) { P(x, y, C[0]); P(x + 1, y, C[3]); P(x + 2, y, C[0]); }
  else if (t === 1) { P(x, y - 1, C[0]); P(x, y, C[4]); P(x, y + 1, C[0]); }
  else { P(x, y, C[1]); P(x + 1, y + 1, C[1]); P(x + 2, y + 2, C[0]); }
}

const CROWN = ["o.o.o.o", "oyoyoyo", "oyywyyo", "oyryryo", "ogggggo", "ooooooo"];
function crown(P, x, y, turn, C) {
  // turn 0 face, 1 three-quarter, 2 edge, 3 three-quarter back
  const k = turn % 4, w = [7, 5, 2, 5][k];
  CROWN.forEach((row, j) => {
    for (let i = 0; i < w; i++) {
      const src = row[Math.round((i / Math.max(1, w - 1)) * 6)];
      if (src === ".") continue;
      const X = x + (i - (w >> 1)) * 2, Y = y + j * 2, c = src === "o" ? C[0] : src === "y" ? C[3] : src === "w" ? C[4] : src === "r" ? C[1] : C[2];
      P(X, Y, c); P(X + 1, Y, c); P(X, Y + 1, c); P(X + 1, Y + 1, c);
    }
  });
}

const KINDS = {
  promote(P, fr, o) {
    const C = GOLD;
    // beams rising up both edges
    const top = -2 - Math.min(38, fr * 7);
    if (fr <= 8)
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? -18 : 16;
        for (let y = -2; y >= top; y--) {
          P(x0, y, C[0]);
          P(x0 + 1, y, fr > 6 ? C[2] : C[4]);
          P(x0 + 2, y, C[3]);
          P(x0 + 3, y, C[0]);
        }
        if (fr <= 6) glint(P, x0 + 1, top, 2, C);
      }
    // ring of light at the foot
    if (fr <= 5) for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, rx = 8 + fr * 2; if (i % 2) P(Math.cos(a) * rx, -3 + Math.sin(a) * 2.5, fr < 3 ? C[4] : C[3]); }
    // a laurel of glints closing over the head
    if (fr >= 3 && fr <= 10) for (let i = 0; i < 5; i++) { const a = Math.PI + 0.3 + (i / 4) * (Math.PI - 0.6), r = 15 - Math.min(3, fr - 3); glint(P, Math.cos(a) * r, -20 + Math.sin(a) * (r + 2), (fr + i) % 3 === 0 ? 2 : 1, C); }
    // glints raining down at the edges
    const g = rng(o.seed, 2);
    for (let i = 0; i < 6; i++) { const x = g.pick([-15, -13, 12, 14]), at = g.int(2, 7), y = -38 + (fr - at) * 5; if (fr >= at && y < -2) P(x, y, (fr - at) % 2 ? C[3] : C[4]); }
  },
  mate(P, fr, o) {
    const C = GOLD;
    // the crown pops up off the head, spins, arcs right and clatters down at the edge, bounces once
    const path = [[0, -40], [1, -42], [3, -43], [6, -42], [8, -38], [10, -32], [11, -25], [12, -18], [12, -12], [12, -15], [12, -12], [12, -12]];
    const [x, y] = path[fr];
    if (fr === 0) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; P(Math.cos(a) * 7, -36 + Math.sin(a) * 3, C[4]); }
    if (fr <= 10) crown(P, x, y, fr >= 8 ? 0 : fr, C);
    if (fr === 8 || fr === 10) for (const s of [-1, 1]) for (let i = 2; i < 6; i++) P(13 + s * (i + 5), -2 - (i === 3 ? 1 : 0), C[3]);
    if (fr >= 11) crown(P, 12, -12, 0, [C[0], C[1], C[2], C[2], C[3]]);
  },
  win(P, fr, o) {
    const C = GOLD;
    // three bursts of fireworks round the top, coins and confetti fluttering down
    for (const [cx, cy, at] of [[-12, -32, 0], [12, -34, 4], [0, -36, 8], [-13, -30, 13], [13, -31, 16]]) {
      const k = fr - at;
      if (k < 0 || k > 6) continue;
      if (k === 0) glint(P, cx, cy, 2, C);
      const r = 3 + k * 2.2;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8 + k * k * 0.2, c = k < 3 ? C[4] : k < 5 ? C[3] : C[2]; P(x, y, c); P(x - Math.cos(a) * 1.5, y - Math.sin(a) * 1.2, k < 3 ? C[3] : C[2]); if (k < 2) P(x + 1, y, C[0]); }
    }
    const g = rng(o.seed, 5);
    for (let i = 0; i < 22; i++) {
      const at = g.int(2, 16), x0 = g.range(-18, 17), life = g.int(6, 9), k = fr - at;
      if (k < 0 || k >= life) continue;
      confetti(P, x0 + Math.sin(k * 0.9 + i) * 2, -38 + k * 4.5, i + k, C);
    }
    if (fr >= 20) for (const [x, y] of [[-16, -6], [15, -8]]) glint(P, x, y, fr % 2 ? 1 : 2, C);
  },
  lose(P, fr, o) {
    const C = GOLD;
    // wine drapes fall in from the top corners and hang, their gold trim dulling, a few drips
    const drop = fr < 8 ? fr / 8 : fr > 19 ? (23 - fr) / 4 : 1;
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -20 : 19;
      for (let i = 0; i < 9; i++) {
        const len = Math.round((30 - i * 3) * drop) ;
        for (let y = -40; y < -40 + len; y++) {
          const x = x0 - s * i;
          P(x, y, i === 8 ? C[0] : (y + i) % 6 === 0 ? C[0] : C[1]);
        }
        const yEnd = -40 + len;
        if (len > 0) P(x0 - s * i, yEnd, fr < 14 ? C[3] : C[2]);
      }
    }
    const g = rng(o.seed, 6);
    for (let i = 0; i < 4; i++) { const at = g.int(9, 18), x = g.pick([-17, -14, 13, 16]), k = fr - at; if (k >= 0 && k < 5) P(x, -12 + k * 2.5, C[1]); }
  },
  draw(P, fr, o) {
    const S = SILVER, C = GOLD;
    // two swords cross over the head, hold, part
    const open = fr < 4 ? 1 - fr / 4 : fr < 16 ? 0 : (fr - 16) / 8;
    const sword = (s, Cs) => {
      if (fr < 3) {
        // crossed over the head
        for (let i = 0; i <= 30; i++) {
          const x = s * (-17 + i * 1.15), y = -12 - i * 0.85;
          P(x, y - 1, Cs[0]); P(x, y, i > 24 ? Cs[4] : Cs[2]); P(x, y + 1, i > 24 ? Cs[2] : Cs[4]); P(x, y + 2, Cs[0]);
          if (i === 6) for (let j = -3; j <= 3; j++) P(x + j * 0.6, y + j * 0.7, Cs[0]);
        }
        return;
      }
      // parted: each stands upright at its edge of the square, then sinks away
      const x = s < 0 ? -17 : 16, sink = fr < 16 ? 0 : (fr - 16) * 4, top = -36 + sink;
      for (let y = top; y <= -6; y++) { P(x - 1, y, Cs[0]); P(x, y, y < top + 4 ? Cs[4] : Cs[2]); P(x + 1, y, Cs[0]); }
      if (top < -10) for (let j = -3; j <= 3; j++) P(x + j, -12, j === -3 || j === 3 ? Cs[0] : Cs[4]);
      P(x, top - 1, Cs[0]);
    };
    if (fr < 24) { sword(-1, S); sword(1, [C[0], C[1], C[3], C[3], C[4]]); }
    if (fr >= 4 && fr <= 15) for (const [x, y, at] of [[-16, -20, 4], [15, -16, 7], [-14, -6, 10], [14, -30, 12]]) { const k = fr - at; if (k >= 0 && k < 3) glint(P, x, y, k === 1 ? 2 : 1, [C[0], C[1], C[3], C[3], C[4]]); }
  },
};

export function draw(p, t, o) {
  const fr = Math.round(t * 12), kind = o.kind ?? "promote";
  if (fr >= LEN[kind]) return;
  KINDS[kind](guard(p, fr, kind === "mate"), fr, o);
}
