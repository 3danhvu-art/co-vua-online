import { makePiece, nameOf, other, parseSquare, type PieceType, rankOf, type WeirdState } from '../board';
import { evaluateWeirdBot } from '../bot/evaluate';
import { cardBlocked } from '../game';
import { attacks } from '../moves';
import { weirdView } from '../view';
import { envOf } from '../weather/env';
import { ghostMoves } from './effects/ghost';
import { cardTargets, EFFECTS } from './play';
import type { CardCode, CardInput, GhostInput, ReviveInput, SwapInput } from './types';

const VALUE: Record<PieceType, number> = { p: 100, z: 65, n: 310, b: 330, r: 500, q: 900, k: 0 };
const PLACED = ['q', 'r', 'b', 'n', 'p'] as const;

/** Tổng giá trị quân đứng ở các ô mục tiêu: phân định khi điểm đánh giá nhanh bằng nhau (Choáng, Lộ Diện nhắm quân lớn). */
function targetWeight(state: WeirdState, targets: readonly string[]): number {
  return targets.reduce((sum, name) => sum + VALUE[state.board[parseSquare(name)!]?.type ?? 'k'], 0);
}

/**
 * Ứng viên lá cho bên đang đi, theo góc nhìn trong `state` (máy truyền snapshot của nó):
 * mỗi lá trên tay đánh được (một lần cho mỗi loại), tối đa `limit` bộ mục tiêu, chọn theo điểm đánh giá nhanh
 * (evaluateWeirdBot ngay sau hiệu ứng, chưa đổi lượt) rồi giá trị quân bị nhắm.
 * Trợ Quân xét mọi loại quân × ô. Không bao giờ có lá của đối thủ.
 */
export function botCardActions(state: WeirdState, limit: number): CardInput[] {
  const cards = state.cards;
  if (!cards) return [];
  const side = state.turn;
  const hand = cards[side].hand;
  const out: CardInput[] = [];
  for (const card of new Set(hand)) {
    if (cardBlocked(state, card) !== null) continue;
    const effect = EFFECTS[card];
    const index = hand.indexOf(card);
    const targets = cardTargets(state, card);
    const pawns = card === 'reinforce' ? new Set(cardTargets(state, card, false, 'p').map((row) => row.join(' '))) : null;
    const inputs = targets
      .flatMap((targets): CardInput[] =>
        card === 'reinforce' ? PLACED.filter((piece) => piece !== 'p' || pawns?.has(targets.join(' ')))
          .map((piece) => ({ card, hand: index, targets, piece })) : [{ card, hand: index, targets }])
      .filter((input) => !effect.accepts || effect.accepts(state, input));
    const ranked = inputs.length <= limit ? inputs : inputs
      .map((input) => ({
        input,
        score: evaluateWeirdBot(effect.apply(state, input).state, side),
        weight: targetWeight(state, input.targets ?? []),
      }))
      .sort((a, b) => b.score - a.score || b.weight - a.weight)
      .map(({ input }) => input);
    out.push(...ranked.slice(0, limit));
  }
  return out;
}

/** Ưu tiên giữ lá trên tay khi đổi bài (cao = giữ); bảng tĩnh. */
const KEEP: Record<CardCode, number> = {
  reinforce: 9, stun: 8, revive: 6, weaken: 6, fog: 6, breakTile: 5, shiftTile: 5, cleanse: 5,
  cool: 4, shorten: 4, expose: 3,
};

/**
 * Lượt đổi của máy: lá chờ cũ nhất tốt hơn lá kém nhất trên tay thì bỏ lá đó lấy lá chờ;
 * không thì bỏ lá chờ nếu sau nó còn lá chờ khác (để lá sau tới lượt), còn lại giữ nguyên (lá chờ tự vào tay khi tay vơi).
 */
export function botSwap(state: WeirdState): SwapInput | null {
  const side = state.cards?.[state.turn];
  if (!side || side.queue.length === 0) return null;
  const worst = side.hand.reduce((w, card, i) => (KEEP[card] < KEEP[side.hand[w]] ? i : w), 0);
  if (side.hand.length > 0 && KEEP[side.queue[0]] > KEEP[side.hand[worst]]) return { swap: worst };
  return side.queue.length > 1 ? { swap: 'drop' } : null;
}

/**
 * Giá trị của lá mà tìm kiếm không thấy (nửa điểm tốt): Sương Mù và Trợ Quân (đối thủ bị che),
 * Phục Sinh (bảo hiểm quân chủ lực), Lộ Diện (biết ability của đối thủ ở lượt sau).
 */
export function cardBonus(_state: WeirdState, card: CardCode): number {
  switch (card) {
    case 'fog':
      return 45;
    case 'reinforce':
      return 35;
    case 'revive':
      return 45;
    case 'expose':
      return 40;
    default:
      return 0;
  }
}

/** Chọn ô phục sinh tốt nhất khi có `pendingRevive`; quân giá trị thấp (Tốt/Zombie) chỉ phục sinh nếu đủ hời (mất 1 lượt). */
export function botReviveMove(state: WeirdState): ReviveInput {
  const pending = state.cards?.pendingRevive;
  if (!pending || pending.color !== state.turn || pending.squares.length === 0) return { revive: null };
  const side = pending.color;
  if (VALUE[pending.type] < VALUE.n) return { revive: null };
  let bestSq = pending.squares[0];
  let bestScore = -Infinity;
  for (const sq of pending.squares) {
    const board = [...state.board];
    const pawnHome = pending.type === 'p' && rankOf(sq) === (side === 'w' ? 1 : 6);
    board[sq] = { ...makePiece(`V${side}${pending.type}0`, side, pending.type, []), moved: !pawnHome };
    const score = evaluateWeirdBot({ ...state, board }, side);
    if (score > bestScore) {
      bestScore = score;
      bestSq = sq;
    }
  }
  return { revive: nameOf(bestSq) };
}

/**
 * Nước giả của máy trong pha chờ Trợ Quân: ưu tiên ô giả mà từ đó quân trông như đe doạ nhiều quân đối thủ
 * (tổng giá trị quân bị nhắm trên bàn góc nhìn đối thủ), rồi tiến lên; greedy = false (Dễ) thì chọn ngẫu nhiên.
 * Không có nước giả thì { ghost: null }.
 */
export function botGhostMove(state: WeirdState, greedy: boolean, random: () => number): GhostInput {
  const moves = ghostMoves(state);
  if (moves.length === 0) return { ghost: null };
  if (!greedy) return { ghost: moves[Math.min(moves.length - 1, Math.floor(random() * moves.length))] };
  const owner = state.turn;
  const seen = weirdView(state, other(owner));
  const env = envOf(seen);
  const scored = moves.map((move) => {
    const from = parseSquare(move.from)!;
    const to = parseSquare(move.to)!;
    const board = [...seen.board];
    board[to] = board[from] && { ...board[from]!, abilities: [], boost: 0 };
    board[from] = null;
    const threat = attacks(board, to, env).reduce((sum, sq) => sum + (board[sq]?.color === other(owner) ? VALUE[board[sq]!.type] + 1 : 0), 0);
    const advance = owner === 'w' ? Math.floor(to / 8) - Math.floor(from / 8) : Math.floor(from / 8) - Math.floor(to / 8);
    return { move, score: threat * 4 + advance + random() };
  });
  return { ghost: scored.reduce((a, b) => (b.score > a.score ? b : a)).move };
}
