/** Choáng V5, Suy Giảm V2, Thanh Tẩy V5, Hạ Nhiệt V4 and Lộ Diện V1.
 * Only consumes the projected cells and optional visible sprite passed by the stage.
 * See web/scripts/pack-approved-cards-b.py for the lossless source.zip import.
 */
import { strips } from './approvedCardsB.data';
import url from './approvedCardsB.webp';
import { ICE, LAVA, STONE, type Ramp } from './palette';
import { BOARD, CELL, roundRing, type Cell, type Effect, type FxCtx, type Img, type Sprite } from './pixels';

type Strip = keyof typeof strips;
let pending: Promise<void> | undefined;
let atlas: CanvasRenderingContext2D | undefined;
const samples = new Map<string, Img | null>();

/** Load once on the Weird board, not on the route to a Basic game. */
export function prepareApprovedCardsB(): Promise<void> {
  if (typeof Image === 'undefined' || typeof document === 'undefined') return Promise.resolve();
  return pending ??= (async () => {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    g.drawImage(image, 0, 0);
    g.getImageData(0, 0, 1, 1); // Force rasterization now rather than on the first strike.
    atlas = g;
  })().catch(() => { /* Decode failure must not block card play; use the local cue below. */ });
}

/** Decode on demand. Stable frame objects also let the stage reuse its canvas cache. */
function sample(name: Strip, n: number, rotated: boolean): Img | null {
  const { w, h, y, cols, frames } = strips[name];
  if (!atlas || n < 0 || n >= frames) return null;
  const key = name + (rotated ? '-' : '+') + n;
  if (!samples.has(key)) {
    try {
      const { data } = atlas.getImageData((n % cols) * w, y + Math.floor(n / cols) * h, w, h);
      // The only board-sized strip is baked about d4. Rotate it about the board
      // centre in Black's view instead of translating it and cutting off a rim.
      if (rotated) new Uint32Array(data.buffer, data.byteOffset, w * h).reverse();
      let i = 3;
      while (i < data.length && !data[i]) i += 4;
      samples.set(key, i < data.length ? { w, h, data } : null);
    } catch {
      atlas = undefined;
    }
  }
  return samples.get(key) ?? null;
}

function layer(ctx: FxCtx, cell: Cell, name: Strip, front = false) {
  const draw = front ? ctx.overImage : ctx.underImage;
  if (!draw) return;
  const rotated = name === 'ring' && cell.x === 4 * CELL && cell.y === 3 * CELL;
  const img = sample(name, ctx.frame, rotated);
  if (!img) return;
  if (name === 'ring') return draw(img, 0, 0);
  const { dx, dy } = strips[name];
  // Keep the star orbit on the board for pieces standing on the top rank.
  let y = cell.y + dy;
  if (cell.y === 0) {
    if (name === 'stun') y += Math.min(14, Math.max(0, ctx.frame - 7) * 3);
    if (name === 'stunLoop' || name === 'release') y += 14;
  }
  draw(img, cell.x + dx, y);
}

