import type { Color, Promotion, Status } from '../rules';
import { type AbilityCode, boardFromFen, fileOf, initialBoard, nameOf, other, parseSquare, rankOf, type WeirdState } from './board';
import { stateFromHintSnapshot, weirdHintSnapshot, weirdView } from './view';
import { initWeather } from './weather';
import { envOf } from './weather/env';
import { advanceWeather } from './weather/advance';
import { crown } from './abilities/struggle';
import { ABILITY_INFO } from './catalog';
import { ENERGY_HALF } from './cards/catalog';
import { bonusDraw, gainEnergy, initCards } from './cards/state';
import type { Cards, Deck } from './cards/types';
import { ABILITY_KINDS, type Applied, applyMove, inCheck, legalMoves as generate, type MoveKind, type WeirdEvent, type WeirdMove } from './moves';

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
/** Bộ trang bị của một bên: ô xuất phát của quân → ability. */
export type Loadout = Readonly<Record<string, readonly AbilityCode[]>>;

/** Khoá thế cờ theo luật thật (cả ability đã dùng / đã lộ, bộ đếm, nước thêm); ô qua đường chỉ tính khi có tốt ăn được. */
function positionKey(state: WeirdState): string {
  const { board, turn, castling, ep, extra, weather, cards } = state;
  const cells = board.map((p) =>
    p
      ? `${p.color}${p.type}${p.abilities.join('+')}/${p.spent.join('+')}/${p.shown.join('+')}/${p.type === 'p' && p.moved ? 'm' : ''}${p.boost}.${p.fear}.${p.wait}.${p.burn}.${p.stun}.${p.weak}`
      : '.',
  );
  const epLive = ep !== null && legalMoves(state).some((move) => move.kind === 'enpassant');
  const wx = weather
    ? [weather.kind, weather.tiles.map((t) => `${t.skill}:${t.squares.join('.')}:${t.left}`).join(';'), weather.lost ? `${weather.lost.color}${weather.lost.reason}` : '-'].join('|')
    : '-';
  return [cells.join(','), turn, Object.values(castling).map(Number).join(''), epLive ? ep : '-', extra ?? '-', wx, cardsKey(cards)].join(' ');
}

/** Phần bài của khoá thế cờ: tay, chờ, số lá còn trong bộ, số lá đã đánh, năng lượng, sương, Lượt Ma. */
function cardsKey(cards: Cards | null): string {
  if (!cards) return '-';
  const side = (c: Cards['w']) => `${c.hand.join('+')}/${c.queue.join('+')}/${c.deck.length}/${c.played}/${c.energy}`;
  const fog = cards.fog ? `${cards.fog.color}${cards.fog.left}` : '-';
  const ghost = cards.ghost
    ? `${cards.ghost.color}${cards.ghost.turns}:${Object.entries(cards.ghost.at).map(([id, sq]) => `${id}=${sq}`).sort().join('.')}`
    : '-';
  return [side(cards.w), side(cards.b), fog, ghost].join('|');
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
  const lost = state.weather?.lost;
  if (lost) return { over: true, winner: other(lost.color), reason: lost.reason };
  const check = weirdInCheck(state);
  if (legalMoves(state).length === 0) {
    return check ? { over: true, winner: other(state.turn), reason: 'checkmate' } : { over: true, winner: null, reason: 'stalemate' };
  }
  const draw = (reason: 'insufficient' | 'threefold' | 'fifty'): Status => ({ over: true, winner: null, reason });
  if (insufficient(state)) return draw('insufficient');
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

/** Năng lượng từ nước vừa đi: chỉ quân bị bên đi ăn trực tiếp (sự kiện capture), không tính Boom, thời tiết, cháy. */
function energize(applied: Applied, mover: Color): Applied {
  const cards = applied.state.cards;
  if (!cards) return applied;
  let next = cards;
  for (const event of applied.events) {
    if (event.type !== 'capture') continue;
    const victim = applied.removed.find((p) => p.id === event.target);
    if (victim) next = gainEnergy(next, mover, ENERGY_HALF[victim.type]);
  }
  return next === cards ? applied : { ...applied, state: { ...applied.state, cards: next } };
}

/** Lượt vừa đổi: bên mới chưa đánh lá nào, rồi xét mốc thêm bài. */
function turnChanged<S extends Omit<WeirdState, 'seen'>>(state: S): S {
  if (!state.cards) return state;
  return bonusDraw({ ...state, cards: { ...state.cards, turnCard: false } });
}

/** Áp dụng một hành động đã lấy từ danh sách nước hợp lệ. */
export function advanceWeird(state: WeirdState, move: WeirdMove, projectWeather = false) {
  const applied = energize(applyMove(state, move), state.turn);
  // Nước thêm của Xe chưa đổi lượt, nên chưa chạy nhịp thời tiết.
  const ticked = applied.state.extra === null && applied.state.weather
    ? advanceWeather(applied.state, projectWeather)
    : { state: applied.state, events: [] };
  const events = [...applied.events, ...ticked.events];
  const next = withSeen(ticked.state.extra === null ? turnChanged(ticked.state) : ticked.state, state.seen);
  const crowned = next.extra === null && !next.weather?.lost && weirdInCheck(next) && legalMoves(next).length === 0
    ? crown(next)
    : null;
  if (!crowned) return { state: next, events, crowned: false };

  // Struggle Round cũng là một nước.
  const after = crowned.state.weather
    ? advanceWeather(crowned.state, projectWeather)
    : { state: crowned.state, events: [] };
  return { state: withSeen(turnChanged(after.state), next.seen), events: [...events, ...crowned.events, ...after.events], crowned: true };
}

/**
 * Đi một nước; null nếu sai luật, ván đã kết thúc, hoặc thiếu quân phong cấp.
 * 'forbidden' nếu nước có trong góc nhìn nhưng luật thật cấm (hiệu ứng làm lộ Vua): không đổi gì, không lộ gì.
 */
export function playWeird(state: WeirdState, input: MoveInput): Played | 'forbidden' | null {
  if (weirdStatus(state).over) return null;
  // R3: không via thì lấy biến thể đầu tiên, chọn trong góc nhìn để luật ẩn không đổi biến thể.
  const wanted = (m: WeirdMove) =>
    matches(m, input) && (!m.promotion || m.promotion === input.promotion) && (!input.via || m.kind === input.via);
  const chosen = viewMoves(state).find(wanted) ?? legalMoves(state).find(wanted);
  if (!chosen) return null;
  const move = legalMoves(state).find(
    (m) => m.from === chosen.from && m.to === chosen.to && m.kind === chosen.kind && m.promotion === chosen.promotion,
  );
  if (!move) return 'forbidden';
  const next = advanceWeird(state, move);
  return { state: next.state, events: next.events, notation: notation(state, move, next.events, next.state, next.crowned) };
}

/** Dựng lại ván từ bộ trang bị và danh sách nước đi; ném lỗi nếu có nước sai. */
export function replayWeird(loadouts: Record<Color, Loadout>, moves: readonly MoveInput[], seed?: number) {
  let state = newWeirdGame(loadouts, { seed });
  const played: Played[] = [];
  for (const input of moves) {
    const result = playWeird(state, input);
    if (!result || result === 'forbidden') throw new Error(`Nước sai: ${input.from}-${input.to}`);
    played.push(result);
    state = result.state;
  }
  return { state, played };
}

export { parseSquare };
