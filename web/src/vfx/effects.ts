import { ASH, CRUST, ICE, INK, LAVA, STONE, WHITE } from './palette';
import { type Cell, CELL, dashes, diamond, type Effect, type Paint, rnd, roundRing, sign, type Sprite } from './pixels';

/* ---------- Ice Wall (loop) ---------- */
// Under the piece: an ice floor. Over the piece: a rounded ice block whose glass is a light blue
// dither, so the frozen piece reads as tinted and slightly blurred without any transparency.
const wall: Effect = {
  frames: 8, fps: 8, still: 0,
  draw({ under, over, cells, frame: f }) {
    cells.forEach((c, i) => {
      // Floor.
      for (let y = 0; y < CELL; y++) {
        const cut = y < 4 ? 4 - y : y > CELL - 5 ? y - (CELL - 5) : 0;
        under(c.x + cut, c.y + y, CELL - 2 * cut, 1, ICE.s);
      }
      for (let k = 0; k < 9; k++) {
        const x = 2 * Math.floor(rnd(i, k, 11) * 18) + 2;
        const y = 2 * Math.floor(rnd(i, k, 12) * 18) + 2;
        dashes(under, c.x + x, c.y + y, 1, 0, 1 + (k % 3), ICE.b);
      }
      // Glass: 1 pixel in 4, on a diagonal lattice so it reads as frosted glass, not a grid.
      for (let y = 4; y < CELL - 4; y++) {
        for (let x = 4 + ((y >> 1) % 2) * 2 + (y % 2); x < CELL - 4; x += 4) over(c.x + x, c.y + y, 1, 1, ICE.b);
      }
      // Frost settled at the bottom of the block.
      for (let y = CELL - 9; y < CELL - 4; y++) {
        for (let x = 4 + (y % 2); x < CELL - 4; x += 2) if (rnd(x, y, i) < 0.55) over(c.x + x, c.y + y, 1, 1, ICE.h);
      }
      // Rounded rim: ink outline, light top-left, shaded bottom-right.
      roundRing(over, c.x, c.y, 0, 4, INK, INK);
      roundRing(over, c.x, c.y, 1, 3, ICE.h, ICE.s);
      roundRing(over, c.x, c.y, 2, 2, ICE.b, ICE.s);
      roundRing(over, c.x, c.y, 3, 1, ICE.h, ICE.b);
      // Two fixed highlight streaks on the glass, top-left.
      for (let s = 0; s < 6; s++) over(c.x + 7 + s, c.y + 12 - s, 1, 1, ICE.h);
      for (let s = 0; s < 3; s++) over(c.x + 7 + s, c.y + 16 - s, 1, 1, ICE.h);
      // Glint: a short diagonal sweep that crosses the block every loop.
      const d = f * 12 - 16;
      for (let s = 0; s < 8; s++) {
        const x = d + s;
        const y = 30 - s;
        if (x >= 5 && x < CELL - 5) over(c.x + x, c.y + y, 2, 1, WHITE);
      }
    });
  },
};

/* ---------- Fire Carpet (loop) ---------- */
// Under the piece: the whole square is a burning carpet that flows upwards.
// Over the piece: a few small flames flicker around its foot.
const carpet: Effect = {
  frames: 8, fps: 8, still: 0,
  draw({ under, over, cells, frame: f }) {
    cells.forEach((c, i) => {
      under(c.x, c.y, CELL, CELL, LAVA.s);
      for (let by = 0; by < 20; by++) {
        for (let bx = 0; bx < 20; bx++) {
          const n = rnd(bx, (by + f) % 20, i);
          const crust = rnd(bx, by, 97 + i) < 0.1;
          if (crust) under(c.x + bx * 2, c.y + by * 2, 2, 2, CRUST);
          else if (n > 0.9) under(c.x + bx * 2, c.y + by * 2, 2, 2, LAVA.h);
          else if (n > 0.55) under(c.x + bx * 2, c.y + by * 2, 2, 2, LAVA.b);
        }
      }
      // Darker seam so neighbouring carpet squares stay separate.
      under(c.x, c.y + CELL - 1, CELL, 1, CRUST);
      under(c.x + CELL - 1, c.y, 1, CELL, CRUST);
      // Foot flames.
      for (let k = 0; k < 5; k++) {
        if (rnd(f, k, i) < 0.3) continue;
        const x = c.x + 9 + k * 5 + (rnd(k, i, 3) < 0.5 ? 0 : 1);
        const h = 2 + Math.floor(rnd(f, k, i + 50) * 5);
        const base = c.y + 37;
        over(x, base - h, 2, h, LAVA.b);
        over(x, base - h, 2, 1, LAVA.h);
        over(x, base - 1, 2, 1, LAVA.s);
      }
    });
  },
};

