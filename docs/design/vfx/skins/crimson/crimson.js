// Royal Crimson board skin: move and capture effects, one per kind (option `kind`). Board-skin rules: one 40x40
// square, opaque pixels only, 4 colours plus the outline per strip, 12 fps; move 6 frames under the piece, capture
// 8 frames over it with the middle 20x20 clear from frame 3. Gold and wine, never a bright red (red means check).
//   move         a gold royal seal stamps under the foot, its four damask diamonds flying out, gold glints pop
//   move-pawn    a short wine carpet with gold hems rolls out under a pawn, then frays away (plain on purpose)
//   cap-royal    queen and king: a gold sword slash across the square, then the taken piece bursts into gold coins
//   cap-rook     a wine shield with a gold rim rams in from the side, impact lines, chips and a dust ring
//   cap-bishop   a gold lightning bolt strikes from above down through the piece, sparks fly off the foot
//   cap-knight   two hooves stamp gold horseshoe prints, clods of earth and gold dust fly up and fall
//   cap-pawn-w   a silver spear thrusts in from the corner and back out, metal sparks (white pawn)
//   cap-pawn-b   the same in black iron (black pawn)
// The square is x -20..19, y -40..-1; the piece's foot is about y -4.
import { hex, rng, TAU } from "../../core/index.js";

export const meta = {
  name: "Royal Crimson skin effects",
  desc: "Board-skin move and capture effects in gold and wine: a royal seal, a carpet for pawns, a sword slash with gold coins, a shield ram, a gold lightning bolt, hoof prints and a spear thrust.",
  tags: ["weirdchess", "skin", "crimson", "move", "capture", "one-shot"],
  size: [40, 40],
  origin: [20, 40],
  duration: 8 / 12,
  loop: false,
  fps: 12,
  bg: "ground",
  options: { kind: "cap-royal", seed: 5 },
};

const H = (a) => a.map(hex);
export const GOLD = H(["#0a060c", "#701830", "#8a6018", "#d8a838", "#f4d070"]); // outline, wine, dark gold, gold, light gold
export const SILVER = H(["#0a060c", "#46424f", "#c4b596", "#ebe2cf", "#f6eedd"]);
export const IRON = H(["#0a060c", "#1f1c26", "#3a2030", "#46424f", "#c4b596"]);
export const FRAMES = { move: 6, "move-pawn": 6 };

// a painter that keeps to the square and, from frame 3 of a capture, off the middle 20x20
function guard(p, fr, capture) {
  return (x, y, c) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < -20 || x > 19 || y < -40 || y > -1) return;
    if (capture && fr >= 3 && x >= -10 && x <= 9 && y >= -30 && y <= -11) return;
    p.px(x, y, c);
  };
}

function glint(P, x, y, s, C) {
  // the skin's four-point glint: arms of length s, light core, dark tips
  P(x, y, C[4]);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let i = 1; i <= s; i++) P(x + a * i, y + b * i, i === s ? C[2] : C[3]);
    if (s > 1) P(x + a * (s + 1), y + b * (s + 1), C[0]);
  }
}

function ring(P, cx, cy, rx, ry, c, gap = 0) {
  const n = Math.max(16, Math.round(rx * 5));
  for (let i = 0; i < n; i++) {
    if (gap && i % gap === 0) continue;
    const a = (i / n) * TAU;
    P(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, c);
  }
}

function diamond(P, x, y, r, C) {
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const d = Math.abs(i) + Math.abs(j);
      if (d < r) P(x + i, y + j, d === 0 ? C[4] : C[3]);
      else if (d === r) P(x + i, y + j, C[0]);
    }
}

function coin(P, x, y, turn, C) {
  // a gold coin flipping: face, three-quarter, edge
  const k = turn % 4;
  if (k === 0) {
    for (const [i, j] of [[-1, -2], [0, -2], [1, -2], [-2, -1], [2, -1], [-2, 0], [2, 0], [-2, 1], [2, 1], [-1, 2], [0, 2], [1, 2]]) P(x + i, y + j, C[0]);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) P(x + i, y + j, i + j < 0 ? C[4] : C[3]);
    P(x + 1, y + 1, C[2]);
  } else if (k === 1 || k === 3) {
    for (let j = -2; j <= 2; j++) { P(x - 1, y + j, C[0]); P(x + 1, y + j, C[0]); P(x, y + j, j < 0 ? C[4] : C[3]); }
    P(x, y - 3, C[0]);
    P(x, y + 3, C[0]);
  } else {
    for (let j = -2; j <= 2; j++) P(x, y + j, C[2]);
  }
}

function chip(P, x, y, k, C) {
  P(x, y, k % 2 ? C[1] : C[3]);
  P(x + 1, y, C[0]);
  if (k % 3 === 0) P(x, y - 1, C[2]);
}

