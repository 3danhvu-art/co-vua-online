import type { Color, Promotion, Status } from '../rules';
import { type AbilityCode, boardFromFen, fileOf, initialBoard, makePiece, nameOf, other, parseSquare, rankOf, type WeirdState } from './board';
import { stateFromHintSnapshot, weirdHintSnapshot, weirdView } from './view';
import { initWeather } from './weather';
import { between, envOf } from './weather/env';
import { advanceWeather } from './weather/advance';
import { crown } from './abilities/struggle';
import { ageRest, restTargetNames } from './abilities/rest';
import { ABILITY_INFO } from './catalog';
import { CARD_INFO, ENERGY_HALF } from './cards/catalog';
import { cardBlock, cardGivesCheck, cardsCanAct, cardTargets, EFFECTS } from './cards/play';
import { applySwap, bonusDraw, gainEnergy, initCards, refillFromQueue } from './cards/state';
import type { CardBlock, CardCode, CardInput, CardRulesVersion, Cards, Deck, GhostInput, PendingRevive, ReviveInput, SwapInput } from './cards/types';
import { decoyAt, dropDecoy, ghostPieces, hiddenFrom, resolveMove, type Resolved } from './cards/hidden';
import { endGhost, ghostMoves, pauseGhost } from './cards/effects/ghost';
import { REVIVE_WINDOW_TURNS, reviveSquares } from './cards/effects/revive';
import { ABILITY_KINDS, type Applied, applyBump, applyMove, applyPass, hasLegalMove, inCheck, legalMoves as generate, type MoveKind, type WeirdEvent, type WeirdMove } from './moves';

// Trạng thái là bất biến nên nước hợp lệ của mỗi trạng thái chỉ cần tính một lần.
const cache = new WeakMap<WeirdState, WeirdMove[]>();
export function legalMoves(state: WeirdState): WeirdMove[] {
  let moves = cache.get(state);
  if (!moves) cache.set(state, (moves = generate(state)));
  return moves;
}

const viewCache = new WeakMap<WeirdState, WeirdMove[]>();
/** Nước đi trong góc nhìn của bên đang đi (giao diện dùng để tô ô). */
export function viewMoves(state: WeirdState): WeirdMove[] {
  let moves = viewCache.get(state);
  if (!moves) viewCache.set(state, (moves = generate(weirdView(state, state.turn))));
  return moves;
}

export type RestInput = { rest: string; to: string };
export const isRestAction = (a: WeirdAction | RestInput): a is RestInput => 'rest' in a;

export type MoveInput = { from: string; to: string; promotion?: Promotion; via?: MoveKind };
/** Một hành động trong ván: nước đi, đánh bài, đổi bài, nước giả Trợ Quân, chọn ô phục sinh. */
export type WeirdAction = MoveInput | CardInput | SwapInput | GhostInput | ReviveInput;
export const isMoveAction = (a: WeirdAction): a is MoveInput => 'from' in a;
export const isCardAction = (a: WeirdAction): a is CardInput => 'card' in a;
export const isSwapAction = (a: WeirdAction): a is SwapInput => 'swap' in a;
export const isGhostAction = (a: WeirdAction): a is GhostInput => 'ghost' in a;
export const isReviveAction = (a: WeirdAction): a is ReviveInput => 'revive' in a;
/** Bộ trang bị của một bên: ô xuất phát của quân → ability. */
export type Loadout = Readonly<Record<string, readonly AbilityCode[]>>;

/** Pha đi giả đang chạy cho bên đến lượt (chưa hết lượt và chưa bị tạm ngắt vì chiếu). */
export const isGhostActive = (state: WeirdState): boolean => {
  const g = state.cards?.ghost;
  return Boolean(g && g.color === state.turn && g.turns > 0 && !g.paused && (state.cards?.rules === 2 || !weirdInCheck(state)));
};

/** Khoá thế cờ theo luật thật (cả ability đã dùng / đã lộ, bộ đếm, nước thêm); ô qua đường chỉ tính khi có tốt ăn được. */
function positionKey(state: WeirdState): string {
  const { board, turn, castling, ep, extra, weather, cards } = state;
  const cellKey = (p: WeirdState['board'][number]) => p
      ? `${p.color}${p.type}${p.abilities.join('+')}/${p.spent.join('+')}/${p.shown.join('+')}/${p.type === 'p' && p.moved ? 'm' : ''}${p.masked ? 'M' : ''}${p.known ? 'K' : ''}${p.boost}.${p.fear}.${p.wait}.${p.burn}.${p.stun}.${p.weak}.${p.chill}.${p.revive}${p.shieldLimited ? "S" : ""}${p.recoilStun ? "R" : ""}`
      : '.';
  const cells = board.map(cellKey);
  const rest = state.restRules === 1
    ? ['RS1:' + (state.restReserves ?? []).map(({ piece, left }) => `${piece.id}:${cellKey(piece)}:${left}`).sort().join(';')]
    : [];
  const epLive = ep !== null && legalMoves(state).some((move) => move.kind === 'enpassant');
  const wx = weather
    ? [weather.kind, weather.tiles.map((t) => `${t.skill}:${t.squares.join('.')}:${t.left}`).join(';'), weather.lost ? `${weather.lost.color}${weather.lost.reason}` : '-'].join('|')
    : '-';
  return [cells.join(','), turn, Object.values(castling).map(Number).join(''), epLive ? ep : '-', extra ?? '-', wx, cardsKey(cards), ...rest].join(' ');
}

/** Phần bài của khoá thế cờ: tay, chờ, số lá còn trong bộ, số lá đã đánh, năng lượng, đã đánh lá lượt này, sương, pha đi giả, phục sinh. */
function cardsKey(cards: Cards | null): string {
  if (!cards) return '-';
  const side = (c: Cards['w']) => `${c.hand.join('+')}/${c.queue.join('+')}/${c.deck.length}/${c.played}/${c.energy}`;
  const fog = cards.fog ? `${cards.fog.color}${cards.fog.left}` : '-';
  const ghost = cards.ghost
    ? `${cards.ghost.color}${cards.ghost.turns}${cards.ghost.paused ? 'P' : ''}/${cards.ghost.pieceId}:${Object.entries(cards.ghost.at).map(([id, sq]) => `${id}=${sq}`).sort().join('.')}`
    : '-';
  const watches = cards.reviveWatches.length
    ? cards.reviveWatches.map((w) => `${w.color}${w.type}:${w.victimId}:${w.killerId}@${w.square}#${w.turns}`).join(';')
    : '-';
  const pending = cards.pendingRevive
    ? `${cards.pendingRevive.color}${cards.pendingRevive.type}:${cards.pendingRevive.victimId}@${cards.pendingRevive.origin}->${cards.pendingRevive.squares.join('.')}`
    : '-';
  const skip = `${cards.skipTurns.w ? 'w' : '-'}${cards.skipTurns.b ? 'b' : '-'}`;
  return [side(cards.w), side(cards.b), cards.turnCard ? 't' : '-', fog, ghost, watches, pending, skip, cards.reviveSeq].join('|');
}

