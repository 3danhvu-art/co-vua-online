// WeirdChess weather warning: a frame round the whole board that warns a weather skill is coming, one look per
// skill, never pointing at a square. It creeps in from the four corners and grows with `level` (1 far .. 3
// imminent); at level 3 it pulses. Options: skill (wall chill carpet rock quake collapse), level.
//   wall      ice bricks grow along the edge, a glint runs round it
//   chill     frost feathers creep in from the edge, snowflakes drift by it
//   carpet    a basalt rim split by a flowing lava seam, embers rising, flames at level 3
//   rock      a dark stone rim with glowing nuggets, small fireballs streaking across the edges
//   quake     an earth rim with a jagged crack, jolting twice a loop with dust
//   collapse  the edge crumbling away into black notches, crumbs dropping
// The board is x 0..320, y 0..320 (origin top left). Everything is in drawBack (under the pieces).
import { fit, rand, rng, clamp, hex, mix, TAU, WHITE, tileFbm } from "../../core/index.js";
import { cycle } from "../../core/particles.js";

export const meta = {
  name: "Weather warning frame",
  desc: "A frame round a chess board warning that a weather skill is coming: ice, frost, lava, fire rocks, tremors or a crumbling edge, creeping in from the corners as it nears.",
  tags: ["weirdchess", "weather", "warning", "frame", "ui", "loop"],
  size: [320, 320],
  origin: [0, 0],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { skill: "wall", level: 3, seed: 1 },
};

const N = 320, PER = 4 * N;
const ICE = ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"].map(hex);
const FIRE = ["#3a0c08", "#6e1a0e", "#b0300f", "#e8561a", "#ff8a2a", "#ffc23d", "#ffe680", "#fff6c8"].map(hex);
const ROCK = ["#0f0b13", "#1f1822", "#30262f", "#4a3b45", "#66545c"].map(hex);
const EARTH = ["#07050a", "#140d0b", "#33231b", "#5e4430", "#8d6c4b", "#b8966b", "#e0c79a"].map(hex);


// an eight-armed snowflake, 13 x 13, with a dark outline for contrast on any square
function snowflake() {
  const g = Array.from({ length: 13 }, () => Array(13).fill("."));
  const set = (x, y, c) => x >= 0 && y >= 0 && x < 13 && y < 13 && (g[y][x] = c);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const diag = dx && dy, len = diag ? 4 : 6;
    for (let k = 1; k <= len; k++) set(6 + dx * k, 6 + dy * k, k === len ? "5" : "4");
    if (!diag) for (const s of [-1, 1]) set(6 + dx * 4 + (dy ? s : -dx), 6 + dy * 4 + (dx ? s : -dy), "5");
  }
  set(6, 6, "5");
  const filled = (x, y) => g[y]?.[x] && g[y][x] !== "." && g[y][x] !== "o";
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (g[y][x] === "." && (filled(x + 1, y) || filled(x - 1, y) || filled(x, y + 1) || filled(x, y - 1))) g[y][x] = "o";
  return g.map((r) => r.join(""));
}
// a seismograph trace in a dark plate, 13 x 13
function seismo() {
  const g = Array.from({ length: 13 }, (_, y) => [...Array(13)].map((_, x) => (x === 0 || y === 0 || x === 12 || y === 12 ? "o" : "1")));
  const pts = [[1, 7], [3, 7], [4, 5], [5, 9], [7, 2], [8, 10], [9, 6], [11, 6]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n);
      g[y][x] = "5";

    }
  }
  return g.map((r) => r.join(""));
}
// corner emblems, one per skill: o outline, 1..4 dark to bright, 5 white. Drawn upright at all four corners.
const STAMPS = {
  wall: [
    "....ooooooo....",
    "...o5544444o...",
    "..o55444443o...",
    ".o5444444433o..",
    "ooooooooooo3o..",
    "o44444o4443o3o.",
    "o44444o4443o3o.",
    "o33333o3333o2o.",
    "ooooooooooooo2o",
    "o3333o333333o2o",
    "o3333o333333o1o",
    "o2222o222222oo.",
    "ooooooooooooo..",
  ],
  chill: snowflake(),
  carpet: [
    ".....o.......",
    "....o2o......",
    "....o23o..o..",
    "...o233o.o2o.",
    "..o23443o233o",
    "..o234443o3o.",
    ".o2344543o3o.",
    ".o23455543o3o",
    "o234555543o3o",
    "o234555543o3o",
    "o2344554432o.",
    ".o23444432o..",
    "..oooooooo...",
  ],
  rock: [
    "55...........",
    "454..........",
    ".3454........",
    "..34554......",
    "...3455oooo..",
    "....3o2232o..",
    "....o222312o.",
    "...o2232211o.",
    "...o2322311o.",
    "...o2231211o.",
    "....o21311o..",
    ".....o111o...",
    "......ooo....",
  ],
  quake: seismo(),
  collapse: [
    ".............",
    "...ooooooo...",
    ".oo4444444oo.",
    "o44oooooo344o",
    "o4o1111111o3o",
    "o3o1000001o3o",
    "o3o1000001o2o",
    "o3oo10001oo2o",
    ".o33o111o32o.",
    "..o3333322o..",
    "...ooooooo...",
    ".............",
    ".............",
  ],
};
const STAMP_RAMP = {
  wall: ICE.slice(1), chill: [ICE[2], ICE[3], ICE[4], ICE[6], WHITE], carpet: [FIRE[1], FIRE[3], FIRE[4], FIRE[5], FIRE[7]],
  rock: [ROCK[2], ROCK[3], FIRE[3], FIRE[5], FIRE[7]], quake: [EARTH[1], EARTH[3], EARTH[4], EARTH[5], EARTH[6]],
  collapse: [EARTH[0], EARTH[1], EARTH[3], EARTH[4], EARTH[5]],
};
function stamp(p, skill, x0, y0, glow) {
  const rows = STAMPS[skill], R = STAMP_RAMP[skill], out = skill === "collapse" || skill === "quake" ? EARTH[0] : skill === "chill" ? ICE[1] : ROCK[0];
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      const k = clamp(+ch - (ch === "0" ? 0 : 1) + (glow && ch >= "3" ? 1 : 0), 0, 4);
      const c = ch === "o" ? out : ch === "0" ? EARTH[0] : R[k];
      // drawn at twice the size, so it reads at a glance
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) p.px(x0 + x * 2 + dx, y0 + y * 2 + dy, c);
    }),
  );
}

