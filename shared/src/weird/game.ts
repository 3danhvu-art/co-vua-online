import type { Color, Promotion, Status } from '../rules';
import { type AbilityCode, boardFromFen, fileOf, initialBoard, nameOf, other, parseSquare, rankOf, type WeirdState } from './board';
import { stateFromHintSnapshot, weirdHintSnapshot, weirdView } from './view';
import { initWeather } from './weather';
import { between, envOf } from './weather/env';
import { advanceWeather } from './weather/advance';
import { crown } from './abilities/struggle';
import { ABILITY_INFO } from './catalog';
import { CARD_INFO, ENERGY_HALF } from './cards/catalog';
import { cardBlock, cardGivesCheck, cardsCanAct, cardTargets, EFFECTS } from './cards/play';
import { applySwap, bonusDraw, gainEnergy, initCards, refillFromQueue } from './cards/state';
import type { CardBlock, CardCode, CardInput, Cards, Deck, GhostInput, SwapInput } from './cards/types';
import { decoyAt, dropDecoy, ghostPieces, hiddenFrom, resolveMove, type Resolved } from './cards/hidden';
import { endGhost, ghostMoves } from './cards/effects/ghost';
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

export type MoveInput = { from: string; to: string; promotion?: Promotion; via?: MoveKind };
/** Một hành động trong ván: nước đi, đánh bài, đổi bài, nước giả Lượt Ma. */
export type WeirdAction = MoveInput | CardInput | SwapInput | GhostInput;
export const isMoveAction = (a: WeirdAction): a is MoveInput => 'from' in a;
export const isCardAction = (a: WeirdAction): a is CardInput => 'card' in a;
export const isSwapAction = (a: WeirdAction): a is SwapInput => 'swap' in a;
export const isGhostAction = (a: WeirdAction): a is GhostInput => 'ghost' in a;
/** Bộ trang bị của một bên: ô xuất phát của quân → ability. */
export type Loadout = Readonly<Record<string, readonly AbilityCode[]>>;

/** Khoá thế cờ theo luật thật (cả ability đã dùng / đã lộ, bộ đếm, nước thêm); ô qua đường chỉ tính khi có tốt ăn được. */
function positionKey(state: WeirdState): string {
  const { board, turn, castling, ep, extra, weather, cards } = state;
  const cells = board.map((p) =>
    p
      ? `${p.color}${p.type}${p.abilities.join('+')}/${p.spent.join('+')}/${p.shown.join('+')}/${p.type === 'p' && p.moved ? 'm' : ''}${p.masked ? 'M' : ''}${p.known ? 'K' : ''}${p.boost}.${p.fear}.${p.wait}.${p.burn}.${p.stun}.${p.weak}`
      : '.',
  );
  const epLive = ep !== null && legalMoves(state).some((move) => move.kind === 'enpassant');
  const wx = weather
    ? [weather.kind, weather.tiles.map((t) => `${t.skill}:${t.squares.join('.')}:${t.left}`).join(';'), weather.lost ? `${weather.lost.color}${weather.lost.reason}` : '-'].join('|')
    : '-';
  return [cells.join(','), turn, Object.values(castling).map(Number).join(''), epLive ? ep : '-', extra ?? '-', wx, cardsKey(cards)].join(' ');
}

/** Phần bài của khoá thế cờ: tay, chờ, số lá còn trong bộ, số lá đã đánh, năng lượng, đã đánh lá lượt này, sương, Lượt Ma. */
function cardsKey(cards: Cards | null): string {
  if (!cards) return '-';
  const side = (c: Cards['w']) => `${c.hand.join('+')}/${c.queue.join('+')}/${c.deck.length}/${c.played}/${c.energy}`;
  const fog = cards.fog ? `${cards.fog.color}${cards.fog.left}` : '-';
  const ghost = cards.ghost
    ? `${cards.ghost.color}${cards.ghost.turns}:${Object.entries(cards.ghost.at).map(([id, sq]) => `${id}=${sq}`).sort().join('.')}`
    : '-';
  return [side(cards.w), side(cards.b), cards.turnCard ? 't' : '-', fog, ghost].join('|');
}

