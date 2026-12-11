import { playSfx } from '../audio/soundManager';
import { useLocale } from '../i18n/LocaleProvider';
/**
 * Pixel board view: top-down 8x8, whole-number sprite scale, click-click and drag-drop.
 * Presentational: the parent owns the rules and passes pieces, targets and the last move.
 */
import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { type AbilityCode, AbilityBadges, coloredPiece, type PieceCode, type Side } from './game-data';
import './board.css';

export type Effect = 'lava' | 'ice' | 'portal' | 'wall' | 'chill' | 'carpet' | 'quake' | 'hole';
export type MoveFx = { id: number; from: string; to: string; capture: boolean; check: string | null };
/** Short text that rises out of a square ("Chặn!", "+1,5 năng lượng"). The parent removes it after ~1.2 s. */
export type FloatText = { id: number; square: string; text: string; tone?: 'good' | 'bad' | 'info' };

type Props = {
  pieces: Partial<Record<string, PieceCode>>;
  pieceSrc: (code: PieceCode) => string;
  orientation?: Side;
  selected?: string | null;
  targets?: readonly string[];
  captures?: readonly string[];
  /** Squares reachable only through an ability (drawn with a diamond marker, also when occupied). */
  abilityTargets?: readonly string[];
  lastMove?: { from: string; to: string } | null;
  effects?: Partial<Record<string, Effect>>;
  abilities?: Partial<Record<string, readonly AbilityCode[]>>;
  /** Squares whose piece may be picked up now. */
  canDrag?: (square: string) => boolean;
  onSquare?: (square: string) => void;
  onMove?: (from: string, to: string) => void;
  fx?: MoveFx | null;
  floats?: readonly FloatText[];
  /** Small corner tag on a square, e.g. how many moves a slowed piece has left. */
  tags?: Partial<Record<string, { text: string; label: string }>>;
  showCoords?: boolean;
  label?: string;
};

const FILES = 'abcdefgh';
const EFFECT_NAME = {
  lava: 'lavaEffect', ice: 'frozen', portal: 'portal',
  wall: 'weather.fx.wall', chill: 'weather.fx.chill', carpet: 'weather.fx.carpet', quake: 'weather.fx.quake', hole: 'weather.fx.hole',
} as const;
/** Ký tự trên ô thời tiết, để không chỉ dựa vào màu. */
const EFFECT_MARK: Partial<Record<Effect, string>> = { wall: 'W', chill: 'C', carpet: 'F', quake: 'Q', hole: 'H' };

function coords(square: string, orientation: Side) {
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  return orientation === 'w' ? { col: file, row: 7 - rank } : { col: 7 - file, row: rank };
}

