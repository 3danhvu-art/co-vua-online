import { useLocale } from './i18n/LocaleProvider';
import { type CSSProperties, useEffect, useLayoutEffect, useState } from 'react';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { needsPromotion, playMove, type Promotion, replay, targetsFrom } from 'shared';
import { KINDS, type MoveKind } from './analysis/judge';
import type { BoardArrow } from './analysis/guide';
import MoveIcon from './analysis/MoveIcon';
import BoardArrows from './ui/BoardArrows';
import GameIcon from './ui/GameIcon';
import PromotionPicker from './PromotionPicker';
import { coloredPiece, type PieceCode, pieceSrc } from './ui/game-data';
import { playSfx } from './audio/soundManager';
import './ui/board-effects.css';

const SELECTED: CSSProperties = { backgroundColor: 'rgba(255, 213, 74, 0.65)' };
const TARGET: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, rgba(0, 0, 0, 0.3) 22%, transparent 24%)',
};

const PIECES: ChessboardOptions['pieces'] = Object.fromEntries(
  ['w', 'b'].flatMap((side) => ['p', 'n', 'b', 'r', 'q', 'k'].map((type) => [
    side + type.toUpperCase(),
    () => <img className="wcc-piece" src={pieceSrc(`${side}${type}` as PieceCode)} alt="" draggable={false} />,
  ])),
);

type Props = {
  moves: readonly string[];
  /** Thế cờ xuất phát dạng FEN; bỏ trống thì dùng thế cờ tiêu chuẩn. */
  fen?: string;
  orientation: 'white' | 'black';
  /** false khi chưa đến lượt hoặc ván đã xong. */
  enabled: boolean;
  /** Chỉ được gọi với nước hợp lệ; next là danh sách nước đi sau đó. */
  onMove: (next: string[], from: string, to: string, promotion?: Promotion) => void;
  /** Mũi tên gợi ý, dùng khi phân tích hoặc giải puzzle. */
  arrows?: readonly BoardArrow[];
  activeArrow?: string;
  /** Dấu đánh giá trên ô đích của nước vừa đi. */
  lastMoveKind?: MoveKind;
  showCheckmate?: boolean;
  celebrateLastMove?: boolean;
  animateOrientation?: boolean;
};

function squarePosition(square: string, orientation: Props['orientation']): CSSProperties {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const x = orientation === 'white' ? file : 7 - file;
  const y = orientation === 'white' ? 7 - rank : rank;
  return { left: `${(x + 0.5) * 12.5}%`, top: `${(y + 0.5) * 12.5}%` };
}