// thick line with an outline
function bar(P, x0, y0, x1, y1, w, core, edge, out) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    for (let j = -w - 1; j <= w + 1; j++)
      for (let k = -w - 1; k <= w + 1; k++) {
        const d = Math.max(Math.abs(j), Math.abs(k));
        if (d === w + 1 && out) P(x + j, y + k, out);
      }
  }
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    for (let j = -w; j <= w; j++) for (let k = -w; k <= w; k++) P(x + j, y + k, j === 0 && k === 0 ? core : edge);
  }
}

// falling debris: things burst from (cx, cy) and fall with gravity to the square's lower part
function burst(P, fr, from, n, seed, cx, cy, draw) {
  const g = rng(seed, 7);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + g.range(-0.3, 0.3), v = g.range(9, 14), up = g.range(4, 9), life = g.int(4, 6);
    const k = fr - from;
    if (k < 0 || k >= life) continue;
    const s = (k + 1) / 6, out = 4 + v * 1.25 * Math.min(1, (k + 1) / 3) ** 0.6, x = cx + Math.cos(a) * out, y = cy + Math.sin(a) * out * 0.85 - up * s + 20 * s * s;
    draw(x, Math.min(-2, y), i, k);
  }
}

const KINDS = {
  move(P, fr, o) {
    const C = GOLD;
    // the seal: a gold ring stamped under the foot, then its four diamonds fly out
    const rx = [13, 16, 18, 19, 19, 19][fr], ry = [4, 5, 5, 6, 6, 6][fr];
    if (fr <= 2) {
      ring(P, 0, -4 + 1, rx, ry, C[0]);
      ring(P, 0, -4, rx, ry, fr === 0 ? C[4] : C[3]);
      if (fr === 0) ring(P, 0, -4, rx - 3, ry - 1, C[2], 3);
    } else if (fr === 3) ring(P, 0, -4, rx, ry, C[2], 2);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (fr > 4) break;
      const x = a * rx, y = -4 + b * ry - (b === -1 ? fr * 2 : 0);
      diamond(P, x, y, fr <= 2 ? 2 : 1, C);
    }
    // glints at the sides of the piece
    const G = [[-16, -15, 0], [16, -22, 1], [-15, -29, 2], [15, -10, 3], [-17, -6, 3]];
    for (const [x, y, at] of G) {
      const k = fr - at + 1;
      if (k < 0 || k > 2) continue;
      glint(P, x, y, [2, 3, 1][k], C);
    }
  },
  "move-pawn"(P, fr) {
    const C = GOLD;
    // a short carpet rolls out both ways under the foot, then frays to its gold threads and is gone
    const w = [9, 15, 18, 18, 18, 18][fr];
    if (fr <= 3) {
      for (let x = -w; x <= w; x++) {
        P(x, -8, C[0]);
        P(x, -7, C[3]);
        for (let y = -6; y <= -3; y++) P(x, y, (x + y) % 4 === 0 && fr < 3 ? C[2] : C[1]);
        P(x, -2, C[3]);
        P(x, -1, C[0]);
      }
      for (let y = -7; y <= -2; y++) { P(-w - 1, y, C[0]); P(w + 1, y, C[0]); }
      if (fr <= 1) for (const s of [-1, 1]) for (let y = -9; y <= -1; y++) P(s * (w + 1), y, y % 2 ? C[3] : C[2]); // the rolls
    } else if (fr === 4) {
      for (let x = -w; x <= w; x += 2) { P(x, -7, C[3]); P(x + 1, -2, C[3]); }
    } else for (let x = -w; x <= w; x += 5) P(x, -4, C[2]);
  },
  "cap-royal"(P, fr, o) {
    const C = GOLD;
    // the sword: a gold slash from top right to bottom left
    if (fr <= 2) {
      const w = [1, 2, 0][fr];
      bar(P, 16, -36, -16, -6, w, C[4], fr === 2 ? C[2] : C[3], C[0]);
      if (fr <= 1) diamond(P, 0, -21, fr ? 4 : 3, C);
      if (fr === 1) for (const [a, b] of [[-1, -1], [1, 1]]) for (let i = 4; i < 9; i++) P(a * i * 1.4, -21 + b * i, C[4]);
    }
    // the taken piece bursts into gold coins and a few wine shards, falling to the edges
    burst(P, fr, 1, 12, o.seed, 0, -20, (x, y, i, k) => (i % 3 === 2 ? chip(P, x, y, i + k, C) : coin(P, x, y, i + k, C)));
  },
  "cap-rook"(P, fr, o) {
    const C = GOLD;
    // the shield rams in from the left, hits, recoils
    const sx = [-14, -6, -11][fr];
    if (fr <= 2) {
      for (let y = -32; y <= -10; y++) {
        const half = y < -16 ? 6 : Math.max(0, 6 - Math.ceil((y + 16) * 0.9));
        for (let x = -half - 1; x <= half + 1; x++) {
          const edge = Math.abs(x) === half + 1 || y === -32 || (y > -16 && Math.abs(x) >= half);
          P(sx + x, y, edge ? C[0] : Math.abs(x) >= half - 1 || y <= -30 ? C[3] : x === 0 || y === -24 ? C[4] : C[1]);
        }
      }
      // speed lines behind it while it rams
      if (fr === 0) for (const y of [-28, -22, -16]) for (let x = -20; x < sx - 8; x++) P(x, y, C[3]);
    }
    if (fr === 1) for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI - Math.PI / 2; for (let r = 4; r < 9; r++) P(2 + Math.cos(a) * r, -21 + Math.sin(a) * r, r < 6 ? C[4] : C[3]); }
    if (fr >= 2 && fr <= 5) ring(P, 0, -4, 8 + fr * 3, 2 + fr, fr < 4 ? C[3] : C[2], 3);
    burst(P, fr, 2, 8, o.seed + 1, 2, -20, (x, y, i, k) => chip(P, x, y, i + k, C));
  },
  "cap-bishop"(P, fr, o) {
    const C = GOLD;
    // a bolt from the top of the square down through the piece to its foot
    const g = rng(o.seed, 3), pts = [[2, -40]];
    for (let y = -34; y <= -4; y += 6) pts.push([g.range(-4, 4), y]);
    const reach = [-26, -4, -4][fr];
    if (fr <= 2) {
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        if (y0 > reach) break;
        bar(P, x0, y0, x1, Math.min(y1, reach), fr === 1 ? 1 : 0, C[4], fr === 2 ? C[2] : C[3], C[0]);
      }
      if (fr === 1) for (const s of [-1, 1]) { let x = pts[2][0], y = pts[2][1]; for (let i = 0; i < 6; i++) { x += s * 1.5; y += 1; P(x, y, C[3]); } }
    }
    if (fr >= 1 && fr <= 4) ring(P, 0, -4, 5 + fr * 3, 2 + fr * 0.6, fr <= 2 ? C[4] : C[3], fr > 2 ? 2 : 0);
    burst(P, fr, 2, 8, o.seed + 2, 0, -6, (x, y, i, k) => (k < 2 ? glint(P, x, y, 1, C) : P(x, y, C[3])));
    if (fr >= 3 && fr <= 5) for (const [x, y] of [[-15, -35], [14, -33]]) glint(P, x, y, fr === 4 ? 2 : 1, C);
  },
  "cap-knight"(P, fr, o) {
    const C = GOLD;
    // two horseshoe prints stamp at the foot, glow, fade
    const shoe = (x, y, c, e) => {
      for (const [i, j] of [[-2, 0], [-2, -1], [-2, -2], [-1, -3], [0, -3], [1, -3], [2, -2], [2, -1], [2, 0]]) P(x + i, y + j, c);
      P(x - 2, y + 1, e); P(x + 2, y + 1, e);
    };
    for (const [x, y, at] of [[-13, -3, 0], [13, -4, 1]]) {
      const k = fr - at;
      if (k < 0 || k > 4) continue;
      shoe(x, y, k <= 1 ? C[4] : k <= 3 ? C[3] : C[2], C[0]);
      if (k === 0) ring(P, x, y - 1, 6, 3, C[4], 2);
    }
    // clods and gold dust kicked up in arcs
    burst(P, fr, 1, 12, o.seed + 3, 0, -6, (x, y, i, k) => (i % 2 ? chip(P, x, y, i, [C[0], C[1], C[2], C[2], C[3]]) : P(x, y, k < 2 ? C[4] : C[3])));
    if (fr === 0) for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; P(Math.cos(a) * 12, -16 + Math.sin(a) * 12, C[3]); }
  },
  "cap-pawn-w"(P, fr, o) { spear(P, fr, o, SILVER); },
  "cap-pawn-b"(P, fr, o) { spear(P, fr, o, IRON); },
};

