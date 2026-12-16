import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MIST_H, MIST_W, paintMist } from './approvedFogField';
import { isReducedMotion } from './cardMotion';
import './approvedFog.css';

type Side = 'w' | 'b';
type Props = {
  fog: { color: Side; left: number } | null;
  viewer: Side;
  orientation: 'white' | 'black';
  boxes: Readonly<Record<string, 'thin' | 'thick'>>;
  ownSquares: readonly string[];
  castId?: number;
  delayMs?: number;
};
type Timeline = { id?: number; start: number; stage: number; changed: number; owner: Side };
const FRAME = 1000 / 25;

export function fogTimeline(prev: Timeline | null, owner: Side, stage: number, id: number | undefined,
  now: number, delayMs: number, quiet: boolean): Timeline {
  const active = prev?.owner === owner && (prev.stage !== 6 || stage === 6);
  const entered = !active && id !== undefined && id !== prev?.id && stage !== 6 && !quiet;
  // Renewing a live cloud brings it back to full density without briefly
  // uncovering the ground. A reload, undo or preference change is settled.
  if (!active || id !== prev.id || stage < prev.stage || quiet) {
    const start = entered ? now + delayMs : now - 42 * FRAME;
    return { id, start, stage, changed: start, owner };
  }
  return stage === prev.stage ? prev : { ...prev, stage, changed: now };
}

/**
 * Visual depth follows the supplied public counter. Only the game projection
 * decides when a piece becomes visible (including a checking-piece exception).
 * We never reconstruct enemies or even anonymous occupancy from a hidden board.
 */
export default function ApprovedCardFog({ fog, viewer, orientation, boxes, ownSquares, castId, delayMs = 0 }: Props) {
  const anchor = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const timer = useRef<Timeline | null>(null);
  const [grid, setGrid] = useState<HTMLElement | null>(null);
  const [tail, setTail] = useState<Side | null>(null);
  const [quiet, setQuiet] = useState(isReducedMotion);
  const owner = fog?.color ?? tail;
  const step = fog ? Math.min(5, Math.max(1, 6 - fog.left)) : 6;
  const thin = owner === viewer;
  const friendly = thin ? '' : ownSquares.filter(sq => boxes[sq] === 'thin' && /^[a-h][1-8]$/.test(sq)).join(' ');

  useLayoutEffect(() => {
    if (!owner) return;
    setGrid(anchor.current?.parentElement?.querySelector<HTMLElement>('.wcb') ?? null);
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const update = () => setQuiet(isReducedMotion());
    const prefs = new MutationObserver(update);
    prefs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion', 'data-move-effects'] });
    media?.addEventListener?.('change', update);
    update();
    return () => { prefs.disconnect(); media?.removeEventListener?.('change', update); };
  }, [owner]);

  useLayoutEffect(() => {
    if (!owner || !grid) return;
    const now = performance.now();
    const phase = fogTimeline(timer.current, owner, step, castId, now, delayMs, quiet);
    timer.current = phase;
    if (quiet) { setTail(null); return; }
    const node = canvas.current;
    if (!node || typeof ImageData === 'undefined' || typeof requestAnimationFrame !== 'function') return;
    const g = node.getContext('2d');
    if (!g) return;
    if (step !== 6) setTail(owner);
    // Sample only the viewer's own visible sprites. The crest stays sharp and
    // the foot blends in proportion to the same moving fog bank underneath.
    const friends = friendly ? friendly.split(' ').map(sq => {
      const x = (sq.charCodeAt(0) - 97) * 20 + 10;
      const y = (8 - Number(sq[1])) * 20 + 10;
      const index = owner === 'b' ? y * MIST_W + x : (159 - y) * MIST_W + (159 - x);
      const piece = grid.querySelector<HTMLElement>('[data-sq="' + sq + '"] .wcb-piece:not(.ghost)');
      return { index, piece };
    }) : [];
    const raster = new ImageData(MIST_W, MIST_H);
    let raf = 0, previous = -1;
    const draw = (time: number) => {
      const clock = Math.max(0, Math.floor((time - phase.start) / FRAME));
      const age = Math.max(0, Math.floor((time - phase.changed) / FRAME));
      if (step === 6 && age >= 16) { setTail(null); return; }
      if (time >= phase.start && clock !== previous) {
        paintMist(raster.data, clock, step, age, clock);
        g.putImageData(raster, 0, 0);
        if (!node.dataset.ready) node.dataset.ready = 'true';
        for (const { index, piece } of friends) {
          const strength = Math.min(1, raster.data[index * 4 + 3] / 186);
          piece?.style.setProperty('--wcb-mist', (Math.round(strength * 16) / 16).toString());
        }
        previous = clock;
      }
      raf = requestAnimationFrame(draw);
    };
    draw(now);
    return () => {
      cancelAnimationFrame(raf);
      delete node.dataset.ready;
      for (const { piece } of friends) piece?.style.removeProperty('--wcb-mist');
    };
  }, [owner, grid, step, quiet, castId, friendly]);

  // Inside the grid even for skins that isolate it as a stacking context.
  // Native square spans remain in place for accessibility and static fallback.
  return <>
    <span hidden aria-hidden ref={anchor} />
    {owner && grid && !quiet && createPortal(
      <canvas ref={canvas} aria-hidden className="wcb-fog-v5" width={MIST_W} height={MIST_H}
        data-home={owner === orientation[0] ? 'bottom' : 'top'} data-thin={thin} data-step={step} />,
      grid,
    )}
  </>;
}
