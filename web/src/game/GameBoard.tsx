import { useLocale } from '../i18n/LocaleProvider';
import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import { needsPromotion, playMove, type Promotion, replay, targetsFrom } from 'shared';
import { KINDS, type MoveKind } from '../analysis/judge';
import type { BoardArrow } from '../analysis/guide';
import MoveIcon from '../analysis/MoveIcon';
import BoardArrows from '../ui/BoardArrows';
import GameIcon from '../ui/GameIcon';
import PromotionPicker from './PromotionPicker';
import { AmbientLayer, boardFx, FxLayers, fxAttr, type FxSide, IdleLayer, type Outcome, type SideSkins, useOneShot } from '../ui/board-fx';
import { coloredPiece, type PieceCode } from '../ui/game-data';
import { useSkin } from '../ui/SkinProvider';
import { HORRORFIC } from '../ui/skin';
import { HorrorficBoardArt, HorrorficFrame, HorrorficPiece, horrorficPawnFaces, horrorficWinner } from '../ui/HorrorficArt';
import { playSfx } from '../audio/soundManager';
import '../ui/board-effects.css';

const SELECTED: CSSProperties = { backgroundColor: 'var(--sq-sel)' };
// Ô lát hình của skin (nếu có) phủ lên màu ô; skin vẽ cả bàn thì ô trong suốt (--board-light) để lộ ảnh bàn.
const SQUARE_ART: CSSProperties = { backgroundSize: '100% 100%', imageRendering: 'pixelated' };
const LIGHT_SQUARE: CSSProperties = { ...SQUARE_ART, backgroundColor: 'var(--board-light, var(--sq-light))', backgroundImage: 'var(--sq-light-img, none)' };
const DARK_SQUARE: CSSProperties = { ...SQUARE_ART, backgroundColor: 'var(--board-dark, var(--sq-dark))', backgroundImage: 'var(--sq-dark-img, none)' };
const TARGET: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, var(--target-dot) 22%, transparent 24%)',
};

const boardPieces = (pieceSrc: (code: PieceCode) => string, zombiePawns?: Set<string>): ChessboardOptions['pieces'] => Object.fromEntries(
  ['w', 'b'].flatMap((side) => ['p', 'n', 'b', 'r', 'q', 'k'].map((type) => {
    const code = `${side}${type}` as PieceCode;
    return [side + type.toUpperCase(), ({ square }: { square?: string } = {}) => zombiePawns
      ? <HorrorficPiece code={code} zombie={!!square && zombiePawns.has(square)} className="wcc-piece" />
      : <img className="wcc-piece" src={pieceSrc(code)} alt="" draggable={false} />];
  })),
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
  /** Skin per side when the opponent's skin is shown; a missing side uses your own skin. */
  sideSkins?: SideSkins;
  /** Result for the side at the bottom; without it, checkmate and draws are read from the position. */
  result?: Outcome;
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
  sideSkins, result,
}: Props) {
  const { t } = useLocale();
  const { pieceSrc, skin } = useSkin();
  const horrorfic = skin.id === HORRORFIC;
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

  // A move effect plays only when one move is added, not when a game loads or a review steps back.
  const seenLength = useRef(moves.length);
  const [moveToken, setMoveToken] = useState<number | null>(null);
  useEffect(() => {
    if (moves.length === seenLength.current + 1) setMoveToken((token) => (token ?? 0) + 1);
    seenLength.current = moves.length;
  }, [moves.length]);
  const landing = useOneShot(moveToken);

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
  const pieces = useMemo(() => {
    if (!horrorfic) return boardPieces(pieceSrc);
    const history = chess.history({ verbose: true });
    return boardPieces(pieceSrc, horrorficPawnFaces(history[0]?.before ?? chess.fen(), history));
  }, [pieceSrc, horrorfic, fen, safeMoves]);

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
  const you: FxSide = side === 'white' ? 'w' : 'b';
  const kingOf = (color: FxSide) => chess.board().flat().find((p) => p?.type === 'k' && p.color === color)?.square;
  const outcome = result ?? (chess.isCheckmate() ? (chess.turn() === you ? 'lose' : 'win') : chess.isGameOver() ? 'draw' : undefined);
  const resultSquare = outcome ? kingOf(you) : undefined;
  const checkedKing = chess.inCheck() ? kingOf(chess.turn()) : undefined;
  const matedKing = chess.isCheckmate() ? checkedKing : undefined;
  const fxBySquare = boardFx({
    own: skin.id,
    sideSkins,
    landed: landing && lastMove
      ? { to: lastMove.to, side: lastMove.color, capture: !!lastMove.captured, promote: !!lastMove.promotion }
      : null,
    check: checkedKing ? { square: checkedKing, by: chess.turn() === 'w' ? 'b' : 'w' } : null,
    mate: matedKing ? { square: matedKing, side: chess.turn() } : null,
    judgement: lastMove && lastMoveKind && !markMate ? { square: lastMove.to, kind: lastMoveKind } : null,
    result: outcome && resultSquare ? { square: resultSquare, outcome } : null,
  });
  const flashyArrows = new Map<string, BoardArrow>();
  for (const arrow of arrows ?? []) {
    if (!arrow.kind || arrow.kind === 'good') continue;
    if (!flashyArrows.has(arrow.endSquare) || (activeArrow && arrow.id === activeArrow)) {
      flashyArrows.set(arrow.endSquare, arrow);
    }
  }

  const board = (
      <div
        className="wcc-board-motion"
        data-horrorfic={horrorfic || undefined}
        data-turning={turning || undefined}
        data-orientation={side}
        inert={turning || undefined}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === 'wcc-board-rotate') setVisibleSide(orientation);
        }}
      >
        {horrorfic && <HorrorficBoardArt side={you} winner={horrorficWinner(outcome, you)} />}
        <Chessboard
          options={{
            position: chess.fen(),
            pieces,
            boardOrientation: side,
            ...(horrorfic ? { animationDurationInMs: 180 } : {}),
            squareStyles,
            lightSquareStyle: LIGHT_SQUARE,
            darkSquareStyle: DARK_SQUARE,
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
                  data-fx={fxAttr(fxBySquare[square])}
                  style={{ position: 'relative', width: '100%', height: '100%', ...squareStyles[square] }}
                >
                  <FxLayers effects={fxBySquare[square]} moveToken={moveToken} slide={lastMove?.promotion && square === lastMove.to ? { ...lastMove, facing: you } : undefined} />
                  {piece && <IdleLayer skin={sideSkins?.[piece.color] ?? skin.id} />}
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
        <AmbientLayer skin={skin.id} />
      </div>
  );

  return (
    <div className="board" role="group" aria-label={t('chessboard')}>
      {horrorfic ? <div className="wc-horror-classic-frame">{board}<HorrorficFrame /></div> : board}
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
