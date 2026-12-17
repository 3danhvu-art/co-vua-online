import { copyFor } from '../i18n/extended/copy';
/** Phần dùng chung của các trang chơi Weird trên máy (hai người chung máy, đấu với máy). */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  envOf, weirdAttacks, type AbilityCode, type Color, type Deck, deckErrors, hiddenFrom, isCardAction, isGhostAction, isMoveAction, isReviveAction, isSwapAction, type Loadout, loadoutErrors,
  type MoveInput, type Played, type PieceType, newWeirdGame, replayWeird, type Status, type WeirdAction, weirdCheckHidden, type WeirdEvent,
  CARD_RULES_VERSION, type CardRulesVersion, type WeirdPiece, type WeirdState, weirdStatus, type WeirdStatus, weirdView,
} from 'shared';
import { promotionSfx, skinMoveSfx } from '../audio/skinSfx';
import { outcomeSfx, playResultOrMove, useSfxSkin } from '../audio/chessSfx';
import { playSfx, soundManager } from '../audio/soundManager';
import { chessStatus } from '../i18n/chessStatus';
import { useLocale } from '../i18n/LocaleProvider';
import type { Translate } from '../i18n/locale';
import { PixelDialog } from '../ui/components';
import { ABILITY, CARD, type PieceCode } from '../ui/game-data';
import { disclosedTrail } from '../ui/skins/minimalist-trail-shape';
import type { LogEntry, PieceInfo } from '../ui/match';
import { describe, pieceName, sideOf } from './events';
import { abilityEntries } from './LoadoutEditor';
import { type Shot, shotsOf } from './vfxPlan';
import type { VfxShots } from './WeirdVfx';
import { turnSounds } from './weirdSfx';
import { cardLoopsOf, cardStep } from './cardPresentation';
import type { ReviewCastClock } from './reviewCastLaunch';
import { apparentGhostMove, apparentMoveInput, apparentNotation, canShowWait, visibleHorrorfic, visibleSprite } from './ghostPresentation';
import { archiveBeforeReplacing, readStored } from './legacyStorage';

/**
 * Phần bản lưu đủ để dựng lại ván: `moves` là danh sách hành động (nước đi, đánh bài, đổi bài, nước giả);
 * bản lưu cũ chỉ có nước đi và không có `decks` (ván không bài).
 */
export type GameRecord = { cardRules?: CardRulesVersion; white: Loadout; black: Loadout; seed?: number; decks?: Record<Color, Deck>; moves: readonly WeirdAction[] };

export const loadoutsOf = ({ white, black }: Pick<GameRecord, 'white' | 'black'>): Record<Color, Loadout> => ({ w: white, b: black });
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
export const squareIndex = (sq: string) => (sq.charCodeAt(1) - 49) * 8 + sq.charCodeAt(0) - 97;

/** Bản lưu có bộ đồ hợp lệ và mọi nước đi lại được. */
export function isPlayable(data: Partial<GameRecord>): data is GameRecord {
  try {
    if (!Array.isArray(data.moves) || !data.white || !data.black) return false;
    if (loadoutErrors('w', data.white).length || loadoutErrors('b', data.black).length) return false;
    // Even an old deck with only valid codes may produce a different match under the new rules.
    if (data.decks && ((data.cardRules !== 2 && data.cardRules !== CARD_RULES_VERSION)
      || deckErrors(data.decks.w ?? []).length || deckErrors(data.decks.b ?? []).length)) return false;
    replayWeird(loadoutsOf(data as GameRecord), data.moves, data.seed, data.decks, data.cardRules); // ném lỗi nếu hỏng
    return true;
  } catch {
    return false;
  }
}

/**
 * Give the rack the exact index removed by the latest accepted own-side action.
 * Deck and queue rules remain in the engine; other-side indices are private.
 */
export function ownRemovedCardIndex(action: WeirdAction|undefined, previous: WeirdState, viewer: Color) {
  if(!action||previous.turn!==viewer)return undefined;
  if(isCardAction(action))return action.hand;
  if(isSwapAction(action)&&typeof action.swap==='number')return action.swap;
  return undefined;
}

