// WeirdChess Struggle Round: a piece is crowned the new king. A shaft of light falls on its square, a silver crown
// drops out of it onto the piece's head with a ring of light on the floor and sparkles, glints, and fades.
// Squares: the first is the new king's (x -20..20, y -40..0). The floor ring is in drawBack, the rest in draw.
import { fit, clamp, ease, rng, TAU, WHITE } from "../../core/index.js";

export const meta = {
  name: "Crowning",
  desc: "A chess piece is crowned: a shaft of light falls on it, a silver crown drops onto its head, a ring of light on the floor, sparkles and a glint.",
  tags: ["weirdchess", "ability", "crown", "king", "one-shot"],
  size: [112, 144],
  origin: [56, 108],
  duration: 1.15,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#1a1d2b", "#3b4157", "#6b7390", "#a9b1c9", "#dde3f2", "#ffffff"], seed: 9 },
};

const LAND = 0.45, TOP = -50;
const CROWN = ["o.o.o.o.o", "o5o.o5o.o", "o4o5o4o5o", "o4444444o", "o3535353o", "o3333333o", "ooooooooo"];

function crown(p, x, y, C, glint) {
  CROWN.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (ch === ".") return;
      const c = ch === "o" ? C[1] : ch === "5" ? WHITE : C[+ch - 1];
      const col = glint >= 0 && Math.abs(i - glint) < 1 ? WHITE : c;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.px(x - 9 + i * 2 + a, y + j * 2 + b, col);
    }),
  );
}

export function drawBack(p, t, o) {
  const C = fit(o.palette, 6), a = (t - LAND) / 0.5;
  if (a <= 0 || a >= 1) return;
  const rx = 8 + 18 * ease.outCubic(a);
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * TAU;
    p.dot(Math.round(Math.cos(ang) * rx), Math.round(-4 + Math.sin(ang) * rx * 0.4), a < 0.3 ? WHITE : C[4], 1 - a);
  }
}

export function draw(p, t, o) {
  const C = fit(o.palette, 6), end = 1 - clamp((t - 0.95) / 0.18);
  // the shaft of light, narrowing as the crown lands
  const s = 1 - clamp((t - LAND) / 0.3);
  if (s > 0 && t > 0.03)
    for (let y = -90; y < -2; y++) {
      const w = Math.round((6 + (y + 90) * 0.05) * s * Math.min(1, t / 0.12));
      for (let x = -w; x <= w; x++) p.blend(x, y, Math.abs(x) < w * 0.4 ? WHITE : C[3], (Math.abs(x) < w * 0.4 ? 0.3 : 0.14) * s);
    }
  // the crown dropping onto the head, a small bounce
  const u = clamp(t / LAND), yb = t < LAND ? TOP - 50 * (1 - ease.inQuad(u)) : TOP - Math.round(Math.max(0, Math.sin(((t - LAND) / 0.15) * Math.PI)) * 2 * (t < LAND + 0.15 ? 1 : 0));
  if (end > 0) {
    const glint = t > LAND + 0.25 && t < LAND + 0.45 ? Math.round(((t - LAND - 0.25) / 0.2) * 10) : -1;
    if (end >= 1 || Math.floor(t * 30) % 2) crown(p, 0, Math.round(yb), C, glint);
  }
  // sparkles when it lands
  const a = t - LAND;
  if (a > 0 && a < 0.5) {
    const g = rng(o.seed, 3);
    for (let i = 0; i < 8; i++) {
      const ang = g.range(0, TAU), r = 8 + a * 40, x = Math.cos(ang) * r, y = TOP + 3 + Math.sin(ang) * r * 0.6;
      p.px(Math.round(x), Math.round(y), a < 0.25 ? WHITE : C[3]);
    }
    if (a < 0.1) p.glow(0, TOP + 3, 18, WHITE, 0.5);
  }
}