/* ---------- Fire Rock (one-shot) ---------- */
// The rock falls from more than three squares away, on a slight diagonal, growing as it nears the
// board; its shadow grows under the target. Impact, debris, and a scorch mark under the piece.
function blob(p: Paint, cx: number, cy: number, s: number) {
  const h = s / 2;
  for (let r = 0; r < s; r++) {
    const dy = r - (s - 1) / 2;
    const half = Math.max(1, Math.round(Math.sqrt(Math.max(0, h * h - dy * dy))));
    p(cx - half, cy - h + r, half * 2, 1, INK);
    if (r > 0 && r < s - 1 && half > 1) p(cx - half + 1, cy - h + r, half * 2 - 2, 1, LAVA.b);
  }
  const q = Math.max(1, Math.floor(s / 4));
  p(cx - q - 1, cy - h + 2, q, q, LAVA.h);
  p(cx + 1, cy + 1, q, q, LAVA.s);
}
const ROCK_SIZE = [6, 8, 10, 12, 14, 16];
const START = { x: 52, y: -136 };
const DEBRIS: [number, number][] = [[-3, -4], [3, -5], [-5, -2], [5, -3], [-2, -6], [2, -3]];
const SCORCH: [number, number][] = [[1, 0], [1, 1], [-1, 1], [-1, 0], [1, -1], [-1, -1]];

const rock: Effect = {
  frames: 13, fps: 12, still: 6,
  draw({ under, over, cells, frame: f }) {
    cells.forEach((c) => {
      const cx = c.x + 20;
      const cy = c.y + 20;
      if (f <= 5) {
        const t = (f + 1) / 6;
        const k = 1 - t * t;
        const x = cx + Math.round(START.x * k);
        const y = cy + Math.round(START.y * k);
        // Growing shadow on the target square.
        const rx = 4 + f * 2;
        const ry = 2 + (f >> 1);
        for (let yy = -ry; yy <= ry; yy++) {
          for (let xx = -rx; xx <= rx; xx++) {
            if ((xx * xx) / (rx * rx) + (yy * yy) / (ry * ry) <= 1 && (xx + yy) % 2 === 0) under(cx + xx, cy + 13 + yy, 1, 1, INK);
          }
        }
        // Smoke and fire trail, pointing back up the fall line.
        [LAVA.h, LAVA.b, LAVA.b, LAVA.s, CRUST].forEach((col, j) => {
          const n = j < 2 ? 4 : j < 4 ? 3 : 2;
          over(x + (j + 1) * 3 - (n >> 1), y - (j + 1) * 8 - (n >> 1), n, n, col);
        });
        blob(over, x, y, ROCK_SIZE[f]);
        return;
      }
      const t = f - 6;
      // Scorch under the piece, cooling and breaking up at the end.
      diamond(under, cx, cy + 4, Math.min(6, 3 + t), CRUST);
      SCORCH.forEach(([dx, dy], j) => {
        const n = Math.min(6, 2 + t);
        for (let b = 0; b < n; b++) {
          if (f >= 11 && (b + j) % 2) continue;
          under(cx + dx * (5 + b * 2) - 1, cy + 4 + dy * (3 + b * 2) - 1, 2, 2, b < 2 && f < 10 ? LAVA.b : CRUST);
        }
      });
      if (t === 0) {
        diamond(over, cx, cy, 14, LAVA.s);
        diamond(over, cx, cy, 11, LAVA.b);
        diamond(over, cx, cy, 6, LAVA.h);
        diamond(over, cx, cy, 2, WHITE);
        return;
      }
      DEBRIS.forEach(([vx, vy], j) => {
        const x = cx + vx * t;
        const y = cy + vy * t + Math.floor(t * t * 0.9);
        const n = t < 3 ? 4 : t < 5 ? 3 : 2;
        over(x - 1, y - 1, n + 1, n + 1, INK);
        over(x, y, n - 1, n - 1, j % 2 ? LAVA.s : LAVA.b);
        if (t < 4) over(x - vx, y - vy, 1, 1, LAVA.h);
      });
    });
  },
};

/* ---------- Piece burned to ash (one-shot) ---------- */
// Needs the piece sprite: burning cracks spread out from the body, the piece glows, turns to ash,
// then collapses into a heap that blows away. The caller removes the piece when the effect starts.
type Burn = {
  cracks: { x: number; y: number; step: number }[];
  heat: Map<string, number>; // distance from the nearest crack pixel
  pile: { x: number; y: number; delay: number }[];
};
const burnCache = new WeakMap<Sprite, Burn>();
const DIR8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;

