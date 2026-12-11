/** Paint in native board pixels (320 x 320, 40 x 40 squares). All coordinates and sizes are integers. */
export type Paint = (x: number, y: number, w: number, h: number, color: string) => void;
export type Cell = { x: number; y: number };
export type Dir = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

export const CELL = 40;
export const BOARD = CELL * 8;

export type FxCtx = { paint: Paint; cells: readonly Cell[]; frame: number };
export type Effect = {
  /** Frame count; duration = frames / fps. */
  frames: number;
  fps: number;
  /** Still frame used under reduced motion. */
  still: number;
  draw: (ctx: FxCtx) => void;
};

/** Deterministic random number in [0, 1) from three integers. */
export function rnd(a: number, b = 0, c = 0): number {
  let x = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export const sign = (n: number): -1 | 0 | 1 => (n > 0 ? 1 : n < 0 ? -1 : 0);

/** 1px rectangle outline inset by e px; top/left edges use `lit`, bottom/right use `dark`. */
export function inset(p: Paint, ox: number, oy: number, e: number, lit: string, dark: string) {
  const n = CELL - 2 * e;
  p(ox + e, oy + e, n, 1, lit);
  p(ox + e, oy + e + 1, 1, n - 1, lit);
  p(ox + e + 1, oy + CELL - 1 - e, n - 1, 1, dark);
  p(ox + CELL - 1 - e, oy + e + 1, 1, n - 2, dark);
}

/** Square ring (Chebyshev distance r), t px thick, around (cx, cy); dashed = 3-on 3-off. */
export function ring(p: Paint, cx: number, cy: number, r: number, t: number, color: string, dashed = false) {
  const side = (x: number, y: number, w: number, h: number, horizontal: boolean) => {
    if (!dashed) return p(x, y, w, h, color);
    const len = horizontal ? w : h;
    for (let i = 0; i < len; i += 6) {
      const n = Math.min(3, len - i);
      if (horizontal) p(x + i, y, n, h, color);
      else p(x, y + i, w, n, color);
    }
  };
  const s = 2 * r + 1;
  side(cx - r, cy - r, s, t, true);
  side(cx - r, cy + r + 1 - t, s, t, true);
  side(cx - r, cy - r + t, t, s - 2 * t, false);
  side(cx + r + 1 - t, cy - r + t, t, s - 2 * t, false);
}

/** Diamond ring (shock wave), t px thick, radius r; dashed = gaps so it fades out. */
export function waveRing(p: Paint, cx: number, cy: number, r: number, t: number, color: string, dashed = false) {
  for (let dy = -r; dy <= r; dy++) {
    if (dashed && Math.floor((dy + r) / 3) % 2) continue;
    const w = r - Math.abs(dy);
    p(cx - w - t + 1, cy + dy, t, 1, color);
    if (w > 0) p(cx + w, cy + dy, t, 1, color);
  }
}

/** Filled diamond of radius r. */
export function diamond(p: Paint, cx: number, cy: number, r: number, color: string) {
  for (let dy = -r; dy <= r; dy++) {
    const w = r - Math.abs(dy);
    p(cx - w, cy + dy, 2 * w + 1, 1, color);
  }
}
