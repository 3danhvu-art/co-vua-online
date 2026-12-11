import { ASH, ICE, INK, LAVA, STONE, WHITE } from './palette';
import { type Cell, CELL, diamond, type Effect, type FxCtx, inset, type Paint, rnd, sign, waveRing } from './pixels';

const each = (ctx: FxCtx, fn: (c: Cell, i: number) => void) => ctx.cells.forEach(fn);

/* ---------- Fire Carpet (loop): cracked red border, centre kept clear so the piece stays visible ---------- */
const carpet: Effect = {
  frames: 8, fps: 8, still: 0,
  draw(ctx) {
    const { paint: p, frame: f } = ctx;
    each(ctx, (c, i) => {
      for (let by = 0; by < 20; by++) {
        for (let bx = 0; bx < 20; bx++) {
          const e = Math.min(bx, by, 19 - bx, 19 - by);
          if (e > 2) continue;
          const t = f >> 1;
          let col: string | null = null;
          if (e === 0) col = rnd(bx, by, t + i) < 0.3 ? LAVA.b : LAVA.s;
          else if (e === 1 && (bx + by) % 2 === 0) col = rnd(bx, by, t + 7 * i) < 0.25 ? LAVA.b : LAVA.s;
          else if (e === 2 && (bx + by) % 2 === 0 && rnd(bx, by, i) < 0.4) col = LAVA.s;
          if (col) p(c.x + bx * 2, c.y + by * 2, 2, 2, col);
        }
      }
      // Cracks from the corners, one bright segment runs along each crack.
      for (let k = 0; k < 4; k++) {
        if (rnd(i, k, 3) > 0.6) continue;
        const sx = k % 2 ? -1 : 1;
        const sy = k < 2 ? 1 : -1;
        const ox = k % 2 ? c.x + CELL - 2 : c.x;
        const oy = k < 2 ? c.y : c.y + CELL - 2;
        for (let s = 0; s < 3; s++) {
          const zig = s % 2 ? 2 : 0;
          p(ox + sx * (s * 2 + zig), oy + sy * s * 2, 2, 2, s === f % 3 ? LAVA.h : LAVA.b);
        }
      }
      // Flames at the two bottom corners, outside the piece area (x < 8 or x >= 32).
      for (const left of [true, false]) {
        for (let col = 0; col < 4; col++) {
          const wob = 2 * Math.floor(rnd(f, col, i + (left ? 0 : 5)) * 3);
          const h = [6, 12, 10, 4][left ? col : 3 - col] + wob;
          const x = c.x + (left ? col * 2 : CELL - 2 - col * 2);
          const top = c.y + CELL - 2 - h;
          p(x, top, 2, h, LAVA.s);
          p(x, top, 2, Math.max(2, h - 4), LAVA.b);
          if (h > 10) p(x, top, 2, 2, LAVA.h);
        }
      }
      // Embers rising along the side edges (never over the piece).
      for (let k = 0; k < 3; k++) {
        const left = k % 2 === 0;
        const x = c.x + (left ? 2 + 2 * Math.floor(rnd(i, k, 5) * 3) : 32 + 2 * Math.floor(rnd(i, k, 6) * 3));
        const y = c.y + CELL - 2 - ((f * 5 + k * 13 + Math.floor(rnd(i, k, 8) * 40)) % (CELL - 2));
        p(x, y - (y % 2), 2, 2, (f + k) % 2 ? LAVA.h : LAVA.b);
      }
    });
  },
};

/* ---------- Ice Wall (loop): thick ice frame, crest spikes, diagonal glint ---------- */
const wall: Effect = {
  frames: 8, fps: 8, still: 0,
  draw(ctx) {
    const { paint: p, frame: f } = ctx;
    each(ctx, (c, i) => {
      inset(p, c.x, c.y, 0, INK, INK);
      inset(p, c.x, c.y, 1, ICE.h, ICE.b);
      inset(p, c.x, c.y, 2, ICE.b, ICE.s);
      inset(p, c.x, c.y, 3, ICE.b, ICE.s);
      // Crystal corners.
      for (let k = 0; k < 4; k++) {
        const sx = k % 2 ? -1 : 1;
        const sy = k < 2 ? 1 : -1;
        const ox = k % 2 ? c.x + CELL - 1 : c.x;
        const oy = k < 2 ? c.y : c.y + CELL - 1;
        for (let s = 0; s < 8; s++) p(sx > 0 ? ox : ox - (7 - s), sy > 0 ? oy + s : oy - s, 8 - s, 1, s < 2 ? ICE.h : ICE.b);
      }
      // Ice spikes along the top edge (spilling into the square above) so it never reads as a UI selection frame.
      [[4, 5], [10, 9], [17, 6], [24, 10], [31, 5]].forEach(([x, h], k) => {
        const hh = h + ((f + k) % 4 === 0 ? 1 : 0);
        for (let r = 0; r < hh; r += 1) {
          const w = 5 - Math.floor((r * 5) / hh);
          if (w > 0) {
            p(c.x + x - 1, c.y - r, w + 2, 1, INK);
            p(c.x + x, c.y - r, w, 1, r < hh / 2 ? ICE.b : ICE.h);
          }
        }
        p(c.x + x, c.y - 1, 1, Math.max(1, hh - 2), ICE.h);
      });
      // Scattered frost (fixed 2x2 blocks).
      for (let k = 0; k < 7; k++) {
        const x = 6 + 2 * Math.floor(rnd(i, k, 1) * 14);
        const y = 6 + 2 * Math.floor(rnd(i, k, 2) * 14);
        p(c.x + x, c.y + y, 2, 2, ICE.h);
      }
      // Glint: a 2px diagonal streak sweeps across the square.
      const d = (f * 10) % 80;
      for (let y = 4; y < CELL - 4; y += 2) {
        const x = d - y;
        if (x >= 4 && x < CELL - 4) p(c.x + x, c.y + y, 2, 2, ICE.h);
      }
      // Plus-shaped sparkle moving between the corners.
      const sp = [[9, 9], [30, 9], [30, 30], [9, 30]][(f + i) % 4];
      p(c.x + sp[0] - 2, c.y + sp[1], 5, 1, ICE.h);
      p(c.x + sp[0], c.y + sp[1] - 2, 1, 5, ICE.h);
    });
  },
};