export function withSeen(state: Omit<WeirdState, 'seen'>, seen: readonly string[] = []): WeirdState {
  const next = { ...state, seen };
  next.seen = [...seen, positionKey(next)];
  return next;
}

/** Khởi đầu tìm kiếm với thông tin bên đang đi được phép biết. */
export const weirdHintPosition = (state: WeirdState): WeirdState => withSeen(stateFromHintSnapshot(weirdHintSnapshot(state)));

/** decks: bộ bài hai bên (cần seed); không truyền thì ván không có bài. */
export function newWeirdGame(loadouts: Record<Color, Loadout>, options: { seed?: number; decks?: Record<Color, Deck>; cardRules?: CardRulesVersion; guardRules?: WeirdState['guardRules']; restRules?: WeirdState['restRules'] } = {}): WeirdState {
  if (options.decks && options.seed === undefined) throw new Error('Ván có bộ bài cần hạt giống (seed).');
  const abilities = (id: string) => {
    const color: Color = Number(id[1]) <= 2 ? 'w' : 'b';
    return loadouts[color][id] ?? [];
  };
  return withSeen({
    ...(options.guardRules ? { guardRules: options.guardRules } : {}),
    ...(options.restRules ? { restRules: options.restRules, restReserves: [] } : {}),
    board: initialBoard(abilities),
    turn: 'w',
    castling: { wk: true, wq: true, bk: true, bq: true },
    ep: null,
    halfmove: 0,
    fullmove: 1,
    extra: null,
    weather: options.seed === undefined ? null : initWeather(options.seed),
    cards: options.decks && options.seed !== undefined ? initCards(options.decks, options.seed, options.cardRules) : null,
  });
}

export const weirdFromFen = (fen: string): WeirdState => withSeen(boardFromFen(fen));

export const weirdInCheck = (state: WeirdState) => inCheck(state.board, state.turn, envOf(state));

function insufficient({ board }: WeirdState): boolean {
  // Bỏ qua ability; Zombie tính như Tốt.
  const pieces = board.flatMap((p, i) => (p && p.type !== 'k' ? [{ ...p, square: i }] : []));
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) return true;
  const shade = (i: number) => (fileOf(i) + rankOf(i)) % 2;
  return pieces.every((p) => p.type === 'b') && new Set(pieces.map((p) => shade(p.square))).size === 1;
}

export type WeirdStatus = Status | { over: true; winner: Color; reason: 'burned' | 'fell' };

export function weirdStatus(state: WeirdState): WeirdStatus {
  return statusOf(state, true);
}

/**
 * weirdStatus cho thế theo góc nhìn của viewer (máy, gợi ý). Khi đối thủ đang có hiệu ứng ẩn (Sương Mù, Trợ Quân đi giả),
 * bàn góc nhìn có thể thiếu quân thật nên không xét hoà thiếu quân: ván thật chưa hết thì góc nhìn cũng chưa hết.
 * Không bài hay đối thủ không có hiệu ứng ẩn: y như weirdStatus.
 */
export function weirdViewStatus(state: WeirdState, viewer: Color): WeirdStatus {
  const enemy = other(viewer);
  const hiding = state.cards?.fog?.color === enemy || state.cards?.ghost?.color === enemy;
  return statusOf(state, !hiding);
}

/** Full rules at a Review leaf, with an existence check in place of materializing all moves. */
export function weirdReviewLeaf(state: WeirdState): { status: WeirdStatus; hasBoardMove: boolean } {
  let hasBoardMove = false;
  const status = statusOf(state, true, () => (hasBoardMove =
    cache.has(state) ? legalMoves(state).length > 0 : hasLegalMove(state)));
  return { status, hasBoardMove };
}

function statusOf(state: WeirdState, judgeMaterial: boolean, hasBoardMove = () => legalMoves(state).length > 0): WeirdStatus {
  const lost = state.weather?.lost;
  if (lost) return { over: true, winner: other(lost.color), reason: lost.reason };
  if (state.cards?.pendingRevive) return { over: false, turn: state.turn, check: false };
  const check = weirdInCheck(state);
  // Đang đi nước giả hoặc còn lá "tính nước" đánh được thì chưa hết nước.
  if (!isGhostActive(state) && !hasBoardMove() && !cardsCanAct(state) && !canReturnRest(state)) {
    return check ? { over: true, winner: other(state.turn), reason: 'checkmate' } : { over: true, winner: null, reason: 'stalemate' };
  }
  const draw = (reason: 'insufficient' | 'threefold' | 'fifty'): Status => ({ over: true, winner: null, reason });
  const waiting = state.cards?.rules !== 2 && (state.cards?.ghost?.turns ?? 0) > 0;
  if (judgeMaterial && !waiting && !(state.restRules === 1 && state.restReserves?.length) && insufficient(state)) return draw('insufficient');
  const key = state.seen[state.seen.length - 1];
  if (state.seen.filter((k) => k === key).length >= 3) return draw('threefold');
  if (state.halfmove >= 100) return draw('fifty');
  return { over: false, turn: state.turn, check };
}

function matches(move: WeirdMove, input: MoveInput): boolean {
  return nameOf(move.from) === input.from && nameOf(move.to) === input.to;
}

export type Target = { to: string; ability: boolean }; // ability = chỉ đến được bằng kiểu nước của ability

/** Các nước từ ô `from` trong góc nhìn của bên đang đi (không tính pass). */
const fromView = (state: WeirdState, from: string) =>
  viewMoves(state).filter((m) => m.kind !== 'pass' && nameOf(m.from) === from);

/** Ô đích của quân ở `from`; ability: true khi mọi biến thể đến ô đó đều là kiểu ability. */
export function weirdTargets(state: WeirdState, from: string): Target[] {
  if (weirdStatus(state).over || state.cards?.pendingRevive || isGhostActive(state)) return [];
  const targets = new Map<string, boolean>();
  for (const m of fromView(state, from)) {
    const to = nameOf(m.to);
    targets.set(to, (targets.get(to) ?? true) && ABILITY_KINDS.includes(m.kind));
  }
  return [...targets].map(([to, ability]) => ({ to, ability }));
}

