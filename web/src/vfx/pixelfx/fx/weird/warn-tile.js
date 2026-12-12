// WeirdChess weather warning on a square: a frame round a square that a weather skill is about to hit, one look per
// skill. It grows with `level` (1 far: corner brackets, 2 nearer: long brackets, 3 imminent: a full frame that
// pulses, with a faint tint over the square). Options: skill (wall chill carpet rock quake collapse), level.
//   wall      ice bricks with a white top, a glint running round
//   chill     a rime edge with frost barbs pointing in, twinkles
//   carpet    a dark rim split by a flowing lava seam, embers rising inside
//   rock      a dark rim with glowing nuggets; the shadow of the coming rock grows in the middle
//   quake     an earth rim with a crack, jolting twice a loop with dust
//   collapse  the rim crumbling into black notches, crumbs dropping inward
// The square is x -20..20, y -40..0. Everything is in drawBack: the frame sits in the square's margin, under the
// piece, which never covers it (pieces leave about 4 px free round the edge).
import { rand, clamp, hex, TAU, WHITE, tileFbm } from "../../core/index.js";
import { cycle } from "../../core/particles.js";

export const meta = {
  name: "Weather warning tile",
  desc: "A frame round a chess square warning which weather skill will hit it: ice, frost, lava, a rock's shadow, a jolting crack or a crumbling rim, growing into a pulsing frame.",
  tags: ["weirdchess", "weather", "warning", "tile", "frame", "loop"],
  size: [56, 56],
  origin: [28, 48],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { skill: "wall", level: 3, seed: 1 },
};

const N = 40, PER = 4 * N, X0 = -20, Y0 = -40;
const ICE = ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"].map(hex);
const FIRE = ["#3a0c08", "#6e1a0e", "#b0300f", "#e8561a", "#ff8a2a", "#ffc23d", "#ffe680", "#fff6c8"].map(hex);
const ROCK = ["#0f0b13", "#1f1822", "#30262f", "#4a3b45", "#66545c"].map(hex);
const EARTH = ["#07050a", "#140d0b", "#33231b", "#5e4430", "#8d6c4b", "#b8966b", "#e0c79a"].map(hex);

// a point u along the square's edge (0..PER, clockwise from the top left) at depth d inward
function at(u, d) {
  u = ((u % PER) + PER) % PER;
  const e = Math.floor(u / N), s = u - e * N;
  const [x, y] = e === 0 ? [s, d] : e === 1 ? [N - 1 - d, s] : e === 2 ? [N - 1 - s, N - 1 - d] : [d, N - 1 - s];
  return [x + X0, y + Y0];
}
const fromCorner = (u) => {
  const s = ((u % N) + N) % N;
  return Math.min(s, N - s);
};
// brackets at the corners that grow with the level, a full frame at 3
const shown = (u, L) => L >= 3 || fromCorner(u) < (L === 1 ? 7 : 13);
function put(p, u, d, c, a = 1) {
  const [x, y] = at(u, d);
  if (a >= 1) p.px(x, y, c);
  else p.blend(x, y, c, a);
}

