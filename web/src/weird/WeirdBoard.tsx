import { useEffect, useRef, useState } from 'react';
import {
  ABILITY_KINDS, type AbilityCode, type BlessInput, type CardInput, cardTargets, type Color, type GhostInput, ghostMoves, inFogZone, isGhostActive, labShieldSacrificeMoves, live, type MoveInput, type MoveKind, nameOf, parseSquare, playAction, type Promotion,
  reinforceWait, type ReturnInput, returnSquares, type ReviveInput, type SkillCode, weirdNeedsPromotion, weirdOptions, type WeirdState, weirdStatus, weirdTargets, weirdView,
} from 'shared';
import type { Translate } from '../i18n/locale';
import { useLocale } from '../i18n/LocaleProvider';
import { playSfx } from '../audio/soundManager';
import type { MessageKey } from '../i18n/messages/vi';
import PromotionPicker from '../game/PromotionPicker';
import PixelBoard, { type Effect, type MoveFx } from '../ui/board';
import type { Outcome } from '../ui/board-fx';
import type { HorrorficMatch } from '../ui/horrorfic-fx';
import { PixelDialog } from '../ui/components';
import { useSkin } from '../ui/SkinProvider';
import type { BadgeState, PieceCode } from '../ui/game-data';
import { weirdBoardView } from '../ui/weird-play';
import { type CardMode, nextSquares } from './CardPanel';
import { type Warning, warningsOf } from './vfxPlan';
import WeirdVfx, { type VfxShots } from './WeirdVfx';
import ApprovedCardFog from './ApprovedCardFog';
import LavaWarningFrame, { type RockVisualClock } from './LavaWarningFrame';
import type { LavaWarningSignal } from './lavaWarning';
import type { CardLoop } from './cardPresentation';
import { canShowWait } from './ghostPresentation';
import { pieceName } from './events';

type Props = {
  state: WeirdState;
  orientation: 'white' | 'black';
  enabled: boolean;
  /** Phe "của mình" (luật 2026-12-12): luôn thấy đủ ability của phe này; mặc định là bên đang đi (2 người 1 máy). */
  ownSide?: Color;
  lastMove?: { from: string; to: string } | null;
  fx?: MoveFx | null;
  /** VFX một lần của nước cuối (AI 2); null khi đang xem lại nước cũ. */
  vfx?: VfxShots | null;
  lavaWarning?: LavaWarningSignal | null;
  cardLoops?: readonly CardLoop[];
  playVfxOnMount?: boolean;
  /** Game result for `resultSide` (default: the side at the bottom of the board). */
  result?: Outcome;
  resultSide?: Color;
  horrorficMatch?: HorrorficMatch;
  onMove: (move: MoveInput) => void;
  /** Square of the piece being inspected (selected), or null. */
  onSelect?: (square: string | null) => void;
  /** Đang chọn mục tiêu cho lá bài: tô ô bấm được ở bước kế; bấm ô gọi onCardPick (Trợ Quân kèm loại quân). */
  cardMode?: CardMode | null;
  onCardPick?: (square: string, piece?: CardInput['piece']) => void;
  /** Huỷ chọn lá (đóng hộp chọn loại quân của Trợ Quân). */
  onCardCancel?: () => void;
  /** Ván đã hết (xem lại sau ván): hiện mọi thứ thật — không sương, không bóng giả, quân Trợ Quân đúng loại. */
  reveal?: boolean;
  /** Pha đi giả Trợ Quân của bên đang đi: ô đi lấy từ ghostMoves, bấm ô gửi nước giả. */
  onGhost?: (input: GhostInput) => void;
  /** Đang chọn ô Phục Sinh quanh quân vừa ăn lại: bấm ô sáng gửi nước phục sinh. */
  onRevive?: (input: ReviveInput) => void;
  /** Ban Phước chủ động (ruleset 4): nút hiện khi quân chọn có Ban Phước còn dùng được. */
  onBless?: (input: BlessInput) => void;
  /** Đặt quân Nghỉ Cái Đã về (ruleset 4): chọn quân ở danh sách bên bàn, rồi bấm ô về. */
  onReturn?: (input: ReturnInput) => void;
  onSquareInspect?: (square: string) => void;
  onSquarePreview?: (square: string | null) => void;
};

