import type { Color, Promotion, Status } from '../rules';
import { type AbilityCode, boardFromFen, fileOf, initialBoard, live, makePiece, nameOf, other, parseSquare, rankOf, type Piece, reveal, spend, type WeirdState } from './board';
import { enPassantVictim } from './board';
import { stateFromHintSnapshot, weirdHintSnapshot, weirdView } from './view';
import { initWeather } from './weather';
import { between, envOf } from './weather/env';
import { resolvePortal } from './weather/portalLab';
import { advanceWeather } from './weather/advance';
import { crown } from './abilities/struggle';
import { wardOf } from './abilities/shield';
import { applyBless, type BlessInput } from './abilities/bless';
import { landReturned, type ReturnInput, returnSquares, tickResting } from './abilities/rest';
import { GAMBLE_SALT, tickGamble } from './abilities/gambler';
import { isV4 } from './ruleset';
import { ABILITY_INFO } from './catalog';
import { CARD_INFO, ENERGY_HALF } from './cards/catalog';
import { cardBlock, cardGivesCheck, cardsCanAct, cardTargets, EFFECTS } from './cards/play';
import { applySwap, bonusDraw, gainEnergy, initCards, refillFromQueue } from './cards/state';
import type { CardBlock, CardCode, CardInput, CardRulesVersion, Cards, Deck, GhostInput, PendingRevive, ReviveInput, SwapInput } from './cards/types';
import { decoyAt, dropDecoy, ghostPieces, hiddenFrom, resolveMove, type Resolved } from './cards/hidden';
import { endGhost, ghostMoves, pauseGhost } from './cards/effects/ghost';
import { REVIVE_WINDOW_TURNS, reviveSquares } from './cards/effects/revive';
import { ABILITY_KINDS, type Applied, attacks, applyBump, applyMove, applyPass, blessCanAct, freeActionAllowed, hasLegalMove, returnCanAct, inCheck, shieldForecast, legalMoves as generate, type MoveKind, type WeirdEvent, type WeirdMove } from './moves';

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

