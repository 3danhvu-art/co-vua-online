// WeirdChess Fire Rock: a boulder bigger than a square falls from far up and to the left onto the target square.
// It reads as rock first: a lumpy silhouette, flat faces lit from the top left, a dark outline, split by cracks that
// glow with lava, hottest on its leading face. A comet of flame and smoke trails it, its shadow grows on the square,
// then it smashes down: a white flash, the cracks blaze, it bursts into big burning chunks, sparks and dust, and a
// scorched glowing dent fades from the square.
// The square is x -20..20, y -40..0. drawBack is the shadow and the dent (under the piece); draw is the rest.
// The impact particle recipe follows the library's fire/meteor, adapted from Sprite Fusion's open-source explosion
// (https://www.spritefusion.com/pixel-art-vfx/explosion), MIT License, Copyright (c) 2026 Hugo Duprez.
import { Particles, Bits, Lights, P, PF, B, Rng, fit, flare, clamp, smooth, ease, noise, rand, TAU, WHITE, hex, mix, scale, rgb } from "../../core/index.js";
import { hotFirst, flameBlade, simDraw, LAYERS } from "../fire/_lib.js";

export const meta = {
  name: "Fire rock",
  desc: "A boulder bigger than a square, its cracks glowing with lava, falls on a slant onto a square in a comet of flame and smashes into burning chunks, leaving a scorched dent.",
  tags: ["weirdchess", "fire", "lava", "rock", "meteor", "impact", "one-shot"],
  size: [216, 256],
  origin: [116, 212],
  duration: 1.2,
  loop: false,
  fps: 30,
  bg: "dark",
  options: {
    palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"],
    rock: ["#100c12", "#241c24", "#3a2e36", "#54444a", "#706066"],
    seed: 6,
  },
};

const HIT = 0.5; // the rock lands
const LAND = [0, -20]; // the rock's centre when it lands: the middle of the square
const FROM = [-64, -170]; // where it starts: over four squares up, a square and a half to the left
const R0 = 13, R1 = 21; // its radius far away and on landing (it grows as it comes at us)
const OUTLINE = hex("#0b0809"), SOOT = hex("#140e10"), SOOT2 = hex("#22181a"), WARM = rgb(255, 170, 90);

// the faces of the boulder: points on its disc; each pixel belongs to the nearest one, cracks run between them
const FACES = (seed) => {
  const r = new Rng(seed * 7 + 1), f = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + r.range(-0.3, 0.3), d = i === 0 ? 0 : r.range(0.45, 0.85);
    f.push({ x: i === 0 ? r.range(-0.15, 0.15) : Math.cos(a) * d, y: i === 0 ? r.range(-0.15, 0.15) : Math.sin(a) * d, tilt: [r.range(-0.5, 0.5), r.range(-0.5, 0.5)] });
  }
  return f;
};