function spear(P, fr, o, C) {
  // a spear thrusts in from the bottom left corner to the middle, then pulls back out
  const tip = [[-8, -12], [3, -23], [-9, -11]][fr];
  if (fr <= 2) {
    const [tx, ty] = tip;
    bar(P, -22, 0, tx - 3, ty + 3, 0, C[3], C[2], C[0]);
    // the head: a leaf blade pointing up and right
    for (let i = 0; i < 6; i++) for (let j = -Math.max(0, 2 - Math.abs(i - 2)); j <= Math.max(0, 2 - Math.abs(i - 2)); j++) {
      P(tx - 2 + i + j, ty + 2 - i + j, i >= 4 ? C[4] : j === 0 ? C[4] : C[3]);
    }
    P(tx + 4, ty - 4, C[0]);
  }
  if (fr === 1) {
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; for (let r = 3; r < 6; r++) if (i % 2 === 0 || r < 5) P(5 + Math.cos(a) * r, -25 + Math.sin(a) * r, r < 4 ? C[4] : C[3]); }
  }
  burst(P, fr, 2, 7, o.seed + 4, 3, -22, (x, y, i, k) => { P(x, y, k < 2 ? C[4] : C[3]); if (k < 1) P(x + 1, y, C[2]); });
}

export function draw(p, t, o) {
  const fr = Math.round(t * 12), kind = o.kind ?? "cap-royal";
  const n = FRAMES[kind] ?? 8;
  if (fr >= n) return;
  KINDS[kind](guard(p, fr, kind.startsWith("cap")), fr, o);
}
