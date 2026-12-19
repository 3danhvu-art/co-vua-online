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
import { useBoardMouseDrag } from './useBoardMouseDrag';
import { AmbientLayer, boardFx, FxLayers, fxAttr, type FxSide, IdleLayer, type Outcome, type SideSkins, useOneShot } from '../ui/board-fx';
import { coloredPiece, pieceSrcFor, type PieceCode } from '../ui/game-data';
import { usePartAttrs, useSkin } from '../ui/SkinProvider';
import { HORRORFIC, NGUYET_NHAT, SKINS } from '../ui/skin';
import { MinimalistIdleArt } from '../ui/skins/MinimalistIdleArt';
import { MinimalistTrail, useMinimalistShot } from '../ui/skins/MinimalistTrail';
import { quietTrail } from '../ui/skins/minimalist-trail-shape';

import { HorrorficBoardArt, HorrorficFrame, HorrorficPiece, horrorficPawnFaces } from '../ui/HorrorficArt';
import { HorrorficOutcome, HorrorficPieceEvent, horrorficSprite, useHorrorficPreferences, useHorrorficResult, useHorrorficWarmup, winnerOf,
  type HorrorficArrival, type HorrorficMatch } from '../ui/horrorfic-fx';
import { NGUYET_SLIDE_MS, NguyetEvent, NguyetPiece, nguyetCue, useNguyetShot, useNguyetWarmup } from '../ui/nguyet-fx';
import { HorrorficSceneAccent, type HorrorficEnvironmentProps } from '../ui/HorrorficEnvironment';
import { playSfx } from '../audio/soundManager';
import '../ui/board-effects.css';

const SELECTED: CSSProperties = { backgroundColor: 'var(--sq-sel)' };
// Ô lát hình của skin (nếu có) phủ lên màu ô; skin vẽ cả bàn thì ô trong suốt (--board-light) để lộ ảnh bàn.
const minimalistSprite = pieceSrcFor(SKINS.minimalist);
const SQUARE_ART: CSSProperties = { backgroundSize: '100% 100%', imageRendering: 'pixelated' };
const LIGHT_SQUARE: CSSProperties = { ...SQUARE_ART, backgroundColor: 'var(--board-light, var(--sq-light))', backgroundImage: 'var(--sq-light-img, none)' };
const DARK_SQUARE: CSSProperties = { ...SQUARE_ART, backgroundColor: 'var(--board-dark, var(--sq-dark))', backgroundImage: 'var(--sq-dark-img, none)' };
const TARGET: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, var(--target-dot) 22%, transparent 24%)',
};

