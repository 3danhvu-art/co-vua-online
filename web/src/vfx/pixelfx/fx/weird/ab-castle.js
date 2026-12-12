// WeirdChess Force Castle: the rook storms through to castle. Stone slabs thrust up along its path one after
// another and sink back, dust streams along the rank, and where king and rook land a ring of stone dust bursts
// with a few chips.
// Squares: the first is where the rook starts (x -20..20, y -40..0); options.cells = [[dx, dy] where the rook
// lands, [dx, dy] where the king lands]. The slabs and dust rings are in drawBack, chips in draw.
import { fit, clamp, ease, rng, TAU, WHITE, hex } from "../../core/index.js";

export const meta = {
  name: "Force castle",
  desc: "A rook storms through to castle: stone slabs thrust up along its path and sink back, dust streams along the rank, rings of stone dust burst where king and rook land.",
  tags: ["weirdchess", "ability", "castle", "stone", "one-shot"],
  size: [232, 120],
  origin: [200, 84],
  duration: 0.9,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#14111a", "#2c2733", "#4a4352", "#706878", "#a29aa8", "#d6d0da", "#ffffff"], seed: 8, cells: [[-2, 0], [-1, 0]] },
};

const RUN = 0.35;

function slab(p, x, y, h, C) {
  if (h < 1) return;
  for (let i = 0; i < h; i++)
    for (let k = -5; k <= 5; k++) p.px(x + k, y - i, i === h - 1 ? C[5] : k === -5 ? C[4] : k === 5 ? C[1] : C[3]);
  for (let k = -6; k <= 6; k++) p.px(x + k, y + 1, C[0]);
}

function dust(p, x, y, a, C) {
  if (a <= 0 || a >= 1) return;
  const rx = 6 + 18 * ease.outCubic(a);
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * TAU;
    p.dot(Math.round(x + Math.cos(ang) * rx), Math.round(y + Math.sin(ang) * rx * 0.4), i % 2 ? C[4] : C[5], 1 - a);
  }
  for (const s of [-1, 1]) p.disc(x + s * rx * 0.7, y - 3 - a * 5, 3 + a * 3, C[4], (d) => (1 - a) * (d < 0.5 ? 0.4 : 0.2));
}

export function drawBack(p, t, o) {
  const C = fit(o.palette, 7), [[rx, ry], [kx, ky]] = o.cells ?? [[-2, 0], [-1, 0]];
  const ex = rx * 40, n = Math.max(1, Math.abs(rx));
  // slabs thrusting up along the rook's path, one after another, then sinking
  for (let s = 0; s <= n; s++) {
    const x = (ex * s) / n, a = (t - (RUN * s) / n) / 0.3;
    if (a <= 0 || a >= 1) continue;
    slab(p, Math.round(x), ry * 40 - 4, Math.round(Math.sin(a * Math.PI) * 15), C);
  }
  // dust streaming along the rank behind the rook
  const g = rng(o.seed, 2);
  for (let i = 0; i < 10; i++) {
    const u = g.next(), a = (t - u * RUN) / 0.45;
    if (a <= 0 || a >= 1) continue;
    p.disc(ex * u - Math.sign(ex) * a * 8, ry * 40 - 4 - a * 6, 2 + a * 4, C[4], (d) => (1 - a) * (d < 0.5 ? 0.4 : 0.2));
  }
  dust(p, ex, ry * 40 - 3, (t - RUN) / 0.45, C);
  dust(p, kx * 40, ky * 40 - 3, (t - RUN - 0.05) / 0.45, C);
}

export function draw(p, t, o) {
  const C = fit(o.palette, 7), [[rx, ry]] = o.cells ?? [[-2, 0]];
  const a = t - RUN;
  if (a > 0 && a < 0.45) {
    const g = rng(o.seed, 5);
    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI / 2 + g.range(-1.2, 1.2), sp = g.range(40, 90);
      const x = rx * 40 + Math.cos(ang) * sp * a, y = ry * 40 - 6 + Math.sin(ang) * sp * a + 240 * a * a;
      if (y > ry * 40) continue;
      p.px(Math.round(x), Math.round(y), i % 3 ? C[3] : C[5]);
      p.px(Math.round(x) + 1, Math.round(y), C[1]);
    }
    if (a < 0.08) p.glow(rx * 40, ry * 40 - 12, 18, WHITE, 0.4);
  }
}