/** Các kiểu nước khác nhau từ → đến; thứ tự R3 và việc bỏ nước cùng hiệu ứng do bộ sinh nước đảm nhiệm, ở đây chỉ gộp phong cấp. */
export function weirdOptions(state: WeirdState, from: string, to: string): MoveKind[] {
  if (weirdStatus(state).over || state.cards?.pendingRevive || isGhostActive(state)) return [];
  const kinds: MoveKind[] = [];
  for (const m of fromView(state, from)) {
    if (nameOf(m.to) === to && !kinds.includes(m.kind)) kinds.push(m.kind);
  }
  return kinds;
}

export function weirdNeedsPromotion(state: WeirdState, from: string, to: string): boolean {
  if (state.cards?.pendingRevive || isGhostActive(state)) return false;
  return viewMoves(state).some((m) => matches(m, { from, to }) && m.promotion);
}

const LETTER = { p: '', z: '', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' } as const;
/** Ability của các kiểu nước chỉ có nhờ ability, ghi sau nước đi. */
const TAG: Partial<Record<MoveKind, AbilityCode>> = {
  boost: 'confident',
  quick: 'quick',
  jump: 'jump',
  bash: 'bash',
  forceCastle: 'castle',
};

/**
 * Ký hiệu kiểu v1 + dấu chiếu, rồi [Ability] hoặc (bị chặn); pass là "…".
 * crowned: bên bị chiếu hết đã lên ngôi Vua mới nên chỉ là chiếu.
 */
function notation(before: WeirdState, move: WeirdMove, events: WeirdEvent[], after: WeirdState, crowned: boolean): string {
  const piece = before.board[move.from]!;
  // Shield chặn: không có sự kiện move, quân ăn đứng yên.
  const blocked = move.kind !== 'pass' && !events.some((e) => e.type === 'move');
  const capture = blocked || events.some((e) => e.type === 'capture');
  const base =
    move.kind === 'pass'
      ? '…'
      : move.kind === 'castle' || move.kind === 'forceCastle'
        ? move.to > move.from ? 'O-O' : 'O-O-O'
        : `${LETTER[piece.type]}${nameOf(move.from)}${capture ? 'x' : '-'}${nameOf(move.to)}${move.promotion ? `=${move.promotion.toUpperCase()}` : ''}`;
  let mark: string;
  if (crowned) mark = '+';
  else if (after.cards?.pendingRevive) mark = '';
  else if (after.extra !== null) {
    // Còn nước thêm của Xe: lượt chưa đổi, xét Vua đối thủ.
    mark = inCheck(after.board, other(after.turn), envOf(after)) ? '+' : '';
  } else {
    const status = weirdStatus(after);
    mark = status.over && status.reason === 'checkmate' ? '#' : weirdInCheck(after) ? '+' : '';
  }
  // Nước bị chặn bằng ability vẫn kích hoạt (đã lộ) nên vẫn ghi tên.
  const tag = TAG[move.kind];
  return base + mark + (blocked ? ' (bị chặn)' : '') + (tag ? ` [${ABILITY_INFO[tag].name}]` : '');
}

/** Được bỏ lượt: nước thêm của Xe (sau Force Castle), hoặc bị thời tiết khống chế hết (nước duy nhất là pass). */
export const weirdCanPass = (state: WeirdState): boolean =>
  !weirdStatus(state).over && !state.cards?.pendingRevive && !isGhostActive(state) && legalMoves(state).some((m) => m.kind === 'pass');

export type Played = { state: WeirdState; events: WeirdEvent[]; notation: string };

/**
 * Năng lượng từ nước vừa đi: chỉ quân bị bên đi ăn trực tiếp (sự kiện capture), không tính Boom, thời tiết, cháy.
 * Quân Trợ Quân đang giả dạng tính như Tốt.
 */
function energize(applied: Applied, mover: Color): Applied {
  const cards = applied.state.cards;
  if (!cards) return applied;
  let next = cards;
  for (const event of applied.events) {
    if (event.type !== 'capture') continue;
    const victim = applied.removed.find((p) => p.id === event.target);
    if (victim) next = gainEnergy(next, mover, ENERGY_HALF[victim.masked ? 'p' : victim.type]);
  }
  return next === cards ? applied : { ...applied, state: { ...applied.state, cards: next } };
}

/** Giảm stun/weak/chill của bên vừa đi khi không bật thời tiết (bộ đếm giống advanceWeather bước 1). */
function tickNoWeatherCounters(state: Omit<WeirdState, 'seen'>): Omit<WeirdState, 'seen'> {
  const mover = other(state.turn);
  if (!state.board.some((p) => p?.color === mover && (p.stun || p.weak || p.chill))) return state;
  const board = state.board.map((p) =>
    p?.color === mover && (p.stun || p.weak || p.chill)
      ? { ...p, stun: Math.max(0, p.stun - 1), weak: Math.max(0, p.weak - 1), chill: Math.max(0, p.chill - 1) }
      : p,
  );
  return { ...state, board };
}

/**
 * Lượt vừa đổi (một nước): bên mới chưa đánh lá nào, sương bớt 1 nước (về 0 thì tan),
 * giảm dấu Phục Sinh của bên vừa tới lượt, mở lại pha đi giả nếu vừa giải chiếu xong,
 * giảm cửa sổ trả thù của bên vừa đi hết lượt, rồi xét mốc thêm bài.
 */
function turnChanged<S extends Omit<WeirdState, 'seen'>>(state: S): S {
  if (!state.cards) return state;
  const cards = state.cards;
  const left = cards.fog && cards.fog.left > 1 ? { ...cards.fog, left: cards.fog.left - 1 } : null;
  const mover = other(state.turn);
  const board = state.board.some((p) => p?.color === state.turn && p.revive > 0)
    ? state.board.map((p) => (p?.color === state.turn && p.revive > 0 ? { ...p, revive: p.revive - 1 } : p))
    : state.board;
  let ghost = cards.ghost;
  if (cards.rules === 2 && ghost?.paused && ghost.color === mover) {
    const turns = ghost.turns - 1;
    ghost = turns > 0 ? { ...ghost, turns, paused: undefined } : null;
  }
  const alive = new Set(board.flatMap((p) => (p ? [p.id] : [])));
  const reviveWatches = cards.reviveWatches
    .map((w) => (w.color === mover ? { ...w, turns: w.turns - 1 } : w))
    .filter((w) => w.turns > 0 && alive.has(w.killerId));
  return bonusDraw({
    ...state,
    board,
    cards: { ...cards, turnCard: false, fog: left, ghost, reviveWatches },
  });
}

/**
 * Còn nước thật khác bỏ lượt (hoặc chỉ còn bỏ lượt) mà góc nhìn của bên đang đi không có.
 * Góc nhìn còn nước khác bỏ lượt thì không kẹt: xét trước, rẻ nhất; rồi mới sinh nước thật và xét bài.
 */
function viewStuck(state: WeirdState): boolean {
  const moving = (moves: WeirdMove[]) => moves.some((m) => m.kind !== 'pass');
  const seen = generate(weirdView(state, state.turn));
  if (moving(seen)) return false;
  const real = generate(state);
  const stuck = moving(real) || (real.length > 0 && seen.length === 0);
  return stuck && !cardsCanAct(state);
}

/** Resolve exactly the candidate chosen on the projected board, without advancing the position. */
function resolvedProjection(state: WeirdState, move: WeirdMove): { decoy: string | null; resolved: Resolved } {
  const decoy = decoyAt(state, move.to);
  const resolved = decoy || jumpsDecoy(state, move)
    ? onDecoy(state, move)
    : resolveMove(state, move, legalMoves(state));
  return { decoy, resolved };
}

const canPlayProjectedMove = (state: WeirdState): boolean =>
  viewMoves(state).some((move) => move.kind !== 'pass' && resolvedProjection(state, move).resolved.kind !== 'forbidden');

/**
 * A decoy can leave a geometric target which the real resolver rejects. Keep
 * the illusion if the viewer can still act: do not reveal it merely because
 * some targets are forbidden. Neither masked material nor Fog is changed.
 */
function rescueDecoyProjection(state: WeirdState): { state: WeirdState; events: WeirdEvent[] } {
  const cards = state.cards;
  const ghost = cards?.ghost;
  const unchanged = { state, events: [] };
  if (!cards || cards.rules === 2 || cards.fog || cards.pendingRevive || !ghost ||
      ghost.color === state.turn || ghost.paused || state.weather?.lost) return unchanged;
  const decoys = ghostPieces(state, state.turn);
  if (!decoys.length || canPlayProjectedMove(state)) return unchanged;
  const actual = legalMoves(state);
  if (!actual.length || actual.some((move) => move.kind === 'pass')) return unchanged;

  // An allowed cast or swap is still an escape route. Re-check after those
  // same-turn actions, as they can spend the viewer's last available option.
  const side = cards[state.turn];
  if (side.queue.length || [...new Set(side.hand)].some((card) =>
    cardBlock(state, card) === null && cardTargets(state, card).some((targets) =>
      !cardGivesCheck(state, { card, hand: -1, targets })),
  )) return unchanged;

  const release = (pieces: typeof decoys) => {
    const trial = pieces.reduce((position, { piece }) => dropDecoy(position, piece.id), state);
    return canPlayProjectedMove(trial) ? {
      state: trial,
      events: pieces.map(({ piece, fake }): WeirdEvent => ({ type: 'ghostHit', piece: piece.id, square: nameOf(fake) })),
    } : null;
  };
  // At most five decoys can coexist. Prefer one; only remove additional
  // decoys if no smaller subset restores a genuinely applicable option.
  for (let count = 1; count <= decoys.length; count++) {
    for (let mask = 1; mask < (1 << decoys.length); mask++) {
      const pieces = decoys.filter((_, i) => Boolean(mask & (1 << i)));
      if (pieces.length !== count) continue;
      const recovered = release(pieces);
      if (recovered) return recovered;
    }
  }
  return unchanged;
}

/**
 * Đầu lượt (sau turnChanged): quân Trợ Quân chết → kết thúc ngay; bỏ bóng giả của quân đã mất;
 * hết lượt chờ → ghostEnd; Vua chủ bị chiếu khi tới lượt chủ → tạm ngắt để giải chiếu;
 * góc nhìn của bên đang đi hết nước mà luật thật còn → tan hiệu ứng ẩn.
 */
function hiddenCheck<S extends Omit<WeirdState, 'seen'>>(state: S): { state: S; events: WeirdEvent[] } {
  const cards = state.cards;
  if (!cards || (!cards.ghost && !cards.fog) || state.weather?.lost) return { state, events: [] };
  let next = state;
  const events: WeirdEvent[] = [];
  if (cards.ghost) {
    const alive = new Set(state.board.flatMap((p) => (p ? [p.id] : [])));
    if (cards.ghost.pieceId && !alive.has(cards.ghost.pieceId)) {
      const ended = endGhost(next);
      return { state: ended.state, events: [ended.event] };
    }
    // Bóng giả không bao giờ che quân thật: ô giả có quân thật tới (bị đẩy, đi vào…) thì bóng tan (ghostHit).
    const owner = cards.ghost.color;
    const moved = new Set(ghostPieces(state, other(owner)).map((g) => g.real));
    const at: Record<string, number> = {};
    for (const [id, fake] of Object.entries(cards.ghost.at)) {
      if (!alive.has(id)) continue;
      if (cards.rules !== 2 && id === cards.ghost.pieceId && cards.ghost.turns === 0) {
        events.push({ type: 'ghostHit', piece: id, square: nameOf(fake) });
        continue;
      }
      if (state.board[fake] && !moved.has(fake)) events.push({ type: 'ghostHit', piece: id, square: nameOf(fake) });
      else at[id] = fake;
    }
    next = { ...state, cards: { ...cards, ghost: { ...cards.ghost, at } } };
  }
  const full: WeirdState = { ...next, seen: [] };
  const ghost = next.cards!.ghost;
  const ownerTurn = ghost?.color === next.turn;
  const over = ownerTurn && ghost!.turns === 0;
  if (over) {
    const ended = endGhost(next);
    return { state: ended.state, events: [...events, ended.event] };
  }
  if (ghost && ownerTurn) {
    if (inCheck(next.board, next.turn, envOf(next))) {
      const paused = ghost.paused ? { state: next, events: [] } : pauseGhost(next);
      return { state: paused.state, events: [...events, ...paused.events] };
    }
    if (cards.rules !== 2 && ghost.paused) {
      return { state: { ...next, cards: { ...next.cards!, ghost: { ...ghost, paused: undefined } } }, events };
    }
  }
  if (ghost?.paused) return { state: next, events };
  if (!viewStuck(full)) {
    const rescued = rescueDecoyProjection(full);
    return rescued.state === full ? { state: next, events } : {
      state: { ...next, cards: rescued.state.cards }, events: [...events, ...rescued.events],
    };
  }
  if (ghost) {
    if (cards.rules !== 2) {
      // Relinquish only the misleading decoys. Turning an opponent's cramped
      // view into a real pass must not consume a recruit's remaining wait.
      const vanished: WeirdEvent[] = ghostPieces(next, other(ghost.color)).map(({ piece, fake }) => (
        { type: 'ghostHit', piece: piece.id, square: nameOf(fake) }
      ));
      return { state: { ...next, cards: { ...next.cards!, ghost: { ...ghost, at: {} } } }, events: [...events, ...vanished] };
    }
    const ended = endGhost(next);
    return { state: ended.state, events: [...events, ended.event] };
  }
  return { state: { ...next, cards: { ...next.cards!, fog: null } }, events };
}

/** Lượt mới bắt đầu: turnChanged rồi xét kết thúc/tạm ngắt hiệu ứng ẩn. */
function turnStarted<S extends Omit<WeirdState, 'seen'>>(state: S): { state: S; events: WeirdEvent[] } {
  return hiddenCheck(turnChanged(state));
}

/** Ghi nhận quân mang dấu Phục Sinh bị ăn hoặc kích hoạt chọn ô phục sinh nếu vừa ăn lại đúng quân địch giết nó. */
function processReviveCapture(before: WeirdState, applied: Applied, projectWeather: boolean): { applied: Applied; paused: boolean } {
  const cards = applied.state.cards;
  if (!cards) return { applied, paused: false };
  const mover = before.turn;
  let watches = cards.reviveWatches;
  let pendingRevive: PendingRevive | null = null;

  if (!projectWeather && applied.state.extra === null) {
    for (const event of applied.events) {
      if (event.type !== 'capture') continue;
      const idx = watches.findIndex((w) => w.color === mover && w.killerId === event.target);
      if (idx < 0) continue;
      const watch = watches[idx];
      watches = watches.filter((_, i) => i !== idx);
      if (!pendingRevive) {
        const probe: WeirdState = { ...applied.state, seen: [] };
        const squares = reviveSquares(weirdView(probe, mover), watch.square, mover, watch.type);
        const lost = applied.state.weather?.lost;
        // An enemy hidden effect must not allow the prompt itself to reveal the true board.
        // Resolve a terminal position after the choice instead when such an effect is active.
        const enemy = other(mover);
        const enemyHidden = cards.fog?.color === enemy || cards.ghost?.color === enemy;
        const noReply = !enemyHidden && !hasLegalMove(probe) && !cardsCanAct(probe) && (!weirdInCheck(probe) || crown(probe) === null);
        if (squares.length > 0 && !lost && !noReply) {
          pendingRevive = { color: mover, type: watch.type, victimId: watch.victimId, origin: watch.square, squares };
        }
      }
    }
  }

  const alive = new Set(applied.state.board.flatMap((p) => (p ? [p.id] : [])));
  for (const event of applied.events) {
    if (event.type !== 'capture') continue;
    const victim = applied.removed.find((p) => p.id === event.target);
    if (!victim || victim.color === mover || victim.revive <= 0 || !alive.has(event.piece)) continue;
    const square = parseSquare(event.square);
    if (square === null) continue;
    watches = [...watches, { color: victim.color, type: victim.type, victimId: victim.id, killerId: event.piece, square, turns: REVIVE_WINDOW_TURNS }];
  }

  const nextCards: Cards = { ...cards, reviveWatches: watches, pendingRevive };
  if (!pendingRevive) {
    if (watches === cards.reviveWatches) return { applied, paused: false };
    return { applied: { ...applied, state: { ...applied.state, cards: nextCards } }, paused: false };
  }
  return {
    applied: {
      ...applied,
      state: { ...applied.state, turn: mover, fullmove: before.fullmove, cards: nextCards },
    },
    paused: true,
  };
}

/** Áp dụng một hành động đã lấy từ danh sách nước hợp lệ. */
export function advanceWeird(state: WeirdState, move: WeirdMove, projectWeather = false) {
  return finishTurn(state, energize(applyMove(state, move), state.turn), projectWeather);
}

/** Chạy nhịp bộ đếm / thời tiết + turnStarted cho trạng thái vừa đổi lượt. */
function stepTurn(raw: Omit<WeirdState, 'seen'>, projectWeather: boolean): { state: Omit<WeirdState, 'seen'>; events: WeirdEvent[] } {
  const rested = raw.extra === null ? ageRest(raw, other(raw.turn)) : { state: raw, events: [] };
  const ticked = raw.extra === null
    ? (rested.state.weather ? advanceWeather(rested.state, projectWeather) : { state: tickNoWeatherCounters(rested.state), events: [] })
    : rested;
  const started = ticked.state.extra === null ? turnStarted(ticked.state) : { state: ticked.state, events: [] };
  return { state: started.state, events: [...rested.events, ...ticked.events, ...started.events] };
}

/** Phần sau nước (hoặc lá "tính nước"): phục sinh (nếu ăn lại), nhịp thời tiết, skipTurn, Struggle Round. */
function finishTurn(state: WeirdState, rawApplied: Applied, projectWeather: boolean, checkRevive = true) {
  const checked = checkRevive ? processReviveCapture(state, rawApplied, projectWeather) : { applied: rawApplied, paused: false };
  if (checked.paused) {
    return { state: withSeen(checked.applied.state, state.seen), events: checked.applied.events, crowned: false };
  }
  const applied = checked.applied;
  const stepped = stepTurn(applied.state, projectWeather);
  let events = [...applied.events, ...stepped.events];
  let next = withSeen(stepped.state, state.seen);

  // Cả hai phe có thể cần bỏ lượt liên tiếp. Phe đang bị chiếu được đi và hết nợ.
  while (next.extra === null && next.cards?.skipTurns[next.turn] && !next.weather?.lost && !weirdStatus(next).over) {
    const skippedColor = next.turn;
    const clearedCards: Cards = { ...next.cards, skipTurns: { ...next.cards.skipTurns, [skippedColor]: false } };
    if (weirdInCheck(next)) {
      const { seen, ...rest } = next;
      next = withSeen({ ...rest, cards: clearedCards }, seen.slice(0, -1));
      break;
    } else {
      let ghost = clearedCards.ghost;
      if (ghost && ghost.color === skippedColor && !ghost.paused && ghost.turns > 0) {
        ghost = { ...ghost, turns: ghost.turns - 1 };
      }
      const clearedState: WeirdState = { ...next, cards: { ...clearedCards, ghost } };
      const passed = applyPass(clearedState);
      const upkept = passed.events.filter((e) => e.type !== 'pass');
      const afterSkip = stepTurn(passed.state, projectWeather);
      events = [...events, { type: 'skipTurn', color: skippedColor }, ...upkept, ...afterSkip.events];
      next = withSeen(afterSkip.state, next.seen);
    }
  }

  const crowned = next.extra === null && !next.weather?.lost && weirdInCheck(next) && legalMoves(next).length === 0 && !cardsCanAct(next) && !canReturnRest(next)
    ? crown(next)
    : null;
  if (!crowned) return { state: next, events, crowned: false };

  // Struggle Round cũng là một nước.
  const afterCrown = stepTurn(crowned.state, projectWeather);
  return {
    state: withSeen(afterCrown.state, next.seen),
    events: [...events, ...crowned.events, ...afterCrown.events],
    crowned: true,
  };
}

/**
 * Vua đối thủ của viewer đang bị chiếu (luật thật) mà ô của Vua đó ẩn với viewer (sương):
 * giao diện của viewer không được báo chiếu (dấu +, dòng trạng thái, tiếng chiếu), vì như thế là lộ vị trí Vua.
 */
export function weirdCheckHidden(state: WeirdState, viewer: Color): boolean {
  if (!state.cards) return false;
  const enemy = other(viewer);
  const king = state.board.findIndex((p) => p?.color === enemy && p.type === 'k');
  return king >= 0 && hiddenFrom(state, viewer).has(king) && inCheck(state.board, enemy, envOf(state));
}

/** Ký hiệu nước va chạm quân ẩn: quân dời tới ô dừng (hoặc đứng yên) + dấu chiếu. */
function bumpNotation(before: WeirdState, from: number, stopAt: number, after: WeirdState): string {
  const status = weirdStatus(after);
  const mark = status.over && status.reason === 'checkmate' ? '#' : weirdInCheck(after) ? '+' : '';
  return `${LETTER[before.board[from]!.type]}${nameOf(from)}-${nameOf(stopAt)}${mark} (bị chặn bởi quân ẩn)`;
}

/**
 * Đi một nước; null nếu sai luật, ván đã kết thúc, đang chờ chọn ô phục sinh, hoặc đang đi nước giả Trợ Quân.
 * Nước chọn trong góc nhìn mà luật thật không có thì xử theo luật va chạm (resolveMove):
 * 'forbidden' nếu luật thật cấm (hiệu ứng làm lộ Vua, ô bị quân ẩn khống chế, ghim): không đổi gì, không lộ gì;
 * va chạm quân ẩn là một nước (dừng trước quân ẩn hoặc đứng yên, mất lượt).
 */
export function playWeird(state: WeirdState, input: MoveInput): Played | 'forbidden' | null {
  if (weirdStatus(state).over || state.cards?.pendingRevive || isGhostActive(state)) return null;
  // R3: không via thì lấy biến thể đầu tiên, chọn trong góc nhìn để luật ẩn không đổi biến thể.
  const wanted = (m: WeirdMove) =>
    matches(m, input) && (!m.promotion || m.promotion === input.promotion) && (!input.via || m.kind === input.via);
  const chosen = viewMoves(state).find(wanted) ?? legalMoves(state).find(wanted);
  if (!chosen) return null;
  const { decoy, resolved } = resolvedProjection(state, chosen);
  if (resolved.kind === 'forbidden') return 'forbidden';
  if (resolved.kind === 'bump') {
    let bumped = applyBump(state, chosen.from, resolved.stopAt, resolved.revealed);
    // Đụng vị trí thật của quân đi giả: quân đó lộ, bóng giả của nó tan.
    const ghostHit = ghostPieces(state, state.turn).find((g) => g.real === resolved.revealed);
    if (ghostHit) {
      bumped = {
        ...bumped,
        state: dropDecoy(bumped.state, ghostHit.piece.id),
        events: [...bumped.events, { type: 'ghostHit', piece: ghostHit.piece.id, square: nameOf(ghostHit.fake) }],
      };
    }
    const next = finishTurn(state, bumped, false);
    return { state: next.state, events: next.events, notation: bumpNotation(state, chosen.from, resolved.stopAt, next.state) };
  }
  if (!decoy) {
    const next = advanceWeird(state, resolved.move);
    return { state: next.state, events: next.events, notation: notation(state, resolved.move, next.events, next.state, next.crowned) };
  }
  // Ăn hụt bóng giả: quân đứng vào ô như nước thường, bóng tan (quân thật hiện lại ở ô thật).
  const applied = energize(applyMove(state, resolved.move), state.turn);
  const hit: Applied = {
    ...applied,
    state: dropDecoy(applied.state, decoy),
    events: [...applied.events, { type: 'ghostHit', piece: decoy, square: nameOf(chosen.to) }],
  };
  const next = finishTurn(state, hit, false);
  return { state: next.state, events: next.events, notation: notation(state, resolved.move, next.events, next.state, next.crowned) };
}

/** Jump (trong góc nhìn) nhảy qua bóng giả: thật ra ô đó trống nên luật thật không có nước Jump này. */
function jumpsDecoy(state: WeirdState, move: WeirdMove): boolean {
  return move.kind === 'jump' && (between(move.from, move.to) ?? []).some((sq) => decoyAt(state, sq) !== null);
}

/**
 * Lý do một hành động bị cấm ('forbidden'), để giao diện chọn lời cảnh báo:
 * 'controlled' khi do quân ẩn (Vua vào ô bị quân ẩn khống chế, ghim bởi quân ẩn — spec 3.4 mục 1, 5;
 * lá chiếu Vua đang ẩn — phán quyết U); 'effect' khi do hiệu ứng của quân bị ăn làm lộ Vua.
 * Nước bị cấm vì quân ẩn = bỏ hết quân ẩn với bên đi thì nước đó hợp lệ.
 */
export function weirdForbiddenReason(state: WeirdState, action: WeirdAction): 'controlled' | 'effect' {
  if (!isMoveAction(action)) return 'controlled';
  const ghost = state.cards?.ghost;
  // Keep the same warning when an opponent king is uncertain, whether or
  // not its visible position is a decoy.
  if (state.cards?.rules !== 2 && ghost?.color === other(state.turn) && !ghost.paused) return 'controlled';
  const hidden = state.cards ? hiddenFrom(state, state.turn) : new Set<number>();
  if (hidden.size === 0) return 'effect';
  const cleared: WeirdState = { ...state, board: state.board.map((p, i) => (hidden.has(i) ? null : p)) };
  return generate(cleared).some((m) => matches(m, action)) ? 'controlled' : 'effect';
}

/**
 * Nước (trong góc nhìn) vào ô có bóng giả (hoặc Jump qua bóng giả): thật ra ô đó trống (hoặc là vị trí thật của quân ẩn khác).
 * Theo luật va chạm trước (nước thật, va quân ẩn trên đường); còn lại mọi nước hợp lệ trong góc nhìn
 * (kể cả nước ability: jump, bash, quick; Tốt ăn chéo) là đi tới ô đó — ăn hụt, không bao giờ 'forbidden' —
 * trừ khi luật thật cấm vì Vua (spec 3.4 mục 1, 5).
 */
function onDecoy(state: WeirdState, chosen: WeirdMove): Resolved {
  const resolved = resolveMove(state, chosen, legalMoves(state));
  if (resolved.kind !== 'forbidden') return resolved;
  const hidden = hiddenFrom(state, state.turn);
  const path = chosen.kind === 'jump' ? [] : (between(chosen.from, chosen.to) ?? []);
  if (path.some((sq) => hidden.has(sq))) return resolved;
  return inCheck(applyMove(state, chosen, false).state.board, state.turn, envOf(state)) ? resolved : { kind: 'real', move: chosen };
}

/** Lý do lá không đánh được lúc này (null = đánh được); ván đã hết hoặc không có bài → 'notYourTurn'. */
export function cardBlocked(state: WeirdState, card: CardCode): CardBlock | null {
  if (!state.cards || weirdStatus(state).over) return 'notYourTurn';
  if (state.cards.pendingRevive !== null) return 'pendingRevive';
  // Hết nước đi nhưng còn lá "tính nước" cứu được: không cho phí lượt-lá vào lá không tính nước rồi bị chiếu hết.
  if (!CARD_INFO[card].costsMove && legalMoves(state).length === 0 && cardsCanAct(state)) return 'noTarget';
  return cardBlock(state, card);
}

/** Hành động không đổi lượt: kiểm tra lại đường thoát, rồi thay khoá thế cờ cuối. */
function sameTurn(state: WeirdState, next: WeirdState): { state: WeirdState; events: WeirdEvent[] } {
  const { state: { seen: _seen, ...kept }, events } = rescueDecoyProjection(next);
  return { state: withSeen(kept, state.seen.slice(0, -1)), events };
}

const sameTargets = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Đánh một lá; null nếu không đánh được; 'forbidden' nếu lá chiếu Vua đối thủ đang ẩn với người đánh (phán quyết U). */
function playCard(state: WeirdState, input: CardInput): Played | 'forbidden' | null {
  const cards = state.cards!;
  const color = state.turn;
  const side = cards[color];
  if (cardBlocked(state, input.card) !== null) return null;
  if (!Number.isInteger(input.hand) || side.hand[input.hand] !== input.card) return null;
  const targets = input.targets ?? [];
  if (!cardTargets(state, input.card, false, input.piece).some((t) => sameTargets(t, targets))) return null;
  const effect = EFFECTS[input.card];
  if (effect.accepts && !effect.accepts(state, { ...input, targets })) return null;
  // Mục tiêu hiện được vì Vua đối thủ ẩn (cardTargets) nhưng luật thật là tạo chiếu: cấm, không đổi gì, không lộ gì.
  if (cardGivesCheck(state, { ...input, targets })) return 'forbidden';

  const used = refillFromQueue({ ...side, hand: side.hand.filter((_, i) => i !== input.hand), played: side.played + 1 });
  const before: WeirdState = { ...state, cards: { ...cards, [color]: used, turnCard: true } };
  const result = effect.apply(before, { ...input, targets });
  const events: WeirdEvent[] = [{ type: 'card', card: input.card, color, targets }, ...result.events];
  const notation = `[${input.card}${targets.length ? ` ${targets.join(' ')}` : ''}]`;
  // Lá không tính nước, hoặc tính nước mà lượt kết thúc sau (Trợ Quân): chưa đổi lượt.
  const keepsTurn = typeof effect.keepsTurn === 'function' ? effect.keepsTurn(state, input) : effect.keepsTurn;
  if (!effect.costsMove || keepsTurn) {
    const settled = sameTurn(state, result.state);
    return { state: settled.state, events: [...events, ...settled.events], notation };
  }

  // Lá "tính nước" kết thúc lượt như bỏ lượt: bộ đếm của bên đi, đổi lượt, rồi như sau một nước.
  // Bỏ sự kiện pass (không phải bỏ lượt thật), giữ sự kiện của bộ đếm (quân Trợ Quân hiện).
  const passed = applyPass(result.state);
  const upkept = passed.events.filter((e) => e.type !== 'pass');
  const next = finishTurn(state, { state: passed.state, events: [...events, ...upkept], removed: [] }, false, false);
  return { state: next.state, events: next.events, notation };
}

/** Chọn ô để phục sinh quân mang dấu (hoặc bỏ qua nếu null). */
function playRevive(state: WeirdState, input: ReviveInput): Played | null {
  const cards = state.cards;
  const pending = cards?.pendingRevive;
  if (!cards || !pending || pending.color !== state.turn) return null;
  const color = state.turn;
  const nextTurn = other(color);
  const nextFullmove = state.fullmove + (color === 'b' ? 1 : 0);
  const sq = input.revive === null ? null : parseSquare(input.revive);
  if (input.revive !== null && (sq === null || !pending.squares.includes(sq))) return null;
  // A visible candidate can be blocked by a hidden piece or its king. Choosing
  // one spends the opportunity without exposing why or allowing another probe.
  if (sq === null || !reviveSquares(state, pending.origin, color, pending.type).includes(sq)) {
    const after: Omit<WeirdState, 'seen'> = {
      ...state,
      turn: nextTurn,
      fullmove: nextFullmove,
      cards: { ...cards, pendingRevive: null },
    };
    const next = finishTurn(state, { state: after, events: [], removed: [] }, false, false);
    return { state: next.state, events: next.events, notation: '[revive -]' };
  }
  const seq = cards.reviveSeq + 1;
  const id = `V${color}${pending.type}${seq}`;
  const pawnHome = pending.type === 'p' && rankOf(sq) === (color === 'w' ? 1 : 6);
  const board = [...state.board];
  // Quân phục sinh quay lại giữ nguyên loại quân nhưng mất toàn bộ ability và hiệu ứng cũ.
  board[sq] = { ...makePiece(id, color, pending.type, []), moved: !pawnHome };
  const after: Omit<WeirdState, 'seen'> = {
    ...state,
    board,
    turn: nextTurn,
    fullmove: nextFullmove,
    cards: { ...cards, pendingRevive: null, skipTurns: { ...cards.skipTurns, [color]: true }, reviveSeq: seq },
  };
  const square = nameOf(sq);
  const events: WeirdEvent[] = [{ type: 'revive', piece: id, square, kind: pending.type }];
  const next = finishTurn(state, { state: after, events, removed: [] }, false, false);
  return { state: next.state, events: next.events, notation: `[revive ${square}]` };
}

/**
 * Thực hiện một hành động: nước đi (như playWeird), đánh bài, đổi bài, nước giả, phục sinh.
 * null nếu sai luật hoặc ván đã hết; 'forbidden' như playWeird.
 */
export function playAction(state: WeirdState, action: WeirdAction | RestInput): Played | 'forbidden' | null {
  if (isRestAction(action)) return playRest(state, action);
  if (isMoveAction(action)) return playWeird(state, action);
  if (!state.cards || weirdStatus(state).over) return null;
  if (isReviveAction(action)) return playRevive(state, action);
  if (state.cards.pendingRevive !== null) return null;
  if (isSwapAction(action)) {
    const cards = applySwap(state, action);
    if (!cards) return null;
    const settled = sameTurn(state, { ...state, cards });
    return { state: settled.state, events: [{ type: 'swap', color: state.turn }, ...settled.events], notation: '[swap]' };
  }
  if (isCardAction(action)) return playCard(state, action);
  if (isGhostAction(action)) return playGhost(state, action);
  return null;
}

const canReturnRest = (state: WeirdState): boolean =>
  state.restRules === 1 && Boolean(state.restReserves?.some(({ piece, left }) =>
    !left && piece.color === state.turn && restTargetNames(state, piece.id).length > 0));

export function weirdRestTargets(state: WeirdState, id: string): string[] {
  if (state.restRules !== 1 || isGhostActive(state) || weirdStatus(state).over) return [];
  return restTargetNames(state, id);
}

function playRest(state: WeirdState, input: RestInput): Played | null {
  const reserve = state.restReserves?.find(({ piece }) => piece.id === input.rest);
  if (!reserve || !weirdRestTargets(state, input.rest).includes(input.to)) return null;
  const square = parseSquare(input.to)!;
  const board = [...state.board];
  board[square] = { ...reserve.piece, moved: true };
  const restReserves = state.restReserves!.filter((item) => item.piece.id !== input.rest);
  const passed = applyPass({ ...state, board, restReserves });
  const events: WeirdEvent[] = [
    { type: 'restReturn', piece: reserve.piece.id, square: input.to },
    ...passed.events.filter((event) => event.type !== 'pass'),
  ];
  const next = finishTurn(state, { ...passed, events }, false);
  return { state: next.state, events: next.events, notation: `[Nghỉ Cái Đã ${input.to}]` };
}

/**
 * Nước giả kết thúc một lượt chờ của Trợ Quân (null = không đi nước giả):
 * ghi ô giả của quân, rồi kết thúc lượt như lượt bỏ (bộ đếm, thời tiết), turns − 1.
 * Sau lượt cuối (turns = 0) bóng giả còn nguyên suốt lượt đối thủ; ghostEnd ở đầu lượt kế của chủ (hiddenCheck).
 */
function playGhost(state: WeirdState, input: GhostInput, projectWeather = false): Played | null {
  const cards = state.cards!;
  const ghost = cards.ghost;
  if (!ghost || !isGhostActive(state)) return null;
  let at = ghost.at;
  if (input.ghost) {
    const { from, to } = input.ghost;
    if (!ghostMoves(state).some((m) => m.from === from && m.to === to)) return null;
    // Quân ở from trong góc nhìn đối thủ (vị trí giả nếu đã đi giả).
    const id = weirdView(state, other(ghost.color)).board[parseSquare(from)!]!.id;
    const target = parseSquare(to)!;
    const { [id]: _old, ...rest } = at;
    // Đi giả về đúng ô thật thì không còn là bóng giả.
    at = state.board[target]?.id === id ? rest : { ...rest, [id]: target };
  }
  const marked: WeirdState = { ...state, cards: { ...cards, ghost: { ...ghost, turns: ghost.turns - 1, at } } };
  // Như lá tính nước: bộ đếm của bên đi, đổi lượt; bỏ sự kiện pass (không phải bỏ lượt thật).
  const passed = applyPass(marked);
  const upkept = passed.events.filter((e) => e.type !== 'pass');
  const next = finishTurn(state, { state: passed.state, events: upkept, removed: [] }, projectWeather, false);
  const notation = input.ghost ? `[ghost ${input.ghost.from}-${input.ghost.to}]` : '[ghost]';
  return { state: next.state, events: next.events, notation };
}

/** Nước bỏ Lượt Ma trong cây bot: giữ luật thật, không dùng RNG thời tiết ẩn. */
export function projectGhostPass(state: WeirdState): WeirdState | null {
  if (state.cards?.pendingRevive || !isGhostActive(state)) return null;
  return playGhost(state, { ghost: null }, true)?.state ?? null;
}

/** Dựng lại ván từ bộ trang bị và danh sách hành động; ném lỗi nếu có hành động sai. */
export function replayWeird(
  loadouts: Record<Color, Loadout>,
  actions: readonly (WeirdAction | RestInput)[],
  seed?: number,
  decks?: Record<Color, Deck>,
  cardRules?: CardRulesVersion,
  modeRules?: Pick<WeirdState, 'guardRules' | 'restRules'>,
) {
  let state = newWeirdGame(loadouts, { seed, decks, cardRules, ...modeRules });
  const played: Played[] = [];
  for (const input of actions) {
    const result = playAction(state, input);
    if (!result || result === 'forbidden') throw new Error(`Hành động sai: ${JSON.stringify(input)}`);
    played.push(result);
    state = result.state;
  }
  return { state, played };
}

export { parseSquare };