export function withSeen(state: Omit<WeirdState, 'seen'>, seen: readonly string[] = []): WeirdState {
  const next = { ...state, seen };
  next.seen = [...seen, positionKey(next)];
  return next;
}

/** Khởi đầu tìm kiếm với thông tin bên đang đi được phép biết. */
export const weirdHintPosition = (state: WeirdState): WeirdState => withSeen(stateFromHintSnapshot(weirdHintSnapshot(state)));

/** decks: bộ bài hai bên (cần seed); không truyền thì ván không có bài. */
export function newWeirdGame(loadouts: Record<Color, Loadout>, options: { seed?: number; decks?: Record<Color, Deck> } = {}): WeirdState {
  if (options.decks && options.seed === undefined) throw new Error('Ván có bộ bài cần hạt giống (seed).');
  const abilities = (id: string) => {
    const color: Color = Number(id[1]) <= 2 ? 'w' : 'b';
    return loadouts[color][id] ?? [];
  };
  return withSeen({
    board: initialBoard(abilities),
    turn: 'w',
    castling: { wk: true, wq: true, bk: true, bq: true },
    ep: null,
    halfmove: 0,
    fullmove: 1,
    extra: null,
    weather: options.seed === undefined ? null : initWeather(options.seed),
    cards: options.decks && options.seed !== undefined ? initCards(options.decks, options.seed) : null,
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
 * weirdStatus cho thế theo góc nhìn của viewer (máy, gợi ý). Khi đối thủ đang có hiệu ứng ẩn (Sương Mù, Lượt Ma),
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
  const check = weirdInCheck(state);
  // Còn lá "tính nước" đánh được (giải được chiếu nếu đang bị chiếu) thì chưa hết nước.
  if (!hasBoardMove() && !cardsCanAct(state)) {
    return check ? { over: true, winner: other(state.turn), reason: 'checkmate' } : { over: true, winner: null, reason: 'stalemate' };
  }
  const draw = (reason: 'insufficient' | 'threefold' | 'fifty'): Status => ({ over: true, winner: null, reason });
  if (judgeMaterial && insufficient(state)) return draw('insufficient');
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
  if (weirdStatus(state).over) return [];
  const targets = new Map<string, boolean>();
  for (const m of fromView(state, from)) {
    const to = nameOf(m.to);
    targets.set(to, (targets.get(to) ?? true) && ABILITY_KINDS.includes(m.kind));
  }
  return [...targets].map(([to, ability]) => ({ to, ability }));
}

/** Các kiểu nước khác nhau từ → đến; thứ tự R3 và việc bỏ nước cùng hiệu ứng do bộ sinh nước đảm nhiệm, ở đây chỉ gộp phong cấp. */
export function weirdOptions(state: WeirdState, from: string, to: string): MoveKind[] {
  if (weirdStatus(state).over) return [];
  const kinds: MoveKind[] = [];
  for (const m of fromView(state, from)) {
    if (nameOf(m.to) === to && !kinds.includes(m.kind)) kinds.push(m.kind);
  }
  return kinds;
}

export function weirdNeedsPromotion(state: WeirdState, from: string, to: string): boolean {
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
  !weirdStatus(state).over && legalMoves(state).some((m) => m.kind === 'pass');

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

/** Lượt vừa đổi (một nước): bên mới chưa đánh lá nào, sương bớt 1 nước (về 0 thì tan), rồi xét mốc thêm bài. */
function turnChanged<S extends Omit<WeirdState, 'seen'>>(state: S): S {
  if (!state.cards) return state;
  const { fog } = state.cards;
  const left = fog && fog.left > 1 ? { ...fog, left: fog.left - 1 } : null;
  return bonusDraw({ ...state, cards: { ...state.cards, turnCard: false, fog: left } });
}

/** Chỉ luật thật được xét va chạm ở đây. Không lọc nước tô trên giao diện theo bàn ẩn. */
function viewStuck(state: WeirdState): boolean {
  const seen = viewMoves(state);
  const { ghost, fog } = state.cards!;
  const masked = (ghost && ghost.color !== state.turn && Object.keys(ghost.at).length > 0)
    || (fog && fog.color !== state.turn);
  if (seen.some(m => m.kind !== 'pass' && (!masked || resolveChosen(state, m).kind !== 'forbidden'))) return false;
  const real = legalMoves(state);
  const stuck = real.some(m => m.kind !== 'pass') || (real.length > 0 && !seen.length);
  return stuck && !cardsCanAct(state);
}

/**
 * Đầu lượt (sau turnChanged): bỏ bóng giả của quân đã mất; rồi hiệu ứng ẩn lớn kết thúc ngay khi
 * Vua của chủ Lượt Ma bị chiếu lúc tới lượt chủ (spec 3.2), hoặc góc nhìn của bên đang đi hết nước mà luật thật còn (spec 4):
 * Lượt Ma → ghostEnd (bóng giả trượt về), Sương Mù → tan.
 */
function hiddenCheck<S extends Omit<WeirdState, 'seen'>>(state: S): { state: S; events: WeirdEvent[] } {
  const cards = state.cards;
  if (!cards || (!cards.ghost && !cards.fog) || state.weather?.lost) return { state, events: [] };
  let next = state;
  const events: WeirdEvent[] = [];
  if (cards.ghost) {
    // Bóng giả không bao giờ che quân thật: ô giả có quân thật tới (bị đẩy, đi vào…) thì bóng tan (ghostHit).
    // Ô giả là vị trí thật của quân Lượt Ma khác thì quân đó vốn đã ẩn: giữ.
    const owner = cards.ghost.color;
    const moved = new Set(ghostPieces(state, other(owner)).map((g) => g.real));
    const alive = new Set(state.board.flatMap((p) => (p ? [p.id] : [])));
    const at: Record<string, number> = {};
    for (const [id, fake] of Object.entries(cards.ghost.at)) {
      if (!alive.has(id)) continue;
      if (state.board[fake] && !moved.has(fake)) events.push({ type: 'ghostHit', piece: id, square: nameOf(fake) });
      else at[id] = fake;
    }
    next = { ...state, cards: { ...cards, ghost: { ...cards.ghost, at } } };
  }
  const full: WeirdState = { ...next, seen: [] };
  const ghost = next.cards!.ghost;
  const ownerTurn = ghost?.color === next.turn;
  // Hết lượt thứ GHOST_TURNS: bóng giả trượt về khi tới lượt kế của chủ (spec 3.2).
  const over = ownerTurn && ghost!.turns === 0;
  const ownerChecked = ownerTurn && inCheck(next.board, next.turn, envOf(next));
  if (!over && !ownerChecked && !viewStuck(full)) return { state: next, events };
  if (ghost) {
    const ended = endGhost(next);
    return { state: ended.state, events: [...events, ended.event] };
  }
  return { state: { ...next, cards: { ...next.cards!, fog: null } }, events };
}

/** Lượt mới bắt đầu: turnChanged rồi xét kết thúc sớm hiệu ứng ẩn. */
function turnStarted<S extends Omit<WeirdState, 'seen'>>(state: S): { state: S; events: WeirdEvent[] } {
  return hiddenCheck(turnChanged(state));
}

/** Áp dụng một hành động đã lấy từ danh sách nước hợp lệ. */
export function advanceWeird(state: WeirdState, move: WeirdMove, projectWeather = false) {
  return finishTurn(state, energize(applyMove(state, move), state.turn), projectWeather);
}

/** Phần sau nước (hoặc lá "tính nước"): nhịp thời tiết, khoá thế cờ, Struggle Round. */
function finishTurn(state: WeirdState, applied: Applied, projectWeather: boolean) {
  // Nước thêm của Xe chưa đổi lượt, nên chưa chạy nhịp thời tiết.
  const ticked = applied.state.extra === null && applied.state.weather
    ? advanceWeather(applied.state, projectWeather)
    : { state: applied.state, events: [] };
  const started = ticked.state.extra === null ? turnStarted(ticked.state) : { state: ticked.state, events: [] };
  const events = [...applied.events, ...ticked.events, ...started.events];
  const next = withSeen(started.state, state.seen);
  const crowned = next.extra === null && !next.weather?.lost && weirdInCheck(next) && legalMoves(next).length === 0 && !cardsCanAct(next)
    ? crown(next)
    : null;
  if (!crowned) return { state: next, events, crowned: false };

  // Struggle Round cũng là một nước.
  const after = crowned.state.weather
    ? advanceWeather(crowned.state, projectWeather)
    : { state: crowned.state, events: [] };
  const restarted = turnStarted(after.state);
  return {
    state: withSeen(restarted.state, next.seen),
    events: [...events, ...crowned.events, ...after.events, ...restarted.events],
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
 * Đi một nước; null nếu sai luật, ván đã kết thúc, hoặc thiếu quân phong cấp.
 * Nước chọn trong góc nhìn mà luật thật không có thì xử theo luật va chạm (resolveMove):
 * 'forbidden' nếu luật thật cấm (hiệu ứng làm lộ Vua, ô bị quân ẩn khống chế, ghim): không đổi gì, không lộ gì;
 * va chạm quân ẩn là một nước (dừng trước quân ẩn hoặc đứng yên, mất lượt).
 */
export function playWeird(state: WeirdState, input: MoveInput): Played | 'forbidden' | null {
  if (weirdStatus(state).over) return null;
  // Trong Lượt Ma của mình quân thật không đi.
  if (state.cards?.ghost?.color === state.turn) return null;
  // R3: không via thì lấy biến thể đầu tiên, chọn trong góc nhìn để luật ẩn không đổi biến thể.
  const wanted = (m: WeirdMove) =>
    matches(m, input) && (!m.promotion || m.promotion === input.promotion) && (!input.via || m.kind === input.via);
  const chosen = viewMoves(state).find(wanted) ?? legalMoves(state).find(wanted);
  if (!chosen) return null;
  const decoy = decoyAt(state, chosen.to);
  const resolved = resolveChosen(state, chosen);
  if (resolved.kind === 'forbidden') return 'forbidden';
  if (resolved.kind === 'bump') {
    let bumped = applyBump(state, chosen.from, resolved.stopAt, resolved.revealed);
    // Đụng vị trí thật của quân Lượt Ma: quân đó lộ, bóng giả của nó tan.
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

/** Dùng cùng phán quyết cho kiểm tra kẹt và thực hiện nước, kể cả va chạm và ăn hụt. */
function resolveChosen(state: WeirdState, move: WeirdMove): Resolved {
  return decoyAt(state, move.to) || jumpsDecoy(state, move)
    ? onDecoy(state, move) : resolveMove(state, move, legalMoves(state));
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
  // Hết nước đi nhưng còn lá "tính nước" cứu được: không cho phí lượt-lá vào lá không tính nước rồi bị chiếu hết.
  if (!CARD_INFO[card].costsMove && legalMoves(state).length === 0 && cardsCanAct(state)) return 'noTarget';
  return cardBlock(state, card);
}

/** Kiểm tra lại thế kẹt khi dùng lá miễn phí hoặc đổi mất lá cuối cùng có thể cứu lượt.
 * Không cộng thêm lượt hay lặp thế cho thao tác trong cùng lượt. */
function sameTurn(state: WeirdState, next: WeirdState, events: WeirdEvent[]): WeirdState {
  const hidden = next.cards?.ghost ?? next.cards?.fog;
  if (hidden && hidden.color !== next.turn) {
    const checked = hiddenCheck(next);
    events.push(...checked.events);
    next = checked.state;
  }
  return withSeen(next, state.seen.slice(0, -1));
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
  if (!cardTargets(state, input.card).some((t) => sameTargets(t, targets))) return null;
  const effect = EFFECTS[input.card];
  if (effect.accepts && !effect.accepts(state, { ...input, targets })) return null;
  // Mục tiêu hiện được vì Vua đối thủ ẩn (cardTargets) nhưng luật thật là tạo chiếu: cấm, không đổi gì, không lộ gì.
  if (cardGivesCheck(state, { ...input, targets })) return 'forbidden';

  const used = refillFromQueue({ ...side, hand: side.hand.filter((_, i) => i !== input.hand), played: side.played + 1 });
  const before: WeirdState = { ...state, cards: { ...cards, [color]: used, turnCard: true } };
  const result = effect.apply(before, { ...input, targets });
  const events: WeirdEvent[] = [{ type: 'card', card: input.card, color, targets }, ...result.events];
  const notation = `[${input.card}${targets.length ? ` ${targets.join(' ')}` : ''}]`;
  // Lá không tính nước, hoặc tính nước mà lượt kết thúc sau (Lượt Ma): chưa đổi lượt.
  if (!effect.costsMove || effect.keepsTurn) {
    return { state: sameTurn(state, result.state, events), events, notation };
  }

  // Lá "tính nước" kết thúc lượt như bỏ lượt: bộ đếm của bên đi, đổi lượt, rồi như sau một nước.
  // Bỏ sự kiện pass (không phải bỏ lượt thật), giữ sự kiện của bộ đếm (quân Trợ Quân hiện).
  const passed = applyPass(result.state);
  const upkept = passed.events.filter((e) => e.type !== 'pass');
  const next = finishTurn(state, { state: passed.state, events: [...events, ...upkept], removed: [] }, false);
  return { state: next.state, events: next.events, notation };
}

/**
 * Thực hiện một hành động: nước đi (như playWeird), đánh bài, đổi bài.
 * null nếu sai luật hoặc ván đã hết; 'forbidden' như playWeird.
 */
export function playAction(state: WeirdState, action: WeirdAction): Played | 'forbidden' | null {
  if (isMoveAction(action)) return playWeird(state, action);
  if (!state.cards || weirdStatus(state).over) return null;
  if (isSwapAction(action)) {
    const cards = applySwap(state, action);
    if (!cards) return null;
    const events: WeirdEvent[] = [{ type: 'swap', color: state.turn }];
    return { state: sameTurn(state, { ...state, cards }, events), events, notation: '[swap]' };
  }
  if (isCardAction(action)) return playCard(state, action);
  if (isGhostAction(action)) return playGhost(state, action);
  return null;
}

/**
 * Nước giả kết thúc một lượt Lượt Ma của bên đang đi (null = không đi nước giả):
 * ghi ô giả của quân, rồi kết thúc lượt như lượt bỏ (bộ đếm, thời tiết), turns − 1.
 * Sau lượt thứ GHOST_TURNS (turns = 0) bóng giả còn nguyên suốt lượt đối thủ; ghostEnd ở đầu lượt kế của chủ (hiddenCheck).
 */
function playGhost(state: WeirdState, input: GhostInput): Played | null {
  const cards = state.cards!;
  const ghost = cards.ghost;
  if (!ghost || ghost.color !== state.turn || ghost.turns <= 0) return null;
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
  const next = finishTurn(state, { state: passed.state, events: upkept, removed: [] }, false);
  const notation = input.ghost ? `[ghost ${input.ghost.from}-${input.ghost.to}]` : '[ghost]';
  return { state: next.state, events: next.events, notation };
}

/** Dựng lại ván từ bộ trang bị và danh sách hành động; ném lỗi nếu có hành động sai. */
export function replayWeird(
  loadouts: Record<Color, Loadout>,
  actions: readonly WeirdAction[],
  seed?: number,
  decks?: Record<Color, Deck>,
) {
  let state = newWeirdGame(loadouts, { seed, decks });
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