/** An incompatible record is not a new game and must never be deleted just by opening the route. */
export function useStoredGame<T>(key: string, load: (raw: string | null) => T | null) {
  const [initial] = useState(() => {
    const raw = readStored(key);
    return { raw, saved: load(raw) };
  });
  const [saved, setSaved] = useState(initial.saved);
  const written = useRef(initial.raw);
  const [blocked, setBlocked] = useState(initial.saved === null ? initial.raw : null);
  useEffect(() => {
    if (saved === initial.saved && written.current === initial.raw) return;
    try {
      const current = localStorage.getItem(key);
      if (current !== written.current) return; // Don't overwrite a newer save from another tab.
      if (current !== null && current === blocked) archiveBeforeReplacing(key, current);
      const next = saved === null ? null : JSON.stringify(saved);
      if (next === null) localStorage.removeItem(key);
      else localStorage.setItem(key, next);
      written.current = next;
      if (blocked !== null) setBlocked(null);
    } catch {
      // If storage is blocked or full, keep any existing (possibly incompatible) record intact.
    }
  }, [key, saved, initial, blocked]);
  return [saved, setSaved, blocked] as const;
}

/**
 * Sự kiện về quân của bên kia mà viewer không thấy (spec thẻ bài 3.3, 4): quân đó (trước hoặc sau hành động)
 * hay ô của sự kiện nằm trong `unseen` (ô ẩn với viewer trước và sau hành động). Bóng giả tan luôn công khai.
 */
export function eventHidden(
  before: WeirdState, after: WeirdState, event: WeirdEvent, viewer: Color | null, unseen: ReadonlySet<number> = unseenOf(before, after, viewer),
): boolean {
  if (viewer !== null && event.type === 'recoil') {
    const seats = [{id: event.piece, fallback: event.square}, {id: event.target, fallback: event.at}];
    return seats.some(({id, fallback}) => sideOf(id) !== viewer && [
      before.board.findIndex((p) => p?.id === id),
      after.board.findIndex((p) => p?.id === id),
      squareIndex(fallback),
    ].some((i) => unseen.has(i)));
  }
  if (viewer === null || !('piece' in event) || event.type === 'ghostHit' || sideOf(event.piece) === viewer) return false;
  const at = [before.board.findIndex((p) => p?.id === event.piece), after.board.findIndex((p) => p?.id === event.piece)];
  if ('square' in event) at.push(squareIndex(event.square));
  return at.some((i) => unseen.has(i));
}

/** Ô viewer không thấy trước hoặc sau một hành động (rỗng nếu hiện thật hoặc ván không bài). */
function unseenOf(before: WeirdState, after: WeirdState, viewer: Color | null): ReadonlySet<number> {
  if (viewer === null || !before.cards) return new Set();
  return new Set([...hiddenFrom(before, viewer), ...hiddenFrom(after, viewer)]);
}

/**
 * Ability đã lộ của mỗi bên, lấy từ sự kiện (quân đã bị ăn không còn trên bàn nhưng ability vẫn đã lộ).
 * Với viewer: ability dùng trong lúc quân bị ẩn (trong sương) chưa tính là lộ.
 */
export function revealedOf(played: readonly Played[], start: WeirdState, viewer: Color | null = null): Record<Color, Set<AbilityCode>> {
  const out: Record<Color, Set<AbilityCode>> = { w: new Set(), b: new Set() };
  for (const [i, { state, events }] of played.entries()) {
    const before = i === 0 ? start : played[i - 1].state;
    const unseen = unseenOf(before, state, viewer);
    for (const e of events) {
      if (eventHidden(before, state, e, viewer, unseen)) continue;
      if (e.type === 'ability') out[sideOf(e.piece)].add(e.ability);
      if (e.type === 'ignore') e.abilities.forEach((a) => out[sideOf(e.target)].add(a));
      if (e.type === 'expose') e.abilities.forEach((a) => out[sideOf(e.piece)].add(a));
    }
  }
  return out;
}

