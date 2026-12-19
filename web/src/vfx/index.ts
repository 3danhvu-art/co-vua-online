import { APPROVED_CARD_LOOPS, APPROVED_CARD_SHOTS } from './approvedCards';
import { AMBIENT, ONE_SHOT, WARN, WARN_SKILLS, warnLevel } from './effects';
import { emblem } from './pixelfx/fx/weird/warn-frame.js';
import { BOARD, type Cell, CELL, type Effect, type Img, type Paint, type Sprite } from './pixels';

export type Board = { squareSize: number; orientation: 'white' | 'black' };
/**
 * Where effects are drawn. Pass one canvas over the pieces, or two canvases:
 * `under` between the squares and the pieces (and under the skin's board and piece effects),
 * `over` above the pieces. With one canvas, the under layer is drawn on it first.
 */
export type Target = HTMLCanvasElement | { under: HTMLCanvasElement; over: HTMLCanvasElement };
export type PlayOptions = {
  /** Wait before playing (ms). The game passes 180 so effects start after the piece slide ends. */
  delayMs?: number;
  /** Shared performance.now() timestamp, e.g. when a turn started. */
  startAt?: number;
  /**
   * Sprite of the piece the effect is about (40 x 40 native, opaque pixels only), for effects that
   * redraw the piece, such as 'death.burned'. The caller removes the piece when the effect starts.
   */
  sprite?: CanvasImageSource;
  signal?: AbortSignal;
};

export const ONE_SHOT_NAMES: readonly string[] = Object.keys(ONE_SHOT);
export const AMBIENT_NAMES: readonly string[] = Object.keys(AMBIENT);

const STILL_MS = 300;

const spriteCache = new WeakMap<HTMLImageElement, Sprite | null>();

type Layer = {
  effect: Effect; cells: Cell[]; start: number; delay: number; once: boolean; still: boolean;
  sprite?: Sprite; done?: () => void;
};

/** Square like "e4" to native board pixels; null if invalid. */
export function cellOf(square: string, orientation: Board['orientation']): Cell | null {
  if (!/^[a-h][1-8]$/.test(square)) return null;
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const col = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 7 - rank : rank;
  return { x: col * CELL, y: row * CELL };
}

function reducedMotion(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement.dataset;
  if (root.motion === 'full') return false;
  if (root.motion === 'reduce') return true;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
const effectsOff = () => typeof document !== 'undefined' && document.documentElement.dataset.moveEffects === 'off';

const hex = (n: number) => n.toString(16).padStart(2, '0');

/** Baked pixelfx images as canvases, made once each. */
const imgCanvases = new WeakMap<Img, HTMLCanvasElement | null>();
function canvasOf(img: Img): HTMLCanvasElement | null {
  if (imgCanvases.has(img)) return imgCanvases.get(img)!;
  let cv: HTMLCanvasElement | null = null;
  if (typeof document !== 'undefined' && typeof ImageData !== 'undefined') {
    cv = document.createElement('canvas');
    cv.width = img.w;
    cv.height = img.h;
    const g = cv.getContext('2d');
    if (g) g.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0);
    else cv = null;
  }
  imgCanvases.set(img, cv);
  return cv;
}

/** Reads the opaque pixels of a piece image at native 40 x 40. Null when pixels cannot be read. */
export function readSprite(image: CanvasImageSource): Sprite | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = CELL;
  cv.height = CELL;
  const g = cv.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  try {
    g.imageSmoothingEnabled = false;
    g.drawImage(image, 0, 0, CELL, CELL);
    const d = g.getImageData(0, 0, CELL, CELL).data;
    const pixels: Sprite['pixels'][number][] = [];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const [r, gr, b] = [d[i], d[i + 1], d[i + 2]];
      pixels.push({ x: (i / 4) % CELL, y: Math.floor(i / 4 / CELL), color: `#${hex(r)}${hex(gr)}${hex(b)}`, lum: (0.299 * r + 0.587 * gr + 0.114 * b) / 255 });
    }
    return pixels.length ? { pixels } : null;
  } catch {
    return null; // tainted canvas (cross-origin image)
  }
}

/** One stage per target: all effect layers share it, so loops and one-shots never erase each other. */
class Stage {
  private layers = new Set<Layer>();
  private raf = 0;
  constructor(private under: HTMLCanvasElement | null, private over: HTMLCanvasElement, private size: number) {}