/* ---------- Fire Rock (one-shot): rock falls, flash, shock ring, sparks ---------- */
function rockSprite(p: Paint, cx: number, cy: number) {
  const rows = [6, 10, 12, 12, 12, 12, 12, 12, 12, 12, 10, 6];
  rows.forEach((w, r) => {
    p(cx - w / 2, cy - 6 + r, w, 1, INK);
    if (w > 2) p(cx - w / 2 + 1, cy - 6 + r, w - 2, 1, LAVA.b);
  });
  p(cx - 4, cy - 4, 3, 2, LAVA.h);
  p(cx + 2, cy + 2, 3, 3, LAVA.s);
  p(cx - 1, cy, 2, 3, LAVA.s);
}
const DIR8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;
const FALL = [0, 6, 14, 24, 34];

const rock: Effect = {
  frames: 12, fps: 12, still: 5,
  draw(ctx) {
    const { paint: p, frame: f } = ctx;
    each(ctx, (c) => {
      const cx = c.x + 20;
      const cy = c.y + 20;
      if (f <= 4) {
        const y = cy - 34 + FALL[f];
        p(cx - 5, y - 16, 2, 10, LAVA.b);
        p(cx + 3, y - 12, 2, 6, LAVA.s);
        p(cx - 1, y - 14, 2, 8, LAVA.h);
        rockSprite(p, cx, y);
        return;
      }
      if (f === 5) {
        diamond(p, cx, cy, 12, LAVA.b);
        diamond(p, cx, cy, 8, LAVA.h);
        p(cx - 1, cy - 18, 2, 36, WHITE);
        p(cx - 18, cy - 1, 36, 2, WHITE);
        return;
      }
      waveRing(p, cx, cy, 12 + (f - 5) * 4, 2, f < 9 ? LAVA.b : LAVA.s, f >= 8);
      DIR8.forEach(([dx, dy], k) => {
        const dist = 11 + (f - 5) * 3 - (f > 8 ? (f - 8) : 0);
        const n = f < 9 ? 3 : 2;
        p(cx + dx * dist - 1, cy + dy * dist - 1, n, n, k % 2 ? LAVA.b : LAVA.h);
      });
      if (f >= 7 && f <= 10) {
        // Red cinders settling at the square edge.
        for (let k = 0; k < 4; k++) {
          const x = c.x + 3 + 2 * Math.floor(rnd(k, 1, 4) * 17);
          p(x, c.y + 4 + ((f - 7) * 6 + k * 9) % 30, 2, 2, LAVA.s);
        }
      }
    });
  },
};