export function create(o) {
  const F = fit(o.palette, 9), H = hotFirst(F), RK = fit(o.rock, 5), R = new Rng(o.seed), S = o.seed * 13, faces = FACES(o.seed);
  const floor = () => 0, ps = new Particles({ rng: R, ground: floor, sparks: [H[1], H[2], H[4], H[5]] });
  const bits = new Bits({ ground: floor }), lights = new Lights();
  const dx0 = LAND[0] - FROM[0], dy0 = LAND[1] - FROM[1], len = Math.hypot(dx0, dy0), ux = dx0 / len, uy = dy0 / len;
  const pos = (tt) => {
    const k = ease.inQuad(clamp(tt / HIT)) * 0.5 + clamp(tt / HIT) * 0.5; // speeding up as it falls
    return [FROM[0] + dx0 * k, FROM[1] + dy0 * k, R0 + (R1 - R0) * k];
  };
  let t = 0, hit = false, last = pos(0);

  // the boulder at (x, y), radius r, turned by spin; heat 0..1 how bright its cracks burn; crack widens them
  const boulder = (p, x, y, r, spin, heat, crack = 0) => {
    const cs = Math.cos(spin), sn = Math.sin(spin);
    p.shade(x - r * 1.3 - 2, y - r * 1.3 - 2, x + r * 1.3 + 2, y + r * 1.3 + 2, (px, py, out) => {
      const dx = px + 0.5 - x, dy = py + 0.5 - y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      // a lumpy silhouette, flattened a little where faces meet
      const rr = r * (1 + 0.13 * noise(a * 1.6 + spin + 3, S) + 0.07 * noise(a * 4.3 + spin, S + 1));
      if (d > rr + 1.2) return;
      if (d > rr) return OUTLINE;
      // into the rock's own frame, so its faces turn with it
      const u = (dx * cs + dy * sn) / r, v = (-dx * sn + dy * cs) / r;
      let a1 = Infinity, a2 = Infinity, fi = 0;
      for (let k = 0; k < faces.length; k++) {
        const e = Math.hypot(u - faces[k].x, v - faces[k].y);
        if (e < a1) (a2 = a1), (a1 = e), (fi = k);
        else if (e < a2) a2 = e;
      }
      const gap = (a2 - a1) * r, rim = d / rr, lead = (dx * ux + dy * uy) / Math.max(1, d); // 1 on the face it falls towards
      const cw = 0.8 + crack * 2.2 + Math.max(0, lead) * 0.4 * heat;
      if (gap < cw && rim < 0.97) {
        // a lava crack: white-yellow at its heart, red at the lips; hotter on the leading face
        const h = (1 - gap / cw) * (0.55 + 0.45 * heat) + Math.max(0, lead) * 0.25 * heat + crack * 0.4;
        out.k = 0.25 * heat;
        return h > 0.95 ? H[0] : h > 0.8 ? H[1] : h > 0.62 ? H[2] : h > 0.45 ? H[4] : H[6];
      }
      // a flat face: a sphere's normal bent by the face's own tilt, lit from the top left
      const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, rim * rim))), f = faces[fi];
      const nx = dx / rr + f.tilt[0], ny = dy / rr + f.tilt[1];
      const lit = (-0.62 * nx - 0.74 * ny + 0.5 * nz) / Math.hypot(nx, ny, nz || 0.01);
      let c = lit > 0.62 ? RK[4] : lit > 0.32 ? RK[3] : lit > 0.02 ? RK[2] : lit > -0.35 ? RK[1] : RK[0];
      // the edge of a face next to a crack catches the lava light
      if (gap < cw + 0.9 && heat > 0.3) c = mix(c, H[3], 0.3 * heat);
      // the leading face glows from the heat of the fall
      if (lead > 0.55 && rim > 0.72) c = mix(c, H[6], 0.45 * heat * (lead - 0.55) * 2.2);
      return c;
    });
  };

  return {
    update(dt) {
      t += dt;
      if (t < HIT) {
        const [x, y, r] = pos(t), vx = (x - last[0]) / dt, vy = (y - last[1]) / dt;
        last = [x, y, r];
        for (let i = 0; i < 3; i++)
          if (R.chance(0.8 * dt * 60))
            ps.spawn(P.FIRE, x - ux * R.range(r * 0.6, r) + R.range(-r * 0.6, r * 0.6), y - uy * R.range(r * 0.6, r) + R.range(-4, 4), vx * 0.1 + R.range(-20, 20), vy * 0.1 - R.range(10, 40), R.range(0.25, 0.45), 0, R.range(4, 7), 0, R.chance(0.6) ? PF.SMOKES | PF.BIG : 0);
        if (R.chance(0.5 * dt * 60)) ps.spawn(P.SPARK, x, y, vx * 0.3 + R.range(-70, 70), vy * 0.3 + R.range(-70, 30), R.range(0.15, 0.35));
        if (R.chance(0.4 * dt * 60)) ps.spawn(P.EMBER, x + R.range(-r, r), y + R.range(-r, r), R.range(-25, 25), -R.range(10, 40), R.range(0.3, 0.55), H[3], R.chance(0.3) ? 2 : 1);
      } else if (!hit) {
        hit = true;
        const [cx, cy] = LAND;
        lights.add(cx, cy, 70, WARM, 0.8, 0.5);
        lights.add(cx, cy, 30, WHITE, 0.8, 0.1);
        // fire bursting out of the shattered rock, mostly up and out
        for (let i = 0; i < 26; i++) {
          const a = R.range(0, TAU), sp = R.range(40, 150);
          ps.spawn(P.FIRE, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, Math.cos(a) * sp, Math.sin(a) * sp * 0.7 - 40, R.range(0.35, 0.65), 0, R.range(5, 9), 0, R.chance(0.5) ? PF.SMOKES | PF.BIG : 0);
        }
        for (let i = 0; i < 10; i++) ps.spawn(P.SMOKE, cx + R.range(-14, 14), cy + R.range(-8, 10), R.range(-30, 30), -R.range(20, 60), R.range(0.45, 0.55), 0, R.range(7, 11), R.range(0.03, 0.1), PF.BIG);
        for (let i = 0; i < 60; i++) {
          const a = R.range(0, TAU), sp = R.range(90, 260);
          ps.spawn(P.SPARK, cx, cy, Math.cos(a) * sp, Math.sin(a) * sp - 40, R.range(0.15, 0.5));
        }
        for (let i = 0; i < 20; i++) {
          const a = R.range(0, TAU), sp = R.range(40, 120);
          ps.spawn(P.EMBER, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, Math.cos(a) * sp, Math.sin(a) * sp - 50, R.range(0.4, 0.65), H[3], R.chance(0.3) ? 2 : 1);
        }
        // the boulder breaks into big chunks, still glowing at their broken faces, and smaller stones
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + R.range(-0.3, 0.3), sp = R.range(70, 150);
          bits.add({ kind: B.CHUNK, x: cx + Math.cos(a) * 9, y: cy + Math.sin(a) * 9, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - R.range(60, 130), g: 1.1, drag: 0.3, bounce: 0.25, life: R.range(0.55, 0.68), a: R.range(0, TAU), va: R.range(-14, 14), s: R.int(3, 5), ramp: [OUTLINE, RK[1], RK[2], H[3], H[1]] });
        }
        for (let i = 0; i < 16; i++) {
          const a = R.range(0, TAU), sp = R.range(80, 200);
          bits.add({ kind: B.CHUNK, x: cx + Math.cos(a) * 6, y: cy + Math.sin(a) * 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - R.range(40, 160), g: 1, drag: 0.4, bounce: 0.3, life: R.range(0.4, 0.65), a: R.range(0, TAU), va: R.range(-18, 18), s: R.int(1, 2), ramp: [OUTLINE, RK[1], RK[2], RK[3], RK[4]] });
        }
      }
      bits.update(dt);
      ps.update(dt);
      lights.update(dt);
    },
    drawBack(p) {
      const [lx, ly] = LAND, end = 1 - smooth(0.85, 1.15, t);
      if (t < HIT) {
        // the shadow: grows and darkens on the square as the rock comes down
        const k = clamp(t / HIT), rx = 6 + 13 * k, ry = 3 + 6 * k;
        p.shade(lx - rx - 1, ly - ry + 6, lx + rx + 1, ly + ry + 8, (px, py, out) => {
          const ex = (px + 0.5 - lx) / rx, ey = (py + 0.5 - ly - 7) / ry;
          if (ex * ex + ey * ey > 1) return;
          out.a = 0.25 + 0.45 * k;
          return SOOT;
        });
        return;
      }
      // the dent: soot over the square, glowing cracks running out from the middle, cooling and fading
      const a = t - HIT, heat = clamp(1 - a / 0.6);
      p.shade(-20, -40, 20, 0, (px, py, out) => {
        const ex = (px + 0.5 - lx) / 19, ey = (py + 0.5 - ly) / 17, d = Math.hypot(ex, ey);
        if (d > 1) return;
        const ang = Math.atan2(ey, ex), ray = noise(ang * 3.2, S + 9), n = rand(px, py, S + 2);
        out.a = end * (d < 0.85 - n * 0.2 ? 1 : 0.6);
        if (Math.abs(ray - 0.5) < 0.06 * (1 - d) + 0.02 && d > 0.2 && heat > 0) {
          out.k = 0.3 * heat;
          return heat > 0.6 ? H[2] : heat > 0.3 ? H[4] : H[6];
        }
        return d < 0.55 ? SOOT : SOOT2;
      });
    },
    draw(p) {
      // chunks: rocks lit top-left, still glowing where they broke
      for (const b of bits.list) {
        const r = 0.6 + b.s * 0.9, fade = Math.min(1, b.life / 0.2), hot = b.ramp[3] === H[3];
        p.shade(b.x - r - 1, b.y - r - 1, b.x + r + 1, b.y + r + 1, (x, y, out) => {
          const dx = x + 0.5 - b.x, dy = y + 0.5 - b.y, d = Math.hypot(dx * 1.1, dy);
          if (d > r + 0.9) return;
          out.a = fade;
          if (d > r) return OUTLINE;
          const lit = (dx * Math.cos(b.a) + dy * Math.sin(b.a)) / Math.max(1, r);
          if (hot && lit > 0.45) return d < r * 0.5 ? H[1] : H[3];
          return dx + dy < -r * 0.4 ? RK[3] : dx + dy > r * 0.5 ? RK[0] : RK[2];
        });
      }
      if (t < HIT) {
        const [x, y, r] = pos(t), k = t / HIT, NZ = (rate, seed = 0, off = 0) => noise(t * rate + off, seed);
        // the comet: tongues of fire streaming back off the rock, behind it
        [[r * 2.4, r * 0.75, 0], [r * 1.7, r * 0.6, -r * 0.5], [r * 1.7, r * 0.6, r * 0.5]].forEach(([L, w, off], i) => {
          const n = (S + i) * 13;
          flameBlade(p, x - ux * r * 0.6 - uy * off, y - uy * r * 0.6 + ux * off, -ux, -uy, L * (0.85 + 0.25 * NZ(5, n)), w, NZ(3, n + 3) * 3, NZ, n, H, LAYERS, 0.5, 1.4);
        });
        boulder(p, x, y, r, t * 2.2, 0.4 + 0.35 * k, smooth(HIT - 0.04, HIT, t) * 0.6);
        p.glow(x, y, r * 2, H[3], 0.25);
      } else {
        // the instant of the crash: the boulder squashed on the square, cracks blown wide and white
        const a = t - HIT;
        if (a < 0.07) boulder(p, LAND[0], LAND[1] + 2, R1 * (1 + a * 2), HIT * 2.2, 1, 1);
      }
      simDraw(p, ps, H, "front");
      const f = (t - HIT) / 0.08;
      if (f > 0 && f < 1) {
        p.circle(LAND[0], LAND[1], 16 * (1 - f * 0.3) + 2, H[3]);
        p.circle(LAND[0], LAND[1], 16 * (1 - f * 0.3), f < 0.5 ? WHITE : H[1]);
      }
      const fr = (t - HIT) / 0.2;
      if (fr > 0 && fr < 1) flare(p, LAND[0], LAND[1], 40 * Math.pow(1 - fr, 1.4), 1 - fr, [H[6], H[4], H[2], H[1]]);
      lights.draw(p);
    },
  };
}
