// Sakura board skin, a piece is taken: a blossoming cherry branch whips across the square corner to corner, and the
// taken piece breaks into a storm of petals that burst out and flutter down to the square's edges. Board-skin rules:
// one 40x40 square, opaque pixels only, the skin's 5 colours, 8 frames at 12 fps, over the piece; from frame 3 the
// middle 20x20 stays clear so the capturing piece shows.
// The square is x -20..19, y -40..-1.
import { rng, TAU } from "../../core/index.js";
import { PAL, petal, blossom } from "./sakura-move.js";

export const meta = {
  name: "Sakura capture",
  desc: "A blossoming cherry branch whips across the square, and the taken piece breaks into a storm of petals that burst out and flutter down.",
  tags: ["weirdchess", "skin", "sakura", "capture", "petal", "one-shot"],
  size: [40, 40],
  origin: [20, 40],
  duration: 8 / 12,
  loop: false,
  fps: 12,
  bg: "ground",
  options: { seed: 4, mirror: false },
};

const [OUT, DEEP, MID, LIGHT, WHITE] = PAL;
const CX = 0, CY = -20;

// the branch: a gentle S from top left to bottom right, drawn up to `upto` (0..1) and from `from`
function branch(p, from, upto, f) {
  const N = 48, at = (s) => [Math.round((-19 + 38 * s) * f), Math.round(-38 + 36 * s + Math.sin(s * TAU) * 4)];
  for (let i = Math.floor(from * N); i <= Math.floor(upto * N); i++) {
    const [x, y] = at(i / N);
    p.px(x, y - 1, OUT);
    p.px(x, y, DEEP);
    p.px(x, y + 1, OUT);
    if (i > 2) p.px(x, y + 2, OUT);
  }
  // blossoms along it
  for (const s of [0.14, 0.5, 0.86]) if (s >= from && s <= upto) { const [x, y] = at(s); blossom(p, x - 2 * f, y - 4); }
}

export function draw(p, t, o) {
  const fr = Math.round(t * 12), f = o.mirror ? -1 : 1;
  // frame 0: the branch whips in with a white streak along its edge; 1: whole; 2: it snaps away from the start
  if (fr === 0) {
    branch(p, 0, 0.7, f);
    for (let i = 0; i < 26; i++) p.px(Math.round((-19 + 38 * (i / 37)) * f), Math.round(-38 + 36 * (i / 37) + Math.sin((i / 37) * TAU) * 4) - 2, WHITE);
  } else if (fr === 1) branch(p, 0, 1, f);
  else if (fr === 2) branch(p, 0.55, 1, f);
  // the piece breaks into petals: a burst from the middle, then they flutter down to the edges
  const g = rng(o.seed, 1);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + g.range(-0.2, 0.2), v = g.range(0.8, 1.2), drop = g.range(5, 10);
    const k = Math.max(0, t - 0.04) / (meta.duration - 0.04);
    if (k <= 0) continue;
    const r = 6 + 13 * v * (1 - (1 - Math.min(1, k * 1.8)) ** 3);
    const x = Math.round(CX + Math.cos(a) * r + Math.sin(k * 9 + i) * 1.5), y = Math.round(CY + Math.sin(a) * r * 0.85 + drop * k * k);
    if (k > 0.92 - (i % 4) * 0.06) continue;
    if (fr >= 3 && Math.abs(x) <= 11 && y >= -31 && y <= -9) continue;
    if (x < -19 || x > 18 || y < -39 || y > -2) continue;
    petal(p, x, y, i + fr, fr >= 6, i % 2);
  }
  // first frame: a white flash ring where the piece was
  if (fr <= 1) {
    const r = fr === 0 ? 7 : 11;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      p.px(Math.round(CX + Math.cos(a) * r), Math.round(CY + Math.sin(a) * r), fr === 0 ? WHITE : LIGHT);
    }
  }
}