function useLiveFogCast(vfx: VfxShots|null, onMount = false) {
  const init=useRef((vfx?.id??0)-Number(onMount));
  const id=useRef<number|undefined>(undefined);
  const next=vfx?.id??0;
  if(next<init.current)id.current=undefined;
  if(next>init.current&&vfx?.fogEntrance)id.current=next;
  init.current=next;
  return id.current;
}

/** Loại quân Trợ Quân và số lượt chờ (spec 3.1). */
const REINFORCE = ['p', 'n', 'b', 'r', 'q'] as const;
const PIECE_NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen' } as const;

/** Nút cho từng kiểu nước khi một ô đến được bằng nhiều cách. */
const KIND_LABEL: Partial<Record<MoveKind, MessageKey>> = {
  castle: 'weirdBoard.kindCastle',
  forceCastle: 'weirdBoard.kindForceCastle',
  bash: 'weirdBoard.kindBash',
  boost: 'weirdBoard.kindBoost',
  double: 'weirdBoard.kindNormal',
  enpassant: 'weirdBoard.kindEnPassant',
};
/** Kiểu nước mang tên ability: giữ nguyên tên riêng. */
const KIND_NAME: Partial<Record<MoveKind, string>> = { quick: 'Quick Feet', jump: 'Jump' };

const squareName = (i: number) => 'abcdefgh'[i % 8] + (Math.floor(i / 8) + 1);
const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;

/** Kiểu ô theo kỹ năng (Đá Lửa không để lại tile); số nhỏ hơn được ưu tiên khi một ô có nhiều tile. */
const TILE_EFFECT: Record<SkillCode, [Effect, number] | null> = {
  wall: ['wall', 0], collapse: ['hole', 1], quake: ['quake', 2], carpet: ['carpet', 3], chill: ['chill', 4], snow: ['chill', 4], rock: null,
};

/** Ô thời tiết: mỗi ô một kiểu (tường thắng băng lạnh). */
function effectsOf(state: WeirdState): Record<string, Effect> {
  const best: Record<string, [Effect, number]> = {};
  for (const tile of state.weather?.tiles ?? []) {
    const fx = TILE_EFFECT[tile.skill];
    if (!fx) continue;
    for (const i of tile.squares) {
      const sq = squareName(i);
      if (!best[sq] || fx[1] < best[sq][1]) best[sq] = fx;
    }
  }
  return Object.fromEntries(Object.entries(best).map(([sq, [fx]]) => [sq, fx]));
}

/** Ô phủ sương: chủ sương thấy sương mỏng, bên kia thấy sương dày (trừ ô có quân của chính mình: sương mỏng, không che quân mình). */
export function fogOf(state: WeirdState, viewer: Color): Record<string, 'thin' | 'thick'> {
  const fog = state.cards?.fog;
  if (!fog) return {};
  const out: Record<string, 'thin' | 'thick'> = {};
  for (let i = 0; i < 64; i++) {
    if (!inFogZone(fog.color, i)) continue;
    out[squareName(i)] = fog.color === viewer || state.board[i]?.color === viewer ? 'thin' : 'thick';
  }
  return out;
}

