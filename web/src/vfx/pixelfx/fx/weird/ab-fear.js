// WeirdChess Fear Sacrifice: a dying piece lets out a wave of dread. Ink-dark shadow bursts from its square in a
// ragged ring over the squares round it, pale eyes open in it for a moment, and each enemy it touches gets a dark
// cloud over its head with shiver marks at its sides.
// Squares: the first is the captured piece's square (x -20..20, y -40..0); options.cells = [dx, dy] of each
// enemy affected. The shadow wave is in drawBack, the eyes, clouds and shivers in draw.
import { fit, clamp, ease, rng, rand, TAU, WHITE } from "../../core/index.js";

export const meta = {
  name: "Dread wave",
  desc: "A dying piece lets out dread: an ink-dark ragged ring of shadow spreads round its square, pale eyes open in it, and each enemy touched gets a dark cloud and shivers.",
  tags: ["weirdchess", "ability", "fear", "debuff", "shadow", "one-shot"],
  size: [176, 176],
  origin: [88, 112],
  duration: 1.1,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#07060b", "#15121d", "#2a2533", "#4a4356", "#8a8298", "#d8d2e2"], seed: 10, cells: [[0, 0], [1, -1], [-1, 1]] },
};

const WAVE = 0.4;

export function drawBack(p, t, o) {
  const C = fit(o.palette, 6), a = t / WAVE, end = 1 - clamp((t - 0.55) / 0.45);
  if (end <= 0) return;
  // the ink: a ragged disc of shadow spreading over the 3 x 3, its edge boiling
  const r = 8 + 52 * ease.outCubic(clamp(a));
  for (let y = -20 - r * 0.9; y <= -20 + r * 0.9; y++)
    for (let x = -r; x <= r; x++) {
      const ang = Math.atan2(y + 20, x), d = Math.hypot(x, (y + 20) / 0.9) / (r * (0.88 + 0.06 * Math.sin(ang * 5 + t * 14) + 0.06 * Math.sin(ang * 11 - t * 23)));
      if (d > 1) continue;
      const edge = d > 0.88;
      p.blend(Math.round(x), Math.round(y), edge ? C[3] : C[0], end * (edge ? 0.6 : 0.35 * (1 - d * 0.5)));
    }
}

function eye(p, x, y, open, C) {
  if (open <= 0) return;
  const h = Math.max(1, Math.round(open * 2));
  for (let i = -3; i <= 3; i++) {
    const hh = Math.round(h * (1 - Math.abs(i) / 4));
    for (let j = -hh; j <= hh; j++) p.px(x + i, y + j, Math.abs(j) === hh ? C[4] : C[5]);
  }
  p.px(x, y, C[0]);
  if (h > 1) p.px(x, y - 1, C[0]);
}

export function draw(p, t, o) {
  const C = fit(o.palette, 6);
  // pale eyes opening in the shadow for a moment
  const e = (t - 0.18) / 0.45;
  if (e > 0 && e < 1) {
    const open = Math.sin(e * Math.PI);
    eye(p, -6, -26, open, C);
    eye(p, 6, -26, open, C);
  }
  // each enemy touched: a dark cloud over its head, shiver marks at its sides
  (o.cells ?? []).forEach(([dx, dy], i) => {
    const a = (t - WAVE * 0.6 - i * 0.04) / 0.6;
    if (a <= 0 || a >= 1) return;
    const k = a < 0.8 ? 1 : 1 - (a - 0.8) / 0.2, x = dx * 40, top = dy * 40 - 44 + Math.sin(a * 6) * 1;
    const g = rng(o.seed, i);
    for (let b = 0; b < 4; b++) p.disc(x - 6 + b * 4, top + (b % 2), 3 + g.range(0, 1.5), (d) => (d < 0.5 ? C[2] : C[1]), (d) => k * (d < 0.6 ? 0.85 : 0.5));
    for (let r = 0; r < 3; r++) p.dot(x - 4 + r * 4, Math.round(top + 4 + ((a * 30 + r * 3) % 6)), C[3], k);
    if (Math.floor(t * 24) % 2)
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) p.dot(x + s * (16 + (j % 2)), dy * 40 - 26 + j * 2, C[4], k);
  });
}
