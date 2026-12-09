// Geometry-to-pixel renderer for the final "template" style: shapes are defined in a
// 100x100 space, rasterised at pixel centres, shaded with a left highlight band and a
// right/bottom shadow, and wrapped in a thick outline. Alpha is always 0 or 255.
import { Canvas } from './pixel.mjs';

// ---- primitives: (u,v) in 0..100 -> boolean ----
export const circle = (cx, cy, r) => (u, v) => (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
export const ring = (cx, cy, r, w) => (u, v) => {
  const d = Math.hypot(u - cx, v - cy);
  return d <= r && d >= r - w;
};
export const ellipse = (cx, cy, rx, ry) => (u, v) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1;
export const rect = (x0, y0, x1, y1, r = 0) => (u, v) => {
  if (u < x0 || u > x1 || v < y0 || v > y1) return false;
  if (!r) return true;
  const cx = Math.min(Math.max(u, x0 + r), x1 - r);
  const cy = Math.min(Math.max(v, y0 + r), y1 - r);
  return (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
};
export const poly = (pts) => (u, v) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
export const capsule = (x0, y0, x1, y1, w) => (u, v) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy || 1)));
  return (u - x0 - t * dx) ** 2 + (v - y0 - t * dy) ** 2 <= (w / 2) ** 2;
};
// place a shape defined in 0..100 into the box [x0,y0,x1,y1] of the parent space
export const fit = (f, [x0, y0, x1, y1]) => (u, v) => f(((u - x0) / (x1 - x0)) * 100, ((v - y0) / (y1 - y0)) * 100);
// rotate a shape about (cx,cy) by deg
export const rot = (f, cx, cy, deg) => {
  const a = (-deg * Math.PI) / 180;
  return (u, v) => f(cx + (u - cx) * Math.cos(a) - (v - cy) * Math.sin(a), cy + (u - cx) * Math.sin(a) + (v - cy) * Math.cos(a));
};

/**
 * Draw one layer onto canvas c (W x H px, mapped from the 0..100 space with margin m px).
 * layer: { add: [fn], cut?: [fn], line?: [fn], tones: { o, H, B, S }, flat?: bool, outline?: px }
 * `line` shapes are drawn in the outline colour inside the fill (seams, eyes).
 */
export function drawLayer(c, layer, { m = 0, box = [0, 0, c.w, c.h] } = {}) {
  const [bx, by, bw, bh] = box;
  const toU = (x) => ((x - bx + 0.5 - m) / (bw - 2 * m)) * 100;
  const toV = (y) => ((y - by + 0.5 - m) / (bh - 2 * m)) * 100;
  const inside = (u, v) => layer.add.some((f) => f(u, v)) && !(layer.cut || []).some((f) => f(u, v));
  const fill = [];
  for (let y = 0; y < c.h; y++) {
    fill.push([]);
    for (let x = 0; x < c.w; x++) fill[y].push(x >= bx && x < bx + bw && y >= by && y < by + bh && inside(toU(x), toV(y)));
  }
  const isF = (x, y) => x >= 0 && y >= 0 && x < c.w && y < c.h && fill[y][x];
  const T = layer.outline ?? 2;
  const t = layer.tones;
  for (let y = 0; y < c.h; y++) {
    let x0 = -1;
    let x1 = -1;
    for (let x = 0; x < c.w; x++) if (fill[y][x]) { if (x0 < 0) x0 = x; x1 = x; }
    for (let x = 0; x < c.w; x++) {
      if (fill[y][x]) {
        let col = t.B;
        if (!layer.flat) {
          const w = x1 - x0 + 1;
          const k = (x - x0 + 0.5) / w;
          if (w >= 4 && k > 0.14 && k < 0.36) col = t.H;
          if (k > 0.78 || !isF(x, y + 1)) col = t.S;
          if (!isF(x, y - 1) && !isF(x, y + 1)) col = t.B;
        }
        if ((layer.line || []).some((f) => f(toU(x), toV(y)))) col = t.o;
        c.set(x, y, col);
      } else if (T > 0) {
        let near = false;
        for (let dy = -T; dy <= T && !near; dy++)
          for (let dx = -T; dx <= T && !near; dx++) if (dx * dx + dy * dy <= T * T + (T > 1 ? 1 : 0) && isF(x + dx, y + dy)) near = true;
        if (near) c.set(x, y, t.o);
      }
    }
  }
  return c;
}