/** Sự kiện công khai vẫn ghi khi nước đi bị ẩn với bên xem (thời tiết, bài, quân Trợ Quân hiện hình, Phục Sinh). */
const PUBLIC_EVENTS: ReadonlySet<WeirdEvent['type']> = new Set(['wave', 'skill', 'reveal', 'ghostEnd', 'ghostHit', 'card', 'draw', 'swap', 'revive', 'skipTurn']);

/**
 * Hành động bị ẩn với viewer (spec thẻ bài mục 4): nước đi của bên kia mà quân đi từ ô viewer không thấy,
 * hoặc tới ô viewer không thấy sau nước đó (nước trong sương). null = không ẩn gì (ván không bài, hoặc đã hết ván).
 */
function hiddenMove(before: WeirdState, after: WeirdState, action: WeirdAction, viewer: Color | null): boolean {
  if (viewer === null || !before.cards || !isMoveAction(action) || before.turn === viewer) return false;
  return hiddenFrom(before, viewer).has(squareIndex(action.from)) || hiddenFrom(after, viewer).has(squareIndex(action.to));
}

/**
 * Dựng lại ván từ bản lưu và mọi thứ bảng chơi cần: nhật ký, danh sách nước, tên ability, hiệu ứng nước cuối.
 * viewer: bên đang nhìn màn hình ('turn' = bên đến lượt, hai người một máy) — nhật ký, danh sách nước, ô nước cuối
 * không lộ điều bên đó không thấy (nước trong sương, nước giả, loại quân Trợ Quân); null hoặc hết ván = hiện thật (spec mục 4).
 * Kêu âm thanh cho nước mới (kể cả bot đánh bài + đi bóng trong một lần cập nhật), không kêu khi đi lại hoặc tải trang.
 */
