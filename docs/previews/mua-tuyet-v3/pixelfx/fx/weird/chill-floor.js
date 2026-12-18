// WeirdChess Chill: a chess square gripped by frost. A cold glaze over the square, frost ferns creeping in from its
// edges, a frosted rim lit on the top left, cold mist drifting low across it, and over the piece a few snowflakes
// sinking and frost crusted on the piece's foot. Slower and lighter than the Ice Wall: the piece is not sealed in.
// The square is x -20..20, y -40..0. drawBack is the floor and mist, under the piece; draw is the frost on the
// piece's foot and the snow.
import { fit, rand, rng, clamp, luma, TAU, WHITE } from "../../core/index.js";
import { cycle } from "../../core/particles.js";
import * as PIECES from "./_pieces.js";

const pieceOf = (o) => (typeof o.piece === "string" ? PIECES[o.piece] : o.piece ?? PIECES.WN);

export const meta = {
  name: "Chill floor",
  desc: "A chess square gripped by frost: a cold glaze, frost ferns creeping in from the edges, low mist drifting, snowflakes sinking and frost on the piece's foot.",
  tags: ["weirdchess", "ice", "frost", "chill", "floor", "tile", "loop"],
  size: [56, 56],
  origin: [28, 48],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "dark",
  options: {
    palette: ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"],
    seed: 2,
    piece: null,
    drawPiece: true,
  },
};

const S = 20, TOP = -40;

// frost ferns: stems that start on the square's edge and wander inward, with side branches
const cache = new Map();
function ferns(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const r = rng(seed, 5), px = new Map();
  const put = (x, y, k) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < -S + 1 || x > S - 2 || y < TOP + 1 || y > -2) return;
    const key = x * 100 + y;
    px.set(key, Math.max(px.get(key) ?? 0, k));
  };
  // a feather: a stem with short barbs to both sides, every other step, shrinking to the tip
  const grow = (x, y, a, len, k, depth) => {
    for (let i = 0; i < len; i++) {
      put(x, y, k);
      const u = 1 - i / len, b = Math.round(u * (depth ? 1.5 : 2.6));
      if (i % 2 === 1 && b > 0)
        for (const sd of [-1, 1]) {
          const ba = a + sd * 0.95;
          for (let j = 1; j <= b; j++) put(x + Math.cos(ba) * j, y + Math.sin(ba) * j, j === b ? 1 : 2);
        }
      x += Math.cos(a);
      y += Math.sin(a);
      a += r.range(-0.18, 0.18);
      if (depth < 1 && i > 2 && r.chance(0.18)) grow(x, y, a + r.sign() * r.range(0.6, 0.9), Math.max(3, (len - i) * 0.6), k, depth + 1);
    }
  };
  for (let i = 0; i < 10; i++) {
    const side = i % 4, u = r.range(-16, 16);
    const [x, y, a] = side === 0 ? [u, TOP + 1, Math.PI / 2] : side === 1 ? [S - 2, u - 20, Math.PI] : side === 2 ? [u, -2, -Math.PI / 2] : [-S + 1, u - 20, 0];
    grow(x, y, a + r.range(-0.5, 0.5), r.range(7, 13), 3, 0);
  }
  // rime packed along the edges: a ragged band of frost a few pixels deep
  for (let i = -S; i < S; i++)
    for (const [x, y, dx, dy] of [[i, TOP + 1, 0, 1], [i, -2, 0, -1], [-S + 1, i - 20, 1, 0], [S - 2, i - 20, -1, 0]]) {
      const d = Math.floor(r.range(0, 3.2));
      for (let j = 0; j < d; j++) put(x + dx * j, y + dy * j, j === 0 ? 3 : 2);
    }
  const list = [...px].map(([key, k]) => [Math.round(key / 100), key - Math.round(key / 100) * 100, k]);
  cache.set(seed, list);
  return list;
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
  const C = fit(o.palette, 8), ph = t / meta.duration;
  // the glaze: a cold, see-through film over the whole square, a touch denser at the corners
  for (let y = TOP; y < 0; y++)
    for (let x = -S; x < S; x++) {
      const e = Math.min(x + S, S - 1 - x, y - TOP, -1 - y);
      p.blend(x, y, e < 3 ? C[5] : C[4], e < 1 ? 0.55 : e < 3 ? 0.4 : 0.26);
    }
  // frost ferns, brightest where they start
  for (const [x, y, k] of ferns(o.seed)) k >= 3 ? p.px(x, y, C[5]) : p.blend(x, y, C[6], k === 2 ? 0.8 : 0.5);
  // the frosted rim: lit top and left, deep blue bottom and right
  for (let i = -S; i < S; i++) {
    p.px(i, TOP, i < 6 ? WHITE : C[6]);
    p.px(-S, i - 20, i < 0 ? WHITE : C[6]);
    p.px(i, -1, C[3]);
    p.px(S - 1, i - 20, C[3]);
  }
  // cold mist drifting low across the square, left to right, seamless over the loop
  for (let k = 0; k < 3; k++) {
    const cx = ((ph + k / 3) % 1) * 56 - 28, cy = -8 - k * 9 + Math.sin((ph + k * 0.3) * TAU) * 1.5;
    for (let y = Math.ceil(cy - 7); y <= cy + 7; y++)
      for (let x = -S; x < S; x++) {
        let dx = x - cx;
        dx -= Math.round(dx / 56) * 56; // the mist wraps round, so the loop has no seam
        const d = Math.hypot(dx, y - cy) / 7;
        if (d <= 1 && y >= TOP && y < 0) p.blend(x, y, C[6], d < 0.6 ? 0.16 : 0.08);
      }
  }
  // twinkles on the frost
  for (let k = 0; k < 4; k++) {
    const v = Math.sin((ph * 2 + k * 0.27) * TAU);
    if (v > 0.8) {
      const [x, y] = [[-14, -33], [11, -36], [-16, -9], [15, -12]][k];
      p.px(x, y, WHITE);
      p.px(x - 1, y, C[6]);
      p.px(x + 1, y, C[6]);
      p.px(x, y - 1, C[6]);
      p.px(x, y + 1, C[6]);
    }
  }
  if (o.drawPiece) drawPiece(p, pieceOf(o));
}