  add(layer: Layer): () => void {
    this.layers.add(layer);
    this.kick();
    return () => {
      this.layers.delete(layer);
      this.render(performance.now());
      this.kick();
    };
  }

  private animated() {
    const now=performance.now();
    return [...this.layers].some((l) => !l.still || l.once || l.start+l.delay>now);
  }

  private kick() {
    if (this.raf) return;
    if (!this.animated()) return this.render(performance.now());
    const tick = (now: number) => {
      this.raf = 0;
      this.render(now);
      if (this.animated()) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private prepare(cv: HTMLCanvasElement, px: number) {
    if (cv.width !== px || cv.height !== px) {
      cv.width = px;
      cv.height = px;
    }
    cv.style.imageRendering = 'pixelated';
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, px, px);
    return ctx;
  }

  private render(now: number) {
    const k = Math.max(1, Math.floor(this.size / CELL));
    const px = BOARD * k;
    const top = this.prepare(this.over, px);
    if (!top) return;
    const bottom = this.under ? this.prepare(this.under, px) : top;
    if (!bottom) return;
    const painter = (ctx: CanvasRenderingContext2D): Paint => (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * k, y * k, w * k, h * k);
    };
    const none: Paint = () => {};
    const image = (ctx: CanvasRenderingContext2D) => (img: Img, x: number, y: number) => {
      const cv = canvasOf(img);
      if (cv) ctx.drawImage(cv, x * k, y * k, img.w * k, img.h * k);
    };
    const live: { layer: Layer; frame: number }[] = [];
    for (const layer of [...this.layers]) {
      const { effect } = layer;
      const t = now - layer.start - layer.delay;
      if (layer.once) {
        const life = layer.still ? STILL_MS : (effect.frames * 1000) / effect.fps;
        if (t >= life) {
          this.layers.delete(layer);
          layer.done?.();
          continue;
        }
        if (t < 0) continue;
        live.push({ layer, frame: layer.still ? effect.still : Math.floor((t * effect.fps) / 1000) });
      } else if (t>=0) {
        live.push({ layer, frame: layer.still ? effect.still : Math.floor((Math.max(0, t) * effect.fps) / 1000) % effect.frames });
      }
    }
    // Every under layer first, then every over layer, so one canvas still stacks correctly.
    for (const { layer, frame } of live) layer.effect.draw({ cells: layer.cells, frame, sprite: layer.sprite, under: painter(bottom), over: none, underImage: image(bottom) });
    for (const { layer, frame } of live) layer.effect.draw({ cells: layer.cells, frame, sprite: layer.sprite, under: none, over: painter(top), overImage: image(top) });
  }
}

const stages = new WeakMap<HTMLCanvasElement, Stage>();
function stageOf(target: Target, board: Board): Stage | null {
  const over = target instanceof HTMLCanvasElement ? target : target.over;
  const under = target instanceof HTMLCanvasElement ? null : target.under;
  if (!over.getContext('2d') || (under && !under.getContext('2d'))) return null;
  let s = stages.get(over);
  if (!s) stages.set(over, (s = new Stage(under, over, board.squareSize)));
  return s;
}

function cellsOf(squares: string[], board: Board): Cell[] {
  return squares.map((s) => cellOf(s, board.orientation)).filter((c): c is Cell => c !== null);
}

/** Warm a one-shot's baked artwork before synchronizing its first frame with sound. */
export function prepareEffect(name: string, squares: string[], board: Board, image?: CanvasImageSource): void {
  const effect = ONE_SHOT[name] ?? APPROVED_CARD_SHOTS[name];
  if (!effect || effectsOff()) return;
  const cells = cellsOf(squares, board);
  if (!cells.length) return;
  const sprite = image ? effectSprite(image) ?? undefined : undefined;
  const noop = () => {};
  effect.draw({ cells, frame: 0, sprite, under: noop, over: noop, underImage: canvasOf, overImage: canvasOf });
}

function effectSprite(image: CanvasImageSource): Sprite | null {
  if (!(image instanceof HTMLImageElement)) return readSprite(image);
  if (spriteCache.has(image)) return spriteCache.get(image) ?? null;
  const sprite = readSprite(image);
  spriteCache.set(image, sprite);
  return sprite;
}

