import { useLayoutEffect, useRef, useState } from 'react';
import { pieceSrcFor, type Side } from '../game-data';
import { SKINS } from '../skin';
import { type Kind, type TrailCue, SHUTTER_SAMPLES, tileCenter, trailExposure, trailPoint, V5, V5_BLUR, V5_WEIGHTS } from './minimalist-trail-shape';
import './minimalist-trail.css';

const WAIT_FOR_DRAW_MS = 240;
const stockSprite = pieceSrcFor(SKINS.minimalist);

/** A preference or perspective change cancels instead of replaying the move. */
export function useMinimalistShot(cue: TrailCue | undefined, enabled: boolean, facing: Side) {
  const [shot, setShot] = useState<{ cue: TrailCue; facing: Side }>();
  const consumed = useRef<string | undefined>(undefined);
  const id = cue?.id;
  useLayoutEffect(() => {
    if (id === undefined || !cue) { consumed.current = undefined; return; }
    if (consumed.current === id) return;
    consumed.current = id;
    if (!enabled) return;
    setShot({ cue, facing });
    // Visual's own clock drives the geometry. This is only a fail-safe unmount
    // if the destination image in the classic board's position sync never appears.
    const [travel, decay] = V5[cue.sprite[1] as Kind];
    const timer = window.setTimeout(() => setShot(undefined), travel + decay + WAIT_FOR_DRAW_MS + 50);
    return () => window.clearTimeout(timer);
  }, [id]); // Only a newly confirmed move can arm the effect.
  useLayoutEffect(() => {
    if (!enabled || (shot && shot.facing !== facing)) setShot(undefined);
  }, [enabled, facing, shot]);
  return [enabled && shot?.facing === facing && shot.cue.id === id ? shot.cue : undefined, () => setShot(undefined)] as const;
}

type Props = { cue: TrailCue; facing: Side; classic?: boolean; onDone: () => void };

