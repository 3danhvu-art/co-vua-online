import { type CSSProperties, type PointerEvent, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CARD_INFO, type CardCode, type Color } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { CARD, type CardCategory, cardBack, cardCostIcon, cardFrame, cardIcon } from '../ui/game-data';
import '../ui/weird-card-table.css';

const dragThreshold = 8;
const doubleTapTime = 380;

function fanStyle(index: number, count: number): CSSProperties {
  const offset = index - (count - 1) / 2;
  return {
    '--fan-angle': `${offset * Math.min(8, 28 / Math.max(1, count - 1))}deg`,
    '--fan-curve': `${Math.min(8, offset ** 2 * 4)}px`,
  } as CSSProperties;
}

export function CardFace({ code, variant = 'hand' }: { code: CardCode; variant?: 'hand' | 'preview' | 'setup' }) {
  const { t } = useLocale();
  const { category } = CARD[code];
  const { group, costsMove } = CARD_INFO[code];
  return (
    <span
      className="wcw-card-face"
      data-group={group}
      data-category={category}
      data-cost={costsMove ? 'move' : 'free'}
      data-variant={variant}
      data-art="true"
      aria-hidden="true"
    >
      <img className="wcw-card-frame" src={cardFrame(category)} alt="" draggable={false} />
      <span className="wcw-card-title">{t(CARD[code].name)}</span>
      <span className="wcw-card-cost">
        <img src={cardCostIcon(costsMove)} alt="" draggable={false} />
      </span>
      <span className="wcw-card-art-slot">
        <img className="wcw-card-emblem" src={cardIcon(code)} alt="" draggable={false} />
      </span>
      <span className="wcw-card-effect">{t(CARD[code].text)}</span>
    </span>
  );
}

export function CardBackFace({ category }: { category?: CardCategory }) {
  return (
    <span className="wcw-card-back-face" data-category={category ?? 'neutral'} aria-hidden="true">
      <img className="wcw-card-frame" src={cardBack(category)} alt="" draggable={false} />
    </span>
  );
}

export function CardBackFan({ count }: { count: number }) {
  const { t } = useLocale();
  const shown = Math.min(count, 5);
  return (
    <div className="wcw-back-fan" role="img" aria-label={`${t('opponentHolds')} ${count} ${t('cards')}`}>
      {Array.from({ length: shown }, (_, i) =>
        <img key={i} src={cardBack()} alt="" draggable={false} style={fanStyle(i, shown)} />,
      )}
    </div>
  );
}

type Pointer = { id: number; index: number; x: number; y: number; table: HTMLElement | null; dragging: boolean };
type Tap = { index: number; time: number; x: number; y: number };

function isDrop(pointer: Pointer, x: number, y: number, side: Color) {
  const square = document.elementFromPoint(x, y)?.closest<HTMLElement>('.wcw-card-surface [data-sq]');
  if (!square || !pointer.table?.contains(square)) return false;
  const rank = Number(square.dataset.sq?.[1]);
  return side === 'w' ? rank >= 6 : rank <= 3;
}

function removeHighlight(pointer: Pointer | null) {
  pointer?.table?.removeAttribute('data-card-drag');
  pointer?.table?.removeAttribute('data-card-over');
}

export default function CardFan({ hand, side, reasons, selected, onPlay, onPreview }: {
  hand: readonly CardCode[];
  side: Color;
  reasons: readonly (string | null)[];
  selected: number | null;
  onPlay(index: number): void;
  onPreview(index: number): void;
}) {
  const { t } = useLocale();
  const help = useId();
  const pointer = useRef<Pointer | null>(null);
  const lastTap = useRef<Tap | null>(null);
  const [ghost, setGhost] = useState<{ code: CardCode; x: number; y: number } | null>(null);

  function clear() {
    removeHighlight(pointer.current);
    pointer.current = null;
    setGhost(null);
  }

  useEffect(() => () => removeHighlight(pointer.current), []);
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && pointer.current) clear();
    }
    window.addEventListener('keydown', escape);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', escape);
      window.removeEventListener('blur', clear);
    };
  }, []);

  function start(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (event.button !== 0 || !event.isPrimary) return;
    clear();
    pointer.current = {
      id: event.pointerId, index, x: event.clientX, y: event.clientY, dragging: false,
      table: event.currentTarget.closest('.wcw-card-table'),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId || reasons[active.index]) return;
    if (!active.dragging && Math.hypot(event.clientX - active.x, event.clientY - active.y) < dragThreshold) return;
    active.dragging = true;
    lastTap.current = null;
    if (active.table) {
      active.table.dataset.cardDrag = side;
      active.table.toggleAttribute('data-card-over', isDrop(active, event.clientX, event.clientY, side));
    }
    setGhost({ code: hand[active.index], x: event.clientX, y: event.clientY });
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const active = pointer.current;
    if (!active || active.id !== event.pointerId) return;
    clear();
    if (active.dragging) {
      if (!reasons[active.index] && isDrop(active, event.clientX, event.clientY, side)) onPlay(active.index);
      return;
    }
    if (Math.hypot(event.clientX - active.x, event.clientY - active.y) >= dragThreshold) {
      lastTap.current = null;
      return;
    }
    const previous = lastTap.current;
    const time = performance.now();
    if (previous?.index === active.index && time - previous.time < doubleTapTime &&
        Math.hypot(event.clientX - previous.x, event.clientY - previous.y) < 28) {
      lastTap.current = null;
      onPreview(active.index);
    } else lastTap.current = { index: active.index, time, x: event.clientX, y: event.clientY };
  }

  return (
    <div className="wcw-card-fan" aria-label={t('cardsInHand')} data-targeting={selected !== null}>
      <span id={help} className="wc-sr">{t('cards.gestures')}</span>
      {hand.length === 0 && <span className="wc-sr">{t('noCardsYetCapturePieces')}</span>}
      {hand.map((code, i) => (
        <div className="wcw-card-slot" key={i} style={fanStyle(i, hand.length)}>
          <button type="button" className="wc-card wcw-gesture-card" data-card={code}
            data-blocked={!!reasons[i]} aria-pressed={selected === i} aria-label={t(CARD[code].name)}
            aria-describedby={help} title={reasons[i] ?? undefined}
            onPointerDown={(event) => start(event, i)}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={clear}
            onLostPointerCapture={clear}
            onContextMenu={(event) => event.preventDefault()}
            onClick={(event) => { if (event.detail === 0) onPreview(i); }}
            onKeyDown={(event) => {
              if (event.key !== ' ') return;
              event.preventDefault();
              if (!event.repeat && !reasons[i]) onPlay(i);
            }}>
            <CardFace code={code} />
          </button>
        </div>
      ))}
      {ghost && createPortal(
        <div className="wcw-card-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">
          <CardFace code={ghost.code} />
        </div>, document.body,
      )}
    </div>
  );
}
