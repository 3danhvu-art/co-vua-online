// Turns pixelfx effects (./pixelfx) into stage effects. Each effect is baked once per seed and piece into RGBA
// frames at native board pixels (12 fps for one-shots, 8 fps for loops); the stage draws them as images on the
// under layer (pixelfx "back") and the over layer (pixelfx "front").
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
  /** A whole-board effect: drawn once at the board's top left, whatever the cells. */
  board?: boolean;
};
// Baked frames are kept until they pass this many bytes (a whole-board loop is about 6.5 MB).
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
export function bake(mod: FxModule, spec: Spec, seed: number, sprite?: Sprite): Baked {
  const [w, h] = mod.meta.size;
  const [ox, oy] = mod.meta.origin;
  const fx = createFx(mod, { ...spec.options, x: ox, y: oy, seed, drawPiece: false, piece: sprite ? pieceOf(sprite) : null });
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

/** A stage effect that plays a pixelfx effect on each target square (the square is pixelfx's x -20..20, y -40..0). */
export function pixelfx(name: string, mod: FxModule, spec: Spec): Effect {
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
      for (const c of spec.board ? [{ x: 0, y: 0 }] : cells) {
        const seeds = spec.seeds ?? [1];
        const seed = seeds[(c.x / CELL + c.y / CELL) % seeds.length];
        const key = `${name}:${seed}:${sid}`;
        let b = bakes.get(key);
        if (!b) {
          if (bytes > MAX_BYTES) {
            bakes.clear();
            bytes = 0;
          }
          bakes.set(key, (b = bake(mod, spec, seed, s)));
        }
        const x = spec.board ? -b.ox : c.x + CELL / 2 - b.ox;
        const y = spec.board ? -b.oy : c.y + CELL - b.oy;
        const u = b.under[frame];
        const o = b.over[frame];
        if (u && underImage) underImage(u, x, y);
        if (o && overImage) overImage(o, x, y);
      }
    },
  };
}