const boardPieces = (pieceSrc: (code: PieceCode) => string, zombiePawns: Set<string> | undefined, motion: boolean, pausedAt: string | undefined,
  pieceSkins: SideSkins, nguyetMotion: boolean, nguyetPaused: string | undefined,
  miniMotion: boolean, miniPaused: string | undefined, currentlyMoving: string | undefined): ChessboardOptions['pieces'] => Object.fromEntries(
  ['w', 'b'].flatMap((side) => ['p', 'n', 'b', 'r', 'q', 'k'].map((type) => {
    const code = `${side}${type}` as PieceCode;
    return [side + type.toUpperCase(), ({ square }: { square?: string } = {}) => pieceSkins[side as FxSide] === NGUYET_NHAT
      ? <NguyetPiece code={code} square={square} motion={nguyetMotion && square !== nguyetPaused} className="wcc-piece" />
      : pieceSkins[side as FxSide] === 'minimalist'
      ? <MinimalistIdleArt sprite={code} src={minimalistSprite(code)} square={square} className="wcc-piece"
          active={miniMotion && square !== miniPaused && square !== currentlyMoving} />
      : zombiePawns
      ? <HorrorficPiece code={code} zombie={!!square && zombiePawns.has(square)} motion={motion && square !== pausedAt} square={square} className="wcc-piece" />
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
  horrorficMatch?: HorrorficMatch;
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
  sideSkins, result, horrorficMatch,
}: Props) {
  const { t } = useLocale();
  const { pieceSrc, parts } = useSkin();
  // Phần bộ quân: hình và hiệu ứng của quân. Phần bàn: ô, cảnh bàn, chiến thắng của bàn. Phần khung: khung.
  const skin = parts.pieces;
  const boardSkin = parts.board.id;
  const boardAttrs = usePartAttrs(parts.board);
  const frameAttrs = usePartAttrs(parts.frame);
  const horrorfic = boardSkin === HORRORFIC;
  const horrorficPieces = skin.id === HORRORFIC;
  const horrorficSkin = horrorfic || horrorficPieces || sideSkins?.w === HORRORFIC || sideSkins?.b === HORRORFIC;
  const whiteSkin = sideSkins?.w ?? skin.id;
  const blackSkin = sideSkins?.b ?? skin.id;
  const nguyet = whiteSkin === NGUYET_NHAT || blackSkin === NGUYET_NHAT;
  const minimalist = whiteSkin === 'minimalist' || blackSkin === 'minimalist';
  const prefs = useHorrorficPreferences(horrorficSkin || nguyet || minimalist);
  useNguyetWarmup(nguyet && prefs.motion && !horrorficMatch?.review && !horrorficMatch?.historical);
  useHorrorficWarmup(horrorficSkin && prefs.motion && !horrorficMatch?.review);
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string; mouse: boolean } | null>(null);
  const [mouseMoves, setMouseMoves] = useState<readonly string[]>();
  const [handMoves, setHandMoves] = useState<readonly string[]>();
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

  // A stable prefix, not merely a move count change, identifies an actual arriving move.
  const seen = useRef({ moves, key: horrorficMatch?.key, fen });
  const sameSeries = seen.current.key === horrorficMatch?.key && seen.current.fen === fen;
  const freshMove = sameSeries && moves.length === seen.current.moves.length + 1 && seen.current.moves.every((m, i) => m === moves[i]);
  const nextToken = useRef(0);
  const [arrivalToken, setArrivalToken] = useState<{ id: number; moves: readonly string[] } | null>(null);
  useEffect(() => {
    const before = seen.current;
    const sameGame = before.key === horrorficMatch?.key && before.fen === fen;
    if (sameGame && moves.length === before.moves.length + 1 && before.moves.every((m, i) => m === moves[i])) {
      setArrivalToken({ id: ++nextToken.current, moves });
    } else if (!sameGame || before.moves.length !== moves.length || before.moves.some((m, i) => m !== moves[i])) {
      setArrivalToken(null);
    }
    seen.current = { moves, key: horrorficMatch?.key, fen };
  }, [moves, fen, horrorficMatch?.key]);
  const samePosition = arrivalToken?.moves.length === moves.length && arrivalToken.moves.every((m, i) => m === moves[i]);
  const moveToken = samePosition ? arrivalToken?.id : null;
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
  const history = chess.history({ verbose: true });
  const firstFen = history[0]?.before ?? chess.fen();
  const zombiePawns = useMemo(() => horrorficSkin ? horrorficPawnFaces(firstFen, history) : undefined,
    [horrorficSkin, firstFen, safeMoves]);

  const targets = (square: string) => (enabled ? targetsFrom(safeMoves, square, fen) : []);

  /** Thử đi một nước; trả về true nếu nước đi được chấp nhận. */
  function attempt(from: string, to: string, promotion?: Promotion, mouse = false, hand = mouse): boolean {
    setSelected(null);
    if (!enabled || turning || from === to) return false;
    if (!promotion && needsPromotion(safeMoves, from, to, fen)) {
      setPending({ from, to, mouse });
      return false;
    }
    const next = playMove(safeMoves, from, to, promotion, fen);
    if (!next) {
      playSfx('illegal');
      return false;
    }
    if (mouse) setMouseMoves(next);
    if (hand && minimalist) setHandMoves(next);
    onMove(next, from, to, promotion);
    return true;
  }

  const interactive = enabled && !turning && !pending;
  const mouse = useBoardMouseDrag(side + chess.fen(), interactive, (from, to) => attempt(from, to, undefined, true));

  function onSquareClick({ square }: { square: string }) {
    const ownPiece = chess.get(square as Parameters<typeof chess.get>[0])?.color === chess.turn();
    if (selected && !ownPiece) attempt(selected, square);
    else setSelected(square !== selected && targets(square).length ? square : null);
  }

  const squareStyles: Record<string, CSSProperties> = {};
  if (selected) {
    squareStyles[selected] = SELECTED;
    for (const square of targets(selected)) squareStyles[square] = TARGET;
  }

  const lastMove = history.at(-1);
  const markMate = showCheckmate && lastMove?.san.endsWith('#');
  const celebrate = celebrateLastMove ?? lastMoveKind === 'brilliant';
  const you: FxSide = side === 'white' ? 'w' : 'b';
  const kingOf = (color: FxSide) => chess.board().flat().find((p) => p?.type === 'k' && p.color === color)?.square;
  const outcome = result ?? (chess.isCheckmate() ? (chess.turn() === you ? 'lose' : 'win') : chess.isGameOver() ? 'draw' : undefined);
  const resultSquare = outcome ? kingOf(you) : undefined;
  const checkedKing = chess.inCheck() ? kingOf(chess.turn()) : undefined;
  const matedKing = chess.isCheckmate() ? checkedKing : undefined;
  const arrival: HorrorficArrival | undefined =
    prefs.motion && !horrorficMatch?.review && !horrorficMatch?.historical && landing && lastMove && moveToken != null &&
    (sideSkins?.[lastMove.color] ?? skin.id) === HORRORFIC
    ? {
        token: moveToken,
        from: lastMove.from,
        to: lastMove.to,
        sprite: horrorficSprite(`${lastMove.color}${lastMove.piece}` as PieceCode,
          lastMove.piece === 'p' && (lastMove.promotion
            ? horrorficPawnFaces(firstFen, history.slice(0, -1)).has(lastMove.from)
            : !!zombiePawns?.has(lastMove.to))),
        target: lastMove.promotion ? `${lastMove.color}${lastMove.promotion}` as PieceCode : undefined,
        capture: !!lastMove.captured,
        check: !!checkedKing,
      } : undefined;
  const resultFx = useHorrorficResult({
    active: horrorfic, contract: horrorficMatch, inferred: winnerOf(outcome, you), perspective: you,
    motion: prefs.motion, settleMs: lastMove?.promotion ? 1200 : lastMove?.captured ? 1180 : lastMove ? 180 : 0,
  });
  const landingLocked = resultFx.historical || horrorficMatch?.review;
  const quietMove = arrival && !lastMove?.isKingsideCastle() && !lastMove?.isQueensideCastle() && !arrival.capture && !arrival.target && !arrival.check
    ? { id: `${resultFx.matchKey}:${arrival.token}`, to: arrival.to } : undefined;
  const env: HorrorficEnvironmentProps = {
    facing: you, mode: prefs.mode, motion: prefs.motion && !landingLocked, matchKey: resultFx.matchKey,
    result: prefs.enabled && !landingLocked && resultFx.phase !== 'waiting' ? (resultFx.winner === null ? 'draw' : resultFx.winner) : undefined,
    outcome: resultFx.outcome, opening: resultFx.opening, quietMove,
    lastMoveId: moveToken != null ? `${resultFx.matchKey}:${moveToken}` : undefined, busy: !!(landing || checkedKing || landingLocked || turning),
  };
  const nguyetShot = useNguyetShot(moveToken != null && lastMove && (lastMove.color === 'w' ? whiteSkin : blackSkin) === NGUYET_NHAT
    ? nguyetCue({
        token: moveToken, from: lastMove.from, to: lastMove.to,
        source: `${lastMove.color}${lastMove.piece}`,
        destination: `${lastMove.color}${lastMove.promotion ?? lastMove.piece}` as PieceCode,
        capture: !!lastMove.captured, promote: !!lastMove.promotion, travelMs: moves === mouseMoves ? 0 : NGUYET_SLIDE_MS,
      }) : undefined, prefs.motion && !landingLocked);
  // Native click motion is bypassed on this single confirmed cue only; captures,
  // castling, replay and all other skins retain their existing board behavior.
  const miniCandidate = quietTrail(lastMove && sameSeries && (freshMove || samePosition) ? {
    id: `${horrorficMatch?.key ?? ''}:${freshMove ? nextToken.current + 1 : moveToken}`,
    from: lastMove.from, to: lastMove.to, sprite: `${lastMove.color}${lastMove.piece}`,
    handDrop: handMoves?.length === moves.length && handMoves.every((move, i) => move === moves[i]),
  } : undefined, !!lastMove && (lastMove.color === 'w' ? whiteSkin : blackSkin) === 'minimalist' &&
    !lastMove.captured && !lastMove.promotion && !lastMove.isKingsideCastle() && !lastMove.isQueensideCastle() &&
    !checkedKing && !outcome && !landingLocked);
  const [activeTrail, endTrail] = useMinimalistShot(miniCandidate, prefs.motion && !turning, you);
  const kingSquare = kingOf(you);
  const pieces = useMemo(() => boardPieces(pieceSrc, horrorficPieces ? zombiePawns : undefined,
    prefs.motion && !landingLocked && resultFx.outcome === undefined, arrival?.to,
    { w: whiteSkin, b: blackSkin }, prefs.motion && !landingLocked && !outcome, nguyetShot?.to,
    prefs.motion && !landingLocked && !outcome && !turning,
    activeTrail?.to, landing ? lastMove?.to : undefined),
    [pieceSrc, horrorficPieces, zombiePawns, prefs.motion, landingLocked, resultFx.outcome, arrival?.to,
      whiteSkin, blackSkin, outcome, nguyetShot?.to, activeTrail?.to, landing, lastMove?.to, turning]);
  const renderResult = (under: boolean) => horrorfic && prefs.enabled &&
    <HorrorficOutcome result={resultFx} square={kingSquare} perspective={you} facing={you} motion={prefs.motion && !landingLocked} under={under} />;
  const fxBySquare = boardFx({
    own: skin.id,
    board: boardSkin,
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
        {...mouse}
        {...boardAttrs}
        className="wcc-board-motion"
        data-horrorfic={horrorfic || undefined}
        data-minimalist={parts.frame.id === 'minimalist' || undefined}
        data-turning={turning || undefined}
        data-orientation={side}
        inert={turning || undefined}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === 'wcc-board-rotate') setVisibleSide(orientation);
        }}
      >
        {horrorfic && <HorrorficBoardArt env={env} />}
        {renderResult(true)}
        <Chessboard
          options={{
            position: chess.fen(),
            pieces,
            boardOrientation: side,
            allowDragging: interactive,
            // A hand drag has already arrived. Preserve the upstream instant placement,
            // then start Nguyệt Nhật on the destination rather than replaying a flight.
            showAnimations: !(miniCandidate && prefs.motion && !turning),
            animationDurationInMs: moves === mouseMoves ? 0 : horrorficPieces ? 180 : nguyet ? (prefs.motion ? NGUYET_SLIDE_MS : 0) : undefined,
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
                  data-outcome-king={horrorfic && square === kingSquare || undefined}
                  style={{ position: 'relative', width: '100%', height: '100%', ...squareStyles[square] }}
                >
                  <FxLayers effects={fxBySquare[square]} moveToken={moveToken} />
                  {arrival && square === arrival.to && <HorrorficPieceEvent key={`shot:${arrival.token}`} arrival={arrival} facing={you} />}
                  {arrival && !arrival.capture && !arrival.target && arrival.from !== arrival.to && square === arrival.from &&
                    <HorrorficPieceEvent key={`origin:${arrival.token}`} arrival={arrival} facing={you} origin />}
                  {nguyetShot && square === nguyetShot.to && <NguyetEvent key={`nguyet:${nguyetShot.token}`} shot={nguyetShot} facing={you} />}
                  {nguyetShot?.type === 'move' && square === nguyetShot.from &&
                    <NguyetEvent key={`nguyet-origin:${nguyetShot.token}`} shot={nguyetShot} facing={you} origin />}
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
            onPieceDrop: ({ sourceSquare, targetSquare }) =>
              targetSquare !== null && attempt(sourceSquare, targetSquare, undefined, false, true),
          }}
        />
        {activeTrail && <MinimalistTrail key={activeTrail.id} cue={activeTrail} facing={you} classic
          onDone={endTrail} />}
        {renderResult(false)}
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
        <AmbientLayer skin={boardSkin} />
      </div>
  );

  return (
    <div {...frameAttrs} className="board" role="group" aria-label={t('chessboard')}>
      {parts.frame.id === HORRORFIC ? <div className="wc-horror-classic-frame">{board}<HorrorficFrame env={env} /><HorrorficSceneAccent {...env} /></div> : board}
      <PromotionPicker
        side={chess.turn()}
        to={pending?.to}
        onPick={(piece) => {
          if (pending) attempt(pending.from, pending.to, piece, pending.mouse);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
