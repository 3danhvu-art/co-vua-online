import { type PointerEventHandler, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './piece-counters.css';

export type PieceCounterKind = 'shield' | 'zombie' | 'reinforce' | 'stun' | 'chill' | 'weak' | 'fear' | 'boost' | 'revive' | 'revive-target' | 'burn';
export type PieceCounter = { kind: PieceCounterKind; value: number; label: string; metric: 'turn' | 'stack' };
export type PieceCounterMap = Partial<Record<string, readonly PieceCounter[]>>;

// Tiny solid pixel forms, independent of OS emoji font and of the unit/ability art.
const marks: Record<PieceCounterKind|'group', string> = {
  group:'M0 0h3v3H0zm5 0h3v3H5zM0 5h3v3H0zm5 0h3v3H5z',
  shield:'M1 1h6v4H6v1H5v1H3V6H2V5H1z',
  zombie:'M1 1h6v2H5v1H4v1H3v1h4v1H1V5h1V4h1V3h1V2H1z',
  reinforce:'M1 0h6v1H6v2H5v2h1v2h1v1H1V7h1V5h1V3H2V1H1zm2 1v1h2V1zm1 4L3 7h2z',
  stun:'M4 0h3L5 3h2L2 8l1-4H1z',
  chill:'M3 0h2v3h3v2H5v3H3V5H0V3h3zM1 1h1v1H1zm5 0h1v1H6zM1 6h1v1H1zm5 0h1v1H6z',
  weak:'M3 0h2v5h2v1H6v1H5v1H3V7H2V6H1V5h2z',
  fear:'M1 1h2v2h2V1h2v3H6v1H5v2H3V5H2V4H1z',
  boost:'M3 0h2v1h1v1h1v1H5v5H3V3H1V2h1V1h1z',
  revive:'M3 0h2v3h3v2H5v3H3V5H0V3h3z',
  'revive-target':'M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1zm1 2v1H2v2h1v1h2V5h1V3H5V2z',
  burn:'M4 0h1v2h1v1h1v4H6v1H2V7H1V4h1V3h1V1h1zm0 4v1H3v2h2V6h1V5H5V4z',
};

function CounterIcon({kind}: {kind: PieceCounterKind|'group'}) {
  return <svg className="wcb-counter-icon" viewBox="0 0 8 8" aria-hidden focusable="false">
    <path d={marks[kind]} fill="currentColor" fillRule="evenodd" />
  </svg>;
}

/** At most one marker at the edge of any occupied square. The grid icon plus
 * count is always a group size, never the duration of a primary effect. */
export function PieceCounterCorner({
  counters, onPointerPreview, onPointerLeave,
}: {
  counters: readonly PieceCounter[];
  onPointerPreview?: PointerEventHandler<HTMLSpanElement>;
  onPointerLeave?: PointerEventHandler<HTMLSpanElement>;
}) {
  const primary = counters[0];
  if (!primary) return null;
  const multiple = counters.length > 1;
  return <span className="wcb-counter" data-counter={multiple ? 'group' : primary.kind}
    data-counter-metric={multiple ? 'group' : primary.metric}
    onPointerEnter={onPointerPreview} onPointerMove={onPointerPreview} onPointerLeave={onPointerLeave} aria-hidden>
    {multiple && <CounterIcon kind="group" />}
    {multiple ? counters.length : primary.value}
  </span>;
}

type Rect = { left: number; right: number; top: number; bottom: number };
const EDGE = 8;
const GAP = 6;
const MAX_WIDTH = 174;
const MIN_SIDE = 118;

function bounds(): Rect {
  const view = window.visualViewport;
  return view
    ? { left:view.offsetLeft, top:view.offsetTop, right:view.offsetLeft+view.width, bottom:view.offsetTop+view.height }
    : { left:0, top:0, right:window.innerWidth, bottom:window.innerHeight };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(n, max));
}

/** A read-only portal. It never changes the board flow or becomes the hit
 * target for a board interaction. Anchor to the full square, not to its edge
 * marker: the piece/background remains visible when the panel flips. */
export function PieceCounterTooltip({ anchor, square, counters, groupLabel }: {
  anchor: HTMLElement; square: string; counters: readonly PieceCounter[]; groupLabel: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = panel.current;
    if (!box) return;
    function place() {
      if (!box) return;
      const tile = anchor.getBoundingClientRect();
      const view = bounds();
      if (tile.bottom < view.top || tile.top > view.bottom || tile.right < view.left || tile.left > view.right) {
        delete box.dataset.side;
        return;
      }
      const right = view.right - EDGE - tile.right - GAP;
      const left = tile.left - GAP - (view.left + EDGE);
      const preferred = counters.length === 1 ? 145 : MAX_WIDTH;
      const full = Math.max(1, Math.min(preferred, view.right - view.left - EDGE * 2));
      const sideFit = Math.max(left, right);
      const side = right >= full ? 'right' : left >= full ? 'left' : sideFit >= MIN_SIDE
        ? (right >= left ? 'right' : 'left')
        : (view.bottom - tile.bottom >= tile.top - view.top ? 'bottom' : 'top');
      const width = Math.min(full, side === 'right' ? right : side === 'left' ? left : full);
      box.style.width = `${width}px`;
      const height = box.offsetHeight;
      const centerX = (tile.left + tile.right - width) / 2;
      const x = side === 'right' ? tile.right + GAP : side === 'left' ? tile.left - GAP - width
        : clamp(centerX, view.left + EDGE, view.right - EDGE - width);
      const centerY = (tile.top + tile.bottom - height) / 2;
      const y = side === 'bottom' ? tile.bottom + GAP : side === 'top' ? tile.top - GAP - height
        : clamp(centerY, view.top + EDGE, view.bottom - EDGE - height);
      // Extremely short viewports never obscure the unit or show an
      // inaccessible partial list. The cell still has the complete ARIA label.
      if (y < view.top + EDGE || y + height > view.bottom - EDGE) {
        delete box.dataset.side;
        return;
      }
      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
      box.dataset.side = side;
    }
    place();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    observer?.observe(anchor);
    observer?.observe(box);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', place);
    viewport?.addEventListener('scroll', place);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      viewport?.removeEventListener('resize', place);
      viewport?.removeEventListener('scroll', place);
    };
  }, [anchor, counters.length]);
  return createPortal(
    <div className="wcb-counter-tooltip" ref={panel} role="tooltip" data-counter-square={square}>
      <div className="wcb-counter-tooltip-header"><b>{square}</b><span>{groupLabel}</span></div>
      <ul>
        {counters.map((c, index) => (
          <li className="wcb-counter-detail" key={`${c.kind}:${index}`} data-counter={c.kind} data-counter-metric={c.metric}>
            <CounterIcon kind={c.kind} />
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
    </div>, document.body
  );
}
