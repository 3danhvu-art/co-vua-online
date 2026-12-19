// Turns pixelfx effects (./pixelfx) into stage effects. Each effect is baked once per seed and piece into RGBA
// frames at native board pixels; the stage draws them as images on the under layer (pixelfx "back") and the over
// layer (pixelfx "front"). Effects are authored at 12 fps (one-shots) or 8 fps (loops) and baked at MIN_FX_FPS or
// more: pixelfx draws from time, so a denser bake keeps the same length and path, only smoother.
import { clearFrame, composite, createFrame, createFx, type FxModule } from './pixelfx/core/index.js';
import { CELL, type Effect, type Img, type Sprite } from './pixels';

type Baked = { ox: number; oy: number; under: (Img | null)[]; over: (Img | null)[] };

type Spec = {
  fps: number;
  frames: number;
  still: number;
  /** Seeds picked per square so neighbouring squares differ. */
  seeds?: number[];
  /** Pass the piece sprite to the effect (it draws frost or marks over the piece). */
  usesSprite?: boolean;
  /** Keep every pixel inside the target square (loops: never spill onto the neighbours). */
  clip?: boolean;
  /** Extra options for the effect (e.g. the warning frame's skill and level). */
  options?: Record<string, unknown>;
  /**
   * One effect across all its squares (a jump from one square to another, a blast spreading to others): drawn
   * once at the first square, with the others passed as `cells: [[dx, dy], ...]` in squares from it. The frame
   * is sized to cover them all plus `margin` native pixels.
   */
  multi?: { margin: number };
};
// Baked frames are kept until they pass this many bytes .
const MAX_BYTES = 48 * 1024 * 1024;
let bytes = 0;

const bakes = new Map<string, Baked>();
const spriteIds = new WeakMap<Sprite, number>();
let nextSpriteId = 1;

/** A piece sprite as a pixelfx piece: 40 x 40, colours as 0xAABBGGRR. */
function pieceOf(sprite: Sprite) {
  const pixels = new Uint32Array(CELL * CELL);
  for (const p of sprite.pixels) {
    const n = parseInt(p.color.slice(1), 16);
    pixels[p.y * CELL + p.x] = (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | ((n >> 16) & 0xff)) >>> 0;
  }
  return { w: CELL, h: CELL, pixels };
}

function layerImg(w: number, h: number, frame: ReturnType<typeof createFrame>, clip: null | [number, number]): Img | null {
  const data = composite(frame, new Uint8ClampedArray(w * h * 4), null);
  if (clip) {
    const [x0, y0] = clip;
    for (let i = 0; i < w * h; i++) {
      const x = i % w, y = Math.floor(i / w);
      if (x < x0 || x >= x0 + CELL || y < y0 || y >= y0 + CELL) data[i * 4 + 3] = 0;
    }
  }
  for (let i = 3; i < data.length; i += 4) if (data[i]) return { w, h, data };
  return null;
}

/** Bakes every frame of an effect for one seed and piece. Exported for tests. */
export function bake(mod: FxModule, spec: Spec, seed: number, sprite?: Sprite, rel: [number, number][] = []): Baked {
  let [w, h] = mod.meta.size;
  let [ox, oy] = mod.meta.origin;
  if (spec.multi) {
    // a frame covering the first square and every other one, plus the margin
    const m = spec.multi.margin, xs = [0, ...rel.map((r) => r[0])], ys = [0, ...rel.map((r) => r[1])];
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    w = (x1 - x0 + 1) * CELL + 2 * m;
    h = (y1 - y0 + 1) * CELL + 2 * m;
    ox = -x0 * CELL + m + CELL / 2;
    oy = -y0 * CELL + m + CELL;
  }
  const opts = { ...spec.options, x: ox, y: oy, seed, drawPiece: false, piece: sprite ? pieceOf(sprite) : null, cells: rel };
  const fx = createFx(mod, opts);
  const frame = createFrame(w, h);
  const out: Baked = { ox, oy, under: [], over: [] };
  const clip: null | [number, number] = spec.clip ? [ox - CELL / 2, oy - CELL] : null;
  for (let i = 0; i < spec.frames; i++) {
    if (i) fx.update(1 / spec.fps);
    clearFrame(frame);
    fx.draw(frame, 'back');
    out.under.push(layerImg(w, h, frame, clip));
    clearFrame(frame);
    fx.draw(frame, 'front');
    out.over.push(layerImg(w, h, frame, clip));
  }
  for (const img of [...out.under, ...out.over]) if (img) bytes += img.data.length;
  return out;
}

/** Every motion plays at 24 fps or more (owner, 2026-12-19). */
export const MIN_FX_FPS = 24;

/**
 * The authored spec baked at a whole multiple of its fps that reaches MIN_FX_FPS, with the same still moment.
 * A loop keeps its period; a one-shot keeps its last authored frame as its last frame (it ends the same way).
 */
export function smoothSpec<S extends { fps: number; frames: number; still: number }>(spec: S, loop: boolean): S {
  const k = Math.ceil(MIN_FX_FPS / spec.fps);
  if (k <= 1) return spec;
  return { ...spec, fps: spec.fps * k, frames: loop ? spec.frames * k : (spec.frames - 1) * k + 1, still: spec.still * k };
}

/** A stage effect that plays a pixelfx effect on each target square (the square is pixelfx's x -20..20, y -40..0). */
export function pixelfx(name: string, mod: FxModule, authored: Spec): Effect {
  const spec = smoothSpec(authored, Boolean(mod.meta.loop));
  return {
    frames: spec.frames,
    fps: spec.fps,
    still: spec.still,
    draw({ cells, frame, sprite, underImage, overImage }) {
      if (!underImage && !overImage) return;
      const s = spec.usesSprite ? sprite : undefined;
      let sid = 0;
      if (s) {
        sid = spriteIds.get(s) ?? nextSpriteId++;
        spriteIds.set(s, sid);
      }
      const list = spec.multi ? cells.slice(0, 1) : cells;
      const rel: [number, number][] = spec.multi ? cells.slice(1).map((k) => [(k.x - cells[0].x) / CELL, (k.y - cells[0].y) / CELL]) : [];
      for (const c of list) {
        const seeds = spec.seeds ?? [1];
        const seed = seeds[(c.x / CELL + c.y / CELL) % seeds.length];
        const key = `${name}:${seed}:${sid}:${rel.join(';')}`;
        let b = bakes.get(key);
        if (!b) {
          if (bytes > MAX_BYTES) {
            bakes.clear();
            bytes = 0;
          }
          bakes.set(key, (b = bake(mod, spec, seed, s, rel)));
        }
        const x = c.x + CELL / 2 - b.ox;
        const y = c.y + CELL - b.oy;
        const u = b.under[frame];
        const o = b.over[frame];
        if (u && underImage) underImage(u, x, y);
        if (o && overImage) overImage(o, x, y);
      }
    },
  };
}