// Canvas 2D additive compositing accumulates weighted *premultiplied* pixels,
// unlike alpha-over afterimages. Nonlinear alpha applies once to the composite.
// Use just the changing swept rectangle (at ≤ 1.5 device pixels per CSS pixel).
export function MinimalistTrail({ cue, facing, classic = false, onDone }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useLayoutEffect(() => {
    const canvas = ref.current;
    const board = canvas?.parentElement;
    if (!canvas || !board || typeof window.requestAnimationFrame !== 'function') return;
    const kind = cue.sprite[1] as Kind;
    const [travel, decay] = V5[kind];
    const from = tileCenter(cue.from, facing), to = tileCenter(cue.to, facing);
    const selector = classic
      ? `[data-square="${cue.to}"] [data-piece] .wcc-piece`
      : `[data-sq="${cue.to}"] > .wcb-piece:not(.ghost)`;
    const queuedAt = performance.now();
    const sourceSelector = classic
      ? `[data-square="${cue.from}"] [data-piece] .wcc-piece img`
      : `[data-sq="${cue.from}"] > .wcb-piece:not(.ghost) img`;
    let start: number | undefined;
    let raf = 0;
    let head: HTMLElement | null = null;
    let src: HTMLImageElement | null = null;
    let scaled: HTMLCanvasElement | undefined;
    let cell = 0;
    let rotated = false;
    let paint: CanvasRenderingContext2D | undefined;
    let cssCell = board.clientWidth / 8;
    // Do not force a new board layout every animation frame, particularly
    // while #81 is tracking drag input on the same page.
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { cssCell = board.clientWidth / 8; }) : undefined;
    resize?.observe(board);
    let sourceRotated = false;
    const stop = () => {
      cancelAnimationFrame(raf);
      resize?.disconnect();
      head?.style.removeProperty('translate');
      canvas.hidden = true;
      done.current();
    };
    const frame = (now: number) => {
      // The classic renderer can replace its piece node when its memoized
      // sprite map changes (e.g. pause the arriving piece's idle). Keep the
      // same V5 clock and rebind to that same destination, never abandon/replay.
      if (!src || (!cue.handDrop && (!head || !board.contains(head)))) {
        head?.style.removeProperty('translate');
        head = board.querySelector<HTMLElement>(selector);
        src = head instanceof HTMLImageElement ? head : head?.querySelector('img') ?? null;
        // Legal hand drops don't drive the actual piece. The original source
        // already on the board gives us its decoded pixels immediately while
        // react-chessboard commits the drawing of the new destination.
        if (!src && cue.handDrop) src = board.querySelector<HTMLImageElement>(sourceSelector);
        if (src) sourceRotated = getComputedStyle(src.closest('.wc-mn-piece') ?? src).rotate === '180deg';
        if (!src && cue.handDrop) {
          src = new Image();
          src.src = stockSprite(cue.sprite);
          sourceRotated = cue.sprite[0] !== facing && !!board.closest('.wcc-match, .wcw-table')?.querySelector('.wc-facing input:checked');
        }
        if (!src) {
          if (now < queuedAt + WAIT_FOR_DRAW_MS) raf = requestAnimationFrame(frame);
          else stop();
          return;
        }
      }
      if (document.body.matches('[data-basic-mouse-drag], [data-weird-piece-drag]') || document.hidden) {
        stop();
        return;
      }
      if (start === undefined) start = now;
      // The first rAF timestamp may precede a synchronous layout start in
      // the same visual frame. A release must not wind backwards.
      const elapsed = Math.max(0, now - start) + (cue.handDrop ? travel : 0);
      if (elapsed >= travel + decay) {
        stop();
        return;
      }
      const e = trailExposure(kind, from, to, elapsed);
      const moving = !cue.handDrop && elapsed < travel;
      if (moving) {
        if (head) head.style.translate = `${(e.head.x - to.x) * 100}% ${(e.head.y - to.y) * 100}%`;
      } else head?.style.removeProperty('translate');
      // The head is the real board piece; rendering failure can never hide it.
      canvas.hidden = !e.opacity || !src?.complete || !src.naturalWidth;
      canvas.dataset.phase = moving ? 'moving' : 'settle';
      if (!canvas.hidden && src) {
        if (!cssCell) { stop(); return; }
        const scale = Math.min(window.devicePixelRatio || 1, 1.5);
        const currentCell = Math.max(1, Math.round(cssCell * scale));
        const shouldRotate = sourceRotated;
        if (!scaled || cell !== currentCell || rotated !== shouldRotate) {
          cell = currentCell;
          rotated = shouldRotate;
          scaled = document.createElement('canvas');
          scaled.width = scaled.height = cell + 8;
          const ctx = scaled.getContext('2d');
          if (!ctx) { stop(); return; }
          ctx.imageSmoothingQuality = 'high';
          ctx.filter = `blur(${V5_BLUR * cell}px)`;
          ctx.translate(4 + cell / 2, 4 + cell / 2);
          if (rotated) ctx.rotate(Math.PI);
          ctx.drawImage(src, -cell / 2, -cell / 2, cell, cell);
          ctx.filter = 'none';
        }
        const oldest = trailPoint(kind, from, to, e.oldest);
        const size = scaled.width;
        const left = Math.floor(Math.min(e.head.x, oldest.x) * cell - size / 2) - 1;
        const top = Math.floor(Math.min(e.head.y, oldest.y) * cell - size / 2 - (kind === 'n' ? .18 * cell : 0)) - 1;
        const right = Math.ceil(Math.max(e.head.x, oldest.x) * cell + size / 2) + 1;
        const bottom = Math.ceil(Math.max(e.head.y, oldest.y) * cell + size / 2) + 1;
        const w = right - left, h = bottom - top;
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        const pct = 12.5 / cell;
        canvas.style.left = `${left * pct}%`;
        canvas.style.top = `${top * pct}%`;
        canvas.style.width = `${w * pct}%`;
        canvas.style.height = `${h * pct}%`;
        paint ??= canvas.getContext('2d', { willReadFrequently: true }) ?? undefined;
        if (!paint) { stop(); return; }
        paint.clearRect(0, 0, w, h);
        paint.globalCompositeOperation = 'lighter';
        for (let i = 0; i < SHUTTER_SAMPLES; i++) {
          const p = trailPoint(kind, from, to, e.q - (e.q - e.oldest) * ((i + .5) / SHUTTER_SAMPLES));
          paint.globalAlpha = V5_WEIGHTS[i];
          paint.drawImage(scaled, p.x * cell - size / 2 - left, p.y * cell - size / 2 - top);
        }
        const coverage = paint.getImageData(0, 0, w, h);
        const lut = Uint8Array.from({ length: 256 }, (_, a) => Math.round(255 * (1 - (1 - a / 255) ** e.cover) * e.opacity));
        for (let i = 3; i < coverage.data.length; i += 4) coverage.data[i] = lut[coverage.data[i]];
        paint.putImageData(coverage, 0, 0);
      }
      raf = requestAnimationFrame(frame);
    };
    // First possible paint shows the real piece exactly at its source,
    // while a hand drop is never sent back along the route.
    frame(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      resize?.disconnect();
      head?.style.removeProperty('translate');
    };
  }, [cue, facing, classic]);
  return (
    <canvas ref={ref} className="wc-min-trail" data-from={cue.from} data-to={cue.to} data-sprite={cue.sprite}
      data-hand-drop={cue.handDrop || undefined} aria-hidden hidden />
  );
}