export function useWeirdGame(record: GameRecord, seenBy: Color | 'turn' | null = null, castClock?: { current: ReviewCastClock | null }, privateViewer?: Color) {
  // Âm thanh kết ván theo phe của người chơi (đấu máy); hai người một máy thì không có phe riêng.
  const perspectiveColor = seenBy === 'turn' || seenBy === null ? undefined : seenBy;
  const { t } = useLocale();
  const { white, black, seed, decks, moves, cardRules } = record;
  const { state, played } = useMemo(() => replayWeird({ w: white, b: black }, moves, seed, decks, cardRules), [white, black, seed, decks, moves, cardRules]);
  const start = useMemo(() => newWeirdGame({ w: white, b: black }, { seed, decks, cardRules }), [white, black, seed, decks, cardRules]);
  const status = weirdStatus(state);
  const viewer = status.over ? null : privateViewer ?? (seenBy === 'turn' ? state.turn : seenBy);
  const before = (i: number) => (i === 0 ? start : played[i - 1].state);
  const hidden = played.map((p, i) => hiddenMove(before(i), p.state, moves[i], viewer));
  const unseen = played.map((p, i) => unseenOf(before(i), p.state, viewer));

  // Số nước theo fullmove của thế cờ trước nước đó (nước thêm của Xe không làm lệch).
  const turnOf = (i: number) => (i === 0 ? 1 : played[i - 1].state.fullmove);
  const afterCastle = (i: number) => i > 0 && played[i - 1].state.extra !== null;
  const log: LogEntry[] = played.flatMap((p, i) =>
    p.events.flatMap((event): LogEntry[] => {
      const entry = (line: { side: Color; text: string; kind?: LogEntry['kind'] }) => [
        { turn: turnOf(i), side: line.side, text: line.text, kind: line.kind ?? 'move' },
      ];
      if ((hidden[i] && !PUBLIC_EVENTS.has(event.type)) || eventHidden(before(i), p.state, event, viewer, unseen[i])) {
        // Nước trong sương: chỉ biết quân mình bị ăn, không biết quân nào ăn.
        return event.type === 'capture' && sideOf(event.target) === viewer
          ? entry({ side: before(i).turn, text: t('events.capturedHidden', pieceName(event.target, t)), kind: 'capture' })
          : [];
      }
      let placed: PieceType | undefined;
      if (event.type === 'card' && event.card === 'reinforce') {
        const target = p.state.board[squareIndex(event.targets[0])];
        if (target && target.id[0] === 'R' && target.color === event.color) placed = target.type;
      }
      const line = describe(event, t, p.state.turn, afterCastle(i), { viewer, placed });
      return line ? entry(line) : [];
    }),
  );
  // Nước thêm (hoặc bỏ) của Xe sau Force Castle ghi chung với nước nhập thành.
  // Với viewer: nước trong sương của bên kia ghi chung "(nước ẩn)".
  const shownNotation = (p: Played, i: number) =>
    hidden[i] ? t('cards.hiddenMove') : actionNotation(moves[i], p, before(i).turn, viewer, t, before(i));
  const notation = played.reduce<string[]>((list, p, i) => {
    const text = shownNotation(p, i);
    return afterCastle(i) && list.length ? [...list.slice(0, -1), `${list.at(-1)} ${text}`] : [...list, text];
  }, []);

  const revealed = revealedOf(played, start, viewer);
  // Chiếu Vua đang ẩn với viewer: không báo (dòng trạng thái, khung chiếu).
  const shown = shownStatus(status, state, viewer);
  const names = (side: Color) =>
    abilityEntries(side === 'w' ? white : black).map(({ code, name }) =>
      revealed[side].has(code) ? t('weirdLocal.revealedName', copyFor(t, name)) : copyFor(t, name),
    );

  // A decoy is an ordinary-looking movement only for its non-owner, and only
  // where the before/after viewer projections support that movement.
  const lastAction = moves.at(-1);
  const lastPlayed = played.at(-1);
  const prior = lastPlayed ? before(played.length - 1) : null;
  const apparent = prior && lastPlayed ? apparentGhostMove(prior,lastPlayed.state,lastAction,viewer) : null;
  const last: MoveInput | null = apparent ? apparentMoveInput(apparent) :
    lastAction && isMoveAction(lastAction) && !hidden.at(-1) ? lastAction : null;
  const [animated, setAnimated] = useState<Played>();
  // Shield chặn: không có sự kiện move nên quân ăn đứng yên, cũng không có capture.
  const moved = lastPlayed?.events.find((e) => e.type === 'move');
  const shielded = lastPlayed?.events.some((e) => e.type === 'shield' || (e.type === 'recoil' && !e.pierced)) ?? false;
  const previous = lastPlayed && moved ? before(played.length - 1) : null;
  const fromPiece = previous && moved
    ? (viewer !== null && previous.cards ? weirdView(previous, viewer) : previous).board[squareIndex(moved.from)]
    : null;
  const sourceSprite = apparent?.sourceSprite ?? (fromPiece ? visibleHorrorfic(fromPiece) : undefined);
  // Read the actual before/after *view*, not the private mover's type. A
  // concealed or changing visible identity never produces a V5 trail.
  const shownArrival = last && moved && previous && fromPiece && !shown.over
    ? (viewer !== null && state.cards ? weirdView(state, viewer) : state).board[squareIndex(moved.to)]
    : undefined;
  const trailSprite = apparent?.sprite ?? (shownArrival && fromPiece?.id === shownArrival.id
    ? disclosedTrail(visibleSprite(fromPiece), visibleSprite(shownArrival))
    : undefined);
  const fx = lastPlayed && animated===lastPlayed && apparent && !shown.over ? {
    id:moves.length, from:apparent.from,to:apparent.to,capture:false,check:null,quiet:true,promote:false,sourceSprite,trailSprite,
  } : last && lastPlayed && animated === lastPlayed && moved && state.board[squareIndex(moved.to)]?.id === moved.piece
    ? {
      id: moves.length,
      from: moved.from,
      to: moved.to,
      capture: lastPlayed.events.some((e) => e.type === 'capture'),
      check: null,
      quiet: !shown.over && !shown.check && (moved.kind === 'normal' || moved.kind === 'double'),
      promote: lastPlayed.events.some((e) => e.type === 'promote'),
      sourceSprite,
      trailSprite,
    }
    : null;

  useEffect(() => { void soundManager.preloadWeirdSfx(); }, []);

  const lastPresentedLength = useRef(moves.length);
  const cardLoops = useMemo(()=>cardLoopsOf(start,played,viewer),[start,played,viewer]);
  // Thời tiết công khai ngay cả khi nước đi bị che hoặc do một lá bài làm đổi lượt.
  const vfx: VfxShots | null = useMemo(() => {
    if (!lastPlayed) return null;
    const previous = before(played.length - 1);
    const events = last
      ? visibleEffectEvents(previous, lastPlayed.state, lastPlayed.events, viewer)
      : visibleEffectEvents(previous,lastPlayed.state,lastPlayed.events,viewer).filter(event => event.type==='skill' || event.type==='blessWard');
    const viewed = viewer !== null && lastPlayed.state.cards ? weirdView(lastPlayed.state,viewer) : lastPlayed.state;
    const shots = shotsOf(previous, lastPlayed.state, last ?? { from: '', to: '' }, events, viewed);
    // Bot can append one card and its turn in the same render. Inspect only the newly
    // accepted suffix, not earlier replay actions; each event gets an accurate projection.
    const index = Math.min(lastPresentedLength.current,played.length-1);
    const plans=played.slice(index).map((p,j)=>cardStep(before(index+j),p,moves[index+j],viewer));
    const currentClock=castClock?.current?.id===moves.length && castClock.current.action===lastAction ? castClock.current : null;
    return { id: moves.length, shots:[...shots,...plans.flatMap(p=>p.shots)],
      fogCast:plans.some(p=>p.fogCast),fogEntrance:plans.some(p=>p.fogEntrance),terrainDelay:plans.flatMap(p=>p.terrainDelay),
      cardCastAt:currentClock?.impactAt,sounds:turnSounds(events, previous.extra !== null) };
  }, [played, last, viewer]);
  useEffect(()=>{lastPresentedLength.current=moves.length;},[moves.length]);

  const skinId = useSfxSkin();
  const priorActions = useRef(moves);
  useEffect(() => {
    const old = priorActions.current;
    priorActions.current = moves;
    if (old === moves) return;
    const continued = moves.length > old.length && old.every((step,i)=>moves[i]===step);
    const opponent = seenBy==='turn' ? state.turn : seenBy;
    const ghostCue=prior&&lastPlayed ? apparentGhostMove(prior,lastPlayed.state,lastAction,opponent) : null;
    // Bot callbacks may commit the card and its first apparent move together.
    // Only live append changes animate, never a replay/undo/reload.
    const live = continued && (moves.length===old.length+1 || ghostCue!==null);
    setAnimated(live ? lastPlayed : undefined);
    if (!live) return;
    if (status.over) {
      playResultOrMove(outcomeSfx(status.winner ?? null, perspectiveColor, skinId), skinId, status.reason === 'checkmate');
      return;
    }
    if(lastAction && isGhostAction(lastAction) && prior && lastPlayed) {
      // At hotseat, listeners receive exactly the ordinary cue corresponding to
      // the opponent's apparent piece, not the actor's private identity.
      if(ghostCue)playSfx(skinMoveSfx(skinId,ghostCue.side,'move',ghostCue.type));
      return;
    }
    // No movement cue for a card or a swap.
    if (!lastAction || !isMoveAction(lastAction) || lastPlayed?.events.some((e) => e.type === 'pass')) return;
    // Người đang ngồi trước máy lúc này: bên vừa đi (hai người một máy, màn chuyền máy chưa hiện) hoặc bên xem cố định.
    const listener = seenBy === 'turn' ? before(played.length - 1).turn : seenBy;
    const promoting = lastPlayed?.events.some(e => e.type === 'promote');
    if (promoting && last && moved) {
      const cue = promotionSfx(skinId, sideOf(moved.piece));
      if (cue !== 'promote') {
        playSfx(cue);
        return;
      }
    }
    if (status.check && !(listener !== null && weirdCheckHidden(state, listener))) {
      const side = state.turn === 'w' ? 'b' : 'w';
      let checker: PieceType | undefined;
      if (skinId === 'pet-board') {
        const visible = listener === null ? state : weirdView(state, listener);
        const king = state.board.findIndex(p => p?.color === state.turn && p.type === 'k');
        const env = envOf(state);
        for (const [sq, p] of state.board.entries()) {
          if (!p || p.color !== side || env.walls.has(sq) || visible.board[sq]?.id !== p.id) continue;
          if (!weirdAttacks(state.board, sq, env).includes(king)) continue;
          checker = visible.board[sq]?.type;
          if (p.id === moved?.piece) break;
        }
      }
      playSfx(skinMoveSfx(skinId, side, 'check', checker));
      return;
    }
    if (promoting) {
      playSfx('promote');
      return;
    }
    const action = lastPlayed?.events.some(e => e.type === 'capture') ? 'capture' : 'move';
    // Only use the skin cue for a visible move with a landing effect.
    const shownBoard = listener === null ? state.board : weirdView(state, listener).board;
    const landed = moved && shownBoard[squareIndex(moved.to)];
    playSfx(last && moved && landed?.id === moved.piece
      ? skinMoveSfx(skinId, landed.color, action, landed.type)
      : action);
  }, [moves, lastPlayed, perspectiveColor]);

  return { state, played, status: shown, log, notation, names: { w: names('w'), b: names('b') }, last, fx, vfx, cardLoops, shielded };
}

