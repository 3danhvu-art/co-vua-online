import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import birds from './HorrorficEnvironmentBirds.json';
import './skins/horrorfic-environment.css';

const ROOT = `${import.meta.env.BASE_URL}art/skins/horrorfic-chess/fx/environment/`;
const STEP = 40;
const BOARD = 320;
const FRAME = 360;
const OPEN_FRAMES = 30;

type Winner = 'w' | 'b' | 'draw';
type Result = 'win' | 'lose' | 'draw';
type SceneMode = 'day' | 'night';

export interface HorrorficEnvironmentProps {
  facing: 'w' | 'b';
  mode: SceneMode;
  /** True only when board VFX and full motion are enabled. */
  motion: boolean;
  /** Official winner, never derived from theme or orientation. */
  result?: Winner;
  /** Outcome from the local player's perspective (facing is the fallback). */
  outcome?: Result;
  /** Stable only for one actual game; change on rematch/new game. */
  matchKey: string;
  /** False on review return, view remount or a result already displayed. */
  opening?: boolean;
  /** True during tactical/move effects or any mode that suppresses quiet cues. */
  busy: boolean;
  /** Set only for a just-played, ordinary nonchecking move in the live position. */
  quietMove?: { id: string; to: string };
  /** Latest move token (also for a capture/check), keyed like quietMove.id when available. */
  lastMoveId?: string;
}

type ReadImage = (file: string) => HTMLImageElement | undefined;
type Painter = (ctx: CanvasRenderingContext2D, image: ReadImage, now: number) => number;

export function horrorficResultStyle(
  result: Winner | undefined, facing: 'w' | 'b', outcome?: Result,
): Result | undefined {
  if (!result) return undefined;
  if (result === 'draw') return 'draw';
  return outcome === 'win' || outcome === 'lose' ? outcome : result === facing ? 'win' : 'lose';
}

export function horrorficGroundVariant(result: Winner): 'white-winner' | 'black-winner' | 'draw' {
  return result === 'w' ? 'white-winner' : result === 'b' ? 'black-winner' : 'draw';
}

/** Canonical a8-to-h1 coordinate space. The board art parent handles rotation. */
export function horrorficSquareOrigin(square: string): [number, number] | undefined {
  if (!/^[a-h][1-8]$/.test(square)) return undefined;
  return [(square.charCodeAt(0) - 97) * 40, (8 - Number(square[1])) * 40];
}

function useCanvas(enabled: boolean, cacheKey: string, draw: Painter): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);
  const painter = useRef(draw);
  painter.current = draw;
  useEffect(() => {
    const canvas = ref.current;
    if (!enabled || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    const cache = new Map<string, HTMLImageElement>();
    function image(file: string) {
      let entry = cache.get(file);
      if (!entry) {
        entry = new Image();
        entry.decoding = 'async';
        entry.src = ROOT + file;
        cache.set(file, entry);
      }
      return entry.complete && entry.naturalWidth > 0 ? entry : undefined;
    }
    let timer: number | undefined;
    let closed = false;
    function run() {
      if (closed || !ctx || document.hidden) return;
      const delay = painter.current(ctx, image, performance.now());
      timer = window.setTimeout(run, Math.max(12, delay));
    }
    function visibility() {
      window.clearTimeout(timer);
      if (!document.hidden) run();
    }
    document.addEventListener('visibilitychange', visibility);
    run();
    return () => {
      closed = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibility);
      cache.clear();
    };
  }, [enabled, cacheKey]);
  return ref;
}

function drawAtlas(
  ctx: CanvasRenderingContext2D, image: HTMLImageElement, index: number, columns: number,
  width: number, height: number, x: number, y: number,
) {
  ctx.drawImage(image, (index % columns) * width, Math.floor(index / columns) * height, width, height, x, y, width, height);
}

