// WeirdChess Quick Feet: a piece darts one square. Speed lines streak from the square it left to the one it
// reaches, dust kicks up behind it, a skid puff and a little sparkle where it stops.
// Squares: the first is where it starts (x -20..20, y -40..0); options.cells[0] = [dx, dy] of where it goes.
// Dust is in drawBack, the streaks and sparkle in draw.
import { fit, clamp, ease, rng, WHITE, hex } from "../../core/index.js";

export const meta = {
  name: "Quick step",
  desc: "A chess piece darts one square: speed lines streak along its path, dust kicks up behind it, a skid puff and a sparkle where it stops.",
  tags: ["weirdchess", "ability", "quick", "dash", "one-shot"],
  size: [136, 136],
  origin: [48, 96],
  duration: 0.6,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#1c2238", "#3d4a73", "#7b8cc4", "#c3d0f5", "#ffffff"], seed: 4, cells: [[1, -1]] },
};

const DUST = [hex("#8a7f70"), hex("#b8ad99")];

export function drawBack(p, t, o) {
  const [dx, dy] = o.cells?.[0] ?? [1, -1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const g = rng(o.seed, 2);
  // dust kicked back from where it left
  for (let i = 0; i < 5; i++) {
    const a = t / 0.45, sp = g.range(10, 22), sx = g.range(-6, 6);
    if (a >= 1) continue;
    p.disc(-ux * sp * a + sx * uy, -4 - uy * sp * a - a * 6, 2 + a * 4, DUST[1], (d) => (1 - a) * (d < 0.5 ? 0.45 : 0.22));
  }
  // a skid puff where it stops
  const b = (t - 0.08) / 0.4;
  if (b > 0 && b < 1)
    for (const s of [-1, 1]) p.disc(dx * 40 + s * (8 + b * 8), dy * 40 - 3 - b * 3, 2 + b * 3, DUST[0], (d) => (1 - b) * (d < 0.5 ? 0.4 : 0.2));
}

export function draw(p, t, o) {
  const C = fit(o.palette, 5), [dx, dy] = o.cells?.[0] ?? [1, -1];
  const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const ex = dx * 40, ey = dy * 40 - 20;
  // speed lines along the path, from the start square to the end, sliding forward and thinning out
  const g = rng(o.seed, 7);
  for (let i = 0; i < 7; i++) {
    const off = (i - 3) * 4 + g.range(-1, 1), L = g.range(14, 26), delay = g.range(0, 0.08), a = (t - delay) / 0.35;
    if (a <= 0 || a >= 1) continue;
    const head = ease.outCubic(a) * (len * 40 + 6), tail = Math.max(0, head - L * (1 - a));
    const x0 = ux * tail + nx * off, y0 = -20 + uy * tail + ny * off, x1 = ux * head + nx * off, y1 = -20 + uy * head + ny * off;
    p.line(Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), a < 0.3 ? WHITE : i % 2 ? C[3] : C[2]);
  }
  // a sparkle where it stops
  const s = (t - 0.18) / 0.3;
  if (s > 0 && s < 1) {
    const n = Math.round(4 * (1 - s)) + 1;
    for (let k = -n; k <= n; k++) (p.px(Math.round(ex + ux * 14 + k), Math.round(ey + uy * 14), k ? C[3] : WHITE), p.px(Math.round(ex + ux * 14), Math.round(ey + uy * 14 + k), k ? C[3] : WHITE));
  }
}
