import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import { shotTiming } from './weirdSfx';
import { isReducedMotion } from './cardMotion';
import { lavaEnvelope, type LavaWarningSignal } from './lavaWarning';
import './lava-warning.css';

export type RockVisualClock = { id: number; at: number };
const base = import.meta.env.BASE_URL;
const atlasURL = `${base}art/vfx/dung-nham-frame-v5.png`;
const W = 396, H = 462, BOARD = 320, GRID_X = 38, GRID_Y = 65, ATLAS_COLS = 7;
type Run = { id: number; start: number; coolStart?: number; from?: number; frame?: number; opacity?: number };

function preferences() {
  return { reduce: isReducedMotion(), off: typeof document === 'undefined' || document.documentElement.dataset.moveEffects === 'off' };
}

/** Visual only: atlas alpha leaves all 64 squares transparent; no interaction or game layout. */
export default function LavaWarningFrame({ signal, rockVisualClock }: {
  signal: LavaWarningSignal | null;
  rockVisualClock: RefObject<RockVisualClock | null>;
}) {
  const { t } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plaque = useRef<HTMLSpanElement>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const run = useRef<Run | null>(null);
  const [asset, ready] = useState(false);
  const [prefs, setPrefs] = useState(preferences);
  const [painted, setPainted] = useState(false);
  const paintedRef = useRef(false);

  useEffect(() => {
    const img = new Image();
    let alive = true;
    img.onload = () => { if (alive) { image.current = img; ready(true); } };
    img.src = atlasURL;
    const query = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    const update = () => setPrefs(preferences());
    query?.addEventListener('change', update);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion', 'data-move-effects'] });
    return () => { alive = false; img.onload = null; observer.disconnect(); query?.removeEventListener('change', update); };
  }, []);

  useLayoutEffect(() => {
    const el = box.current, c = canvas.current, title = plaque.current, img = image.current;
    const board = el?.parentElement?.querySelector<HTMLElement>('.wcb');
    if (!el || !c || !title || !board) return;
    // The forecast clock may retain a cooled cue. Expose its title only while painted.
    const showTitle = (visible: boolean) => {
      if (paintedRef.current === visible) return;
      paintedRef.current = visible;
      setPainted(visible);
    };
    const hide = () => { el.hidden = true; delete el.dataset.phase; showTitle(false); };
    if (!signal || prefs.off) { run.current = null; hide(); return; }
    if (signal.phase === 'warn' && run.current?.id !== signal.at) {
      run.current = { id: signal.at, start: performance.now() };
    }
    const motion = run.current;
    if (!motion || motion.id !== signal.at || !asset || !img || (prefs.reduce && signal.phase === 'cool')) { hide(); return; }

    if (signal.phase === 'cool' && motion.coolStart === undefined) {
      motion.coolStart = performance.now() + (shotTiming('weather.rock').visualDelay ?? 0);
      // At high speed cool the level that was actually painted rather than jumping to full.
      motion.from = motion.opacity ?? 0;
    }

    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let lx = GRID_X, rx = GRID_X, lastFrame = -1;

    function draw(frame: number) {
      if (!ctx || !img || !c || lastFrame === frame) return;
      lastFrame = frame;
      const x = frame % ATLAS_COLS * W, y = Math.floor(frame / ATLAS_COLS) * H;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, c.width, H);
      if (lx) ctx.drawImage(img, x, y, GRID_X, H, 0, 0, lx, H);
      ctx.drawImage(img, x + GRID_X, y, BOARD, H, lx, 0, BOARD, H);
      if (rx) ctx.drawImage(img, x + GRID_X + BOARD, y, GRID_X, H, lx + BOARD, 0, rx, H);
      // Double guard: the source atlas was exported with an empty square.
      ctx.clearRect(lx, GRID_Y, BOARD, BOARD);
    }

    function resize() {
      if (!el || !c || !board || !title || board.clientWidth === 0) return;
      const k = board.clientWidth / BOARD;
      const r = board.getBoundingClientRect();
      // Keep both rails on-screen at narrow widths without scaling the playable square.
      lx = Math.max(0, Math.min(GRID_X, Math.floor((r.left + board.clientLeft - 2) / k)));
      rx = Math.max(0, Math.min(GRID_X, Math.floor((document.documentElement.clientWidth - (r.left + board.clientLeft + board.clientWidth) - 2) / k)));
      c.width = lx + BOARD + rx;
      c.height = H;
      lastFrame = -1;
      el.style.left = `${board.offsetLeft + board.clientLeft - lx * k}px`;
      el.style.top = `${board.offsetTop + board.clientTop - GRID_Y * k}px`;
      el.style.width = `${c.width * k}px`;
      el.style.height = `${H * k}px`;
      title.style.left = `${(lx + BOARD / 2) * k}px`;
      title.style.top = `${33.5 * k}px`;
      title.style.width = `${162 * k}px`;
      title.style.fontSize = `${19 * k}px`;
      title.style.setProperty('--lava-icon-size', `${24 * k}px`);
      if (motion?.frame !== undefined) draw(motion.frame);
    }

    function tick(now: number) {
      if (!el || !motion || !signal) return;
      const native = rockVisualClock.current;
      const coolAt = signal.phase === 'cool' && native?.id === signal.shot ? native.at : motion.coolStart;
      const delta = coolAt === undefined ? null : now - coolAt;
      let frame: number, opacity: number, animate: boolean;
      if (prefs.reduce) { frame = 30; opacity = .68; animate = false; }
      else if (signal.phase === 'cool' && delta !== null && delta < 0) {
        frame = motion.frame ?? 0; opacity = motion.from ?? 0; animate = true;
      } else [frame, opacity, animate] = lavaEnvelope(now - motion.start, delta, motion.from);
      motion.frame = frame; motion.opacity = opacity;
      if (opacity > 0) {
        draw(frame);
        el.hidden = false;
        el.style.opacity = String(opacity);
        el.dataset.phase = signal.phase;
        showTitle(true);
      } else hide();
      if (animate) raf = requestAnimationFrame(tick);
    }

    resize();
    tick(performance.now());
    const observer = new ResizeObserver(resize);
    observer.observe(board);
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); window.removeEventListener('resize', resize); };
  }, [signal, asset, prefs, rockVisualClock]);

  return (
    <div ref={box} className="wcw-lava-warning" aria-hidden="true" hidden>
      <canvas ref={canvas} />
      <span ref={plaque} className="wcw-lava-plaque">
        <img src={`${base}art/icons/weather/lava.png`} alt="" draggable={false} />
        <b>{painted ? t('weather.lava') : null}</b>
      </span>
    </div>
  );
}