/* ---------- Piece burned to ash (one-shot) ---------- */
const FLAME = [10, 16, 22, 26, 28, 28, 26, 22, 16, 10];
const FLAME_K = [4, 8, 10, 8, 6, 4, 2, 0, 0, 0, 0, 0];
const burned: Effect = {
  frames: 12, fps: 12, still: 1,
  draw(ctx) {
    const { paint: p, frame: f } = ctx;
    each(ctx, (c, i) => {
      const k = FLAME_K[f];
      if (k > 0) {
        FLAME.forEach((h0, col) => {
          const wob = 2 * Math.floor(rnd(f, col, i) * 3);
          const h = Math.max(2, Math.floor((h0 * k) / 10) + wob - (wob % 2));
          const x = c.x + 10 + col * 2;
          const base = c.y + 38;
          p(x, base - h, 2, h, LAVA.s);
          if (h > 8) p(x, base - h, 2, Math.floor(h * 0.6), LAVA.b);
          if (h > 16) p(x, base - h, 2, Math.floor(h * 0.25), LAVA.h);
        });
      }
      if (f >= 2) {
        // Ash flakes drift down and sway; ash stays at the bottom of the square.
        for (let a = 0; a < 7; a++) {
          const t = f - 2 - Math.floor(rnd(a, 2, i) * 3);
          if (t < 0) continue;
          const x = c.x + 8 + 2 * Math.floor(rnd(a, 1, i) * 12) + (t % 2 ? 2 : 0);
          const y = c.y + 10 + Math.floor(rnd(a, 3, i) * 8) + t * 3;
          if (y < c.y + 36) p(x, y - (y % 2), 2, 2, a % 2 ? ASH.b : ASH.h);
        }
        for (let a = 0; a < 5; a++) {
          if (f < 4 + a) continue;
          p(c.x + 10 + a * 5, c.y + 36 + (a % 2) * 2, 4, 2, a % 2 ? ASH.s : ASH.b);
        }
      }
      if (f >= 1 && f <= 8) {
        for (let a = 0; a < 3; a++) {
          const x = c.x + 12 + 2 * Math.floor(rnd(a, 9, i) * 8);
          const y = c.y + 34 - f * 3 - a * 4;
          if (y > c.y) p(x, y - (y % 2), 2, 2, (f + a) % 2 ? LAVA.h : LAVA.b);
        }
      }
    });
  },
};

/* ---------- Bash Push (one-shot): a piece slams into the pushed piece; no hands or limbs ---------- */
const bash: Effect = {
  frames: 10, fps: 12, still: 1,
  draw(ctx) {
    const { paint: p, frame: f } = ctx;
    const from = ctx.cells[0];
    const to = ctx.cells[1] ?? from;
    if (!from) return;
    const dx = sign(to.x - from.x);
    const dy = sign(to.y - from.y);
    const dir = dx === 0 && dy === 0 ? { x: 0, y: -1 } : { x: dx, y: dy };
    const perp = { x: -dir.y, y: dir.x };
    const cx = from.x + 20;
    const cy = from.y + 20;
    // Impact point: the shared edge between the attacker's square and the square the target was pushed to.
    const ix = cx + dir.x * 18;
    const iy = cy + dir.y * 18;
    const spot = (x: number, y: number, n: number, light: string) => {
      p(x - (n >> 1) - 1, y - (n >> 1) - 1, n + 2, n + 2, INK);
      p(x - (n >> 1), y - (n >> 1), n, n, light);
    };

    if (f === 0) {
      diamond(p, ix, iy, 13, INK);
      diamond(p, ix, iy, 11, STONE.h);
      diamond(p, ix, iy, 6, WHITE);
      p(ix - 1, iy - 20, 2, 40, WHITE);
      p(ix - 20, iy - 1, 40, 2, WHITE);
      return;
    }
    // Shock wave: ink outline, white core, then fades out as a dashed ring.
    if (f <= 6) {
      const r = 9 + (f - 1) * 6;
      if (f <= 3) {
        waveRing(p, ix, iy, r, 5, INK);
        waveRing(p, ix, iy, r, 3, f === 1 ? WHITE : STONE.h);
      } else {
        waveRing(p, ix, iy, r, 3, STONE.b, true);
      }
    }
    // Debris fanning out from the impact, mostly sideways and backwards.
    if (f <= 8) {
      const fan: [number, number][] = [
        [perp.x * 3, perp.y * 3],
        [-perp.x * 3, -perp.y * 3],
        [-dir.x * 2 + perp.x * 2, -dir.y * 2 + perp.y * 2],
        [-dir.x * 2 - perp.x * 2, -dir.y * 2 - perp.y * 2],
        [dir.x + perp.x * 2, dir.y + perp.y * 2],
        [dir.x - perp.x * 2, dir.y - perp.y * 2],
      ];
      const n = f < 4 ? 4 : f < 7 ? 2 : 1;
      fan.forEach(([vx, vy], k) => {
        const t = f * 2 + 1;
        const x = ix + vx * t;
        const y = iy + vy * t;
        if (f < 7) spot(x, y, n, k % 2 ? STONE.h : STONE.b);
        else p(x, y, 1, 1, STONE.b);
      });
    }
    // Force streaks along the push direction, beside the axis so the pieces stay visible.
    if (f >= 1 && f <= 4) {
      for (const lane of [-1, 1]) {
        const t = -4 + f * 8;
        const x = ix + perp.x * lane * 12 + dir.x * t;
        const y = iy + perp.y * lane * 12 + dir.y * t;
        const w = dir.x ? 10 : 2;
        const h = dir.y ? 10 : 2;
        p(x - (dir.x < 0 ? w : 0), y - (dir.y < 0 ? h : 0), w, h, f <= 2 ? WHITE : STONE.h);
      }
    }
    // Dust kicked up at the foot of the pushed piece's old square.
    if (f >= 3 && f <= 8) {
      for (const side of [-1, 1]) {
        const k = (f - 3) * 3;
        p(cx + side * (8 + k) - 2, from.y + 34 - (f - 3), 4, 3, f < 6 ? STONE.b : STONE.s);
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