/**
 * Ký hiệu một hành động trong danh sách nước theo góc nhìn viewer (null = hiện thật); mover: bên làm hành động.
 * Lá bài và đổi bài ghi tên theo ngôn ngữ; đối thủ chỉ thấy ký hiệu nước đi theo bàn cờ biểu kiến;
 * dấu chiếu bỏ khi Vua bị chiếu đang ẩn với viewer.
 */
export function actionNotation(action: WeirdAction, played: Played, mover: Color, viewer: Color | null, t: Translate, before?: WeirdState): string {
  if (isCardAction(action)) return `[${t(CARD[action.card].name)}${action.targets?.length ? ` ${action.targets.join(' ')}` : ''}]`;
  if (isSwapAction(action)) return `[${t('cards.swapTitle')}]`;
  if (isGhostAction(action)) {
    if(viewer!==null&&viewer!==mover) {
      const apparent=before ? apparentGhostMove(before,played.state,action,viewer) : null;
      return apparent ? apparentNotation(apparent) : t('cards.hiddenMove');
    }
    const name = t('cards.ghostAction');
    return action.ghost ? `[${name} ${action.ghost.from}-${action.ghost.to}]` : `[${name}]`;
  }
  if (isReviveAction(action)) {
    const placed = played.events.find((event) => event.type === 'revive');
    return placed ? `[${t(CARD.revive.name)} ${placed.square}]` : `[${t('cards.skipRevive')}]`;
  }
  return viewer !== null && weirdCheckHidden(played.state, viewer) ? played.notation.replace('+', '') : played.notation;
}