export type MoveInput = { from: string; to: string; promotion?: Promotion; via?: MoveKind; breakOwnShield?: true };
/** Một hành động trong ván: nước đi, đánh bài, đổi bài, nước giả Trợ Quân, chọn ô phục sinh, Ban Phước, đặt quân Nghỉ Cái Đã về. */
export type WeirdAction = MoveInput | CardInput | SwapInput | GhostInput | ReviveInput | BlessInput | ReturnInput;
export type { BlessInput, ReturnInput };
export const isBlessAction = (a: WeirdAction): a is BlessInput => 'bless' in a;
export const isReturnAction = (a: WeirdAction): a is ReturnInput => 'returnId' in a;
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
  const { board, turn, castling, ep, extra, weather, cards, ruleset, resting, gambleRng } = state;
  const cells = board.map((p) =>
    p
      ? `${p.color}${p.type}${p.abilities.join('+')}/${p.spent.join('+')}/${p.shown.join('+')}/${p.type === 'p' && p.moved ? 'm' : ''}${p.masked ? 'M' : ''}${p.known ? 'K' : ''}${p.boost}.${p.fear}.${p.wait}.${p.burn}.${p.stun}.${p.weak}.${p.chill}.${p.revive}${p.labPillarAge!==undefined?'~P'+p.labPillarAge:''}${(p.snowDeficit || p.snowRapid || p.snowFrozen) ? `^S${p.snowDeficit??0}.${p.snowRapid??0}.${p.snowFrozen?1:0}.${p.snowRapidAt===weather?.ply?1:0}` : ''}${p.labWard || p.labQuiet || p.labResume || p.labStun ? `~${p.labWard ?? '-'}${p.labQuiet ? 'Q' : ''}${p.labResume ? 'R' : ''}${p.labStun ? 'S' : ''}` : ''}${p.blessed ? '+B' : ''}${p.gamble?.length || p.gambleTurns ? `~G${(p.gamble ?? []).join('.')}#${p.gambleTurns ?? 0}` : ''}${p.labAcid || p.labPoison || p.labAcidRecovery ? `!${p.labAcid ?? 0}.${p.labPoison ?? 0}.${p.labAcidRecovery ?? 0}` : ''}`
      : '.',
  );
  const epLive = ep !== null && legalMoves(state).some((move) => move.kind === 'enpassant');
  const wx = weather
    ? [weather.kind, weather.tiles.map((t) => `${t.skill}:${t.squares.join('.')}:${t.left}`).join(';'), weather.lost ? `${weather.lost.color}${weather.lost.reason}` : '-'].join('|')
    : '-';
  const gate = state.labPortal;
  const gateKey = gate && (gate.left>0 || gate.pending || gate.hold) ? JSON.stringify([gate.pairs,gate.left,gate.rng,!!gate.pending,!!gate.mirrored,gate.hold]) : undefined;
  const disease = state.labDisease?.tiles.map(t => `${t.kind}:${t.square}:${t.left}`).sort().join(';');
  return [cells.join(','), turn, Object.values(castling).map(Number).join(''), epLive ? ep : '-', extra ?? '-', wx, cardsKey(cards), ...(weather?.thirdCrushed ? ['~R'+weather.thirdCrushed] : []), ...(weather?.thirdTrial ? ['~T'+JSON.stringify(weather.thirdTrial)] : []), ...(disease ? [disease] : []), ...(gateKey ? [gateKey] : []), ...(ruleset ? ['~V' + ruleset] : []), ...(gambleRng !== undefined ? ['~D' + gambleRng] : []), ...(resting?.length ? ['~Z' + resting.map((r) => `${r.piece.id}:${r.piece.color}${r.piece.type}#${r.left}`).join(';')] : [])].join(' ');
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
  const next = { ...state, ep: state.ep !== null && !enPassantVictim(state) ? null : state.ep, seen };
  next.seen = [...seen, positionKey(next)];
  return next;
}

/** Khởi đầu tìm kiếm với thông tin bên đang đi được phép biết. */
export const weirdHintPosition = (state: WeirdState): WeirdState => withSeen(stateFromHintSnapshot(weirdHintSnapshot(state)));

/** Kỹ năng ruleset 4 công khai ngay từ đầu ván. */
const PUBLIC_V4: readonly AbilityCode[] = ['scout'];

/** decks: bộ bài hai bên (cần seed); không truyền thì ván không có bài. */
export function newWeirdGame(loadouts: Record<Color, Loadout>, options: { seed?: number; decks?: Record<Color, Deck>; cardRules?: CardRulesVersion; ruleset?: 4 } = {}): WeirdState {
  if (options.decks && options.seed === undefined) throw new Error('Ván có bộ bài cần hạt giống (seed).');
  const abilities = (id: string) => {
    const color: Color = Number(id[1]) <= 2 ? 'w' : 'b';
    return loadouts[color][id] ?? [];
  };
  const board = initialBoard(abilities);
  // Trinh Thám (ruleset 4) luôn lộ từ đầu ván. Con Bạc ẩn tới khi đi một nước vượt tầm loại quân của nó (moves.ts).
  if (options.ruleset === 4) board.forEach((p, i) => { if (p) board[i] = reveal(p, p.abilities.filter((code) => PUBLIC_V4.includes(code))); });
  const start: Omit<WeirdState, 'seen'> = {
    board,
    turn: 'w',
    castling: { wk: true, wq: true, bk: true, bq: true },
    ep: null,
    halfmove: 0,
    fullmove: 1,
    extra: null,
    weather: options.seed === undefined ? null : initWeather(options.seed),
    cards: options.decks && options.seed !== undefined ? initCards(options.decks, options.seed, options.cardRules) : null,
    // Con Bạc: xúc xắc theo hạt giống ván, tách khỏi dãy thời tiết.
    ...(options.ruleset === 4 ? { ruleset: 4 as const, gambleRng: ((options.seed ?? 0) ^ GAMBLE_SALT) >>> 0 } : {}),
  };
  // Lượt phe đầu tiên của Trắng bắt đầu ngay (các lượt sau đếm ở turnStarted).
  return withSeen(options.ruleset === 4 ? tickGamble(start).state : start);
}