const randomDelay = (min: number, max: number) => min + Math.random() * (max - min);
const cueKey = (p: HorrorficEnvironmentProps) => `${p.matchKey}:${p.result ?? ''}:${p.opening === false ? 'still' : 'open'}`;
type OutcomeClock = { key?: string; start: number; closed: boolean };
function revealFrame(p: HorrorficEnvironmentProps, phase: OutcomeClock, now: number) {
  const key = cueKey(p);
  if (phase.key !== key) {
    phase.key = key;
    phase.start = now;
    phase.closed = p.opening === false;
  }
  return phase.closed ? OPEN_FRAMES : Math.min(OPEN_FRAMES, Math.floor((now - phase.start) / STEP));
}

type Cue = { kind: 'surface' | 'bird' | 'dust'; since: number; origin?: [number, number]; moveId?: string };
interface FloorState {
  key?: string;
  cue?: Cue;
  nextBird: number;
  nextSurface: number;
  lastSceneAnimal: number;
  completedMoveId?: string;
  wasBusy?: boolean;
  pendingMove?: { id: string; x: number; y: number; due: number };
}
const resetFloor = (now: number, key?: string): FloorState => ({
  key, nextBird: now + randomDelay(22_000, 45_000),
  nextSurface: now + randomDelay(12_000, 24_000), lastSceneAnimal: -Infinity,
});

