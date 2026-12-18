// WeirdChess Collapse: the square has fallen in, leaving a hole. Seen a little from above: a ragged rim of broken
// floor, the far inside wall showing bands of earth lit from above, the depth going to black; cracks run from the
// rim to the square's edges, crumbs break off the rim and drop into the dark, a faint dust breathes up.
// The square is x -20..20, y -40..0. Everything is in drawBack (under the pieces); a piece that ends here falls in.
import { fit, rand, rng, clamp, TAU } from "../../core/index.js";
import { cycle } from "../../core/particles.js";
import { PIT, EARTH, inHole } from "./_pit.js";

export const meta = {
  name: "Pit",
  desc: "A chess square fallen in: a ragged hole, its far wall banded with earth, depth fading to black, cracks out to the edges, crumbs dropping in.",
  tags: ["weirdchess", "earth", "pit", "hole", "collapse", "tile", "loop"],
  size: [56, 56],
  origin: [28, 48],
  duration: 2,
  loop: true,
  fps: 30,
  bg: "dark",
  options: { palette: EARTH, seed: 5 },
};

const S = 20, TOP = -40;
const cache = new Map();
function cracks(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const r = rng(seed, 9), px = [];
  for (let i = 0; i < 6; i++) {
    let a = (i / 6) * TAU + r.range(-0.4, 0.4), x = PIT.cx + Math.cos(a) * PIT.rx * 0.95, y = PIT.cy + Math.sin(a) * PIT.ry * 0.95;
    for (let k = 0; k < 14; k++) {
      x += Math.cos(a);
      y += Math.sin(a);
      a += r.range(-0.4, 0.4);
      if (x < -S || x >= S || y < TOP || y >= 0) break;
      if (inHole(x, y, seed)[0] > 1.05) px.push([Math.floor(x), Math.floor(y), k]);
    }
  }
  cache.set(seed, px);
  return px;
}

export function drawBack(p, t, o) {
  const C = fit(o.palette, 7), ph = t / meta.duration;
  for (let y = TOP; y < 0; y++)
    for (let x = -S; x < S; x++) {
      const [d] = inHole(x + 0.5, y + 0.5, o.seed);
      if (d > 1.16) {
        // slabs of broken floor tilted up round the rim, in patches
        if (d < 1.34 && rand(Math.floor((x + 40) / 4), Math.floor((y + 40) / 3), o.seed) < 0.45) p.px(x, y, d > 1.28 ? C[2] : y > PIT.cy ? C[4] : C[3]);
        continue;
      }
      if (d >= 1) {
        // the rim: broken floor, lit on the near (lower) side where we look down on its top, a dark crack line
        const near = y > PIT.cy;
        p.px(x, y, d > 1.09 ? (near ? C[5] : C[4]) : C[2]);
        continue;
      }
      // inside: the far wall is the top part of the hole; how far below its rim we are sets the depth
      let top = y;
      while (top > TOP - 1 && inHole(x + 0.5, top - 0.5, o.seed)[0] < 1) top--;
      const down = y - top, far = y < PIT.cy + 2;
      let c;
      if (far && down < 9) {
        // banded earth on the far wall, lighter near the rim
        const band = (down + Math.floor(rand(x >> 2, o.seed) * 2)) % 4;
        c = down < 2 ? C[4] : down < 5 ? (band === 0 ? C[2] : C[3]) : band === 0 ? C[1] : C[2];
      } else c = d > 0.82 && !far ? C[1] : C[0];
      p.px(x, y, c);
    }
  for (const [x, y, k] of cracks(o.seed)) p.px(x, y, k < 6 ? C[1] : C[2]);
  // crumbs breaking off the far rim and dropping into the dark, darkening as they go
  cycle(t, meta.duration, 5, o.seed + 13, 0.7, (age, life, r) => {
    const x = Math.round(r.range(-11, 11)), y0 = PIT.cy - PIT.ry * 0.85, u = age / life;
    const y = Math.round(y0 + 30 * u * u);
    if (inHole(x, y, o.seed)[0] > 0.98) return;
    p.px(x, y, u < 0.4 ? C[5] : u < 0.75 ? C[3] : C[2]);
  });
  // a faint dust breathing up out of the hole
  const b = 0.5 + 0.5 * Math.sin(ph * TAU);
  p.disc(PIT.cx, PIT.cy + 2, 7 + b * 2, C[5], (d) => clamp(0.08 * b * (1 - d)));
}

export function draw() {}
