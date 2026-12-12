// WeirdChess Shield: a capture is stopped. A dome of light snaps up over the defending piece with a diamond
// lattice; the blow lands on the side facing the attacker in a white star, a ripple runs over the lattice from
// there, sparks bounce back towards the attacker, the dome holds, then breaks into motes that float off.
// Squares: the first is the defender (x -20..20, y -40..0); options.cells[0] = [dx, dy] of the attacker in squares.
// Everything is in draw (over the piece: the dome is see-through).
import { fit, clamp, smooth, ease, rand, rng, TAU, WHITE } from "../../core/index.js";

export const meta = {
  name: "Shield block",
  desc: "A dome of light with a lattice snaps over a chess piece, a blow from the attacker's side lands in a white star, a ripple runs over it, sparks bounce back, it breaks up.",
  tags: ["weirdchess", "ability", "shield", "block", "one-shot"],
  size: [136, 136],
  origin: [68, 88],
  duration: 1,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#0b2a2a", "#11504a", "#1d8a75", "#36c39a", "#7df2c6", "#c8ffe9", "#ffffff"], seed: 1, cells: [[1, 1]] },
};

const CX = 0, CY = -19, R = 19, HIT = 0.12, FADE = [0.62, 0.95];

export function draw(p, t, o) {
  const C = fit(o.palette, 7), [dx, dy] = o.cells?.[0] ?? [1, 1];
  const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len; // towards the attacker
  const ix = CX + ux * R, iy = CY + uy * R; // where the blow lands
  const grow = ease.outBack(clamp(t / 0.1)), fade = 1 - smooth(FADE[0], FADE[1], t);
  const r = R * grow;
  if (r < 2 || fade <= 0) return motes(p, t, o, C);
  const age = t - HIT;
  // the dome: a see-through film, a diamond lattice that lights up as the ripple passes, a rim lit top left
  for (let y = Math.floor(CY - r - 1); y <= CY + r + 1; y++)
    for (let x = Math.floor(CX - r - 1); x <= CX + r + 1; x++) {
      const px = x + 0.5 - CX, py = y + 0.5 - CY, d = Math.hypot(px, py) / r;
      if (d > 1) continue;
      // cells dropping out as it breaks up
      if (fade < 1 && rand(Math.floor((x + 40) / 4), Math.floor((y + 60) / 4), o.seed) > fade) continue;
      const di = Math.hypot(x + 0.5 - ix, y + 0.5 - iy);
      const wave = age > 0 ? Math.exp(-(((di - age * 90) / 4) ** 2)) * clamp(1 - age / 0.5) : 0;
      const lit = -(px * 0.6 + py * 0.8) / r; // facing the light, top left
      if (d > 0.9) {
        p.px(x, y, wave > 0.3 || lit > 0.45 ? C[6] : lit > -0.2 ? C[5] : C[4]);
        continue;
      }
      const lat = [0, Math.PI / 3, (2 * Math.PI) / 3].some((a) => {
        const v = (((px * Math.cos(a) + py * Math.sin(a)) % 7) + 7) % 7;
        return v < 0.7;
      });
      p.blend(x, y, wave > 0.4 ? C[6] : C[4], 0.1 + 0.08 * (1 - d) + 0.5 * wave);
      if (lat) p.blend(x, y, wave > 0.3 ? WHITE : C[5], 0.3 + 0.6 * wave);
      // a curved highlight on the upper left, so it reads as a dome
      const hx = px / r + 0.42, hy = py / r + 0.42;
      if (Math.abs(Math.hypot(hx, hy) - 0.42) < 0.06 && px + py < -r * 0.5) p.blend(x, y, WHITE, 0.7);
    }
  // the blow: a white star where it lands, sparks bouncing back
  if (age > 0 && age < 0.22) {
    const k = 1 - age / 0.22, L = 3 + 7 * k;
    for (let i = -L; i <= L; i++) {
      const c = Math.abs(i) < L * 0.4 ? WHITE : C[5];
      p.px(Math.round(ix + i), Math.round(iy), c);
      p.px(Math.round(ix), Math.round(iy + i), c);
      if (Math.abs(i) < L * 0.5) (p.px(Math.round(ix + i * 0.7), Math.round(iy + i * 0.7), C[6]), p.px(Math.round(ix + i * 0.7), Math.round(iy - i * 0.7), C[6]));
    }
    p.glow(ix, iy, 10 + 8 * k, C[5], 0.5 * k);
  }
  if (age > 0 && age < 0.45) {
    const g = rng(o.seed, 7);
    for (let i = 0; i < 9; i++) {
      const a = Math.atan2(uy, ux) + g.range(-0.9, 0.9), sp = g.range(40, 90), s = age * sp;
      const x = ix + Math.cos(a) * s, y = iy + Math.sin(a) * s + 60 * age * age;
      p.px(Math.round(x), Math.round(y), age < 0.2 ? WHITE : C[5]);
      p.px(Math.round(x - Math.cos(a)), Math.round(y - Math.sin(a)), C[4]);
    }
  }
  motes(p, t, o, C);
}

// as it breaks up, motes float off the dome and fade
function motes(p, t, o, C) {
  const a = t - FADE[0];
  if (a < 0) return;
  const g = rng(o.seed, 3);
  for (let i = 0; i < 14; i++) {
    const ang = g.range(0, TAU), rr = g.range(0.5, 1) * R, life = g.range(0.25, 0.38);
    if (a > life) continue;
    const u = a / life, x = CX + Math.cos(ang) * rr, y = CY + Math.sin(ang) * rr - u * 10;
    p.dot(Math.round(x), Math.round(y), u < 0.5 ? C[6] : C[4], 1 - u * 0.6);
  }
}