/** Mount inside the existing rotated board-art parent, after stock engraving and before props. */
export function HorrorficEnvironment(p: HorrorficEnvironmentProps) {
  const phase = useRef<OutcomeClock>({ start: 0, closed: false });
  const local = useRef<FloorState>(resetFloor(0));
  const last = useRef('');
  const canvasKey = `${cueKey(p)}:${p.mode}`;
  useEffect(() => { last.current = ''; }, [canvasKey, p.motion]);

  // Avoid visually duplicating the normal sky flock or the crow at the ruins.
  useEffect(() => {
    if (!p.motion || p.result) return;
    const animal = p.mode === 'day' ? '.wch-crow' : '.wch-bats';
    function refresh(records: MutationRecord[]) {
      for (const rec of records) {
        const hasAnimal = [...Array.from(rec.addedNodes), ...Array.from(rec.removedNodes)].some(
          (node) => node instanceof Element && (node.matches(animal) || Boolean(node.querySelector(animal))),
        );
        if (hasAnimal) local.current.lastSceneAnimal = performance.now();
      }
    }
    const watcher = new MutationObserver(refresh);
    watcher.observe(document.body, { childList: true, subtree: true });
    return () => watcher.disconnect();
  }, [p.mode, p.motion, p.result]);
  useEffect(() => {
    if (p.motion) return;
    local.current = resetFloor(performance.now());
    // Re-enabling settings should never replay the move most recently displayed.
    local.current.completedMoveId = p.quietMove?.id;
  }, [p.motion, p.quietMove?.id]);

  const ref = useCanvas(p.motion, canvasKey, (ctx, image, now) => {
    function clear() {
      if (last.current === '') return;
      ctx.clearRect(0, 0, BOARD, BOARD);
      last.current = '';
    }
    const key = `${p.matchKey}:${p.mode}`;
    let state = local.current;
    if (state.key !== key) {
      const completedMoveId = state.completedMoveId ?? p.quietMove?.id;
      state = resetFloor(now, key);
      state.completedMoveId = completedMoveId;
      local.current = state;
    }

    if (p.result) {
      state.cue = undefined;
      state.pendingMove = undefined;
      state.completedMoveId = p.quietMove?.id;
      const i = revealFrame(p, phase.current, now);
      const still = i >= OPEN_FRAMES;
      const file = `grooves-${horrorficGroundVariant(p.result)}-${still ? 'still' : 'opening'}.png`;
      const source = image(file);
      // Ensure the still is ready even if the short opening is skipped or its sheet loads slowly.
      if (!still) image(`grooves-${horrorficGroundVariant(p.result)}-still.png`);
      if (!source) return STEP;
      const token = `result:${file}:${i}`;
      if (last.current !== token) {
        clear();
        drawAtlas(ctx, source, still ? 0 : i, 10, 252, 229, 33, 31);
        last.current = token;
      }
      return still ? 240 : STEP;
    }
    phase.current.key = undefined;
    const newMove = p.quietMove;
    if (newMove && newMove.id !== state.completedMoveId) {
      const square = horrorficSquareOrigin(newMove.to);
      state.completedMoveId = newMove.id;
      state.cue = undefined;
      state.pendingMove = square ? { id: newMove.id, x: square[0], y: square[1], due: now + 960 } : undefined;
      image(`stone-dust-${p.mode}.png`);
    }
    if (p.busy && state.cue) state.cue = undefined;
    // The board stops publishing quietMove when the landing effect ends. Keep its
    // destination, but do not let a newer action leave dust on an obsolete tile.
    const competingMove = state.pendingMove && p.lastMoveId && state.pendingMove.id !== p.lastMoveId;
    if (competingMove || (p.busy && !state.wasBusy && !newMove)) state.pendingMove = undefined;
    state.wasBusy = p.busy;
    if (state.cue?.kind === 'dust' && p.lastMoveId && state.cue.moveId !== p.lastMoveId) state.cue = undefined;
    if (!p.busy && !state.cue && state.pendingMove && now >= state.pendingMove.due) {
      const pending = state.pendingMove;
      state.pendingMove = undefined;
      if (now - pending.due < 520) state.cue = { kind: 'dust', since: now, origin: [pending.x, pending.y], moveId: pending.id };
    }

    const animal = p.mode === 'day' ? '.wch-crow' : '.wch-bats';
    const sceneFlying = () => Boolean(document.querySelector(`.wca-horror ${animal}`));
    if (state.cue?.kind === 'bird' && sceneFlying()) state.cue = undefined;
    if (!state.cue && !state.pendingMove && !p.busy) {
      if (now >= state.nextBird) {
        state.nextBird = now + randomDelay(22_000, 45_000);
        if (!sceneFlying() && now - state.lastSceneAnimal >= 4_000) {
          state.cue = { kind: 'bird', since: now };
          // Separate the two quiet cues rather than making them stack during review.
          state.nextSurface = Math.max(now + 4_400, state.nextSurface);
        }
      }
      if (!state.cue && now >= state.nextSurface) {
        state.nextSurface = now + randomDelay(12_000, 24_000);
        state.cue = { kind: 'surface', since: now };
      }
    }

    const cue = state.cue;
    if (!cue) { clear(); return 90; }
    const i = Math.floor((now - cue.since) / STEP);
    const count = cue.kind === 'bird' ? 30 : cue.kind === 'surface' ? 110 : 16;
    if (i >= count) {
      clear();
      state.cue = undefined;
      if (cue.kind === 'surface') state.nextSurface = Math.max(state.nextSurface, now + 12_000);
      return 90;
    }
    const token = `${cue.kind}:${p.mode}:${i}:${p.facing}`;
    if (last.current === token) return STEP;
    const file = cue.kind === 'bird' ? `${p.mode}-bird-pass.png`
      : cue.kind === 'surface' ? `stone-relief-${p.mode}.png` : `stone-dust-${p.mode}.png`;
    const source = image(file);
    if (!source) { clear(); return STEP; }
    clear();
    if (cue.kind === 'surface') {
      drawAtlas(ctx, source, i, 10, 248, 217, 32, 38);
    } else if (cue.kind === 'dust' && cue.origin) {
      drawAtlas(ctx, source, i, 8, 40, 40, cue.origin[0], cue.origin[1]);
    } else if (cue.kind === 'bird') {
      const track = birds[p.mode];
      const [x, y] = track.coords[i];
      ctx.save();
      // Screen-relative flight. Cancel the outer board-art rotation once, for the bird only.
      if (p.facing === 'b') { ctx.translate(BOARD, BOARD); ctx.rotate(Math.PI); }
      drawAtlas(ctx, source, i, 10, track.width, track.height, x, y);
      ctx.restore();
    }
    last.current = token;
    return STEP;
  });
  return p.motion ? <canvas ref={ref} className="wche-floor" data-horrorfic-environment="" width={BOARD} height={BOARD} aria-hidden /> : null;
}

