// WeirdChess Zombie: a captured piece claws its way back on a square beside. The floor heaves and splits with a
// sickly glow from below, clods of dirt are thrown up, a pale green flash, then cold mist curls up and drifts off
// round the risen piece.
// Squares: the first is where it rises (x -20..20, y -40..0). The cracks, glow and dirt are in drawBack (under the
// piece that appears); the flash, clods and mist in draw.
import { fit, clamp, ease, rng, rand, TAU, WHITE, hex } from "../../core/index.js";

export const meta = {
  name: "Zombie rise",
  desc: "A piece rises from the dead: the floor heaves and splits with a sickly glow, clods of dirt fly up, a pale green flash, cold mist curls round it.",
  tags: ["weirdchess", "ability", "zombie", "undead", "rise", "one-shot"],
  size: [112, 112],
  origin: [56, 76],
  duration: 1.1,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#0e1a0c", "#1f3a17", "#3c6b22", "#6da832", "#a8e05a", "#e2ffb0", "#ffffff"], seed: 7 },
};

const SPLIT = 0.12, FLASH = 0.3;
const DIRT = [hex("#1b120d"), hex("#3a2819"), hex("#5c4128"), hex("#86653f")];

export function drawBack(p, t, o) {
  const C = fit(o.palette, 7), open = clamp((t - 0.02) / 0.2), end = 1 - clamp((t - 0.7) / 0.22);
  if (open <= 0 || end <= 0) return;
  // a mound of upturned dirt, split by glowing cracks running out from the middle
  const g = rng(o.seed, 3);
  for (let y = -16; y <= -2; y++)
    for (let x = -17; x <= 17; x++) {
      const d = Math.hypot(x / 17, (y + 9) / 7);
      if (d > 1 * open + rand(x, y, o.seed) * 0.15) continue;
      p.dot(x, y, d < 0.45 ? DIRT[1] : d < 0.8 ? DIRT[2] : DIRT[3], end);
    }
  for (let k = 0; k < 6; k++) {
    let a = (k / 6) * TAU + g.range(-0.3, 0.3), x = 0, y = -9;
    for (let s = 0; s < 14 * open; s++) {
      x += Math.cos(a);
      y += Math.sin(a) * 0.5;
      a += g.range(-0.35, 0.35);
      p.dot(Math.round(x), Math.round(y), s < 4 ? C[5] : C[4], end);
    }
  }
  p.glow(0, -9, 18, C[4], 0.35 * open * end);
}

export function draw(p, t, o) {
  const C = fit(o.palette, 7);
  // clods of dirt thrown up as it splits
  const a = t - SPLIT;
  if (a > 0 && a < 0.6) {
    const g = rng(o.seed, 9);
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI / 2 + g.range(-1.1, 1.1), sp = g.range(50, 110), s = g.int(1, 2);
      const x = Math.cos(ang) * sp * a, y = -8 + Math.sin(ang) * sp * a + 260 * a * a;
      if (y > -1) continue;
      p.circle(Math.round(x), Math.round(y), s, DIRT[0]);
      p.px(Math.round(x), Math.round(y), DIRT[3]);
    }
  }
  // the pale green flash as it rises
  const f = (t - FLASH) / 0.12;
  if (f > 0 && f < 1) {
    p.disc(0, -20, 18 * (0.6 + f * 0.5), C[5], (d) => (1 - f) * (d < 0.6 ? 0.55 : 0.25));
    p.glow(0, -20, 30, C[4], 0.5 * (1 - f));
    for (let i = -8; i <= 8; i++) p.dot(0, -20 + i * 3, i % 2 ? C[5] : WHITE, 1 - f);
  }
  // cold mist curling up round the piece and drifting off
  const m = t - FLASH;
  if (m > 0) {
    const g = rng(o.seed, 4);
    for (let i = 0; i < 7; i++) {
      const life = g.range(0.4, 0.6), u = m / life;
      if (u >= 1) continue;
      const side = i % 2 ? 1 : -1, x = side * (10 + g.range(0, 8)) + side * u * 8 + Math.sin(u * 5 + i) * 2, y = -4 - u * g.range(18, 30);
      p.disc(x, y, 2.5 + u * 3, (d) => (d < 0.5 ? C[4] : C[3]), (d) => (1 - u) * (d < 0.5 ? 0.6 : 0.3));
    }
  }
}