/** Bóng giả Lượt Ma của viewer: ô giả → hình quân thật (vẽ mờ), chỉ chủ thấy. */
function ghostsOf(state: WeirdState, viewer: Color): Record<string, PieceCode> {
  const ghost = state.cards?.ghost;
  if (ghost?.color !== viewer) return {};
  const out: Record<string, PieceCode> = {};
  for (const [id, fake] of Object.entries(ghost.at)) {
    const piece = state.board.find((p) => p?.id === id);
    if (piece) {
      const fakePawn = state.cards?.rules !== 2 && piece.masked && piece.wait > 0 && piece.id === ghost.pieceId;
      out[squareName(fake)] = `${piece.color}${fakePawn || piece.type === 'z' ? 'p' : piece.type}` as PieceCode;
    }
  }
  return out;
}

/**
 * Nhãn góc ô theo góc nhìn `state` của viewer: buff, giảm tầm, Zombie, trạng thái thời tiết;
 * quân Trợ Quân đang chờ (số lượt: chủ thấy, đối thủ thấy khi đã bị Lộ Diện), bóng giả Lượt Ma của viewer.
 */
function tagsOf(state: WeirdState, viewer: Color, t: Translate, reveal = false) {
  const tags: Record<string, { text: string; label: string }> = {};
  const frozen = new Set((state.weather?.tiles ?? []).filter((tile) => tile.skill === 'wall').flatMap((tile) => tile.squares));
  // Ô sắp dính kỹ năng (luật 2026-12-12): ghi chữ, không chỉ dựa vào khung màu của VFX; ô trống cũng có.
  const warned = new Map<number, Warning[]>();
  for (const w of warningsOf(state)) for (const sq of w.squares) warned.set(squareIndex(sq), [...(warned.get(squareIndex(sq)) ?? []), w]);
  state.board.forEach((p, i) => {
    const parts: { text: string; label: string }[] = [];
    if (!p) {
      for (const w of warned.get(i) ?? []) parts.push({ text: '!', label: t('weather.tag.warn', t(`weather.skill.${w.skill}` as const), w.movesLeft) });
      if (parts.length) tags[squareName(i)] = { text: '!', label: parts.map((part) => part.label).join(', ') };
      return;
    }
    if (p.type === 'z') parts.push({ text: 'Z', label: p.wait > 0 ? t('weirdBoard.zombieWaiting') : 'Zombie' });
    // Số chờ: chủ thấy; đối thủ thấy khi đã bị Lộ Diện (known, spec 3.5).
    if (p.masked && (reveal || p.color === viewer || p.known)) parts.push({ text: `⌛${p.wait}`, label: t('cards.tag.waiting', p.wait) });
    else if (canShowWait(p,viewer) && p.type !== 'z' && p.wait > 0) parts.push({ text: '⏸', label: t('weirdBoard.restTag') });
    // Con Bạc đã lộ (ruleset 4: từ đầu ván) thì roll công khai: đối thủ cũng thấy hàng chờ.
    if (p.gamble?.length && (reveal || p.color === viewer || (state.ruleset === 4 && p.shown.includes('gambler')))) parts.push({ text: p.gamble.join(' → '), label: t('weirdBoard.gambleTag', p.gamble.join(', ')) });
    if (p.boost > 0) parts.push({ text: '+1', label: t('weirdBoard.boostTag', p.boost) });
    if (p.fear > 0) parts.push({ text: `−${p.fear}`, label: t('weirdBoard.fearTag', p.fear) });
    if (p.burn > 0) parts.push({ text: `🔥${p.burn}`, label: t('weather.tag.burn', p.burn) });
    if (p.stun > 0) parts.push({ text: '⚡', label: t('weather.tag.stun', p.stun) });
    if (p.weak > 0) parts.push({ text: '↓', label: t('weather.tag.weak', p.weak) });
    if (p.chill > 0) parts.push({ text: `❄${p.chill}`, label: t('weather.tag.chill', p.chill) });
    if (p.revive > 0) parts.push({ text: `✦${p.revive}`, label: t('cards.tag.revive', p.revive) });
    for (const watch of state.cards?.reviveWatches ?? []) {
      if (p.id === watch.killerId) {
        parts.push({ text: `⚔${watch.turns}`, label: t('cards.tag.reviveKiller', watch.turns) });
      }
    }
    if (frozen.has(i)) parts.push({ text: '❄', label: t('weather.tag.frozen') });
    for (const w of warned.get(i) ?? []) parts.push({ text: '!', label: t('weather.tag.warn', t(`weather.skill.${w.skill}` as const), w.movesLeft) });
    if (parts.length) {
      tags[squareName(i)] = {
        text: parts.map((part) => part.text).join(' '),
        label: parts.map((part) => part.label).join(', '),
      };
    }
  });
  // Bóng giả Lượt Ma của viewer: ô giả trông trống với chủ, đánh dấu để chủ biết đối thủ thấy quân ở đó.
  const ghost = state.cards?.ghost;
  if (!reveal && ghost?.color === viewer) {
    for (const fake of Object.values(ghost.at)) {
      const sq = squareName(fake);
      const tag = { text: '◌', label: t('cards.tag.ghost') };
      tags[sq] = tags[sq] ? { text: `${tags[sq].text} ${tag.text}`, label: `${tags[sq].label}, ${tag.label}` } : tag;
    }
  }
  return tags;
}

