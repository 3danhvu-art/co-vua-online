// WeirdChess Break: the capturer smashes through the target's protection. A ward ring draws itself round the target
// square, a jagged white strike comes from the capturer's side and hits it, cracks race round the ring, it flashes
// and shatters into shards thrown away from the blow that spin, fall and fade.
// Squares: the first is the target (x -20..20, y -40..0); options.cells[0] = [dx, dy] of the capturer in squares.
// Everything is in draw.
import { fit, clamp, ease, rng, TAU, WHITE } from "../../core/index.js";

export const meta = {
  name: "Break ward",
  desc: "A ward ring draws round a chess square, a jagged white strike from the capturer's side cracks it, and it shatters into spinning shards thrown away from the blow.",
  tags: ["weirdchess", "ability", "break", "shatter", "one-shot"],
  size: [144, 144],
  origin: [72, 92],
  duration: 0.95,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#0b2a2a", "#11504a", "#1d8a75", "#36c39a", "#7df2c6", "#c8ffe9", "#ffffff"], seed: 2, cells: [[-1, 1]] },
};

const CX = 0, CY = -20, R = 16, STRIKE = 0.16, SHATTER = 0.34;

function fillTri(p, [[ax, ay], [bx, by], [cx, cy]], c) {
  const x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx)), y0 = Math.floor(Math.min(ay, by, cy)), y1 = Math.ceil(Math.max(ay, by, cy));
  const e = (x1_, y1_, x2_, y2_, x, y) => (x2_ - x1_) * (y - y1_) - (y2_ - y1_) * (x - x1_);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, a = e(ax, ay, bx, by, px, py), b = e(bx, by, cx, cy, px, py), d = e(cx, cy, ax, ay, px, py);
      if ((a >= 0 && b >= 0 && d >= 0) || (a <= 0 && b <= 0 && d <= 0)) p.px(x, y, c);
    }
}

function jag(p, x0, y0, x1, y1, seed, c, w = 0) {
  const g = rng(seed, 1), n = 6;
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const u = i / n, nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1, off = i < n ? g.range(-3, 3) : 0;
    const x = x0 + (x1 - x0) * u + (nx / l) * off, y = y0 + (y1 - y0) * u + (ny / l) * off;
    p.line(Math.round(px), Math.round(py), Math.round(x), Math.round(y), c);
    if (w) p.line(Math.round(px) + 1, Math.round(py), Math.round(x) + 1, Math.round(y), c);
    (px = x), (py = y);
  }
}

export function draw(p, t, o) {
  const C = fit(o.palette, 7), [dx, dy] = o.cells?.[0] ?? [-1, 1];
  const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, ang0 = Math.atan2(uy, ux);
  const ix = CX + ux * R, iy = CY + uy * R;
  // the ward: a ring that draws itself round, four notches, a faint film
  if (t < SHATTER) {
    const k = clamp(t / 0.14);
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * TAU;
      if (i / 160 > k) break;
      for (const rr of [R, R - 1]) p.px(Math.round(CX + Math.cos(a) * rr), Math.round(CY + Math.sin(a) * rr), rr === R ? C[5] : C[3]);
    }
    for (let q = 0; q < 4; q++) {
      const a = q * (TAU / 4) + TAU / 8, x = Math.round(CX + Math.cos(a) * (R + 2)), y = Math.round(CY + Math.sin(a) * (R + 2));
      if (k > q / 4) for (const [ex, ey] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) p.px(x + ex, y + ey, ex || ey ? C[4] : WHITE);
    }
    p.disc(CX, CY, R - 1, C[4], 0.1 * k);
  }
  // the strike: a jagged white bolt from the capturer's side into the ring
  if (t >= STRIKE && t < SHATTER) {
    const sx = CX + ux * 46, sy = CY + uy * 46;
    jag(p, sx, sy, ix, iy, o.seed + Math.floor(t * 30), WHITE, 1);
    jag(p, sx, sy, ix, iy, o.seed + 9, C[5]);
    p.glow(ix, iy, 12, C[6], 0.5);
    // cracks racing round the ring from the impact
    const c = clamp((t - STRIKE) / (SHATTER - STRIKE));
    for (const s of [-1, 1]) {
      let a = ang0;
      for (let i = 0; i < 40 * c; i++) {
        a += s * 0.06;
        const rr = R + (i % 5 < 2 ? -1 : 0);
        p.px(Math.round(CX + Math.cos(a) * rr), Math.round(CY + Math.sin(a) * rr), WHITE);
      }
      jag(p, ix, iy, CX - ux * 4 + s * uy * 8, CY - uy * 4 - s * ux * 8, o.seed + 20 + s, WHITE);
    }
  }
  // the flash as it goes
  const f = (t - SHATTER) / 0.08;
  if (f > 0 && f < 1) {
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU;
      for (const rr of [R + 1 + f * 4, R + f * 4]) p.px(Math.round(CX + Math.cos(a) * rr), Math.round(CY + Math.sin(a) * rr), rr > R + f * 4 ? WHITE : C[5]);
    }
    p.disc(CX, CY, R, WHITE, 0.35 * (1 - f));
    p.glow(CX, CY, 26, C[5], 0.5 * (1 - f));
  }
  // the shards: thrown away from the blow, spinning, falling, fading
  const a = t - SHATTER;
  if (a > 0) {
    const g = rng(o.seed, 5), life = 0.86 - SHATTER; // gone a frame before the end
    for (let i = 0; i < 16; i++) {
      const pa = g.range(0, TAU), x0 = CX + Math.cos(pa) * R, y0 = CY + Math.sin(pa) * R;
      const away = ang0 + Math.PI + g.range(-1.3, 1.3), sp = g.range(50, 110), spin = g.range(-14, 14), s = g.range(2, 4);
      const u = a / life;
      if (u >= 1) continue;
      const x = x0 + Math.cos(away) * sp * a * (1 - u * 0.4), y = y0 + Math.sin(away) * sp * a + 70 * a * a, r = spin * a + pa;
      const pts = [0, 2.2, 4.1].map((q) => [x + Math.cos(r + q) * s, y + Math.sin(r + q) * s * (q ? 0.7 : 1)]);
      const col = u < 0.3 ? WHITE : u < 0.65 ? C[5] : C[3];
      if (u > 0.8 && i % 2) continue;
      // a solid shard, its first edge lit
      fillTri(p, pts, col === WHITE ? C[5] : col === C[5] ? C[4] : C[2]);
      p.line(Math.round(pts[0][0]), Math.round(pts[0][1]), Math.round(pts[1][0]), Math.round(pts[1][1]), col);
    }
  }
}