export default function PixelBoard({
  pieces, pieceSrc, orientation = 'w', selected = null, targets = [], captures = [], abilityTargets = [], lastMove = null,
  effects = {}, abilities = {}, canDrag = () => false, onSquare, onMove, fx = null, floats = [], tags = {}, showCoords = true,
  label,
}: Props) {
  const { t } = useLocale();
  const squares = useMemo(() => {
    const list: string[] = [];
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 8; col++) {
        const file = orientation === 'w' ? col : 7 - col;
        const rank = orientation === 'w' ? 7 - row : row;
        list.push(`${FILES[file]}${rank + 1}`);
      }
    return list;
  }, [orientation]);

  const [focus, setFocus] = useState(selected ?? (orientation === 'w' ? 'e2' : 'e7'));
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const press = useRef<{ square: string; x: number; y: number; id: number } | null>(null);
  const [drag, setDrag] = useState<{ square: string; x: number; y: number; size: number } | null>(null);
  const dragged = useRef(false);

  // Shake the board on capture; replay the effect when a new fx id arrives.
  const [shake, setShake] = useState(0);
  useEffect(() => {
    if (fx?.capture) setShake(fx.id);
  }, [fx]);

  function moveFocus(square: string, event: KeyboardEvent) {
    const { col, row } = coords(square, orientation);
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const delta = step[event.key];
    if (!delta) return;
    event.preventDefault();
    const nc = Math.min(7, Math.max(0, col + delta[0]));
    const nr = Math.min(7, Math.max(0, row + delta[1]));
    const next = squares[nr * 8 + nc];
    setFocus(next);
    refs.current[next]?.focus();
  }

  function pointerDown(event: PointerEvent<HTMLButtonElement>, square: string) {
    if (event.button !== 0 || !canDrag(square)) return;
    press.current = { square, x: event.clientX, y: event.clientY, id: event.pointerId };
    dragged.current = false;
  }
  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    const p = press.current;
    if (!p || p.id !== event.pointerId) return;
    if (!drag && Math.hypot(event.clientX - p.x, event.clientY - p.y) < 6) return;
    if (!drag) {
      event.currentTarget.setPointerCapture(event.pointerId);
      if (selected !== p.square) onSquare?.(p.square);
    }
    dragged.current = true;
    setDrag({ square: p.square, x: event.clientX, y: event.clientY, size: event.currentTarget.offsetWidth });
  }
  function pointerUp(event: PointerEvent<HTMLButtonElement>) {
    const p = press.current;
    press.current = null;
    if (!p || !drag) return;
    setDrag(null);
    const over = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-sq]');
    const to = over?.dataset.sq;
    if (to && to !== p.square) {
      if (targets.includes(to) || captures.includes(to) || abilityTargets.includes(to)) onMove?.(p.square, to);
      else playSfx('illegal');
    }
  }

  return (
    <div className="wcb-frame">
      <div
        className={`wcb${shake && fx?.id === shake ? ' shake' : ''}`}
        key={shake}
        role="grid"
        aria-label={label ?? t('chessboard')}
        onAnimationEnd={(e) => e.animationName === 'wcb-shake' && setShake(0)}
      >
        {squares.map((sq) => {
          const { col, row } = coords(sq, orientation);
          const light = (col + row) % 2 === 0;
          const piece = pieces[sq];
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const isTarget = targets.includes(sq);
          const isCapture = captures.includes(sq);
          const isAbility = abilityTargets.includes(sq);
          const effect = effects[sq];
          const slide = fx && fx.to === sq ? (() => {
            const from = coords(fx.from, orientation);
            return { '--dx': from.col - col, '--dy': from.row - row } as CSSProperties;
          })() : undefined;
          const cls = [
            'wcb-sq', light ? 'l' : 'd', isLast && 'last', selected === sq && 'sel',
            isTarget && 'tgt', isCapture && 'cap', isAbility && 'abt', fx?.check === sq && 'check',
            fx?.capture && fx.to === sq && 'hit', drag?.square === sq && 'lifted-away',
          ].filter(Boolean).join(' ');
          const name = piece ? coloredPiece(piece, t) : '';
          return (
            <button
              key={sq}
              ref={(el) => void (refs.current[sq] = el)}
              type="button"
              role="gridcell"
              className={cls}
              data-sq={sq}
              tabIndex={sq === focus ? 0 : -1}
              aria-label={[sq, name, effect && t(EFFECT_NAME[effect]), tags[sq]?.label, isTarget && t('legalMove'), isCapture && t('canCapture'), isAbility && t('byAbility'), selected === sq && t('selected')].filter(Boolean).join(', ')}
              aria-selected={selected === sq}
              onClick={() => {
                if (dragged.current) return void (dragged.current = false);
                setFocus(sq);
                onSquare?.(sq);
              }}
              onKeyDown={(e) => moveFocus(sq, e)}
              onPointerDown={(e) => pointerDown(e, sq)}
              onPointerMove={pointerMove}
              onPointerUp={pointerUp}
              onPointerCancel={() => { press.current = null; setDrag(null); }}
            >
              {effect && <span className={`wcb-fx ${effect}`} aria-hidden>{EFFECT_MARK[effect]}</span>}
              {piece && (
                <span className={`wcb-piece${fx && fx.to === sq ? ` slide fx-${fx.id}` : ''}`} style={slide} key={fx && fx.to === sq ? fx.id : 'p'}>
                  <img className="px" src={pieceSrc(piece)} alt="" draggable={false} />
                  {abilities[sq] && <AbilityBadges abilities={abilities[sq]!} side={piece[0] as Side} />}
                </span>
              )}
              {tags[sq] && <span className="wcb-tag" title={tags[sq]!.label} aria-hidden>{tags[sq]!.text}</span>}
              {fx?.capture && fx.to === sq && <Burst key={`burst-${fx.id}`} />}
              {showCoords && col === 0 && <span className="wcb-rank" aria-hidden>{sq[1]}</span>}
              {showCoords && row === 7 && <span className="wcb-file" aria-hidden>{sq[0]}</span>}
            </button>
          );
        })}
      </div>
      <div className="wcb-floats" aria-hidden>
        {floats.map((f) => {
          const { col, row } = coords(f.square, orientation);
          return (
            <span key={f.id} className={`wcb-float ${f.tone ?? 'info'}`} style={{ '--col': col, '--row': row } as CSSProperties}>
              {f.text}
            </span>
          );
        })}
      </div>
      {drag && pieces[drag.square] && (
        <img
          className="wcb-ghost px"
          src={pieceSrc(pieces[drag.square]!)}
          alt=""
          style={{ left: drag.x - drag.size / 2, top: drag.y - drag.size * 0.6, width: drag.size, height: drag.size }}
        />
      )}
    </div>
  );
}

/** Pixel particles thrown out of a captured square. */
function Burst() {
  const bits = useMemo(
    () => Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 0.45 + Math.random() * 0.35;
      return { '--bx': `${Math.round(Math.cos(angle) * dist * 100)}%`, '--by': `${Math.round(Math.sin(angle) * dist * 100)}%` } as CSSProperties;
    }),
    [],
  );
  return (
    <span className="wcb-burst" aria-hidden>
      {bits.map((style, i) => <i key={i} style={style} />)}
    </span>
  );
}