export const weirdFromFen = (fen: string): WeirdState => withSeen(boardFromFen(fen));

export const weirdInCheck = (state: WeirdState) => inCheck(state.board, state.turn, envOf(state));

function insufficient({ board, labPortal, ruleset, resting }: WeirdState): boolean {
  // Nghỉ Cái Đã: quân đang nghỉ sẽ quay lại bàn, chưa thể xử hoà thiếu quân.
  if (resting?.length) return false;
  // C13 vetoes this draw reason for *any* open pair, even in a bare-kings ending
  // or when neither endpoint is reachable. Other terminal reasons are independent.
  if (labPortal && !labPortal.pending && labPortal.left > 0 && labPortal.pairs.length > 0) return false;
  // Zombie counts as pawn material; ordinary single-minor rules resume after expiry.
  const pieces = board.flatMap((p, i) => (p && p.type !== 'k' ? [{ ...p, square: i }] : []));
  if (pieces.length === 0) return true;
  // Trinh Thám, Con Bạc (v4) đi 8 hướng nên không phải quân chết.
  const roams = (p: Piece) => isV4({ ruleset }) && (live(p, 'scout') || live(p, 'gambler'));
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b') && !roams(pieces[0])) return true;
  const shade = (i: number) => (fileOf(i) + rankOf(i)) % 2;
  // Same-colour bishops are classically dead because no bishop can switch square colour.
  // Quick Feet, Bash or a pending orthogonal shield-recovery move invalidates that premise.
  // Do not infer that a temporarily blocked skill can never be used later.
  const bishopShade = shade(pieces[0].square);
  if (!pieces.every(p => p.type === 'b' && shade(p.square) === bishopShade
    && !live(p, 'quick') && !live(p, 'bash') && !roams(p) && !p.labQuiet && !(isV4({ ruleset }) && live(p, 'shield')))) return false;
  // Preserve the existing narrower scheduled (not yet open) gate check:
  // teleportation can invalidate the dead-position proof. Recheck after expiry.
  // The lab has no automatic future gate once the current pairs expire.
  const canReachGateColour = labPortal?.pending
    && labPortal.pairs.some(([a,b]) => shade(a) === bishopShade || shade(b) === bishopShade);
  return !canReachGateColour;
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
  if (!isGhostActive(state) && !hasBoardMove() && !hasLegalShieldSacrifice(state) && !cardsCanAct(state) && !blessCanAct(state) && !returnCanAct(state)) {
    return check ? { over: true, winner: other(state.turn), reason: 'checkmate' } : { over: true, winner: null, reason: 'stalemate' };
  }
  const draw = (reason: 'insufficient' | 'threefold' | 'fifty'): Status => ({ over: true, winner: null, reason });
  const waiting = state.cards?.rules !== 2 && (state.cards?.ghost?.turns ?? 0) > 0;
  if (judgeMaterial && !waiting && insufficient(state)) return draw('insufficient');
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
const selectionCache = new WeakMap<WeirdState, WeirdMove[]>();
// An opponent's hand is secret. A UI target must not disappear just because
// the projected hand consists of placeholder cards. For human selection only,
// allow a plausible defense from the opponent's public deck list; the actual
// move is still resolved with the true hand by playAction / legalMoves.
/** Bên kia còn quân Con Bạc chưa lộ: góc nhìn coi nó là quân thường nên có thể tính thiếu nước an toàn. */
const hiddenGambler = (state: WeirdState): boolean =>
  isV4(state) && state.board.some((p) => !!p && p.color !== state.turn && live(p, 'gambler') && !p.shown.includes('gambler'));

/**
 * Nước của bên đi trong góc nhìn mà chỉ gỡ ẩn Con Bạc của đối thủ (sương, bóng giả, bài vẫn che như cũ).
 * Dùng để bù nước thoát mà góc nhìn bỏ sót vì coi quân Con Bạc ẩn là quân thường.
 */
const gamblerCache = new WeakMap<WeirdState, WeirdMove[]>();
export function gamblerAwareMoves(state: WeirdState): WeirdMove[] {
  const known = gamblerCache.get(state);
  if (known) return known;
  const board = state.board.map((p) => (p && p.color !== state.turn && live(p, 'gambler') && !p.shown.includes('gambler') ? reveal(p, ['gambler']) : p));
  const moves = generate(weirdView({ ...state, board }, state.turn));
  gamblerCache.set(state, moves);
  return moves;
}

function selectionMoves(state: WeirdState): WeirdMove[] {
  const enemy = other(state.turn);
  // Thêm nước hợp lệ thật (của quân mình) để không mất đường đi; nước chỉ có trong góc nhìn thì bị 'forbidden' khi đi.
  if (!state.cards && hiddenGambler(state)) return [...viewMoves(state), ...legalMoves(state)];
  // Ván có bài: không lấy nước thật (sẽ lộ sương / bóng giả), chỉ bù phần do Con Bạc ẩn.
  if (state.cards && hiddenGambler(state)) return [...selectionCardMoves(state), ...gamblerAwareMoves(state)];
  return selectionCardMoves(state);
}

function selectionCardMoves(state: WeirdState): WeirdMove[] {
  const enemy = other(state.turn);
  if (!state.cards || !state.cards[enemy].hand.length ||
      !state.board.some(p=>p?.color===state.turn && ((p?.labQuiet||(p&&wardOf(state,p)==='shield'))))) return viewMoves(state);
  const cached = selectionCache.get(state);
  if (cached) return cached;
  const view = weirdView(state, state.turn), cards = view.cards!;
  const possible = [...new Set(cards.lists[enemy])];
  const result = generate({ ...view, cards: { ...cards, [enemy]: { ...cards[enemy], hand: possible } } });
  selectionCache.set(state,result);
  return result;
}
const fromView = (state: WeirdState, from: string) =>
  selectionMoves(state).filter((m) => m.kind !== 'pass' && nameOf(m.from) === from);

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
  return selectionMoves(state).some((m) => matches(m, { from, to }) && m.promotion);
}

