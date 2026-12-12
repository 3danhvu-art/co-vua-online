// WeirdChess Pushing Confident: a capture rallies the pieces around. A ring of rose light bursts out from the
// capturer over the eight squares round it, then on each ally it reaches a double chevron rises from the piece's
// foot with sparkles, the mark of its boost.
// Squares: the first is the capturer's (x -20..20, y -40..0); options.cells = [dx, dy] of each boosted ally.
// The floor ring is in drawBack, the chevrons and sparkles in draw.
import { fit, clamp, ease, rng, TAU, WHITE } from "../../core/index.js";

export const meta = {
  name: "Rally",
  desc: "A capture rallies the pieces round it: a ring of rose light bursts over the squares about, then a double chevron rises from each boosted ally with sparkles.",
  tags: ["weirdchess", "ability", "buff", "rally", "one-shot"],
  size: [176, 176],
  origin: [88, 112],
  duration: 0.95,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#3a0f2a", "#6e1f52", "#b0347f", "#e05aa8", "#ff8ccc", "#ffd1ea", "#ffffff"], seed: 6, cells: [[-1, 0], [1, -1], [0, 1]] },
};

const RING = 0.32;

export function drawBack(p, t, o) {
  const C = fit(o.palette, 7), a = t / RING;
  if (a >= 1) return;
  // a square-ish ring of light sweeping out over the 3 x 3 around the capturer
  const r = 6 + 54 * ease.outCubic(a);
  if (a > 0.8 && Math.floor(t * 30) % 2) return;
  for (let i = 0; i < 160; i++) {
    const ang = (i / 160) * TAU, cs = Math.cos(ang), sn = Math.sin(ang), k = r / Math.max(Math.abs(cs), Math.abs(sn)) ** 0.35;
    const x = Math.round(cs * Math.min(r, k)), y = Math.round(-20 + sn * Math.min(r, k) * 0.9);
    p.px(x, y, a < 0.35 ? WHITE : i % 2 ? C[5] : C[4]);
    for (const q of [0.95, 0.9]) p.dot(Math.round(x * q), Math.round(-20 + (y + 20) * q), C[3], (1 - a) * 0.8);
  }
  p.glow(0, -20, 30, C[4], 0.3 * (1 - a));
}

function chevron(p, x, y, C, k) {
  for (const off of [0, 5])
    for (let i = 0; i < 6; i++) {
      const c = off ? C[4] : i < 2 ? WHITE : C[5];
      p.dot(x - i, y + off + i, c, k);
      p.dot(x + i, y + off + i, c, k);
      p.dot(x - i, y + off + i + 1, C[2], k);
      p.dot(x + i, y + off + i + 1, C[2], k);
    }
}

export function draw(p, t, o) {
  const C = fit(o.palette, 7);
  // the capturer flashes as it rallies
  const f = t / 0.18;
  if (f < 1) chevron(p, 0, -44 - f * 6, C, 1 - f * 0.5);
  (o.cells ?? []).forEach(([dx, dy], i) => {
    const d = Math.hypot(dx, dy), a = (t - RING * 0.7 * Math.min(1, d / 1.5) - i * 0.03) / 0.55;
    if (a <= 0 || a >= 1) return;
    const x = dx * 40, y = dy * 40 - 8 - ease.outCubic(a) * 34, k = a < 0.75 ? 1 : 1 - (a - 0.75) / 0.25;
    chevron(p, x, y, C, k);
    const g = rng(o.seed, i);
    for (let s = 0; s < 4; s++) {
      const sx = x + g.range(-14, 14), sy = dy * 40 - g.range(4, 30) - a * 10, tw = Math.sin((a * 3 + g.next()) * TAU);
      if (tw > 0.3) {
        p.px(Math.round(sx), Math.round(sy), WHITE);
        if (tw > 0.75) for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.px(Math.round(sx) + ex, Math.round(sy) + ey, C[5]);
      }
    }
  });
}
