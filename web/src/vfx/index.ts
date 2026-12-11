import { AMBIENT, ONE_SHOT } from './effects';
import { BOARD, type Cell, CELL, type Effect } from './pixels';

export type Board = { squareSize: number; orientation: 'white' | 'black' };
export type PlayOptions = {
  /** Wait before playing (ms). The game passes 180 so effects start after the piece slide ends. */
  delayMs?: number;
};

export const ONE_SHOT_NAMES: readonly string[] = Object.keys(ONE_SHOT);
export const AMBIENT_NAMES: readonly string[] = Object.keys(AMBIENT);

const STILL_MS = 300;

type Layer = { effect: Effect; cells: Cell[]; start: number; delay: number; once: boolean; still: boolean; done?: () => void };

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

/** One stage per canvas: all effect layers share it, so loops and one-shots never erase each other. */
class Stage {
  private layers = new Set<Layer>();
  private raf = 0;
  private scale = 1;
  constructor(private canvas: HTMLCanvasElement, private size: number) {}

  add(layer: Layer): () => void {
    this.layers.add(layer);
    this.kick();
    return () => {
      this.layers.delete(layer);
      this.render(performance.now());
      this.kick();
    };
  }

  private kick() {
    if (this.raf) return;
    const animated = [...this.layers].some((l) => !l.still || l.once);
    if (!animated) return this.render(performance.now());
    const tick = (now: number) => {
      this.raf = 0;
      this.render(now);
      if ([...this.layers].some((l) => !l.still || l.once)) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private render(now: number) {
    const cv = this.canvas;
    this.scale = Math.max(1, Math.floor(this.size / CELL));
    const px = BOARD * this.scale;
    if (cv.width !== px || cv.height !== px) {
      cv.width = px;
      cv.height = px;
    }
    cv.style.imageRendering = 'pixelated';
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, px, px);
    const k = this.scale;
    for (const layer of [...this.layers]) {
      const { effect } = layer;
      const t = now - layer.start - layer.delay;
      let frame: number;
      if (layer.once) {
        const life = layer.still ? STILL_MS : (effect.frames * 1000) / effect.fps;
        if (t >= life) {
          this.layers.delete(layer);
          layer.done?.();
          continue;
        }
        if (t < 0) continue;
        frame = layer.still ? effect.still : Math.floor((t * effect.fps) / 1000);
      } else {
        frame = layer.still ? effect.still : Math.floor((Math.max(0, t) * effect.fps) / 1000) % effect.frames;
      }
      effect.draw({
        cells: layer.cells,
        frame,
        paint: (x, y, w, h, color) => {
          ctx.fillStyle = color;
          ctx.fillRect(x * k, y * k, w * k, h * k);
        },
      });
    }
  }
}

const stages = new WeakMap<HTMLCanvasElement, Stage>();
function stageOf(canvas: HTMLCanvasElement, board: Board): Stage {
  let s = stages.get(canvas);
  if (!s) stages.set(canvas, (s = new Stage(canvas, board.squareSize)));
  return s;
}

function cellsOf(squares: string[], board: Board): Cell[] {
  return squares.map((s) => cellOf(s, board.orientation)).filter((c): c is Cell => c !== null);
}

/** One-shot effect, e.g. 'ability.bash', 'weather.rock'. Unknown names are ignored. Resolves when it ends. */
export function playEffect(
  canvas: HTMLCanvasElement,
  name: string,
  squares: string[],
  board: Board,
  options: PlayOptions = {},
): Promise<void> {
  const effect = ONE_SHOT[name];
  if (!effect || effectsOff() || !canvas.getContext('2d')) return Promise.resolve();
  const cells = cellsOf(squares, board);
  if (cells.length === 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    stageOf(canvas, board).add({
      effect, cells, once: true, still: reducedMotion(),
      start: performance.now(), delay: options.delayMs ?? 0, done: resolve,
    });
  });
}

/** Looping effect, e.g. 'weather.carpet'. Returns a stop function. Reduced motion shows one still frame. */
export function startAmbient(canvas: HTMLCanvasElement, name: string, squares: string[], board: Board): () => void {
  const effect = AMBIENT[name];
  if (!effect || effectsOff() || !canvas.getContext('2d')) return () => {};
  const cells = cellsOf(squares, board);
  if (cells.length === 0) return () => {};
  return stageOf(canvas, board).add({
    effect, cells, once: false, still: reducedMotion(), start: performance.now(), delay: 0,
  });
}