const LETTER = { p: '', z: '', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' } as const;
/** Ability của các kiểu nước chỉ có nhờ ability, ghi sau nước đi. */
const TAG: Partial<Record<MoveKind, AbilityCode>> = {
  boost: 'confident',
  quick: 'quick',
  jump: 'jump',
  bash: 'bash',
  forceCastle: 'castle',
  swap: 'swap',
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
        : move.kind === 'swap'
          ? `${LETTER[piece.type]}${nameOf(move.from)}⇄${nameOf(move.to)}`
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
 * Quân Nghỉ Cái Đã của bên vừa đi bớt 1 lượt chờ (cả ván không có bài).
 */
function turnChanged<S extends Omit<WeirdState, 'seen'>>(raw: S): S {
  const mover = other(raw.turn);
  // Nghỉ Cái Đã: một lượt phe của bên vừa đi đã qua.
  const state = raw.resting?.length ? { ...raw, resting: tickResting(raw.resting, mover) } : raw;
  if (!state.cards) return state;
  const cards = state.cards;
  const left = cards.fog && cards.fog.left > 1 ? { ...cards.fog, left: cards.fog.left - 1 } : null;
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
    if (inCheck(next.board, next.turn, envOf(next)) || shieldForecast(next)) {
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

/** Lượt mới bắt đầu: turnChanged, Con Bạc đếm lượt phe / roll (ruleset 4), rồi xét kết thúc/tạm ngắt hiệu ứng ẩn. */
function turnStarted<S extends Omit<WeirdState, 'seen'>>(state: S): { state: S; events: WeirdEvent[] } {
  const changed = turnChanged(state);
  const rolled = isV4(changed) ? tickGamble(changed) : { state: changed, events: [] };
  const checked = hiddenCheck(rolled.state);
  return rolled.events.length ? { state: checked.state, events: [...rolled.events, ...checked.events] } : checked;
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
        const noReply = !enemyHidden && !hasLegalMove(probe) && !(isV4(probe) && hasLegalShieldSacrifice(probe)) && !cardsCanAct(probe) && !blessCanAct(probe) && !returnCanAct(probe) && (!weirdInCheck(probe) || crown(probe) === null);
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
    // Nghỉ Cái Đã: quân không chết mà đi nghỉ rồi quay về, không cho phục sinh thêm lần nữa.
    if (applied.state.resting?.some((r) => r.piece.id === victim.id)) continue;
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
function stepTurn(raw: Omit<WeirdState, 'seen'>, projectWeather: boolean, before?: Pick<WeirdState,'board'|'weather'>): { state: Omit<WeirdState, 'seen'>; events: WeirdEvent[] } {
  const ticked = raw.extra === null
    ? (raw.weather ? advanceWeather(raw, projectWeather, before) : { state: tickNoWeatherCounters(raw), events: [] })
    : { state: raw, events: [] };
  const started = ticked.state.extra === null ? turnStarted(ticked.state) : { state: ticked.state, events: [] };
  return { state: started.state, events: [...ticked.events, ...started.events] };
}

/** Ô xuất phát của Xe → quyền nhập thành cánh đó. */
const HOME_RIGHT = { a1: 'wq', h1: 'wk', a8: 'bq', h8: 'bk' } as const;

/**
 * Ruleset 4 (C8–C10): một quân rời bàn không do nước ăn thường.
 * halfmove về 0; bỏ ep nếu Tốt vừa đi 2 ô không còn; Xe góc xuất phát mất quyền nhập thành cánh đó.
 */
export function onPieceRemoved(state: Omit<WeirdState, 'seen'>, piece: Piece): Omit<WeirdState, 'seen'> {
  const right = piece.type === 'r' ? HOME_RIGHT[piece.id as keyof typeof HOME_RIGHT] : undefined;
  const ep = state.ep !== null && !enPassantVictim(state) ? null : state.ep;
  return { ...state, halfmove: 0, ep, ...(right && state.castling[right] ? { castling: { ...state.castling, [right]: false } } : {}) };
}

/**
 * Phần sau nước (hoặc lá "tính nước"): phục sinh (nếu ăn lại), nhịp thời tiết, skipTurn, Struggle Round.
 * Ruleset 4 áp thêm onPieceRemoved cho mọi quân biến khỏi bàn trong lượt (thời tiết, độc, Struggle...).
 */
function finishTurn(state: WeirdState, rawApplied: Applied, projectWeather: boolean, checkRevive = true) {
  const result = finishTurnCore(state, rawApplied, projectWeather, checkRevive);
  if (!isV4(state)) return result;
  const after = new Set(result.state.board.flatMap((p) => (p ? [p.id] : [])));
  let { seen, ...next } = result.state;
  let changed = false;
  state.board.forEach((p) => {
    if (!p || after.has(p.id)) return;
    next = onPieceRemoved(next, p);
    changed = true;
  });
  if (!changed) return result;
  return { ...result, state: withSeen(next, seen.slice(0, -1)) };
}

function finishTurnCore(state: WeirdState, rawApplied: Applied, projectWeather: boolean, checkRevive = true) {
  const checked = checkRevive ? processReviveCapture(state, rawApplied, projectWeather) : { applied: rawApplied, paused: false };
  if (checked.paused) {
    return { state: withSeen(checked.applied.state, state.seen), events: checked.applied.events, crowned: false };
  }
  const applied = checked.applied;
  const stepped = stepTurn(applied.state, projectWeather, state);
  let events = [...applied.events, ...stepped.events];
  let rawNext = stepped.state;
  if(state.labPortal && rawNext.extra===null){
    // Clocks have already ticked ONCE for the actual mover. Hand-off changes
    // only the side to act; a weather check is not a pass or a second ply.
    const port=resolvePortal(state,rawNext,state.labPortal);
    rawNext=port.state;
    events=[...events,...port.events];
    if(port.events.some(e=>e.effect==='arrived'||e.effect==='lost')){
      const w=inCheck(rawNext.board,'w',envOf(rawNext)),b=inCheck(rawNext.board,'b',envOf(rawNext));
      if(w&&b)rawNext={...rawNext,labPortal:{...rawNext.labPortal!,hold:'Hai Vua cùng bị chiếu: chờ chốt cách xử.'}};
      else if(w||b){const checked=w?'w':'b';rawNext={...rawNext,turn:checked,ep:checked===rawNext.turn?rawNext.ep:null};}
    }
  }else if(state.labPortal)rawNext={...rawNext,labPortal:state.labPortal};
  let next = withSeen(rawNext, state.seen);

  // Cả hai phe có thể cần bỏ lượt liên tiếp. Phe đang bị chiếu được đi và hết nợ.
  while (next.extra === null && next.cards?.skipTurns[next.turn] && !next.weather?.lost && !weirdStatus(next).over) {
    const skippedColor = next.turn;
    const clearedCards: Cards = { ...next.cards, skipTurns: { ...next.cards.skipTurns, [skippedColor]: false } };
    if (weirdInCheck(next) || shieldForecast(next)) {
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

  const crowned = next.extra === null && !next.weather?.lost && weirdInCheck(next) && legalMoves(next).length === 0 && !hasLegalShieldSacrifice(next) && !cardsCanAct(next)
    && !blessCanAct(next) && !returnCanAct(next) // Ruleset 4: hành động không tốn lượt còn giải được chiếu thì chưa lên ngôi.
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

type ShieldChoice={state:WeirdState;move:WeirdMove;piece:string};
/** Thế sau nước tự phá, gồm phần thời tiết đã công khai (không bốc ngẫu nhiên): quân phải còn sống và đang chiếu. */
function afterSacrifice(state:WeirdState,move:WeirdMove):Omit<WeirdState,'seen'>{
  const after=applyMove(state,move).state;
  return after.weather?advanceWeather(after,true,state).state:after;
}
const sacrificeCache=new WeakMap<WeirdState,ShieldChoice[]>();
function shieldChoices(state:WeirdState):ShieldChoice[]{
  const known=sacrificeCache.get(state);if(known)return known;
  const out:ShieldChoice[]=[];
  sacrificeCache.set(state,out);
  // Ruleset 4 xét theo từng nước: thời tiết và bài không khoá cả ván. Luật cũ (phần thử QA) giữ nguyên điều kiện.
  // Phần thử Dịch Bệnh / Lỗ Sâu và lượt ghép (Force Castle) chưa có luật cho nước tự phá.
  if(!isV4(state)&&(state.cards||state.weather))return out;
  if(state.labDisease||state.labPortal||state.extra!==null||state.cards?.pendingRevive||isGhostActive(state))return out;
  // Ván có bài: chỉ xét trên những gì bên đi thấy. Vua địch khuất hoặc không chắc vị trí thì không mở (không lộ tin).
  const seen=state.cards?weirdView(state,state.turn):state;
  if(state.cards&&!seen.board.some(p=>p?.color!==state.turn&&p?.type==='k'&&!p.decoyKing))return out;
  for(let from=0;from<64;from++){
    const own=seen.board[from];
    if(own?.color!==state.turn||wardOf(state,own)!=='shield'||own.labQuiet||own.labResume)continue;
    // Removing the ward only in this simulation makes the exact same move
    // available for evaluation, without burning it or consuming a ply live.
    const board=[...seen.board];
    board[from]=isV4(state)?spend(own,'shield'):{...own,labWard:undefined};
    const stripped={...seen,board};
    for(const move of generate(stripped)){
      if(move.from!==from||move.kind==='pass'||move.kind==='forceCastle')continue;
      const after=afterSacrifice(stripped,move);
      const landed=after.board.findIndex(p=>p?.id===own.id);
      const king=after.board.findIndex(p=>p?.color===after.turn&&p.type==='k');
      if(landed!==move.to||landed===from||king<0||after.turn===state.turn)continue;
      if(attacks(after.board,landed,envOf(after)).includes(king))out.push({state:stripped,move,piece:own.id});
    }
  }
  return out;
}
export const labShieldSacrificeMoves=(state:WeirdState)=>shieldChoices(state).map(x=>x.move);

/** Tách nước ứng viên trên bàn nhìn thấy khỏi nước thực hiện được. Từ chối va chạm mà không tiêu Khiên. */
function prepareShieldSacrifice(state: WeirdState, move: WeirdMove): WeirdState | null {
  const board = [...state.board];
  board[move.from] = spend(board[move.from]!, 'shield');
  const stripped = { ...state, board };
  return !state.cards || resolvedProjection(stripped, move).resolved.kind === 'real' ? stripped : null;
}

/** Dùng khi phân xử; không gọi playWeird/weirdStatus từ trong phép dò tiếp diễn. */
export function hasLegalShieldSacrifice(state: WeirdState): boolean {
  const choices = shieldChoices(state);
  return isV4(state) && state.cards
    ? choices.some(({ move }) => prepareShieldSacrifice(state, move) !== null)
    : choices.length > 0;
}

/**
 * Đi một nước; null nếu sai luật, ván đã kết thúc, đang chờ chọn ô phục sinh, hoặc đang đi nước giả Trợ Quân.
 * Nước chọn trong góc nhìn mà luật thật không có thì xử theo luật va chạm (resolveMove):
 * 'forbidden' nếu luật thật cấm (hiệu ứng làm lộ Vua, ô bị quân ẩn khống chế, ghim): không đổi gì, không lộ gì;
 * va chạm quân ẩn là một nước (dừng trước quân ẩn hoặc đứng yên, mất lượt).
 */
export function playWeird(state: WeirdState, input: MoveInput): Played | 'forbidden' | null {
  if (state.labPortal?.hold || weirdStatus(state).over || state.cards?.pendingRevive || isGhostActive(state)) return null;
  // R3: không via thì lấy biến thể đầu tiên, chọn trong góc nhìn để luật ẩn không đổi biến thể.
  const wanted = (m: WeirdMove) =>
    matches(m, input) && (!m.promotion || m.promotion === input.promotion) && (!input.via || m.kind === input.via);
  if (input.breakOwnShield) {
    const selected=shieldChoices(state).find(x=>wanted(x.move));
    if(!selected)return null;
    if(isV4(state)){
      // Đi như nước thường trên ván thật đã tiêu Khiên: thời tiết bốc thật, quân ẩn va chạm như mọi nước.
      const stripped = prepareShieldSacrifice(state, selected.move);
      if (!stripped) return 'forbidden';
      const played=playWeird(stripped,{from:input.from,to:input.to,via:selected.move.kind,...(input.promotion&&{promotion:input.promotion})});
      if(!played||played==='forbidden')return played;
      const event={type:'labShieldSacrifice',piece:selected.piece,from:input.from,to:input.to} as const;
      return {...played,events:[event,...played.events]};
    }
    const next=advanceWeird(selected.state,selected.move);
    if(next.state.turn===state.turn||!weirdInCheck(next.state))return null;
    const event={type:'labShieldSacrifice',piece:selected.piece,from:input.from,to:input.to} as const;
    const events=[event,...next.events];
    return {state:next.state,events,notation:notation(selected.state,selected.move,events,next.state,next.crowned)};
  }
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
  if (!isMoveAction(action) || action.breakOwnShield || hiddenGambler(state)) return 'controlled';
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
export function playAction(state: WeirdState, action: WeirdAction): Played | 'forbidden' | null {
  if (isMoveAction(action)) return playWeird(state, action);
  if (isBlessAction(action)) return playBless(state, action);
  if (isReturnAction(action)) return playReturn(state, action);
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

/**
 * Ban Phước chủ động (ruleset 4): quân mình ở input.bless còn kỹ năng chưa dùng; không tốn lượt (như lá không tính nước).
 * Bị bác (null) khi ván đã hết, đang chờ phục sinh, đang Lượt Ma, đang dở nước phụ Force Castle hay cổng đang giữ.
 */
function playBless(state: WeirdState, input: BlessInput): Played | null {
  if (!freeActionAllowed(state) || weirdStatus(state).over) return null;
  const square = parseSquare(input.bless);
  const piece = square === null ? null : state.board[square];
  if (square === null || !piece || piece.color !== state.turn || !live(piece, 'bless')) return null;
  const board = [...state.board];
  board[square] = spend(piece, 'bless');
  const events: WeirdEvent[] = [{ type: 'ability', ability: 'bless', piece: piece.id, square: input.bless }];
  applyBless(board, square, events);
  const settled = sameTurn(state, { ...state, board });
  return { state: settled.state, events: [...events, ...settled.events], notation: `[Ban Phước ${input.bless}]` };
}

/**
 * Đặt quân Nghỉ Cái Đã về (ruleset 4, R3): hành động không tốn lượt của chủ khi left = 0, vào một ô của returnSquares.
 * Bị bác (null) như Ban Phước: ván đã hết, chờ phục sinh, Lượt Ma, dở nước phụ Force Castle, cổng đang giữ.
 */
function playReturn(state: WeirdState, input: ReturnInput): Played | null {
  if (!freeActionAllowed(state) || weirdStatus(state).over) return null;
  const entry = state.resting?.find((r) => r.piece.id === input.returnId);
  const square = parseSquare(input.to);
  if (!entry || entry.piece.color !== state.turn || entry.left !== 0 || square === null || !returnSquares(state, entry.piece.id).includes(square)) return null;
  const landed = landReturned(state, entry.piece, square);
  const resting = state.resting!.filter((r) => r !== entry);
  const events: WeirdEvent[] = [{ type: 'return', piece: entry.piece.id, square: input.to }, ...landed.events];
  // Quân rơi hố ngay là một cái chết thật (C8).
  const settled = sameTurn(state, {
    ...state, board: landed.board, resting,
    ...(landed.weather && { weather: landed.weather }), ...(landed.died && { halfmove: 0 }),
  });
  return { state: settled.state, events: [...events, ...settled.events], notation: `[${ABILITY_INFO.rest.name} ${input.to}]` };
}

/**
 * Nước giả kết thúc một lượt chờ của Trợ Quân (null = không đi nước giả):
 * ghi ô giả của quân, rồi kết thúc lượt như lượt bỏ (bộ đếm, thời tiết), turns − 1.
 * Sau lượt cuối (turns = 0) bóng giả còn nguyên suốt lượt đối thủ; ghostEnd ở đầu lượt kế của chủ (hiddenCheck).
 */
function playGhost(state: WeirdState, input: GhostInput, projectWeather = false): Played | null {
  const cards = state.cards!;
  const ghost = cards.ghost;
  if (!ghost || !isGhostActive(state) || shieldForecast(state)) return null;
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

/**
 * Dựng lại ván từ bộ trang bị và danh sách hành động; ném lỗi nếu có hành động sai.
 * ruleset phải khớp lúc tạo ván: ván luật 4 dựng lại như ván cũ sẽ bác hành động của luật 4.
 */
export function replayWeird(
  loadouts: Record<Color, Loadout>,
  actions: readonly WeirdAction[],
  seed?: number,
  decks?: Record<Color, Deck>,
  cardRules?: CardRulesVersion,
  ruleset?: 4,
) {
  let state = newWeirdGame(loadouts, { seed, decks, cardRules, ruleset });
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
