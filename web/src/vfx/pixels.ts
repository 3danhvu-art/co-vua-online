/** Paint in native board pixels (320 x 320, 40 x 40 squares). All coordinates and sizes are integers. */
export type Paint = (x: number, y: number, w: number, h: number, color: string) => void;
export type Cell = { x: number; y: number };

export const CELL = 40;
export const BOARD = CELL * 8;

/** Opaque pixels of a piece sprite at native 40 x 40, with luminance 0..1. */
export type Sprite = { pixels: readonly { x: number; y: number; color: string; lum: number }[] };

export type FxCtx = {
  /** Layer under the pieces (and under the skin's board and piece effects). */
  under: Paint;
  /** Layer over the pieces. */
  over: Paint;
  cells: readonly Cell[];
  frame: number;
  /** Sprite of the piece the effect is about, when the caller passes one. */
  sprite?: Sprite;
  /**
   * Draw a baked RGBA image (native pixels, top-left at x, y) on the under or over layer. Used by the pixelfx
   * effects (./bridge.ts); the stage provides them, painter-only callers may leave them out.
   */
  underImage?: (img: Img, x: number, y: number) => void;
  overImage?: (img: Img, x: number, y: number) => void;
};
/** RGBA bytes, w x h native pixels. */
export type Img = { w: number; h: number; data: Uint8ClampedArray };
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

/**
 * Rounded rectangle outline, 1px, inset by e inside a 40 x 40 cell, corners cut by r (a small pixel arc).
 * Top and left edges use `lit`, bottom and right use `dark`.
 */
export function roundRing(p: Paint, ox: number, oy: number, e: number, r: number, lit: string, dark: string) {
  const n = CELL - 2 * e;
  const a = ox + e;
  const b = oy + e;
  p(a + r, b, n - 2 * r, 1, lit);
  p(a, b + r, 1, n - 2 * r, lit);
  p(a + r, b + n - 1, n - 2 * r, 1, dark);
  p(a + n - 1, b + r, 1, n - 2 * r, dark);
  for (let i = 1; i < r; i++) {
    const j = r - i;
    p(a + j, b + i, 1, 1, lit);
    p(a + n - 1 - j, b + i, 1, 1, lit);
    p(a + j, b + n - 1 - i, 1, 1, dark);
    p(a + n - 1 - j, b + n - 1 - i, 1, 1, dark);
  }
}

/** Filled diamond of radius r. */
export function diamond(p: Paint, cx: number, cy: number, r: number, color: string) {
  for (let dy = -r; dy <= r; dy++) {
    const w = r - Math.abs(dy);
    p(cx - w, cy + dy, 2 * w + 1, 1, color);
  }
}

/** Short straight line of 2x2 blocks from (x, y) along (dx, dy), n blocks. */
export function dashes(p: Paint, x: number, y: number, dx: number, dy: number, n: number, color: string) {
  for (let i = 0; i < n; i++) p(x + dx * i * 2, y + dy * i * 2, 2, 2, color);
}