function fallbackSprite(): Sprite {
  // A plain pawn-like silhouette for callers that pass no sprite.
  const pixels: Sprite['pixels'][number][] = [];
  for (let y = 6; y < 37; y++) {
    for (let x = 6; x < 34; x++) {
      const head = (x - 20) ** 2 + (y - 12) ** 2 <= 36;
      const body = y >= 18 && Math.abs(x - 20) <= 4 + (y - 18) / 2.5;
      if (head || body) pixels.push({ x, y, color: ASH.h, lum: 0.8 });
    }
  }
  return { pixels };
}

function analyse(sprite: Sprite): Burn {
  const cached = burnCache.get(sprite);
  if (cached) return cached;
  const key = (x: number, y: number) => `${x},${y}`;
  const inside = new Set(sprite.pixels.map((q) => key(q.x, q.y)));
  const cx = Math.round(sprite.pixels.reduce((s, q) => s + q.x, 0) / sprite.pixels.length);
  const cy = Math.round(sprite.pixels.reduce((s, q) => s + q.y, 0) / sprite.pixels.length);
  const cracks: Burn['cracks'] = [];
  for (let b = 0; b < 5; b++) {
    let d = (b * 3 + Math.floor(rnd(b, 7) * 2)) % 8;
    let x = cx;
    let y = cy;
    for (let s = 0; s < 22; s++) {
      if (rnd(b, s, 1) < 0.35) d = (d + (rnd(b, s, 2) < 0.5 ? 1 : 7)) % 8;
      const nx = x + DIR8[d][0];
      const ny = y + DIR8[d][1];
      if (!inside.has(key(nx, ny))) break;
      x = nx;
      y = ny;
      cracks.push({ x, y, step: s });
    }
  }
  const heat = new Map<string, number>();
  for (const q of sprite.pixels) {
    let best = 99;
    for (const k of cracks) best = Math.min(best, Math.max(Math.abs(k.x - q.x), Math.abs(k.y - q.y)));
    heat.set(key(q.x, q.y), best);
  }
  const floor = Math.min(38, Math.max(...sprite.pixels.map((q) => q.y)) + 1);
  const top = Math.min(...sprite.pixels.map((q) => q.y));
  const stack = new Map<number, number>();
  const order = [...sprite.pixels].sort((a, b) => b.y - a.y);
  const pileAt = new Map<typeof order[number], { x: number; y: number; delay: number }>();
  for (const q of order) {
    const px = Math.max(1, Math.min(38, q.x + Math.round((q.x - cx) * 0.6) + Math.floor(rnd(q.x, q.y, 3) * 3) - 1));
    const n = stack.get(px) ?? 0;
    stack.set(px, n + 1);
    const delay = ((floor - q.y) / Math.max(1, floor - top)) * 1.5 + rnd(q.x, q.y, 4);
    pileAt.set(q, { x: px, y: floor - 1 - Math.floor(n / 3), delay });
  }
  const result = { cracks, heat, pile: sprite.pixels.map((q) => pileAt.get(q)!) };
  burnCache.set(sprite, result);
  return result;
}

const ashOf = (lum: number) => (lum > 0.6 ? ASH.h : lum > 0.3 ? ASH.b : ASH.s);
const CRACK_LEN = [2, 5, 9, 14, 22];

const burned: Effect = {
  frames: 14, fps: 12, still: 6,
  draw({ over, cells, frame: f, sprite }) {
    const sp = sprite ?? fallbackSprite();
    const info = analyse(sp);
    cells.forEach((c) => {
      if (f <= 6) {
        const len = CRACK_LEN[Math.min(f, 4)];
        const reach = f <= 2 ? 0 : f === 3 ? 2 : f === 4 ? 4 : 99;
        sp.pixels.forEach((q) => {
          const dist = info.heat.get(`${q.x},${q.y}`) ?? 99;
          let col = q.color;
          if (f === 6) col = ashOf(q.lum);
          else if (f === 5) col = dist <= 2 ? LAVA.s : rnd(q.x, q.y, 9) < 0.06 ? LAVA.h : ashOf(q.lum);
          else if (dist <= reach) col = dist <= 1 ? LAVA.b : LAVA.s;
          over(c.x + q.x, c.y + q.y, 1, 1, col);
        });
        for (const k of info.cracks) {
          if (k.step >= len) continue;
          const col = f === 6 ? CRUST : f === 5 ? LAVA.b : k.step >= len - 2 ? WHITE : LAVA.h;
          over(c.x + k.x, c.y + k.y, 1, 1, col);
        }
        return;
      }
      // Collapse into a heap, then the heap blows away.
      const t = f - 7;
      sp.pixels.forEach((q, j) => {
        const to = info.pile[j];
        if (t >= 4 && rnd(q.x, q.y, 20 + t) < (t - 3) * 0.28) return;
        const pr = Math.max(0, Math.min(1, (t + 1 - to.delay) / 3));
        const e = pr * pr;
        const x = Math.round(q.x + (to.x - q.x) * e);
        const y = Math.round(q.y + (to.y - q.y) * e);
        over(c.x + x, c.y + y, 1, 1, pr >= 1 ? ASH.s : ashOf(q.lum));
      });
      // Ash dust thrown up at the sides.
      if (t >= 1) {
        for (let k = 0; k < 6; k++) {
          const side = k % 2 ? 1 : -1;
          const x = 20 + side * (8 + t * 2 + (k >> 1) * 3);
          const y = 34 - t - (k >> 1) * 2;
          if (t < 6 || k < 2) over(c.x + x, c.y + y, 2, 2, k < 2 ? ASH.h : ASH.b);
        }
      }
    });
  },
};

