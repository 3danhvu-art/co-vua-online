/**
 * Browser port of Sương Mù V5 (intro.py, fog.py). Depth 0 is the caster's
 * home edge; the extra 32 native pixels past mid-board are just a soft fringe.
 * Sample a continuous field every two pixels, not 32 independent square masks.
 * No access to a board, piece type, targets, or a position fixture here.
 */
import { rnd } from '../vfx/pixels';

export const MIST_W = 160;
export const MIST_H = 96;
const fronts = [155, 154, 148, 127, 66, 27, -24];
const density = [.91, .92, .87, .78, .67, .58, .38];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const ease = (a: number, b: number, t: number) => smooth(clamp((t - a) / (b - a)));

let lattice: Float32Array;
function noise(x: number, y: number) {
  const col = Math.floor(x), row = Math.floor(y);
  const k = smooth(x - col);
  const a = col & 255, b = (col + 1) & 255;
  const r = (row & 255) << 8, s = ((row + 1) & 255) << 8;
  return mix(mix(lattice[r + a], lattice[r + b], k), mix(lattice[s + a], lattice[s + b], k), smooth(y - row));
}

// Three banks with independent delay, speed, wind and leading curls. Reuse
// a column's front and a single sample record for every y along that column.
function bank(t: number, speed: number, seed: number, height: number, width: number, wind: number) {
  t = Math.max(0, t);
  const front = height * ease(0, 24, t) - 32 + Math.min(1, t / 9) * 10;
  const grow = Math.min(1, t / 7);
  let u = 0, curls = 0;
  return {
    mass: 0, model: 0, wisp: 0, depth: 0,
    column(x: number) {
      u = x + t * wind;
      curls = 42 * (noise((u + seed * 39) / 64, seed + .29 + t * .041) - .50)
        + 18 * (noise((u + seed * 59) / 31, seed + 6.9 + t * .066) - .47)
        + 7 * (noise((u + seed * 83) / 15, seed + 11.47 + t * .083) - .48);
    },
    sample(y: number) {
      const v = y - t * speed;
      const warp = (noise((u + seed * 45) / 100, v / 47 + seed) - .53) * 21;
      const depth = front + (curls + warp) * grow - y;
      const pocket = noise((u + seed * 41) / 74, v / 43 + seed);
      const eddy = noise((u + seed * 23) / 37 + (pocket - .5) * .82, v / 20 + seed);
      const grain = noise((u + seed * 63) / 13 + (eddy - .5) * .8, v / 8 + seed);
      this.model = .50 * pocket + .36 * eddy + .14 * grain;
      this.depth = depth;
      this.mass = ease(-width, 12, depth) * ease(.20, .83, this.model);
      this.wisp = ease(-width - 18, -width + 6, depth) * (1 - ease(0, 15, depth));
    },
  };
}

export function paintMist(
  rgba: Uint8ClampedArray, clock: number, stage: number, age: number, introAge: number,
) {
  lattice ??= Float32Array.from({ length: 256 * 256 }, (_, i) => rnd(i, 813116));
  const q = ease(0, stage === 6 ? 16 : 19, age);
  const front = mix(fronts[stage - 1], fronts[stage], q);
  const base = mix(density[stage - 1], density[stage], q);
  const blend = ease(23, 41, introAge);
  const back = bank(introAge + 2, 4.9, 11, 181, 33, 1.66);
  const mid = bank(introAge + 1, 4, 76, 174, 22, -1.09);
  const low = bank(introAge - 3, 3, 119, 174, 26, .71);
  for (let x = 0; x < MIST_W * 2; x += 2) {
    const side = ease(-.05, 7.6, Math.min(x, 319 - x));
    if (blend < 1) { back.column(x); mid.column(x); low.column(x); }
    for (let y = 0; y < MIST_H * 2; y += 2) {
      const i = (y * MIST_W + x) * 2;
      if (blend === 1 && y > front + 55) {
        rgba[i + 3] = 0;
        continue;
      }
      let r = 0, g = 0, b = 0, alpha = 0;
      if (blend > 0) {
        const a = noise((x + .52 * clock) / 84, (y - .33 * clock) / 33 + 77.4);
        const m = noise((x - .34 * clock) / 43 + (a - .5) * .84, (y - .6 * clock) / 22 + 29.4);
        const c = noise((x + .73 * clock) / 16 + (m - .5) * 1.35, (y + .25 * clock) / 12 + 16.3);
        const broad = .48 * a + .34 * m + .18 * c;
        const roll = ease(.42, .79, broad);
        const d = front + 17 * (a - .5) + 11 * (m - .5) + 4 * (c - .5) - y;
        const wake = Math.exp(-(((d - 3) / 18) ** 2)) * ease(.24, .77, broad) * .17;
        const body = Math.min(.94, base * (.79 + .24 * roll) + .15 * roll + .055 * c);
        alpha = Math.min(.95, ease(-32, 23, d) * body + wake);
        const haze = clamp(.29 + .66 * roll + .27 * m + .10 * c);
        r = 188 + 63 * haze;
        g = 186 + 63 * haze;
        b = 189 + 54 * haze;
      }
      if (blend < 1) {
        back.sample(y); mid.sample(y); low.sample(y);
        const fine = noise((x - .9 * introAge) / 11 + (low.model - .5) * 1.9, (y - 2.37 * introAge) / 7) - .5;
        const folds = ease(.40, .76, mid.model + .17 * fine) * ease(-17, 22, mid.depth) * (1 - ease(39, 81, mid.depth));
        const eddies = ease(.45, .80, low.model + .22 * fine) * ease(-28, 16, low.depth) * (1 - ease(40, 88, low.depth));
        const veil = (.015 + .10 * ease(-1, 14, introAge)) * clamp(.45 + .7 * back.model);
        const ridges = .18 * back.wisp + .12 * mid.wisp + .10 * low.wisp + .14 * folds + .12 * eddies;
        const mass = 1 - (1 - .89 * back.mass) * (1 - .86 * mid.mass) * (1 - .74 * low.mass);
        const coverage = Math.min(.971, veil + mass * .93 + ridges * (.60 + .40 * mass));
        const shade = clamp(.47 + .64 * back.model + .52 * (low.model - .49) + .29 * folds + .20 * eddies + .09 * fine);
        // Premultiplied blend prevents a dark outline in the first 23 frames.
        const a = (1 - blend) * coverage;
        alpha = blend * alpha + a;
        const k = alpha > 0 ? a / alpha : 0;
        r = mix(r, 188 + 65 * shade, k);
        g = mix(g, 190 + 60 * shade, k);
        b = mix(b, 195 + 48 * shade, k);
      }
      const edge = 162
        + 22 * (noise((x + .55 * clock) / 97, y / 89 + 142.8) - .5)
        + 9 * (noise((x - .65 * clock) / 39, y / 27 + 49.1) - .5)
        + 5 * (noise((x + 1.15 * clock) / 15, y / 22 + 108.2) - .5);
      rgba[i] = r;
      rgba[i + 1] = g;
      rgba[i + 2] = b;
      rgba[i + 3] = alpha * side * (1 - ease(edge - 15, edge + 26, y)) * (stage === 6 ? 1 - q : 1) * 255;
    }
  }
}