// Reproduce Lộ Diện's two-pixel silhouette edge from the visible outcome only.
// No cached identity or hidden piece data is needed, even for disguised pieces.
const highlights = new WeakMap<Sprite, Map<number, Img>>();
const scan = [-1, -1, -1, -1, -1, 0, 1, 3, 6, 10, 14, 19, 24, 29, 33, 36, 38, 39, 40];
function ease(a: number, b: number, x: number): number {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

function highlight(sprite: Sprite, frame: number): Img {
  let cache = highlights.get(sprite);
  if (!cache) highlights.set(sprite, cache = new Map());
  const ready = cache.get(frame);
  if (ready) return ready;
  const data = new Uint8ClampedArray(CELL * CELL * 4);
  const line = scan[Math.min(18, frame)];
  const opacity = 255 * ease(5, 8, frame) * (1 - ease(16, 22, frame));
  for (const { x, y } of sprite.pixels) {
    for (let j = Math.max(0, y - 2); j <= Math.min(CELL - 1, y + 2, line); j++) {
      const alpha = opacity * Math.min(1, (line - j + 1) / 2) * (0.96 - 0.62 * ease(10, 15, line - j));
      for (let i = Math.max(0, x - 2); i <= Math.min(CELL - 1, x + 2); i++) {
        data.set([237, 202, 255, alpha], (j * CELL + i) * 4);
      }
    }
  }
  for (const { x, y } of sprite.pixels) {
    const alpha = opacity * Math.max(0, Math.min(1, (line - y + 1) / 2)) * 0.79 * (1 - ease(1, 9, line - y));
    data.set([185, 117, 255, alpha], (y * CELL + x) * 4);
  }
  const img = { w: CELL, h: CELL, data };
  cache.set(frame, img);
  return img;
}

function expose(ctx: FxCtx, cell: Cell) {
  const left = cell.x < BOARD / 2;
  layer(ctx, cell, 'eye');
  layer(ctx, cell, left ? 'leftSpill' : 'rightSpill');
  if (ctx.overImage && ctx.sprite && ctx.frame >= 6 && ctx.frame <= 21) {
    ctx.overImage(highlight(ctx.sprite, ctx.frame), cell.x, cell.y);
  }
  layer(ctx, cell, left ? 'leftEye' : 'rightEye', true);
}

type Draw = (ctx: FxCtx, cell: Cell) => void;
function strip(name: Strip, still: number, palette: Ramp, draw?: Draw, delay = 0): Effect {
  return {
    fps: 25, frames: strips[name].frames + delay, still: still + delay,
    draw(ctx) {
      if (!pending) void prepareApprovedCardsB();
      if (ctx.frame < delay) return;
      const local = delay ? { ...ctx, frame: ctx.frame - delay } : ctx;
      for (const cell of ctx.cells) {
        if (!atlas || (!ctx.underImage && !ctx.overImage)) {
          const margin = 3 + Math.round(1 + Math.sin(local.frame * 0.4));
          roundRing(ctx.under, cell.x, cell.y, margin, 3, palette.h, palette.b);
        } else if (draw) draw(local, cell);
        else layer(local, cell, name);
      }
    },
  };
}

function cleanse(burn: boolean, stun: boolean) {
  return strip('light', 12, ICE, (ctx, cell) => {
    layer(ctx, cell, 'light');
    if (burn) layer(ctx, cell, 'embers');
    if (stun) layer(ctx, cell, 'sparks');
    layer(ctx, cell, 'ribbon');
    layer(ctx, cell, 'torso', true);
  });
}

export const approvedCardShotsB: Record<string, Effect> = {
  'card.stun': strip('stun', 4, LAVA),
  'card.stun.release': strip('release', 1, LAVA),
  'card.weaken': strip('ring', 6, STONE),
  'card.weaken.pin': strip('pin', 7, STONE, undefined, 5),
  'card.weaken.drain': strip('drain', 7, STONE, undefined, 5),
  'card.cleanse': cleanse(false, false),
  'card.cleanse.burn': cleanse(true, false),
  'card.cleanse.stun': cleanse(false, true),
  'card.cleanse.both': cleanse(true, true),
  'card.cool.quench': strip('steam', 7, ICE, (ctx, cell) => {
    layer(ctx, cell, 'steam');
    layer(ctx, cell, 'steamFront', true);
  }),
  'card.cool.chill': strip('chill', 11, ICE),
  'card.expose': strip('eye', 10, STONE, expose),
};

export const approvedCardLoopsB: Record<string, Effect> = {
  'status.card.stun': strip('stunLoop', 0, LAVA, (ctx, cell) => {
    // The first 25 samples of this orbit are already in the one-shot.
    layer({ ...ctx, frame: (ctx.frame + 25) % strips.stunLoop.frames }, cell, 'stunLoop');
  }),
  'status.card.weaken': strip('weakenLoop', 5, STONE),
  'status.card.chill': strip('chillLoop', 18, ICE),
};
