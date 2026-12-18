import { playSfx } from '../audio/soundManager';
import { useLocale } from '../i18n/LocaleProvider';
/**
 * Pixel board view: top-down 8x8, whole-number sprite scale, click-click and drag-drop.
 * Presentational: the parent owns the rules and passes pieces, targets and the last move.
 */
import { type CSSProperties, type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePixelBoardDrag } from './usePixelBoardDrag';
import type { MoveKind } from '../analysis/judge';
import { AmbientLayer, boardFx, FxLayers, fxAttr, IdleLayer, type Outcome, type SideSkins, useOneShot } from './board-fx';
import { type AbilityCode, AbilityBadges, type BadgeState, coloredPiece, pieceSrcFor, type PieceCode, type Side } from './game-data';
import { usePartAttrs, useSkin } from './SkinProvider';
import { HORRORFIC, NGUYET_NHAT, SKINS } from './skin';
import { MinimalistIdleArt } from './skins/MinimalistIdleArt';
import { MinimalistTrail, useMinimalistShot } from './skins/MinimalistTrail';
import { quietTrail, trailClearOfFog } from './skins/minimalist-trail-shape';
import { HorrorficBoardArt, HorrorficFrame, HorrorficPiece } from './HorrorficArt';
import { HorrorficOutcome, HorrorficPieceEvent, horrorficSprite, useHorrorficPreferences, useHorrorficResult, useHorrorficWarmup, winnerOf,
  type HorrorficArrival, type HorrorficMatch, type HorrorficSprite } from './horrorfic-fx';
import { NguyetEvent, NguyetPiece, nguyetCue, useNguyetShot, useNguyetWarmup } from './nguyet-fx';
import { HorrorficSceneAccent, type HorrorficEnvironmentProps } from './HorrorficEnvironment';
import { PieceCounterCorner, PieceCounterTooltip, type PieceCounterMap } from './PieceCounters';
import './board.css';
import './board-effects.css';

export type Effect = 'lava' | 'ice' | 'portal' | 'wall' | 'chill' | 'carpet' | 'quake' | 'hole';
export type MoveFx = { id: number; from: string; to: string; capture: boolean; check: string | null; promote?: boolean; sourceSprite?: HorrorficSprite; quiet?: boolean; trailSprite?: PieceCode };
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
  /** Per square, the state of each badge (dim / struck through); absent = shown normally. */
  badgeStates?: Partial<Record<string, Partial<Record<AbilityCode, BadgeState>>>>;
  /** Right click (long press on touch) on a square; when set, the browser menu is suppressed. */
  onAltSquare?: (square: string) => void;
  /** Squares whose piece may be picked up now. */
  canDrag?: (square: string) => boolean;
  /** A position/context change cancels any held pointer before the next frame. */
  dragContext?: object;
  onDragStart?: (square: string) => void;
  /** Check the actual source and target even when React has not painted target dots yet. */
  canDrop?: (from: string, to: string) => boolean;
  onSquare?: (square: string) => void;
  onSquareInspect?: (square: string) => void;
  onSquarePreview?: (square: string | null) => void;
  onMove?: (from: string, to: string) => void;
  fx?: MoveFx | null;
  floats?: readonly FloatText[];
  /** Small corner tag on a square, e.g. how many moves a slowed piece has left. */
  tags?: Partial<Record<string, { text: string; label: string }>>;
  pieceCounters?: PieceCounterMap;
  counterOcclusions?: ReadonlySet<string>;
  counterInspectionBlocked?: boolean;
  showCoords?: boolean;
  label?: string;
  /** Skin per side when the opponent's skin is shown; a missing side uses your own skin. */
  sideSkins?: SideSkins;
  /** Board skin when the shop showcases a skin without equipping it. */
  showcaseSkin?: string;
  zombiePawns?: ReadonlySet<string>;
  /** Move judgement on the board, only while it is shown to the player. */
  judgement?: { square: string; kind: MoveKind } | null;
  /** Game result for `resultSide`, drawn on that side's King. */
  result?: Outcome | null;
  /** Side the result belongs to; defaults to the side at the bottom of the board. */
  resultSide?: Side;
  horrorficMatch?: HorrorficMatch;
  /** Side that is checkmated; its King gets the `mate` effect in that side's skin. */
  mated?: Side | null;
  /** Lớp vẽ thêm trong khung bàn, sau lưới ô (VFX của Weird). */
  overlay?: ReactNode;
  /** Ô phủ sương (Sương Mù của Weird): thin = sương của mình (vẫn thấy quân), thick = sương của đối thủ. */
  fog?: Partial<Record<string, 'thin' | 'thick'>>;
  /** Bóng giả (Lượt Ma của Weird): quân vẽ mờ trên ô trống, chỉ chủ thấy. */
  ghosts?: Partial<Record<string, PieceCode>>;
  dragGhosts?: boolean;
  /** Ô bước 1 đã ghim khi đang nhắm lá bài 2 bước. */
  pickedSquares?: readonly string[];
};

