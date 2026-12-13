// Sakura board skin, a piece lands: cherry petals burst out from under its foot and swirl round it in a short
// whirl of wind, spiralling outward to the square's edges and shrinking away. Board-skin rules: one 40x40 square,
// opaque pixels only, the skin's 5 colours, 6 frames at 12 fps, under the piece.
// The square is x -20..19, y -40..-1; the piece's foot is about y -5.
import { hex, rng, TAU } from "../../core/index.js";

export const meta = {
  name: "Sakura move",
  desc: "Cherry petals burst from under a landing piece's foot and swirl round it in a short whirl, spiralling out to the square's edges.",
  tags: ["weirdchess", "skin", "sakura", "move", "petal", "one-shot"],
  size: [40, 40],
  origin: [20, 40],
  duration: 0.5,
  loop: false,
  fps: 12,
  bg: "ground",
  options: { seed: 2 },
};

export const PAL = ["#5a2a3e", "#9c3a6e", "#e87aa6", "#ffbcd0", "#fffaf6"].map(hex);
const [OUT, DEEP, MID, LIGHT, WHITE] = PAL;

// petal shapes by how it is turned while fluttering: o outline, m mid, l light, w white
const SHAPES = [
  [".oo..", "owlo.", "olmmo", ".ooo."],
  ["..oo", ".owo", "olmo", "omo.", ".o.."],
  [".ooo.", "owllo", ".oooo"],
  ["oo..", "owmo", ".omo", "..oo"],
];
const SMALL = [[".o.", "owo", ".o."], ["oo", "lo"]];

export function petal(p, x, y, turn, small, tone = 0) {
  const s = small ? SMALL[turn % 2] : SHAPES[turn % 4];
  s.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c === ".") return;
      p.px(x + i - (row.length >> 1), y + j - (s.length >> 1), c === "o" ? OUT : c === "w" ? (tone ? LIGHT : WHITE) : c === "l" ? (tone ? MID : LIGHT) : MID);
    }),
  );
}

/** A five-petal blossom, 7x7, centred on x, y. */
export function blossom(p, x, y) {
  const B = ["..o.o..", ".olowo.", "olmllmo", ".lmwml.", "olmllmo", ".omomo.", "..o.o.."];
  B.forEach((row, j) => [...row].forEach((c, i) => c !== "." && p.px(x + i - 3, y + j - 3, c === "o" ? OUT : c === "w" ? WHITE : c === "l" ? LIGHT : MID)));
}

export function draw(p, t, o) {
  const u = t / meta.duration;
  // a ring of pollen dust kicked out on the first two frames
  if (u < 0.34) {
    const r = 6 + u * 30;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU;
      if (i % 3 === 0) continue;
      p.px(Math.round(Math.cos(a) * r), Math.round(-5 + Math.sin(a) * r * 0.32), u < 0.17 ? LIGHT : MID);
    }
  }
  // petals spiralling out from the foot and up round the piece's sides, the whirl turning them about half a turn
  const g = rng(o.seed, 1);
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * TAU + g.range(-0.25, 0.25), sp = g.range(0.85, 1.15), lift = g.range(6, 14);
    const k = Math.min(1, u * sp * 1.1), a = a0 + k * 2.6, r = 6 + 12 * (1 - (1 - k) ** 2);
    if (k >= 0.95) continue;
    const x = Math.max(-17, Math.min(16, Math.round(Math.cos(a) * r * 1.05))), y = Math.round(-6 + Math.sin(a) * r * 0.35 - Math.sin(k * Math.PI) * lift);
    petal(p, x, y, i + Math.floor(u * 6), k > 0.7, i % 2);
  }
}
