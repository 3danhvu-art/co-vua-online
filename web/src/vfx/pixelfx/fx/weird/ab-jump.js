// WeirdChess Jump: a piece leaps over another. Dust kicks up where it takes off, a bright comet traces a high arc
// to where it lands, a chevron flashes over the piece it jumps, and it lands in a ring of dust with short impact
// lines; the arc's trail of sparkles fades after it.
// Squares: the first is where it takes off (x -20..20, y -40..0); options.cells = [[dx, dy] of the landing square,
// optionally [dx, dy] of the jumped square]. Dust is in drawBack (on the floor), the rest in draw.
import { fit, clamp, ease, rng, TAU, WHITE, hex } from "../../core/index.js";

export const meta = {
  name: "Jump arc",
  desc: "A chess piece leaps: dust at take-off, a bright comet tracing a high arc over the jumped piece, a chevron flash over it, a ring of dust where it lands.",
  tags: ["weirdchess", "ability", "jump", "leap", "one-shot"],
  size: [200, 152],
  origin: [40, 112],
  duration: 0.85,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#1c2238", "#3d4a73", "#7b8cc4", "#c3d0f5", "#ffffff"], seed: 3, cells: [[3, 0], [1, 0]] },
};

const FLY = 0.3; // the comet reaches the landing square
const DUST = [hex("#5a5046"), hex("#8a7f70"), hex("#b8ad99")];

function arc(o) {
  const [tx, ty] = o.cells?.[0] ?? [3, 0], x1 = tx * 40, y1 = ty * 40, d = Math.hypot(x1, y1);
  const h = 16 + d * 0.18;
  return (u) => [x1 * u, -14 + y1 * u - Math.sin(u * Math.PI) * h];
}

function dustRing(p, x, y, a, life, big) {
  const u = a / life;
  if (u <= 0 || u >= 1) return;
  const rx = (big ? 18 : 12) * ease.outCubic(u), ry = rx * 0.4;
  for (let i = 0; i < 40; i++) {
    const ang = (i / 40) * TAU;
    p.dot(Math.round(x + Math.cos(ang) * rx), Math.round(y + Math.sin(ang) * ry), i % 3 ? DUST[1] : DUST[2], 1 - u);
  }
  for (const s of [-1, 1]) p.disc(x + s * rx * 0.8, y - 2 - u * 4, 3 + u * 3, DUST[2], (d) => (1 - u) * (d < 0.5 ? 0.4 : 0.2));
}

export function drawBack(p, t, o) {
  const [tx, ty] = o.cells?.[0] ?? [3, 0];
  dustRing(p, 0, -3, t, 0.4, false);
  dustRing(p, tx * 40, ty * 40 - 3, t - FLY, 0.5, true);
}

export function draw(p, t, o) {
  const C = fit(o.palette, 5), path = arc(o), head = clamp(t / FLY);
  // the trail: sparkles along the arc behind the head, fading out after it lands
  const fade = 1 - clamp((t - FLY) / 0.45);
  if (fade > 0)
    for (let i = 1; i <= 60; i++) {
      const u = i / 60;
      if (u > head) break;
      const age = (head - u) * FLY + Math.max(0, t - FLY), k = fade * (1 - clamp(age / 0.45));
      if (k <= 0.15) continue;
      const [x0, y0] = path((i - 1) / 60), [x, y] = path(u);
      // a solid ribbon: white near the head, cooling to blue, two pixels wide while fresh
      const c = age < 0.08 ? WHITE : age < 0.2 ? C[3] : C[2];
      p.line(Math.round(x0), Math.round(y0), Math.round(x), Math.round(y), c);
      if (age < 0.2) p.line(Math.round(x0), Math.round(y0) + 1, Math.round(x), Math.round(y) + 1, C[2]);
      if (i % 7 === 0 && age < 0.35) p.px(Math.round(x), Math.round(y) - 2, WHITE);
    }
  // the comet head while it flies
  if (t < FLY) {
    const [x, y] = path(head);
    p.circle(Math.round(x), Math.round(y), 3, C[3]);
    p.circle(Math.round(x), Math.round(y), 2, WHITE);
    p.glow(x, y, 10, C[3], 0.4);
  }
  // a chevron flashing over the jumped piece as the comet passes
  const over = o.cells?.[1];
  if (over) {
    const a = t - FLY * 0.5;
    if (a > 0 && a < 0.35) {
      const x = over[0] * 40, y = over[1] * 40 - 44 - a * 10, k = 1 - a / 0.35;
      for (let i = 0; i < 5; i++) (p.dot(x - i, y + i, i < 2 ? WHITE : C[3], k), p.dot(x + i, y + i, i < 2 ? WHITE : C[3], k));
    }
  }
  // impact lines where it lands
  const [tx, ty] = o.cells?.[0] ?? [3, 0], a = t - FLY;
  if (a > 0 && a < 0.2) {
    const k = 1 - a / 0.2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1.4, 0], [1.4, 0]]) {
      const x0 = tx * 40 + sx * (14 + a * 40), y0 = ty * 40 - 8 + sy * (8 + a * 20);
      p.line(Math.round(x0), Math.round(y0), Math.round(x0 + sx * 4), Math.round(y0 + sy * 3), k > 0.5 ? WHITE : C[3]);
    }
  }
}