/**
 * Bàn cờ Weird: luật lấy từ bộ luật dùng chung, vẽ bằng bàn pixel (ui/board).
 * Phe mình thấy đủ ability (chưa lộ: mờ, đã lộ: sáng, đã dùng: mờ + gạch); phe đối thủ chỉ thấy cái đã lộ.
 * Chuột trái = nước thường; chuột phải vào ô đích = nước nhờ ability (luật 2026-12-12).
 */
export default function WeirdBoard({
  state, orientation, enabled, ownSide, lastMove = null, fx = null, vfx = null, lavaWarning = null, cardLoops = [], playVfxOnMount, result, resultSide, horrorficMatch, onMove, onSelect, onSquareInspect, onSquarePreview,
  cardMode = null, onCardPick, onCardCancel, onGhost, onRevive, onBless, onReturn, reveal = false,
}: Props) {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const rockVisualClock = useRef<RockVisualClock | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string; via?: MoveKind } | null>(null);
  const [choice, setChoice] = useState<{ from: string; to: string; kinds: MoveKind[] } | null>(null);
  const [reinforce, setReinforce] = useState<CardInput['piece'] | null>(null);
  const [returning, setReturning] = useState<string | null>(null);

  useEffect(() => {
    setSelected(null);
    setPending(null);
    setChoice(null);
    setReturning(null);
  }, [state, enabled]);
  useEffect(() => setReinforce(null), [cardMode?.card, state]);
  useEffect(() => onSelect?.(selected), [selected, onSelect]);

  const own = ownSide ?? state.turn;
  // Ván có bài: vẽ theo góc nhìn của phe mình (sương, bóng giả, quân Trợ Quân giả dạng của đối thủ).
  const shown = state.cards && !reveal ? weirdView(state, own) : state;
  const ghostTurn = enabled && isGhostActive(state);
  const reviveTurn = enabled && state.cards?.pendingRevive?.color === state.turn ? state.cards.pendingRevive : null;
  const reviveSquares = reviveTurn ? reviveTurn.squares.map(nameOf) : [];
  const fakes = ghostTurn ? ghostMoves(state) : [];
  const returnSquareNames = enabled && returning ? returnSquares(state, returning).map(nameOf) : [];
  const targets = (square: string) => {
    if (!enabled || cardMode || reviveTurn) return [];
    if (ghostTurn) return fakes.filter((m) => m.from === square).map((m) => ({ to: m.to, ability: false }));
    return weirdTargets(state, square);
  };
  const status = weirdStatus(state);
  // Quân đang nghỉ theo góc nhìn: kỹ năng chưa lộ của quân đối thủ bị che (weirdView).
  const resting = shown.resting ?? [];
  const selectedPiece = selected ? state.board[parseSquare(selected) ?? -1] : null;
  const actsNow = !!selected && !!selectedPiece && enabled && !cardMode && !reviveTurn && !ghostTurn && selectedPiece.color === own;
  const blessable = actsNow && !!onBless
    && live(selectedPiece!, 'bless') && ((r) => r !== null && r !== 'forbidden')(playAction(state, { bless: selected! }));
  // Tự phá Khiên (C12, ruleset 4): nước của quân đang chọn mà chỉ đi được khi tự phá Khiên; gửi như nước đi (onMove).
  const sacrifices: MoveInput[] = actsNow && state.turn === own && state.ruleset === 4
    ? labShieldSacrificeMoves(state).filter((m) => nameOf(m.from) === selected).map((m) => ({
      from: nameOf(m.from), to: nameOf(m.to), ...(m.promotion && { promotion: m.promotion }), via: m.kind, breakOwnShield: true as const,
    }))
    : [];
  const mated = status.over && status.reason === 'checkmate' ? state.turn : null;
  const view = weirdBoardView(
    shown.board,
    (i): readonly AbilityCode[] => {
      const p = shown.board[i];
      if (!p) return [];
      return p.color === own ? p.abilities : p.shown;
    },
    (i) => {
      const p = shown.board[i];
      if (!p) return undefined;
      const states: Partial<Record<AbilityCode, BadgeState>> = {};
      for (const a of p.color === own ? p.abilities : p.shown) {
        if (p.spent.includes(a)) states[a] = 'spent';
        else if (!p.shown.includes(a)) states[a] = 'hidden';
      }
      return states;
    },
  );
  const zombiePawns = new Set<string>();
  shown.board.forEach((piece, index) => {
    if (piece?.type === 'z' || (piece?.type === 'p' && /^[e-h][1-8]$/.test(piece.id))) zombiePawns.add(squareName(index));
  });

  /**
   * Chọn kiểu nước: chuột trái lấy nước thường (nếu ô chỉ đến được nhờ ability thì lấy ability),
   * chuột phải (`alt`) lấy nước ability. Còn nhiều kiểu trong nhóm đã chọn mới hỏi.
   */
  function attempt(from: string, to: string, promotion?: Promotion, via?: MoveKind, alt = false): boolean {
    setSelected(null);
    if (!enabled || reviveTurn || !targets(from).some((target) => target.to === to)) return false;
    if (ghostTurn) {
      onGhost?.({ ghost: { from, to } });
      return true;
    }
    if (!via) {
      const kinds = weirdOptions(state, from, to);
      const ability = kinds.filter((k) => ABILITY_KINDS.includes(k));
      const plain = kinds.filter((k) => !ABILITY_KINDS.includes(k));
      const group = alt ? (ability.length ? ability : plain) : (plain.length ? plain : ability);
      if (group.length > 1) {
        setChoice({ from, to, kinds: group });
        return false;
      }
      if (group.length === 1 && kinds.length > 1) via = group[0];
    }
    if (!promotion && weirdNeedsPromotion(state, from, to)) {
      setPending({ from, to, via });
      return false;
    }
    onMove({ from, to, ...(promotion ? { promotion } : {}), ...(via ? { via } : {}) });
    return true;
  }

  // Ô bấm được cho lá bài (Trợ Quân: kéo preview hiện sẵn 3 hàng; khi bấm chọn thì sau khi chọn loại; Tốt không đặt ở hàng cuối bàn phía mình).
  const choosingReinforce = cardMode?.card === 'reinforce' && !cardMode.previewing && !reinforce;
  const cardSquares = !cardMode || (cardMode.card === 'reinforce' && !cardMode.previewing && !reinforce)
    ? []
    : nextSquares(cardMode.card === 'reinforce' && reinforce
      ? { ...cardMode, targets: cardTargets(state, 'reinforce', false, reinforce) }
      : cardMode);

  function onSquare(square: string, alt = false) {
    if (returning) {
      if (returnSquareNames.includes(square)) onReturn?.({ returnId: returning, to: square });
      setReturning(null);
      return;
    }
    if (reviveTurn) {
      if (reviveSquares.includes(square)) onRevive?.({ revive: square });
      return;
    }
    if (cardMode) {
      if (cardSquares.includes(square)) onCardPick?.(square, cardMode.card === 'reinforce' ? reinforce ?? undefined : undefined);
      return;
    }
    const reachable = selected ? targets(selected) : [];
    if (selected && reachable.some((target) => target.to === square)) {
      attempt(selected, square, undefined, undefined, alt);
      return;
    }
    // Any piece can be selected to inspect it; only the side to move gets targets. Pha đi giả: chọn được cả bóng giả.
    const pickable = !!view.pieces[square] || fakes.some((m) => m.from === square);
    if (reachable.length > 0 && !pickable) playSfx('illegal');
    setSelected(square !== selected && pickable ? square : null);
  }

  const latestFogId=useLiveFogCast(vfx,playVfxOnMount);
  const fogBoxes=reveal?{}:fogOf(state,own);
  const ownFogSquares=Object.keys(fogBoxes).filter(s=>view.pieces[s]?.[0]===own);
  const reach = selected ? targets(selected) : [];
  const side = orientation === 'white' ? 'w' : 'b';
  const captureAt = (sq: string) => view.pieces[sq] !== undefined && view.pieces[sq]![0] !== state.turn;
  const kindLabel = (kind: MoveKind, to: string) => {
    if (kind === 'normal') return t(captureAt(to) ? 'weirdBoard.kindCapture' : 'weirdBoard.kindNormal');
    const key = KIND_LABEL[kind];
    return key ? t(key) : KIND_NAME[kind] ?? kind;
  };

  return (
    <>
      <PixelBoard
        pieces={view.pieces}
        abilities={view.abilities}
        tags={tagsOf(shown, own, t, reveal)}
        effects={effectsOf(state)}
        fog={fogBoxes}
        ghosts={reveal ? {} : ghostsOf(state, own)}
        dragGhosts={ghostTurn}
        pieceSrc={pieceSrc}
        zombiePawns={zombiePawns}
        orientation={side}
        selected={selected}
        pickedSquares={reviveTurn ? [nameOf(reviveTurn.origin)] : cardMode?.picked}
        targets={[
          ...reach.filter((target) => !target.ability && !view.pieces[target.to]).map((target) => target.to),
          ...cardSquares.filter((sq) => !view.pieces[sq]),
          ...reviveSquares,
          ...returnSquareNames,
        ]}
        captures={[
          ...reach.filter((target) => !target.ability && view.pieces[target.to]).map((target) => target.to),
          ...cardSquares.filter((sq) => view.pieces[sq]),
        ]}
        abilityTargets={reach.filter((target) => target.ability).map((target) => target.to)}
        lastMove={lastMove}
        fx={fx}
        result={result}
        resultSide={resultSide}
        horrorficMatch={horrorficMatch}
        mated={mated}
        canDrag={(sq) => targets(sq).length > 0}
        canDrop={(from, to) => targets(from).some((target) => target.to === to)}
        dragContext={state}
        onDragStart={setSelected}
        onSquare={onSquare}
        onSquareInspect={onSquareInspect}
        onSquarePreview={onSquarePreview}
        onAltSquare={(sq) => onSquare(sq, true)}
        badgeStates={view.badgeStates}
        onMove={(from, to) => attempt(from, to)}
        label={t('weirdChessboard')}
        // VFX lặp (dấu trạng thái, băng vẽ lên quân) theo góc nhìn: không lộ quân trong sương, vị trí thật, loại thật Trợ Quân.
        overlay={<>
          {shown.weather?.kind === 'lava' && !reveal && <LavaWarningFrame signal={lavaWarning} rockVisualClock={rockVisualClock} />}
          <WeirdVfx rockVisualClock={rockVisualClock} state={shown} viewer={reveal ? null : own} shots={vfx} cardLoops={cardLoops} playOnMount={playVfxOnMount} orientation={orientation} pieceSrc={pieceSrc} />
          <ApprovedCardFog fog={reveal?null:shown.cards?.fog??null} viewer={own} orientation={orientation} boxes={fogBoxes} ownSquares={ownFogSquares} castId={latestFogId} delayMs={Math.max(0,(vfx?.cardCastAt??0)-performance.now())} />
        </>}
      />
      {(blessable || sacrifices.length > 0 || resting.length > 0) && (
        <div className="wcw-v4" role="group" aria-label={t('weirdBoard.restTitle')}>
          {blessable && selected && (
            <button type="button" className="wc-btn" onClick={() => onBless?.({ bless: selected })}>{t('weirdBoard.bless')}</button>
          )}
          {sacrifices.map((input) => (
            <button key={`${input.to}${input.promotion ?? ''}`} type="button" className="wc-btn" onClick={() => onMove(input)}>
              {t('weirdBoard.shieldSacrifice', input.from, `${input.to}${input.promotion ? `=${input.promotion.toUpperCase()}` : ''}`)}
            </button>
          ))}
          {resting.length > 0 && <strong>{t('weirdBoard.restTitle')}</strong>}
          {resting.map(({ piece, left }) => {
            const ready = left === 0 && piece.color === state.turn && enabled && !cardMode && !reviveTurn && !ghostTurn
              && returnSquares(state, piece.id).length > 0;
            return (
              <button key={piece.id} type="button" className="wc-btn" aria-pressed={returning === piece.id} disabled={!ready}
                onClick={() => setReturning(returning === piece.id ? null : piece.id)}>
                {t(left === 0 ? 'weirdBoard.restReady' : 'weirdBoard.restLeft', pieceName(piece.id, t), left)}
              </button>
            );
          })}
        </div>
      )}
      <PixelDialog
        open={choice !== null}
        title={t('weirdBoard.chooseMove')}
        onClose={() => setChoice(null)}
        actions={<button className="wc-btn ghost" onClick={() => setChoice(null)}>{t('cancel')}</button>}
      >
        <div className="wcw-options">
          {choice?.kinds.map((kind, i) => (
            <button
              key={kind}
              className="wc-btn"
              onClick={() => {
                const { from, to } = choice;
                setChoice(null);
                attempt(from, to, undefined, kind);
              }}
              {...(i === 0 ? { 'data-autofocus': true } : {})}
            >
              {kindLabel(kind, choice.to)}
            </button>
          ))}
        </div>
      </PixelDialog>
      <PixelDialog
        open={choosingReinforce}
        title={t('cards.reinforceTitle')}
        onClose={() => onCardCancel?.()}
        actions={<button className="wc-btn ghost" onClick={() => onCardCancel?.()}>{t('cancel')}</button>}
      >
        <div className="wcw-options">
          {choosingReinforce && REINFORCE.map((piece, i) => {
            const wait = reinforceWait(piece, state.cards?.rules);
            return (
              <button key={piece} className="wc-btn" onClick={() => setReinforce(piece)}
                disabled={cardTargets(state, 'reinforce', false, piece).length === 0} {...(i === 0 ? { 'data-autofocus': true } : {})}>
                {wait === 0 ? t('cards.reinforceImmediate', t(PIECE_NAME[piece])) : t('cards.reinforceOption', t(PIECE_NAME[piece]), wait)}
              </button>
            );
          })}
        </div>
      </PixelDialog>
      <PromotionPicker
        side={state.turn}
        to={pending?.to}
        onPick={(piece) => {
          if (pending) attempt(pending.from, pending.to, piece, pending.via);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