/** Trạng thái hiện cho viewer: đang chiếu Vua ẩn với viewer thì như không chiếu. */
export function shownStatus(status: WeirdStatus, state: WeirdState, viewer: Color | null): WeirdStatus {
  return !status.over && status.check && viewer !== null && weirdCheckHidden(state, viewer) ? { ...status, check: false } : status;
}

/** Hiệu ứng một lần của nước cuối, bỏ sự kiện về quân / ô viewer không thấy (như nhật ký, eventHidden). */
export function shownShots(before: WeirdState, after: WeirdState, move: MoveInput, events: readonly WeirdEvent[], viewer: Color | null): Shot[] {
  return shotsOf(before, after, move, visibleEffectEvents(before, after, events, viewer));
}

function visibleEffectEvents(before: WeirdState, after: WeirdState, events: readonly WeirdEvent[], viewer: Color | null) {
  const unseen = unseenOf(before, after, viewer);
  return events.filter((event) => !eventHidden(before, after, event, viewer, unseen));
}

export { passMove } from './passMove';

/**
 * Bàn cờ theo góc nhìn của viewer (ván có bài: ẩn quân trong sương, bóng giả, quân Trợ Quân giả dạng).
 * reveal: ván đã hết (xem lại) thì hiện mọi thứ thật.
 */
export const seenBoard = (state: WeirdState, viewer: Color, reveal = false) =>
  (state.cards && !reveal ? weirdView(state, viewer) : state).board;