/* ---------- Bash Push (one-shot) ---------- */
// The attacker slams into the target: a short impact at the contact edge (no explosion),
// then wind streaks run past the pushed piece along the push. No hands or limbs.
const bash: Effect = {
  frames: 9, fps: 12, still: 1,
  draw({ over, cells, frame: f }) {
    const from = cells[0];
    const to = cells[1] ?? from;
    if (!from) return;
    const dx = sign(to.x - from.x);
    const dy = sign(to.y - from.y);
    const dir = dx === 0 && dy === 0 ? { x: 0, y: -1 } : { x: dx, y: dy };
    const perp = { x: -dir.y, y: dir.x };
    // Contact: the edge between the attacker (now on `from`) and the pushed piece (now on `to`).
    const ix = from.x + 20 + dir.x * 20;
    const iy = from.y + 20 + dir.y * 20;

    // Impact: a hard bright bar along the contact edge, no explosion.
    if (f <= 1) {
      const len = f === 0 ? 12 : 15;
      const t = f === 0 ? 2 : 1;
      for (let k = -len; k <= len; k++) {
        const x = ix + perp.x * k - (dir.x ? 1 : 0);
        const y = iy + perp.y * k - (dir.y ? 1 : 0);
        over(x, y, dir.x ? t : 1, dir.y ? t : 1, Math.abs(k) > len - 3 ? STONE.h : WHITE);
      }
      if (f === 0) diamond(over, ix, iy, 3, WHITE);
    }
    // Clash lines: thrown out from the ends of the contact, slanting back towards the attacker.
    if (f >= 1 && f <= 4) {
      const col = f <= 2 ? WHITE : STONE.h;
      const out = 12 + f * 4;
      for (const s of [-1, 1]) {
        dashes(over, ix + perp.x * s * out - 1, iy + perp.y * s * out - 1, perp.x * s, perp.y * s, f <= 2 ? 3 : 2, col);
        const bx = perp.x * s - dir.x;
        const by = perp.y * s - dir.y;
        dashes(over, ix + bx * (out - 4) - 1, iy + by * (out - 4) - 1, sign(bx), sign(by), 2, col);
      }
    }
    // Dust kicked up at the contact edge.
    if (f >= 1 && f <= 6) {
      for (const s of [-1, 1]) {
        const x = ix + perp.x * s * (14 + f * 2) - dir.x * f * 2;
        const y = iy + perp.y * s * (14 + f * 2) - dir.y * f * 2;
        const n = f < 4 ? 4 : 2;
        over(x - 1, y - 1, n, n, f < 4 ? STONE.b : STONE.s);
      }
    }
    // Wind: streaks beside the pushed piece, trailing back to where it came from,
    // moving with the push and shortening as the air settles.
    const cx = to.x + 20;
    const cy = to.y + 20;
    const lanes: [number, number, number, string][] = [[-14, 2, 0, WHITE], [14, 2, 1, WHITE], [-18, 1, 2, STONE.h], [18, 1, 3, STONE.h], [-10, 1, 4, STONE.h], [10, 1, 5, STONE.h]];
    for (const [off, thick, k, col] of lanes) {
      const head = 6 + f * 3 - (k >> 1) * 4;
      const len = Math.round((k < 2 ? 30 : k < 4 ? 22 : 14) * (1 - f / 9));
      for (let s = 0; s < len; s++) {
        if ((s + k * 3) % 9 === 8) continue;
        const along = head - s;
        // The two innermost lanes only run behind the piece, so they never cross it.
        if (k >= 4 && along > -20) continue;
        const x = cx + perp.x * off + dir.x * along;
        const y = cy + perp.y * off + dir.y * along;
        over(x, y, dir.x ? 1 : thick, dir.y ? 1 : thick, col);
      }
    }
  },
};

/** One-shot effects by name. */
export const ONE_SHOT: Record<string, Effect> = {
  'weather.rock': rock,
  'death.burned': burned,
  'ability.bash': bash,
};
/** Looping effects by name. */
export const AMBIENT: Record<string, Effect> = {
  'weather.carpet': carpet,
  'weather.wall': wall,
};