function drawRail(ctx: CanvasRenderingContext2D, sprite: HTMLImageElement, i: number) {
  const x = (i % 5) * 360;
  const y = Math.floor(i / 5) * 80;
  ctx.drawImage(sprite, x, y, 360, 20, 0, 0, 360, 20);
  ctx.drawImage(sprite, x, y + 20, 360, 20, 0, 340, 360, 20);
  for (const [index, left] of [[0, 0], [1, 340]]) {
    ctx.save();
    ctx.translate(left + 20, 20);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(sprite, x, y + 40 + index * 20, 320, 20, 0, 0, 320, 20);
    ctx.restore();
  }
}

const frameMediaQuery = '(min-width: 768px)';
function subscribeWideFrame(ping: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {};
  const mq = window.matchMedia(frameMediaQuery);
  mq.addEventListener('change', ping);
  return () => mq.removeEventListener('change', ping);
}
function getWideFrame() {
  return typeof window.matchMedia !== 'function' || window.matchMedia(frameMediaQuery).matches;
}

/** Inside the existing static 360px Horrorfic frame. Replaces its old animated span only. */
export function HorrorficPerimeter(p: HorrorficEnvironmentProps) {
  const wide = useSyncExternalStore(subscribeWideFrame, getWideFrame, () => false);
  const phase = useRef<OutcomeClock>({ start: 0, closed: false });
  const mountedAt = useRef(0);
  const last = useRef('');
  const variant = horrorficResultStyle(p.result, p.facing, p.outcome);
  const layoutKey = `${cueKey(p)}:${p.mode}:${variant ?? 'idle'}`;
  useEffect(() => { last.current = ''; }, [layoutKey, p.motion, wide]);
  const ref = useCanvas(p.motion && wide, layoutKey, (ctx, image, now) => {
    if (!mountedAt.current) mountedAt.current = now;
    if (!variant) phase.current.key = undefined;
    const i = variant ? revealFrame(p, phase.current, now) : Math.floor((now - mountedAt.current) / STEP) % 120;
    const key = variant === 'win' ? `win-${p.result}` : variant;
    const file = key ? `perimeter-${p.mode}-${key}.png` : `${p.mode}-perimeter.png`;
    const source = image(file);
    if (source && last.current !== `${file}:${i}`) {
      ctx.clearRect(0, 0, FRAME, FRAME);
      drawRail(ctx, source, i);
      last.current = `${file}:${i}`;
    }
    return variant && i >= OPEN_FRAMES && source ? 240 : STEP;
  });
  return p.motion && wide ? <canvas ref={ref} className="wche-perimeter" data-horrorfic-perimeter="" width={FRAME} height={FRAME} aria-hidden /> : null;
}

/** Portal to body above the existing day/night ambience, still behind page and board. */
export function HorrorficSceneAccent(p: HorrorficEnvironmentProps) {
  const phase = useRef<OutcomeClock>({ start: 0, closed: false });
  const last = useRef('');
  const result = horrorficResultStyle(p.result, p.facing, p.outcome);
  const key = `${cueKey(p)}:${p.mode}:${result ?? ''}`;
  const show = p.motion && Boolean(result);
  useEffect(() => { last.current = ''; }, [key, p.motion]);
  const ref = useCanvas(show, key, (ctx, image, now) => {
    if (!result) return 240;
    const i = revealFrame(p, phase.current, now);
    const file = `scene-${p.mode}-${result}.webp`;
    const source = image(file);
    if (source && last.current !== `${file}:${i}`) {
      ctx.clearRect(0, 0, 400, 225);
      drawAtlas(ctx, source, i, 5, 400, 225, 0, 0);
      last.current = `${file}:${i}`;
    }
    return i >= OPEN_FRAMES && source ? 240 : STEP;
  });
  return show ? createPortal(
    <canvas ref={ref} className="wche-scene-accent" data-horrorfic-scene-accent="" width={400} height={225} aria-hidden />,
    document.body,
  ) : null;
}