const SKILLS = {
  wall(p, t, o, L) {
    for (let u = 0; u < PER; u++) {
      if (!shown(u, L)) continue;
      const seam = u % 6 === 0;
      put(p, u, 0, seam ? ICE[3] : WHITE);
      put(p, u, 1, seam ? ICE[3] : ICE[5]);
      put(p, u, 2, seam ? ICE[2] : ICE[4]);
      put(p, u, 3, ICE[2], 0.6);
    }
    const g = (t / meta.duration) * PER * 2;
    for (let k = 0; k < 4; k++) if (shown(g - k, L)) (put(p, g - k, 1, WHITE), put(p, g - k, 2, WHITE, 0.6));
  },
  chill(p, t, o, L) {
    for (let u = 0; u < PER; u++) {
      if (!shown(u, L)) continue;
      put(p, u, 0, ICE[6]);
      put(p, u, 1, ICE[5], 0.8);
      put(p, u, 2, ICE[5], 0.35);
      if (u % 5 === 2) (put(p, u, 2, WHITE), put(p, u, 3, ICE[6]), put(p, u - 1, 3, ICE[5], 0.7), put(p, u + 1, 3, ICE[5], 0.7));
    }
    for (let k = 0; k < 4; k++) {
      const v = Math.sin((t / meta.duration + k * 0.25) * TAU * 2), u = 7 + k * N;
      if (v > 0.75 && shown(u, L)) for (const [du, dd] of [[0, 1], [1, 1], [-1, 1], [0, 0], [0, 2]]) put(p, u + du, dd, WHITE);
    }
  },
  carpet(p, t, o, L) {
    const ph = t / meta.duration;
    for (let u = 0; u < PER; u++) {
      if (!shown(u, L)) continue;
      const heat = tileFbm(u * 0.12 - ph * 8, 0, 0, 0, o.seed + 3);
      put(p, u, 0, ROCK[1]);
      put(p, u, 1, heat > 0.2 ? FIRE[6] : heat > -0.15 ? FIRE[4] : FIRE[3]);
      put(p, u, 2, heat > 0.25 ? FIRE[3] : ROCK[2]);
      put(p, u, 3, ROCK[1], 0.55);
    }
    // embers rising off the seam into the square
    cycle(t, meta.duration, 3 * L, o.seed + 7, 0.8, (age, life, r) => {
      const u = r.range(0, PER);
      if (!shown(u, L)) return;
      put(p, Math.round(u), Math.round(3 + age * 10), age / life < 0.5 ? FIRE[6] : FIRE[3]);
    });
  },
  rock(p, t, o, L) {
    const ph = t / meta.duration;
    for (let u = 0; u < PER; u++) {
      if (!shown(u, L)) continue;
      put(p, u, 0, ROCK[0]);
      put(p, u, 1, (u >> 2) % 2 ? ROCK[3] : ROCK[2]);
      put(p, u, 2, ROCK[1]);
      if (u % 7 === 3) {
        const g = 0.5 + 0.5 * Math.sin((ph * 2 + rand(u, o.seed)) * TAU);
        put(p, u, 1, g > 0.5 ? FIRE[6] : FIRE[4]);
        put(p, u + 1, 1, FIRE[3]);
        put(p, u, 2, FIRE[2]);
      }
    }
    // the shadow of the coming rock in the middle of the square, bigger as it nears, breathing
    const b = 0.5 + 0.5 * Math.sin(ph * TAU * 2), rx = 4 + L * 3 + b, ry = rx * 0.6;
    p.shade(-rx - 1, -14 - ry - 1, rx + 1, -14 + ry + 1, (x, y, out) => {
      const d = Math.hypot((x + 0.5) / rx, (y + 0.5 + 14) / ry);
      if (d > 1) return;
      out.a = (d > 0.75 ? 0.25 : 0.4) * (0.6 + 0.4 * b);
      return ROCK[0];
    });
  },
  quake(p, t, o, L) {
    const jolt = [0.05, 1.05].map((t0) => (((t - t0) % 2) + 2) % 2).reduce((a, b) => Math.min(a, b)), j = Math.exp(-jolt / 0.12);
    const shake = j > 0.3 ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
    for (let u = 0; u < PER; u++) {
      if (!shown(u, L)) continue;
      const crack = 1 + Math.round(clamp(tileFbm(u * 0.25, 0, 0, 0, o.seed + 1) * 2 + 0.5, 0, 1));
      for (let d = 0; d < 3; d++) put(p, u + shake, d, d === crack ? EARTH[0] : d === crack - 1 ? EARTH[6] : EARTH[4]);
      put(p, u + shake, 3, EARTH[3], 0.5);
    }
    if (jolt < 0.5)
      for (let k = 0; k < 2 * L; k++) {
        const u = rand(k, o.seed, 4) * PER, s = jolt / 0.5;
        if (!shown(u, L)) continue;
        const [x, y] = at(u, 3 + s * 4);
        p.disc(x, y, 1.5 + s * 2, EARTH[5], (dd) => (1 - s) * (dd < 0.5 ? 0.4 : 0.2));
      }
  },
  collapse(p, t, o, L) {
    for (let u = 0; u < PER; u++) {
      if (!shown(u, L)) continue;
      const n = tileFbm(u * 0.2, 0, 0, 0, o.seed + 2), depth = n > 0.1 ? 2 + Math.round((n - 0.1) * 4 * (L / 3)) : 1;
      // a dark, broken rim: black where it has fallen away, a thin lit lip, a shadow inside
      put(p, u, 0, EARTH[0]);
      for (let d = 1; d < depth + 1; d++) put(p, u, d, d < depth ? EARTH[0] : EARTH[1]);
      put(p, u, depth + 1, EARTH[4]);
      put(p, u, depth + 2, EARTH[0], 0.35);
    }
    cycle(t, meta.duration, 3 * L, o.seed + 4, 0.6, (age, life, r) => {
      const u = r.range(0, PER), s = age / life;
      if (!shown(u, L)) return;
      put(p, Math.round(u), Math.round(4 - s * 3), s < 0.5 ? EARTH[5] : EARTH[3]);
    });
  },
};
// the faint tint over the square at level 3, by skill
const TINT = { wall: ICE[5], chill: ICE[6], carpet: FIRE[4], rock: FIRE[3], quake: EARTH[4], collapse: EARTH[0] };

export function drawBack(p, t, o) {
  const L = clamp(Math.round(o.level), 1, 3), f = SKILLS[o.skill];
  if (!f) return;
  if (L === 3) {
    // imminent: the square breathes a faint tint of the skill's colour, twice a loop
    const pulse = Math.max(0, Math.sin((t / meta.duration) * 2 * TAU));
    if (pulse > 0) for (let y = Y0 + 3; y < -3; y++) for (let x = X0 + 3; x < 17; x++) p.blend(x, y, TINT[o.skill], 0.16 * pulse);
  }
  f(p, t, o, L);
}

export function draw() {}
