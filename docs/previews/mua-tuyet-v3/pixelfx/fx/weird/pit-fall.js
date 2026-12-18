// WeirdChess: a piece drops into a Collapse hole. It wobbles on the edge, then drops: everything below the hole's
// near rim is hidden, so it sinks into the ground, darkening as it goes down; crumbs break off the rim after it
// and a puff of dust comes back up. The hole itself is weird/pit (a loop the game keeps playing underneath), so
// this ends empty. The square is x -20..20, y -40..0. The piece and the rim over it are in drawBack (the game
// removes the piece when this starts); the dust and crumbs are in draw.
import { fit, rand, rng, clamp, ease, mix } from "../../core/index.js";
import { PIT, EARTH, inHole } from "./_pit.js";
import * as PIECES from "./_pieces.js";

const pieceOf = (o) => (typeof o.piece === "string" ? PIECES[o.piece] : o.piece ?? PIECES.WN);

export const meta = {
  name: "Pit fall",
  desc: "A chess piece wobbles on the edge of a hole and drops into it, darkening as it sinks out of sight; crumbs follow it and dust puffs back up.",
  tags: ["weirdchess", "earth", "pit", "fall", "death", "one-shot"],
  size: [56, 64],
  origin: [28, 52],
  duration: 1.15,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: EARTH, seed: 5, piece: null },
};

const S = 20, TOP = -40, WOBBLE = 0.22, DROP = [0.22, 0.8];

export function drawBack(p, t, o) {
  const C = fit(o.palette, 7), piece = pieceOf(o);
  if (!piece || t > DROP[1]) return;
  const u = clamp((t - DROP[0]) / (DROP[1] - DROP[0])), fall = ease.inQuad(u) * 34;
  const tilt = t < WOBBLE ? [0, 1, 0, -1][Math.floor(t * 18) % 4] : 0;
  const black = 0xff0a0305; // near-black, 0xAABBGGRR
  for (let y = 0; y < piece.h; y++)
    for (let x = 0; x < piece.w; x++) {
      const c = piece.pixels[y * piece.w + x];
      if (!c) continue;
      const lx = x - S + tilt, ly = y + TOP + Math.round(fall);
      // only what is inside the hole shows once it's dropping: the rim and the floor hide the rest
      if (u > 0 && inHole(lx + 0.5, ly + 0.5, o.seed)[0] >= 1) continue;
      const dark = clamp(u * 1.3 + (fall > 0 ? (ly - PIT.cy) / 30 : 0));
      p.px(lx, ly, dark > 0.75 ? C[0] : dark > 0.2 ? mix(c, black, dark) : c);
    }
}

export function draw(p, t, o) {
  const C = fit(o.palette, 7);
  // crumbs breaking off the rim and following it down
  const r = rng(o.seed, 21);
  for (let i = 0; i < 8; i++) {
    const t0 = DROP[0] + r.range(0.05, 0.35), a = t - t0, x0 = r.range(-12, 12), y0 = PIT.cy - PIT.ry * r.range(0.6, 0.95), big = r.chance(0.4);
    if (a < 0 || a > 0.5) continue;
    const x = Math.round(x0 + r.range(-4, 4) * a), y = Math.round(y0 + 70 * a * a);
    if (inHole(x, y, o.seed)[0] > 1) continue;
    p.px(x, y, a < 0.25 ? C[5] : C[3]);
    if (big) p.px(x + 1, y, C[2]);
  }
  // dust puffing back up out of the hole once the piece is down
  const a = (t - 0.62) / 0.5;
  if (a > 0 && a < 1) {
    for (let i = 0; i < 5; i++) {
      const x = PIT.cx - 10 + i * 5 + rand(i, o.seed) * 2, y = PIT.cy + 2 - a * (8 + rand(i, o.seed, 3) * 6), rad = 2.5 + a * 4;
      p.disc(x, y, rad, (d) => (d < 0.5 ? C[6] : C[5]), (d) => (1 - a) * (d < 0.5 ? 0.4 : 0.22));
    }
  }
}
