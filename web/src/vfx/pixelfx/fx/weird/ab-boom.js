// WeirdChess Pawn Boom: the captured pawn blows up. A white flash and a ring on the floor where it was taken, then
// two fireballs shoot out on the diagonals to the enemy pieces it takes with it, each square erupting in a fiery
// blast with sparks, flying chunks and smoke, leaving soot marks.
// Squares: the first is the pawn's square (x -20..20, y -40..0); options.cells = [dx, dy] of each square blasted
// (none, one or two). The ring and soot are in drawBack, the rest in draw.
// The fire puffs, sparks and chunks follow the library's fire/meteor recipe, adapted from Sprite Fusion's
// open-source explosion (https://www.spritefusion.com/pixel-art-vfx/explosion), MIT License, Copyright (c) 2026 Hugo Duprez.
import { Particles, Bits, Lights, P, PF, B, Rng, fit, clamp, ease, rand, TAU, WHITE, hex, rgb } from "../../core/index.js";
import { hotFirst, simDraw } from "../fire/_lib.js";

export const meta = {
  name: "Pawn boom",
  desc: "A captured pawn blows up: a flash and a floor ring, then fireballs shoot along the diagonals and each target square erupts in fire, sparks, chunks and smoke.",
  tags: ["weirdchess", "ability", "boom", "explosion", "one-shot"],
  size: [192, 160],
  origin: [96, 104],
  duration: 1.15,
  loop: false,
  fps: 30,
  bg: "ground",
  options: {
    palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"],
    seed: 5,
    cells: [[-1, -1], [1, -1]],
  },
};

const BLAST = 0.2; // the fireballs reach their squares
const SOOT = hex("#140f12"), STONE = [hex("#120e16"), hex("#2a2230"), hex("#463a4a"), hex("#6a5a66")];

export function create(o) {
  const F = fit(o.palette, 9), H = hotFirst(F), R = new Rng(o.seed), floor = (x, y) => Infinity;
  const ps = new Particles({ rng: R, ground: () => 0, sparks: [H[1], H[2], H[4], H[5]] });
  const bits = new Bits({ ground: () => 0 }), lights = new Lights();
  const targets = (o.cells ?? []).map(([dx, dy]) => [dx * 40, dy * 40 - 20]);
  let t = 0, popped = false, blasted = false;

  const burst = (x, y, k) => {
    lights.add(x, y, 40 * k, rgb(255, 170, 90), 0.7, 0.35);
    for (let i = 0; i < 14 * k; i++) {
      const a = R.range(0, TAU), sp = R.range(30, 110) * k;
      ps.spawn(P.FIRE, x + Math.cos(a) * 3, y + Math.sin(a) * 3, Math.cos(a) * sp, Math.sin(a) * sp * 0.8 - 30, R.range(0.3, 0.55), 0, R.range(3, 6) * k, 0, R.chance(0.5) ? PF.SMOKES : 0);
    }
    for (let i = 0; i < 26 * k; i++) {
      const a = R.range(0, TAU), sp = R.range(80, 200);
      ps.spawn(P.SPARK, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 30, R.range(0.15, 0.4));
    }
    for (let i = 0; i < 5 * k; i++) ps.spawn(P.SMOKE, x + R.range(-6, 6), y + R.range(-4, 4), R.range(-15, 15), -R.range(15, 40), R.range(0.45, 0.6), 0, R.range(5, 8), R.range(0.05, 0.15), 0);
    for (let i = 0; i < 6 * k; i++) {
      const a = R.range(0, TAU), sp = R.range(50, 120);
      bits.add({ kind: B.CHUNK, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - R.range(40, 90), g: 1, drag: 0.4, bounce: 0.3, life: R.range(0.4, 0.6), a: R.range(0, TAU), va: R.range(-16, 16), s: R.int(1, 2), ramp: [STONE[0], STONE[1], STONE[2], STONE[3], H[3]] });
    }
  };

  return {
    update(dt) {
      t += dt;
      if (!popped) {
        popped = true;
        burst(0, -18, 1);
      }
      if (t < BLAST)
        for (const [x, y] of targets) {
          // the fireballs' trails
          const u = t / BLAST, fx = x * ease.inQuad(u), fy = -18 + (y + 18) * ease.inQuad(u);
          if (R.chance(0.9)) ps.spawn(P.FIRE, fx, fy, R.range(-10, 10), -R.range(5, 25), R.range(0.2, 0.35), 0, R.range(2.5, 4), 0, 0);
        }
      else if (!blasted) {
        blasted = true;
        for (const [x, y] of targets) burst(x, y, 1.3);
      }
      bits.update(dt);
      ps.update(dt);
      lights.update(dt);
    },
    drawBack(p) {
      const F = fit(o.palette, 9), H = hotFirst(F);
      // soot marks on the pawn's square and the blasted ones
      const end = 1 - clamp((t - 0.85) / 0.28);
      const soot = (cx, cy, r, from) => {
        const k = clamp((t - from) / 0.1) * end;
        if (k <= 0) return;
        p.shade(cx - r, cy - r * 0.7, cx + r, cy + r * 0.7, (x, y, out) => {
          const d = Math.hypot((x + 0.5 - cx) / r, (y + 0.5 - cy) / (r * 0.7)) + rand(x, y, o.seed) * 0.25;
          if (d > 1) return;
          out.a = k * (d < 0.6 ? 0.8 : 0.45);
          return SOOT;
        });
      };
      soot(0, -16, 12, 0);
      for (const [x, y] of targets) soot(x, y + 4, 15, BLAST);
      // the floor ring from the first pop
      const a = t / 0.35;
      if (a < 1) {
        const rx = 6 + 24 * ease.outCubic(a);
        for (let i = 0; i < 60; i++) {
          const ang = (i / 60) * TAU;
          p.dot(Math.round(Math.cos(ang) * rx), Math.round(-16 + Math.sin(ang) * rx * 0.45), a < 0.4 ? H[1] : H[4], 1 - a);
        }
      }
    },
    draw(p) {
      const F = fit(o.palette, 9), H = hotFirst(F);
      // the fireballs racing along the diagonals
      if (t < BLAST)
        for (const [x, y] of targets) {
          const u = t / BLAST, fx = x * ease.inQuad(u), fy = -18 + (y + 18) * ease.inQuad(u);
          p.circle(Math.round(fx), Math.round(fy), 3, H[3]);
          p.circle(Math.round(fx), Math.round(fy), 2, H[1]);
          p.glow(fx, fy, 12, H[3], 0.5);
        }
      for (const b of bits.list) {
        const r = 0.6 + b.s * 0.8, fade = Math.min(1, b.life / 0.2);
        p.circle(Math.round(b.x), Math.round(b.y), r + 0.5, STONE[0], fade);
        p.circle(Math.round(b.x), Math.round(b.y), r, b.ramp[2], fade);
      }
      simDraw(p, ps, H, "front");
      // white flashes: the pop, then each blast
      const flash = (x, y, from, R0) => {
        const f = (t - from) / 0.09;
        if (f > 0 && f < 1) {
          p.circle(x, y, R0 * (1 - f * 0.3) + 2, H[3]);
          p.circle(x, y, R0 * (1 - f * 0.3), f < 0.5 ? WHITE : H[1]);
        }
      };
      flash(0, -18, 0, 9);
      for (const [x, y] of targets) flash(x, y, BLAST, 12);
      lights.draw(p);
    },
  };
}
