/**
 * Native terrain strips, 25 fps, baked from docs/design/vfx/card-vfx-approved:
 * doi-o V3 draw_wall/draw/draw_quake, rut-ngan V2 clock/expiry and pha-o V2
 * chisel_break/hit_fx. Each effect occupies two rows (floor, foreground).
 * Only empty stock weather tiles went into the bake; never a piece, counter,
 * selection, or the fixture board. The live stage supplies those independently.
 */
import url from './approvedTerrain.png';
import { ICE, LAVA, STONE, WHITE } from './palette';
import { CELL, type Effect, type FxCtx, type Img, roundRing } from './pixels';

const materials = ['wall', 'carpet', 'chill', 'quake', 'collapse'] as const;
const COLUMNS = 24;
const ROWS = 19 * 2;
const FPS = 25;
const frames = new Map<number, Img | null>();
let atlas: CanvasRenderingContext2D | null = null;
let loading: Promise<void> | undefined;

/** Warm asynchronously; never hold up a move on a broken/uncached texture. */
export function prepareApprovedCardsA(): Promise<void> {
  if (typeof Image === 'undefined' || typeof document === 'undefined') return Promise.resolve();
  return loading ??= (async () => {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.naturalWidth !== COLUMNS * CELL || image.naturalHeight !== ROWS * CELL) return;
    const surface = document.createElement('canvas');
    surface.width = image.naturalWidth;
    surface.height = image.naturalHeight;
    const g = surface.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    g.drawImage(image, 0, 0);
    atlas = g;
  })().catch(() => { /* Fallback below also works when canvas is unavailable. */ });
}

function crop(row: number, frame: number): Img | null {
  const key = row * COLUMNS + frame;
  if (!frames.has(key) && atlas) {
    try {
      const { data } = atlas.getImageData(frame * CELL, row * CELL, CELL, CELL);
      let i = 3;
      while (i < data.length && !data[i]) i += 4;
      frames.set(key, i < data.length ? { w: CELL, h: CELL, data } : null);
    } catch {
      atlas = null;
    }
  }
  return frames.get(key) ?? null;
}

// Local cues only if the sheet failed to decode. No destination flash before
// the warning; shortening is a reverse dial, not an invented turn count.
function fallback({ cells, frame, under }: FxCtx, row: number) {
  const material = row < 8 ? row % 4 : (row - 9) % 5;
  const ramp = material === 1 ? LAVA : material === 0 || material === 2 ? ICE : STONE;
  for (const { x, y } of cells) {
    if (row >= 8 && row <= 13 && frame < 17) {
      const angle = -Math.PI / 2 - Math.PI * 2 * Math.min(1, frame / 12);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        under(x + 19 + Math.round(15 * Math.cos(a)), y + 19 + Math.round(15 * Math.sin(a)), 2, 2, ICE.b);
        under(x + 19 + Math.round(i * Math.cos(angle)), y + 19 + Math.round(i * Math.sin(angle)), 2, 2, WHITE);
      }
    } else if (row >= 4 && row < 8) {
      if (frame >= 6) roundRing(under, x, y, Math.max(2, 12 - frame), 3, ramp.h, ramp.b);
    } else if (row !== 8) {
      const inset = row < 4 ? frame * 2 : row > 13 ? frame : 2 + (frame - 17) * 3;
      if (inset < 18) roundRing(under, x, y, inset, 2, ramp.b, ramp.s);
    }
  }
}

function strip(row: number, count: number, still: number): Effect {
  return {
    frames: count, fps: FPS, still,
    draw(ctx) {
      if (!loading) void prepareApprovedCardsA();
      if (!atlas) return fallback(ctx, row);
      const back = ctx.underImage && crop(row * 2, ctx.frame);
      const front = ctx.overImage && crop(row * 2 + 1, ctx.frame);
      if (!atlas) return fallback(ctx, row);
      for (const { x, y } of ctx.cells) {
        if (back) ctx.underImage?.(back, x, y);
        if (front) ctx.overImage?.(front, x, y);
      }
    },
  };
}

export const approvedCardShotsA: Record<string, Effect> = {
  'card.shorten': strip(8, 18, 6),
};
for (const [i, kind] of materials.entries()) {
  // Collapse cannot move. Instant rock has no stationary tile.
  if (kind !== 'collapse') {
    approvedCardShotsA['card.shiftTile.source.' + kind] = strip(i, 9, 3);
    approvedCardShotsA['card.shiftTile.target.' + kind] = strip(4 + i, 24, 16);
  }
  approvedCardShotsA['card.shorten.expire.' + kind] = strip(9 + i, 23, 8);
  approvedCardShotsA['card.breakTile.' + kind] = strip(14 + i, 19, 7);
}

export const approvedCardLoopsA: Record<string, Effect> = {};