export function draw(p, t, o) {
  const C = fit(o.palette, 8), piece = pieceOf(o), D = meta.duration;
  // frost crusted on the piece's foot: its lowest rows recoloured to ice, ragged at the top
  if (piece) {
    const { w, h, pixels } = piece;
    let bot = 0;
    for (let i = 0; i < w * h; i++) if (pixels[i]) bot = Math.max(bot, (i / w) | 0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = pixels[y * w + x];
        if (!c) continue;
        const up = bot - y, reach = 3 + Math.floor(rand(x, o.seed, 7) * 4);
        if (up > reach) continue;
        const l = luma(c), top = up === reach || !pixels[(y - 1) * w + x];
        p.px(x - S, y + TOP, top ? WHITE : C[clamp(Math.round(4 + l * 3), 4, 6)]);
      }
  }
  // snowflakes sinking slowly over the square, swaying
  cycle(t, D, 7, o.seed + 31, D * 0.9, (age, life, r) => {
    const x0 = r.range(-17, 17), sway = r.range(0, TAU), big = r.chance(0.35);
    const x = Math.round(x0 + Math.sin(sway + age * 3) * 1.5), y = Math.round(TOP + 2 + (age / life) * 36);
    const fade = age / life > 0.85 ? 0.5 : 1;
    p.dot(x, y, WHITE, fade);
    if (big) {
      p.dot(x - 1, y, C[6], fade);
      p.dot(x + 1, y, C[6], fade);
      p.dot(x, y - 1, C[6], fade);
      p.dot(x, y + 1, C[6], fade);
    }
  });
}