const FILES = 'abcdefgh';
const minimalistSprite = pieceSrcFor(SKINS.minimalist);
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
  effects = {}, abilities = {}, badgeStates = {}, onAltSquare, canDrag = () => false, dragContext, onDragStart, canDrop, onSquare, onMove, fx = null, floats = [], tags = {}, pieceCounters, counterOcclusions, counterInspectionBlocked = false, showCoords = true,
  label, onSquareInspect, onSquarePreview, sideSkins, showcaseSkin, zombiePawns, judgement = null, result = null, resultSide = orientation, mated = null, overlay, fog = {}, ghosts = {}, dragGhosts = false, pickedSquares = [], horrorficMatch,
}: Props) {
  const { t } = useLocale();
  const { parts } = useSkin();
  // Phần bộ quân: hình quân và hiệu ứng của quân. Phần bàn: ô, cảnh bàn, chiến thắng của bàn. Phần khung: khung.
  const own = showcaseSkin ?? parts.pieces.id;
  const boardSkin = showcaseSkin ?? parts.board.id;
  const frameSkin = showcaseSkin ?? parts.frame.id;
  const boardAttrs = usePartAttrs(showcaseSkin ? parts.background : parts.board);
  const frameAttrs = usePartAttrs(showcaseSkin ? parts.background : parts.frame);
  const horrorfic = boardSkin === HORRORFIC;
  const horrorficPieces = own === HORRORFIC;
  const horrorficFrame = frameSkin === HORRORFIC;
  const landing = useOneShot(fx?.id);
  const kingOf = (side: Side) => Object.keys(pieces).find((sq) => pieces[sq] === `${side}k`);
  const mover = fx ? pieces[fx.to]?.[0] as Side | undefined : undefined;
  const checkedKing = fx?.check ? pieces[fx.check] : undefined;
  const perspectiveKing = kingOf(resultSide);
  const resultSquare = result ? perspectiveKing : undefined;
  const whiteSkin = sideSkins?.w ?? own;
  const blackSkin = sideSkins?.b ?? own;
  const nguyet = whiteSkin === NGUYET_NHAT || blackSkin === NGUYET_NHAT;
  const minimalist = whiteSkin === 'minimalist' || blackSkin === 'minimalist';
  const prefs = useHorrorficPreferences(horrorfic || horrorficPieces || horrorficFrame || sideSkins?.w === HORRORFIC || sideSkins?.b === HORRORFIC || nguyet || minimalist || !!pieceCounters);
  useNguyetWarmup(nguyet && prefs.motion && !horrorficMatch?.review && !horrorficMatch?.historical);
  useHorrorficWarmup((horrorfic || horrorficPieces) && prefs.motion && !horrorficMatch?.review);
  const resultFx = useHorrorficResult({
    active: horrorfic, contract: horrorficMatch, inferred: winnerOf(result, resultSide), perspective: resultSide,
    motion: prefs.motion, settleMs: fx?.promote ? 1200 : fx?.capture ? 1180 : fx ? 180 : 0,
  });
  const viewing = resultFx.historical || horrorficMatch?.review;
  const winner = resultFx.winner === null ? 'draw' : resultFx.winner;
  const landedPiece = fx ? pieces[fx.to] : undefined;
  const arrival: HorrorficArrival | undefined =
    prefs.motion && !viewing && landing && fx && landedPiece && mover && fog[fx.to] !== 'thick' &&
      (sideSkins?.[mover] ?? own) === HORRORFIC
    ? { token: fx.id, from: fx.from, to: fx.to,
        sprite: fx.sourceSprite ?? (fx.promote
          ? horrorficSprite(`${mover}p`, zombiePawns?.has(fx.from) ?? fx.from[0] >= 'e')
          : horrorficSprite(landedPiece, zombiePawns?.has(fx.to) ?? fx.to[0] >= 'e')),
        target: fx.promote ? landedPiece : undefined, capture: fx.capture, check: !!fx.check }
    : undefined;
  const nguyetShot = useNguyetShot(fx && landedPiece && mover &&
    (mover === 'w' ? whiteSkin : blackSkin) === NGUYET_NHAT
    ? nguyetCue({ token: fx.id, from: fx.from, to: fx.to, source: fx.sourceSprite, destination: landedPiece, capture: fx.capture, promote: fx.promote })
    : undefined, prefs.motion && !viewing && !!fx && fog[fx.to] !== 'thick' && fog[fx.from] !== 'thick');
  const quietMove = arrival && fx?.quiet !== false && !arrival.capture && !arrival.target && !arrival.check
    ? { id: `${resultFx.matchKey}:${arrival.token}`, to: arrival.to } : undefined;
  const env: HorrorficEnvironmentProps = {
    facing: orientation, mode: prefs.mode, motion: prefs.motion && !viewing, matchKey: resultFx.matchKey,
    result: prefs.enabled && !viewing && resultFx.phase !== 'waiting' ? winner : undefined,
    lastMoveId: fx ? `${resultFx.matchKey}:${fx.id}` : undefined,
    outcome: resultFx.outcome, opening: resultFx.opening, quietMove, busy: !!(landing || fx?.check || viewing),
  };
  const renderResult = (under: boolean) => horrorfic && prefs.enabled &&
    <HorrorficOutcome result={resultFx} square={perspectiveKing} perspective={resultSide} facing={orientation} motion={prefs.motion && !viewing} under={under} />;
  const matedSquare = mated ? kingOf(mated) : undefined;
  const fxBySquare = boardFx({
    own,
    board: boardSkin,
    sideSkins,
    landed: landing && fx && mover ? { to: fx.to, side: mover, capture: fx.capture, promote: !!fx.promote } : null,
    check: fx?.check && checkedKing ? { square: fx.check, by: checkedKing[0] === 'w' ? 'b' : 'w' } : null,
    mate: mated && matedSquare ? { square: matedSquare, side: mated } : null,
    judgement,
    result: result && resultSquare ? { square: resultSquare, outcome: result } : null,
  });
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
  const [counterInspect, setCounterInspect] = useState<{ square: string; via: "hover" | "focus" | "touch" } | null>(null);
  const counterPointer = useRef<string | undefined>(undefined);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dragDrop = useRef<{ from: string; to: string; before: typeof pieces; at: number } | undefined>(undefined);
  const drag = usePixelBoardDrag({
    context: dragContext, orientation, canDrag,
    canDrop: canDrop ?? ((_from, to) => targets.includes(to) || captures.includes(to) || abilityTargets.includes(to)),
    onLift: (square) => {
      setCounterInspect(null);
      if (selected !== square) (onDragStart ?? onSquare)?.(square);
    },
    onDrop: (from, to) => {
      setCounterInspect(null);
      if (minimalist) dragDrop.current = { from, to, before: pieces, at: performance.now() };
      onMove?.(from, to);
    },
    onIllegalDrop: () => playSfx('illegal'),
  });

  const disclosed = fx?.trailSprite ?? (showcaseSkin ? landedPiece : undefined);
  const hand = dragDrop.current;
  const handDrop = !!fx && hand?.from === fx.from && hand.to === fx.to && hand.before[fx.from] === disclosed &&
    !pieces[fx.from] && performance.now() - hand.at < 700;
  const miniCandidate = quietTrail(fx && disclosed && trailClearOfFog(fx.from, fx.to, disclosed, fog) ? {
    id: `${resultFx.matchKey}:${fx.id}`, from: fx.from, to: fx.to, sprite: disclosed, handDrop,
  } : undefined, !!mover && (mover === 'w' ? whiteSkin : blackSkin) === 'minimalist' &&
    !!fx && !fx.capture && !fx.promote && !fx.check && fx.quiet !== false && !viewing && !result &&
    disclosed === landedPiece);
  const [activeTrail, endTrail] = useMinimalistShot(miniCandidate, prefs.motion && !drag.dragSquare, orientation);
  const fullPlacement = !!(fx?.promote || fx?.capture || (mover && (mover === 'w' ? whiteSkin : blackSkin) === HORRORFIC));
  const naturalSlide = useOneShot(pieceCounters && fx?.id, fullPlacement ? 1200 : 180);
  const countersAt = (sq: string) => pieces[sq] && fog[sq] !== 'thick' ? pieceCounters?.[sq] : undefined;
  const counterRaised = (sq: string) => drag.dragSquare === sq || (prefs.motion && !viewing && (
    (naturalSlide && fx?.to === sq) || activeTrail?.to === sq || nguyetShot?.to === sq || counterOcclusions?.has(sq)
  ));
  const inspectSquare = counterInspect?.square;
  const inspectCounters = inspectSquare ? countersAt(inspectSquare) : undefined;
  const inspectBlocked = counterInspectionBlocked || !!drag.dragSquare
    || (inspectSquare !== undefined && (!!counterRaised(inspectSquare) || !inspectCounters?.length));

  useLayoutEffect(() => { setCounterInspect(null); }, [dragContext, orientation, fx?.id]);
  useLayoutEffect(() => {
    if (inspectBlocked) setCounterInspect(null);
  }, [inspectBlocked]);
  useEffect(() => {
    if (!inspectSquare) return;
    const dismiss = () => setCounterInspect(null);
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') dismiss(); };
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !refs.current[inspectSquare]?.contains(event.target)) dismiss();
    };
    const modal = () => { if (document.querySelector('dialog[open], [aria-modal="true"]')) dismiss(); };
    const observer = new MutationObserver(modal);
    observer.observe(document.body, { subtree:true, attributes:true, attributeFilter:['open','aria-modal'], childList:true });
    modal();
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('keydown',escape);
    window.addEventListener('blur',dismiss);
    return () => {
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('keydown',escape);
      window.removeEventListener('blur',dismiss);
      observer.disconnect();
    };
  }, [inspectSquare]);

  const visibleSprite = (piece: PieceCode) =>
    (piece[0] === 'w' ? whiteSkin : blackSkin) === 'minimalist' ? minimalistSprite(piece) : pieceSrc(piece);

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


  return (
    <>
    <div className="wcb-frame" {...frameAttrs} data-horrorfic={horrorficFrame || undefined} data-board-horrorfic={horrorfic || undefined} data-minimalist={frameSkin === 'minimalist' || undefined}>
      <div
        {...boardAttrs}
        className="wcb"
        onPointerLeave={() => {
          setCounterInspect(old => old?.via === 'hover' ? null : old);
          onSquarePreview?.(null);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setCounterInspect(null);
            onSquarePreview?.(null);
          }
        }}
        role="grid"
        aria-label={label ?? t('chessboard')}
      >
        {horrorfic && <HorrorficBoardArt env={env} />}
        {renderResult(true)}
        {squares.map((sq) => {
          const { col, row } = coords(sq, orientation);
          const light = (col + row) % 2 === 0;
          const piece = pieces[sq];
          const phantom = ghosts[sq];
          const counters = countersAt(sq);
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const isTarget = targets.includes(sq);
          const isCapture = captures.includes(sq);
          const isAbility = abilityTargets.includes(sq);
          const effect = effects[sq];
          const landingMove = landing && fx?.to === sq && !(miniCandidate?.to === sq && (prefs.motion || miniCandidate.handDrop)) ? fx : null;
          const slide = landingMove ? (() => {
            const from = coords(landingMove.from, orientation);
            return { '--dx': from.col - col, '--dy': from.row - row } as CSSProperties;
          })() : undefined;
          const cls = [
            'wcb-sq', light ? 'l' : 'd', isLast && 'last', selected === sq && 'sel',
            isTarget && 'tgt', isCapture && 'cap', isAbility && 'abt', fx?.check === sq && 'check',
            pickedSquares.includes(sq) && 'card-picked',
            drag.dragSquare === sq && 'lifted-away',
          ].filter(Boolean).join(' ');
          const pieceSkin = piece?.[0] === 'w' ? whiteSkin : blackSkin;
          const name = piece ? coloredPiece(piece, t) : '';
          const zombie = zombiePawns?.has(sq) ?? sq[0] >= 'e';
          return (
            <button
              key={sq}
              ref={(el) => void (refs.current[sq] = el)}
              type="button"
              role="gridcell"
              className={cls}
              data-sq={sq}
              data-fx={fxAttr(fxBySquare[sq])}
              data-outcome-king={horrorfic && sq === perspectiveKing || undefined}
              tabIndex={sq === focus ? 0 : -1}
              aria-label={[sq, name, effect && t(EFFECT_NAME[effect]), fog[sq] && t(fog[sq] === 'thin' ? 'cards.fog' : 'cards.fogThick'), phantom && t('cards.ghostOf', coloredPiece(phantom, t)), tags[sq]?.label, counters?.map(({label}) => label).join(', '), isTarget && t('legalMove'), isCapture && t('canCapture'), isAbility && t('byAbility'), selected === sq && t('selected')].filter(Boolean).join(', ')}
              aria-selected={selected === sq}
              onClick={(event) => {
                if (drag.consumeClick(event.detail)) return;
                dragDrop.current = undefined;
                setFocus(sq);
                const fromTouch = counterPointer.current === 'touch' || counterPointer.current === 'pen';
                counterPointer.current = undefined;
                const marker = event.target instanceof Element && event.target.closest('.wcb-counter');
                if (fromTouch && marker && !isTarget && !isCapture && !isAbility &&
                    counters?.length && !counterInspectionBlocked && !counterRaised(sq)) {
                  setCounterInspect(old => old?.square === sq && old.via === 'touch' ? null : { square:sq, via:'touch' });
                }
                onSquareInspect?.(sq);
                onSquare?.(sq);
              }}
              onContextMenu={onAltSquare && ((e) => {
                e.preventDefault();
                setFocus(sq);
                onAltSquare(sq);
              })}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'mouse' || event.buttons) return;
                onSquarePreview?.(sq);
              }}
              onFocus={(event) => {
                if (!event.currentTarget.matches(':focus-visible')) return;
                setCounterInspect(counters?.length && !counterInspectionBlocked && !counterRaised(sq)
                  ? { square:sq, via:'focus' } : null);
                onSquarePreview?.(sq);
              }}
              onKeyDown={(e) => moveFocus(sq, e)}
              onPointerDown={(event) => {
                counterPointer.current = event.pointerType;
                const moved = dragGhosts ? phantom ?? piece : piece;
                const image = moved ? visibleSprite(moved) : undefined;
                drag.onPointerDown(event, sq, image && horrorficPieces && !phantom && piece?.[1] === 'p' && zombie
                  ? image.replace(/p\.png$/, 'z.png')
                  : image);
              }}
            >
              {effect && <span className={`wcb-fx ${effect}`} aria-hidden>{EFFECT_MARK[effect]}</span>}
              <FxLayers effects={fxBySquare[sq]} moveToken={fx?.id} />
              {arrival && sq === arrival.to && <HorrorficPieceEvent key={`shot:${arrival.token}`} arrival={arrival} facing={orientation} />}
              {arrival && !arrival.capture && !arrival.target && arrival.from !== arrival.to && sq === arrival.from &&
                <HorrorficPieceEvent key={`origin:${arrival.token}`} arrival={arrival} facing={orientation} origin />}
              {nguyetShot && sq === nguyetShot.to && <NguyetEvent key={`nguyet:${nguyetShot.token}`} shot={nguyetShot} facing={orientation} />}
              {nguyetShot?.type === 'move' && sq === nguyetShot.from &&
                <NguyetEvent key={`nguyet-origin:${nguyetShot.token}`} shot={nguyetShot} facing={orientation} origin />}
              {piece && <IdleLayer skin={sideSkins?.[piece[0] as Side] ?? own} />}
              {piece && (
                <span data-far={piece[0] !== orientation || undefined} className={`wcb-piece${landingMove ? ' slide' : ''}`} style={slide} key={landingMove?.id ?? 'piece'}>
                  {pieceSkin === NGUYET_NHAT
                    ? <NguyetPiece code={piece} className="px" square={sq}
                      motion={prefs.motion && !viewing && !result && nguyetShot?.to !== sq && drag.dragSquare !== sq && fog[sq] !== 'thick'} />
                    : pieceSkin === 'minimalist'
                    ? <MinimalistIdleArt sprite={piece} src={visibleSprite(piece)} square={sq} className="px"
                      active={prefs.motion && !viewing && !result && !(landing && (fx?.to === sq || fx?.check === sq)) &&
                        activeTrail?.to !== sq && drag.dragSquare !== sq && fog[sq] !== 'thick'} />
                    : horrorficPieces ? <HorrorficPiece code={piece} zombie={zombie} className="px" square={sq} motion={prefs.motion && !viewing && resultFx.outcome === undefined && arrival?.to !== sq} />
                    : <img className="px" src={pieceSrc(piece)} alt="" draggable={false} />}
                  {abilities[sq] && <AbilityBadges abilities={abilities[sq]!} side={piece[0] as Side} states={badgeStates[sq]} />}
                </span>
              )}
              {phantom && (
                <span data-far={phantom[0] !== orientation || undefined} data-shares-square={!!piece||undefined}
                  className="wcb-piece ghost" aria-hidden><img className="px" src={visibleSprite(phantom)} alt="" draggable={false} /></span>
              )}
              {fog[sq] && <span className={`wcb-fog ${fog[sq]}`} aria-hidden />}
              {tags[sq] && <span className="wcb-tag" title={tags[sq]!.label} aria-hidden>{tags[sq]!.text}</span>}
              {!!counters?.length && !counterRaised(sq) && <PieceCounterCorner counters={counters}
                onPointerPreview={event => {
                  if (event.pointerType !== 'mouse' || event.buttons || counterInspectionBlocked || drag.dragSquare) return;
                  // The transparent touch pad expands the touch target, not
                  // the desktop hover region over the body of the unit.
                  const rect = event.currentTarget.getBoundingClientRect();
                  const isOnChip = event.clientX >= rect.left && event.clientX <= rect.right
                    && event.clientY >= rect.top && event.clientY <= rect.bottom;
                  setCounterInspect(old => isOnChip
                    ? (old?.square === sq && old.via === 'hover' ? old : { square:sq, via:'hover' })
                    : (old?.square === sq && old.via === 'hover' ? null : old));
                }}
                onPointerLeave={() => setCounterInspect(old => old?.square === sq && old.via === 'hover' ? null : old)}
              />}
              {showCoords && col === 0 && <span className="wcb-rank" aria-hidden>{sq[1]}</span>}
              {showCoords && row === 7 && <span className="wcb-file" aria-hidden>{sq[0]}</span>}
            </button>
          );
        })}
        {activeTrail && <MinimalistTrail key={activeTrail.id} cue={activeTrail} facing={orientation}
          onDone={endTrail} />}
        {renderResult(false)}
      </div>
      {horrorficFrame && <><HorrorficFrame env={env} /><HorrorficSceneAccent {...env} /></>}
      {overlay}
      <AmbientLayer skin={boardSkin} />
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

    </div>
    {inspectSquare && inspectCounters?.length && !inspectBlocked && refs.current[inspectSquare] &&
      <PieceCounterTooltip anchor={refs.current[inspectSquare]!} square={inspectSquare}
        counters={inspectCounters} groupLabel={t('weirdBoard.counterGroup', inspectCounters.length)} /> }
    </>
  );
}