/**
 * Bảng thông tin quân đang xem: phe mình xem toàn bộ, đối thủ chỉ hiện ability đã lộ và trạng thái công khai.
 * Quân Trợ Quân đang chờ: số lượt chờ hiện cho chủ (viewer) và cho cả hai bên khi đã bị Lộ Diện (spec 3.5).
 */
export function pieceInfo(piece: WeirdPiece, square: string, t: Translate, viewer: Color | null = null): PieceInfo {
  // viewer null (hết ván, xem lại): hiện thật mọi thứ. Phe mình xem toàn bộ, đối thủ chỉ thấy ability đã lộ.
  const own = viewer === null ? undefined : piece.color === viewer;
  const full = own !== false;
  const waiting = piece.masked && piece.wait > 0 && (piece.known || full);
  return {
    code: `${piece.color}${piece.type === 'z' ? 'p' : piece.type}` as PieceCode,
    square,
    abilities: full ? piece.abilities : piece.shown,
    shown: piece.shown,
    own,
    status: [
      ...(piece.type === 'z' ? [t('weirdLocal.zombieStatus') + (piece.wait > 0 ? ` ${t('weirdLocal.zombieWaiting')}` : '')] : []),
      ...piece.spent.filter((a) => full || piece.shown.includes(a)).map((a) => t('weirdLocal.abilityUsed', copyFor(t, ABILITY[a].name))),
      ...(waiting ? [t('cards.tag.waiting', piece.wait)] : canShowWait(piece,viewer) && piece.type !== 'z' && piece.wait > 0 ? [t('weirdLocal.restStatus')] : []),
      ...(canShowWait(piece, viewer) && piece.shieldLimited ? [t('weirdGuard.shieldLimited')] : []),
      ...(canShowWait(piece, viewer) && piece.recoilStun ? [t('weirdGuard.recoilStunned')] : []),
      ...(piece.blessWard && canShowWait(piece,viewer) ? [t('weirdBless.ward')] : []),
      ...(piece.boost > 0 ? [t('weirdLocal.boostStatus', piece.boost)] : []),
      ...(piece.fear > 0 ? [t('weirdLocal.fearStatus', piece.fear)] : []),
      ...(piece.chill > 0 ? [t('weather.tag.chill', piece.chill)] : []),
      ...(piece.revive > 0 ? [t('cards.tag.revive', piece.revive)] : []),
    ],
  };
}

/** Dòng trạng thái; thua vì thời tiết có chữ riêng. */
export function statusText(status: WeirdStatus, t: Translate): string {
  if (status.over && (status.reason === 'burned' || status.reason === 'fell')) {
    const side = (c: Color) => t(c === 'w' ? 'white' : 'black');
    return t(status.reason === 'burned' ? 'weather.kingBurned' : 'weather.kingFell', side(status.winner === 'w' ? 'b' : 'w'), side(status.winner));
  }
  return chessStatus(status as Status, t);
}

/**
 * Cảnh báo hành động bị cấm (null = đóng): 'effect' = nước ăn bị cấm vì hiệu ứng của quân bị ăn sẽ làm lộ Vua;
 * 'controlled' = bị cấm vì quân ẩn (spec 3.4 mục 1, 5; phán quyết U), không lộ quân nào.
 */
export function ForbiddenDialog({ reason, onClose }: { reason: 'controlled' | 'effect' | null; onClose: () => void }) {
  const { t } = useLocale();
  const controlled = reason === 'controlled';
  useEffect(() => {
    if (reason !== null) playSfx('illegal');
  }, [reason]);
  return (
    <PixelDialog
      open={reason !== null}
      tone="danger"
      title={t(controlled ? 'weirdLocal.cannotMove' : 'weirdLocal.cannotCapture')}
      onClose={onClose}
      actions={<button className="wc-btn primary" data-autofocus onClick={onClose}>{t('weirdLocal.understood')}</button>}
    >
      <p>{t(controlled ? 'weirdLocal.controlledWarning' : 'weirdLocal.forbiddenWarning')}</p>
    </PixelDialog>
  );
}