// a point u along the edge (0..PER, clockwise from the top left) at depth d inward: [x, y]
function at(u, d) {
  u = ((u % PER) + PER) % PER;
  const e = Math.floor(u / N), s = u - e * N;
  return e === 0 ? [s, d] : e === 1 ? [N - 1 - d, s] : e === 2 ? [N - 1 - s, N - 1 - d] : [d, N - 1 - s];
}
// how far u is from the nearest corner, along the edge
const fromCorner = (u) => {
  const s = (((u % N) + N) % N);
  return Math.min(s, N - s);
};
// is u reached yet: the frame creeps in from the corners, ragged
const reach = (u, level, seed) => level >= 3 || fromCorner(u) < (level === 1 ? 52 : 110) + rand(Math.floor(u / 7), seed) * 18;

function put(p, u, d, c, a = 1) {
  const [x, y] = at(u, d);
  if (a >= 1) p.px(x, y, c);
  else p.blend(x, y, c, a);
}

const SKILLS = {
  wall(p, t, o, L, pulse) {
    for (let u = 0; u < PER; u++) {
      if (!reach(u, L, o.seed)) continue;
      const h = 5 + Math.round(rand(Math.floor(u / 9), o.seed, 2) * 3) + L, seam = u % 9 === 0;
      for (let d = 0; d < h; d++) put(p, u, d, d === 0 ? ICE[2] : d === h - 1 ? (seam ? ICE[4] : WHITE) : seam ? ICE[3] : d < 2 ? ICE[4] : ICE[5], d === h - 1 ? 1 : 0.85);
    }
    // a glint running round the frame
    const g = (t / meta.duration) * PER;
    for (let k = 0; k < 6; k++) if (reach(g - k, L, o.seed)) for (let d = 1; d < 5; d++) put(p, g - k, d, WHITE, 0.7 - k * 0.1);
    if (pulse > 0) for (let u = 0; u < PER; u += 2) if (reach(u, L, o.seed)) put(p, u, 7, ICE[6], 0.3 * pulse);
  },
  chill(p, t, o, L, pulse) {
    for (let u = 0; u < PER; u++) {
      if (!reach(u, L, o.seed)) continue;
      put(p, u, 0, ICE[6]);
      put(p, u, 1, ICE[5], 0.85);
      put(p, u, 2, ICE[5], 0.45);
      // a feather every 11 px: a stem inward with barbs
      if (u % 11 === 0) {
        const len = 5 + Math.round(rand(u, o.seed, 4) * 4) + L * 2;
        for (let d = 1; d < len; d++) {
          put(p, u, d, d === len - 1 ? WHITE : ICE[5]);
          if (d % 2 === 0 && d < len - 1) (put(p, u - 1, d - 1, ICE[6], 0.8), put(p, u + 1, d - 1, ICE[6], 0.8));
        }
      }
    }
    // snowflakes drifting along by the edge
    cycle(t, meta.duration, 10 * L, o.seed + 5, meta.duration, (age, life, r) => {
      const u = r.range(0, PER) + age * 18, d = 4 + r.range(0, 8) + Math.sin(age * 3 + r.range(0, TAU)) * 2;
      if (!reach(u, L, o.seed)) return;
      put(p, Math.round(u), Math.round(d), WHITE);
    });
    if (pulse > 0) for (let u = 0; u < PER; u += 2) if (reach(u, L, o.seed)) put(p, u, 3, ICE[7], 0.35 * pulse);
  },
  carpet(p, t, o, L, pulse) {
    const ph = t / meta.duration;
    for (let u = 0; u < PER; u++) {
      if (!reach(u, L, o.seed)) continue;
      const heat = tileFbm(u * 0.08 - ph * 16, 0, 0, 0, o.seed + 3);
      for (let d = 0; d < 7; d++) {
        if (d === 3) put(p, u, d, heat > 0.25 ? FIRE[6] : heat > -0.1 ? FIRE[4] : FIRE[3]);
        else if (d === 2 || d === 4) put(p, u, d, heat > 0.3 ? FIRE[3] : heat > 0 ? FIRE[2] : ROCK[d === 2 ? 3 : 1]);
        else put(p, u, d, d === 0 ? ROCK[1] : d === 6 ? ROCK[1] : ROCK[2]);
      }
    }
    // embers rising inward off the seam
    cycle(t, meta.duration, 14 * L, o.seed + 7, 0.9, (age, life, r) => {
      const u = r.range(0, PER), d = 3 + age * r.range(8, 16);
      if (!reach(u, L, o.seed)) return;
      put(p, Math.round(u + Math.sin(age * 5) * 1.5), Math.round(d), age / life < 0.5 ? FIRE[6] : FIRE[3]);
    });
    if (L === 3)
      for (let u = 6; u < PER; u += 23) {
        if (!reach(u, L, o.seed)) continue;
        const h = 3 + Math.round((0.5 + 0.5 * Math.sin((ph * 4 + rand(u, o.seed)) * TAU)) * 4);
        for (let d = 7; d < 7 + h; d++) {
          const w = d < 7 + h - 2 ? 1 : 0;
          for (let k = -w; k <= w; k++) put(p, u + k, d, d === 7 + h - 1 ? FIRE[3] : k ? FIRE[4] : FIRE[6]);
        }
      }
    if (pulse > 0) for (let u = 0; u < PER; u += 2) if (reach(u, L, o.seed)) put(p, u, 5, FIRE[4], 0.35 * pulse);
  },
  rock(p, t, o, L, pulse) {
    const ph = t / meta.duration;
    for (let u = 0; u < PER; u++) {
      if (!reach(u, L, o.seed)) continue;
      for (let d = 0; d < 6; d++) put(p, u, d, d === 0 ? ROCK[0] : d === 5 ? ROCK[1] : (u >> 2) % 3 === 0 ? ROCK[3] : ROCK[2]);
      // glowing nuggets in the rim, pulsing
      if (u % 13 === 0) {
        const g = 0.5 + 0.5 * Math.sin((ph * 2 + rand(u, o.seed)) * TAU);
        put(p, u, 2, g > 0.6 ? FIRE[6] : FIRE[4]);
        put(p, u, 3, g > 0.6 ? FIRE[4] : FIRE[2]);
        put(p, u, 1, FIRE[2]);
        put(p, u + 1, 1, FIRE[3]);
      }
    }
    // small fireballs streaking down across the frame on a slant, like the rock to come
    cycle(t, meta.duration, 6 * L, o.seed + 9, 0.5, (age, life, r) => {
      const u0 = r.range(0, PER), u = u0 + age * 60, d = -4 + age * 44;
      if (!reach(u0, L, o.seed) || d < 0) return;
      for (let k = 0; k < 9; k++)
        for (let w = 0; w < (k < 3 ? 2 : 1); w++) put(p, Math.round(u - k * 1.5), Math.round(d - k) + w, k === 0 ? FIRE[7] : k < 3 ? FIRE[5] : k < 6 ? FIRE[3] : FIRE[1], k < 4 ? 1 : 0.6);
      for (const [a, b] of [[1, 0], [2, 0], [1, 1], [2, 1], [1, -1]]) put(p, Math.round(u) + a, Math.round(d) + b, b > 0 ? ROCK[1] : ROCK[3]);
    });
    if (pulse > 0) for (let u = 0; u < PER; u += 2) if (reach(u, L, o.seed)) put(p, u, 4, FIRE[3], 0.35 * pulse);
  },
  quake(p, t, o, L, pulse) {
    const jolt = [0.05, 1.05].map((t0) => ((t - t0) % 2 + 2) % 2).reduce((a, b) => Math.min(a, b)), j = Math.exp(-jolt / 0.12);
    const shake = j > 0.3 ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
    for (let u = 0; u < PER; u++) {
      if (!reach(u, L, o.seed)) continue;
      const crack = 3 + Math.round(tileFbm(u * 0.15, 0, 0, 0, o.seed + 1) * 3);
      for (let d = 0; d < 7; d++) put(p, u + shake, d, d === crack ? EARTH[0] : d === crack - 1 ? EARTH[5] : d === 0 ? EARTH[2] : EARTH[4]);
      if (u % 23 === 0 && L >= 2) {
        let x = u, lean = rand(u, o.seed) < 0.5 ? -1 : 1;
        for (let d = 7; d < 7 + L * 3; d++) {
          if (d % 3 === 0) lean = -lean;
          x += lean * 0.6;
          put(p, Math.round(x), d, EARTH[0]);
          put(p, Math.round(x) - 1, d, EARTH[5], 0.7);
        }
      }
    }
    // dust puffing up along the frame on each jolt
    if (jolt < 0.6) {
      const r = rng(o.seed, 3);
      for (let k = 0; k < 10 * L; k++) {
        const u = r.range(0, PER), s = jolt / 0.6;
        if (!reach(u, L, o.seed)) continue;
        const [x, y] = at(u, 4 + s * 8);
        p.disc(x, y, 2 + s * 3, EARTH[5], (dd) => (1 - s) * (dd < 0.5 ? 0.35 : 0.18));
      }
    }
    if (pulse > 0) for (let u = 0; u < PER; u += 2) if (reach(u, L, o.seed)) put(p, u, 5, EARTH[5], 0.35 * pulse);
  },
  collapse(p, t, o, L, pulse) {
    for (let u = 0; u < PER; u++) {
      if (!reach(u, L, o.seed)) continue;
      // notches where the edge has fallen away, deeper as it nears
      const n = tileFbm(u * 0.09, 0, 0, 0, o.seed + 2), depth = n > 0.1 ? 3 + Math.round((n - 0.1) * 16 * (L / 3)) : 2;
      for (let d = 0; d < depth; d++) put(p, u, d, d < depth - 1 ? EARTH[0] : EARTH[1]);
      put(p, u, depth, EARTH[5]);
      put(p, u, depth + 1, EARTH[4]);
      put(p, u, depth + 2, EARTH[3], 0.6);
    }
    // crumbs breaking off the lip and dropping into the dark
    cycle(t, meta.duration, 12 * L, o.seed + 4, 0.6, (age, life, r) => {
      const u = r.range(0, PER), s = age / life, d = Math.round(7 - s * 6);
      if (!reach(u, L, o.seed)) return;
      put(p, Math.round(u), d, s < 0.5 ? EARTH[5] : EARTH[3]);
    });
    if (pulse > 0) for (let u = 0; u < PER; u += 2) if (reach(u, L, o.seed)) put(p, u, 6, EARTH[4], 0.35 * pulse);
  },
};

export function drawBack(p, t, o) {
  const L = clamp(Math.round(o.level), 1, 3), f = SKILLS[o.skill];
  if (!f) return;
  // at level 3 the frame pulses twice a loop
  const pulse = L === 3 ? Math.max(0, Math.sin((t / meta.duration) * 2 * TAU)) : 0;
  f(p, t, o, L, pulse);
  // the skill's emblem in every corner, brighter on the pulse
  for (const [x, y] of [[3, 3], [N - 33, 3], [3, N - 30], [N - 33, N - 30]]) stamp(p, o.skill, x, y, pulse > 0.5);
}

export function draw() {}

/** The skill's emblem alone, 26 x 26, as RGBA bytes (for a weather panel or the board's outer frame). */
export function emblem(skill, glow = false) {
  if (!STAMPS[skill]) return null;
  const size = 26, data = new Uint8ClampedArray(size * size * 4);
  const p = { px: (x, y, c) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    data[i] = c & 255; data[i + 1] = (c >>> 8) & 255; data[i + 2] = (c >>> 16) & 255; data[i + 3] = 255;
  } };
  stamp(p, skill, 0, 0, glow);
  return { w: size, h: size, data };
}