export default function GameBoard({
  moves, fen, orientation, enabled, onMove, arrows, activeArrow, lastMoveKind, showCheckmate, celebrateLastMove, animateOrientation,
}: Props) {
  const { t } = useLocale();
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const [visibleSide, setVisibleSide] = useState(orientation);
  const turning = !!animateOrientation && visibleSide !== orientation;
  const side = animateOrientation ? visibleSide : orientation;

  useLayoutEffect(() => {
    if (!turning) return;
    const motion = document.documentElement.dataset.motion;
    if (motion === 'reduce' || (motion !== 'full' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)) {
      setVisibleSide(orientation);
      return;
    }
    const fallback = window.setTimeout(() => setVisibleSide(orientation), 300);
    return () => window.clearTimeout(fallback);
  }, [turning, orientation]);

  // Bàn cờ đổi (đối thủ đi, ván mới, đổi bài tập, hết ván) thì bỏ lựa chọn dở dang.
  useEffect(() => {
    setSelected(null);
    setPending(null);
  }, [moves.length, fen, enabled, orientation]);

  let safeMoves = moves;
  let chess: ReturnType<typeof replay>;
  try {
    chess = replay(moves, fen);
  } catch {
    // Nếu component cha đổi FEN khi chưa kịp reset moves trong cùng render, giữ an toàn thay vì làm trắng trang.
    safeMoves = [];
    try {
      chess = replay([], fen);
    } catch {
      chess = replay([]);
    }
  }

  const targets = (square: string) => (enabled ? targetsFrom(safeMoves, square, fen) : []);

  /** Thử đi một nước; trả về true nếu nước đi được chấp nhận. */
  function attempt(from: string, to: string, promotion?: Promotion): boolean {
    setSelected(null);
    if (!enabled || turning) return false;
    if (!promotion && needsPromotion(safeMoves, from, to, fen)) {
      setPending({ from, to });
      return false;
    }
    const next = playMove(safeMoves, from, to, promotion, fen);
    if (next) onMove(next, from, to, promotion);
    return next !== null;
  }

  function onSquareClick({ square }: { square: string }) {
    if (selected && targets(selected).includes(square)) attempt(selected, square);
    else setSelected(square !== selected && targets(square).length ? square : null);
  }

  const squareStyles: Record<string, CSSProperties> = {};
  if (selected) {
    squareStyles[selected] = SELECTED;
    for (const square of targets(selected)) squareStyles[square] = TARGET;
  }

  const lastMove = chess.history({ verbose: true }).at(-1);
  const markMate = showCheckmate && lastMove?.san.endsWith('#');
  const celebrate = celebrateLastMove ?? lastMoveKind === 'brilliant';
  const flashyArrows = new Map<string, BoardArrow>();
  for (const arrow of arrows ?? []) {
    if (!arrow.kind || arrow.kind === 'good') continue;
    if (!flashyArrows.has(arrow.endSquare) || (activeArrow && arrow.id === activeArrow)) {
      flashyArrows.set(arrow.endSquare, arrow);
    }
  }

  return (
    <div className="board" role="group" aria-label={t('chessboard')}>
      <div
        className="wcc-board-motion"
        data-turning={turning || undefined}
        data-orientation={side}
        inert={turning || undefined}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === 'wcc-board-rotate') setVisibleSide(orientation);
        }}
      >
        <Chessboard
          options={{
            position: chess.fen(),
            pieces: PIECES,
            boardOrientation: side,
            squareStyles,
            onSquareClick,
            squareRenderer: ({ square, children }) => {
              const piece = chess.get(square as Parameters<typeof chess.get>[0]);
              const label = piece ? coloredPiece((piece.color + piece.type) as PieceCode, t) : undefined;
              const isLast = square === lastMove?.from || square === lastMove?.to;
              const isLight = (square.charCodeAt(0) + square.charCodeAt(1)) % 2 !== 0;
              return (
                <div
                  aria-label={[t('classicSquare', square), label, square === selected ? t('selected') : undefined].filter(Boolean).join(', ')}
                  className={isLast ? `wcc-last ${isLight ? 'light' : 'dark'}` : undefined}
                  style={{ position: 'relative', width: '100%', height: '100%', ...squareStyles[square] }}
                >
                  {children}
                  {square === lastMove?.to && (markMate ? (
                    <span className="move-mark" role="img" aria-label={t('checkmate')}>
                      <GameIcon name="mate-red" />
                    </span>
                  ) : lastMoveKind && (
                    <span className="move-mark" role="img" aria-label={t(KINDS[lastMoveKind].label)}>
                      <MoveIcon kind={lastMoveKind} />
                    </span>
                  ))}
                  {celebrate && square === lastMove?.to && lastMove && (
                    <span key={lastMove.after} className="wcc-brilliant-land" aria-hidden>
                      <i /><i /><i /><i />
                    </span>
                  )}
                </div>
              );
            },
            onPieceDrop: ({ sourceSquare, targetSquare }) => {
              if (targetSquare === null) return false;
              const moved = attempt(sourceSquare, targetSquare);
              if (
                !moved &&
                enabled &&
                sourceSquare !== targetSquare &&
                !needsPromotion(safeMoves, sourceSquare, targetSquare, fen)
              ) {
                playSfx('illegal');
              }
              return moved;
            },
          }}
        />
        {arrows && <BoardArrows arrows={arrows} orientation={side} activeArrow={activeArrow} />}
        {[...flashyArrows.values()].map((arrow) => (
          <span
            key={`${arrow.startSquare}-${arrow.endSquare}-${arrow.kind}`}
            className="wcc-guide-flair"
            data-kind={arrow.kind}
            data-dimmed={!!activeArrow && activeArrow !== arrow.id || undefined}
            style={{ ...squarePosition(arrow.endSquare, side), color: arrow.color }}
            aria-hidden
          ><i /><i /><i /></span>
        ))}
      </div>
      <PromotionPicker
        side={chess.turn()}
        to={pending?.to}
        onPick={(piece) => {
          if (pending) attempt(pending.from, pending.to, piece);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