/** One-shot effect, e.g. 'ability.bash', 'weather.rock'. Unknown names are ignored. Resolves when it ends. */
export function playEffect(target: Target, name: string, squares: string[], board: Board, options: PlayOptions = {}): Promise<void> {
  const effect = ONE_SHOT[name] ?? APPROVED_CARD_SHOTS[name];
  if (!effect || effectsOff() || options.signal?.aborted) return Promise.resolve();
  const cells = cellsOf(squares, board);
  const stage = cells.length ? stageOf(target, board) : null;
  if (!stage) return Promise.resolve();
  const sprite = options.sprite ? effectSprite(options.sprite) ?? undefined : undefined;
  return new Promise<void>((resolve) => {
    let stop: () => void = () => {};
    const abort=()=>{stop();done();};
    const done=()=>{options.signal?.removeEventListener('abort',abort);resolve();};
    stop=stage.add({
      effect, cells, sprite, once: true, still: reducedMotion(),
      start: options.startAt ?? performance.now(), delay: options.delayMs ?? 0, done,
    });
    options.signal?.addEventListener('abort',abort,{once:true});
  });
}

/**
 * Looping effect, e.g. 'weather.carpet'. Returns a stop function. Reduced motion shows one still frame.
 * 'weather.wall' draws frost over the piece: pass that square's piece as `sprite` (one call per square), or
 * leave it out for an empty square.
 */
export function startAmbient(target: Target, name: string, squares: string[], board: Board, options: Pick<PlayOptions, 'sprite' | 'startAt'> = {}): () => void {
  const effect = AMBIENT[name] ?? APPROVED_CARD_LOOPS[name];
  if (!effect || effectsOff()) return () => {};
  const cells = cellsOf(squares, board);
  const stage = cells.length ? stageOf(target, board) : null;
  if (!stage) return () => {};
  const sprite = options.sprite ? effectSprite(options.sprite) ?? undefined : undefined;
  return stage.add({ effect, cells, sprite, once: false, still: reducedMotion() || effect.frames===1, start: options.startAt ?? performance.now(), delay: 0 });
}

/**
 * Weather warning on the squares a skill is about to hit ('wall', 'chill', 'carpet', 'rock', 'quake' or
 * 'collapse'), `movesLeft` moves before it fires (8 down to 1): a frame round each square in the skill's look,
 * growing from corner brackets to a full pulsing frame at 2 and 1. Call it again after every move with the new
 * count (stop the old one first). Unknown skills and invalid squares are ignored. Returns a stop function.
 */
export function startWarning(target: Target, skill: string, squares: string[], movesLeft: number, board: Board): () => void {
  if (!(WARN_SKILLS as readonly string[]).includes(skill) || !(movesLeft >= 1) || effectsOff()) return () => {};
  const effect = WARN[`warn.${skill}.${warnLevel(movesLeft)}`];
  const cells = cellsOf(squares, board);
  const stage = cells.length ? stageOf(target, board) : null;
  if (!effect || !stage) return () => {};
  return stage.add({ effect, cells, once: false, still: reducedMotion(), start: performance.now(), delay: 0 });
}

/**
 * The emblem of a weather skill (26 x 26 native pixels) as a canvas scaled by a whole number, for the weather
 * panel next to "next wave in N moves" or the board's outer frame. Null for an unknown skill or without a DOM.
 */
export function warningIcon(skill: string, scale = 1, glow = false): HTMLCanvasElement | null {
  const img = emblem(skill, glow);
  if (!img || typeof document === 'undefined') return null;
  const k = Math.max(1, Math.floor(scale));
  const cv = document.createElement('canvas');
  cv.width = img.w * k;
  cv.height = img.h * k;
  cv.style.imageRendering = 'pixelated';
  const src = canvasOf(img);
  const g = cv.getContext('2d');
  if (!g || !src) return cv;
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, cv.width, cv.height);
  return cv;
}


/** Counts a piece carries (the `Piece` fields of the same names); any missing field counts as 0. */
export type StatusCounts = Partial<Record<'stun' | 'weak' | 'fear' | 'boost' | 'wait' | 'burn', number>>;

/**
 * The status loops a piece should show, in drawing order: start each with startAmbient on the piece's square and
 * restart when the list changes. Burn shows one flame pip per stack (1 to 4).
 */
export function statusEffects(counts: StatusCounts): string[] {
  const out: string[] = [];
  const burn = Math.min(4, Math.max(0, Math.floor(counts.burn ?? 0)));
  if (burn > 0) out.push(`status.burn.${burn}`);
  for (const k of ['wait', 'boost', 'weak', 'fear', 'stun'] as const) if ((counts[k] ?? 0) > 0) out.push(`status.${k}`);
  return out;
}
