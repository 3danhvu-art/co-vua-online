import type { Color } from '../../rules';
import type { WeirdState } from '../board';
import { nextInt } from '../weather/rng';
import { BONUS_EVERY, BONUS_FROM_PLY, ENERGY_PER_CARD, HAND_LIMIT, START_HAND } from './catalog';
import { CARD_RULES_VERSION, type CardCode, type CardRulesVersion, type CardSide, type Cards, type Deck, type SwapInput } from './types';

/** Số nước (ply) đã đi: theo thời tiết nếu có, nếu không thì tính từ số nước và lượt. */
export function plyOf(state: Pick<WeirdState, 'weather' | 'fullmove' | 'turn'>): number {
  return state.weather?.ply ?? (state.fullmove - 1) * 2 + (state.turn === 'b' ? 1 : 0);
}

/** Xáo Fisher–Yates bằng RNG của bài. */
function shuffle(deck: Deck, rng: number): [CardCode[], number] {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const [j, next] = nextInt(rng, 0, i);
    rng = next;
    [out[i], out[j]] = [out[j], out[i]];
  }
  return [out, rng];
}

/** Rút `count` lá từ đầu bộ: tay đủ HAND_LIMIT thì vào hàng chờ; bộ hết thì dừng. */
export function drawInto(side: CardSide, count: number): CardSide {
  const n = Math.min(count, side.deck.length);
  if (n <= 0) return side;
  const hand = [...side.hand];
  const queue = [...side.queue];
  for (const card of side.deck.slice(0, n)) (hand.length < HAND_LIMIT ? hand : queue).push(card);
  return { ...side, deck: side.deck.slice(n), hand, queue };
}

/** Khởi tạo bài: xáo mỗi bộ (Trắng trước) bằng RNG khởi từ hạt giống ván, phát START_HAND lá mỗi bên. */
export function initCards(decks: Record<Color, Deck>, seed: number, rules: CardRulesVersion = CARD_RULES_VERSION): Cards {
  let rng = (seed ^ 0x9e3779b9) >>> 0;
  const deal = (deck: Deck): CardSide => {
    const [order, next] = shuffle(deck, rng);
    rng = next;
    return drawInto({ deck: order, hand: [], queue: [], played: 0, energy: 0 }, START_HAND);
  };
  const w = deal(decks.w);
  const b = deal(decks.b);
  return {
    rules,
    w,
    b,
    lists: { w: decks.w, b: decks.b },
    rng,
    turnCard: false,
    bonusAt: BONUS_FROM_PLY,
    fog: null,
    ghost: null,
    reviveWatches: [],
    pendingRevive: null,
    skipTurns: { w: false, b: false },
    reviveSeq: 0,
  };
}

/** Cộng năng lượng (nửa điểm) cho color; mỗi ENERGY_PER_CARD đổi thành 1 lá, phần thừa giữ lại. */
export function gainEnergy(cards: Cards, color: Color, half: number): Cards {
  if (half <= 0) return cards;
  const side = cards[color];
  const total = side.energy + half;
  const drawn = drawInto({ ...side, energy: total % ENERGY_PER_CARD }, Math.floor(total / ENERGY_PER_CARD));
  return { ...cards, [color]: drawn };
}

/** Tay dưới HAND_LIMIT thì chuyển lá chờ cũ nhất vào tay, tới khi đủ hoặc hết chờ. */
export function refillFromQueue(side: CardSide): CardSide {
  const room = Math.min(HAND_LIMIT - side.hand.length, side.queue.length);
  if (room <= 0) return side;
  return { ...side, hand: [...side.hand, ...side.queue.slice(0, room)], queue: side.queue.slice(room) };
}

/**
 * Đổi bài của bên đang đi: trả phần bài mới; null nếu không có lá chờ hoặc sai vị trí.
 * Không đổi lượt, turnCard, played; playAction thay khoá thế cờ cuối bằng khoá mới (cùng một lượt).
 */
export function applySwap(state: Pick<WeirdState, 'cards' | 'turn'>, input: SwapInput): Cards | null {
  const cards = state.cards;
  if (!cards || cards.pendingRevive !== null) return null;
  const side = cards[state.turn];
  if (side.queue.length === 0) return null;
  let next: CardSide;
  if (input.swap === 'drop') {
    next = { ...side, queue: side.queue.slice(1) };
  } else {
    const index = input.swap;
    if (!Number.isInteger(index) || index < 0 || index >= side.hand.length) return null;
    next = refillFromQueue({ ...side, hand: side.hand.filter((_, i) => i !== index) });
  }
  return { ...cards, [state.turn]: next };
}

/** Mỗi mốc ply BONUS_FROM_PLY, +BONUS_EVERY…: mỗi bên thêm 1 lá. Không đổi khoá thế cờ (gọi trước withSeen). */
export function bonusDraw<S extends Pick<WeirdState, 'cards' | 'weather' | 'fullmove' | 'turn'>>(state: S): S {
  let cards = state.cards;
  if (!cards) return state;
  const ply = plyOf(state);
  if (ply < cards.bonusAt) return state;
  while (ply >= cards.bonusAt) {
    cards = { ...cards, w: drawInto(cards.w, 1), b: drawInto(cards.b, 1), bonusAt: cards.bonusAt + BONUS_EVERY };
  }
  return { ...state, cards };
}
