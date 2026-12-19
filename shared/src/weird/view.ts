import type { Color } from '../rules';
import { other, type Piece, rankOf, type WeirdState } from './board';
import { ghostPieces, hiddenFrom } from './cards/hidden';
import type { CardCode, Cards, CardSide } from './cards/types';

/**
 * Quân Trợ Quân đang giả dạng của đối thủ: thấy là Tốt đang chờ (giữ masked nên không chiếu, không đi),
 * số chờ cố định 1 để không lộ số thật; quyền đi 2 ô theo hàng như Tốt thường.
 */
function disguised(piece: Piece, square: number): Piece {
  return { ...piece, type: 'p', wait: 1, moved: rankOf(square) !== (piece.color === 'w' ? 1 : 6) };
}

/** Bài của đối thủ chỉ lộ số lượng: tay, hàng chờ, bộ thay bằng lá giữ chỗ cùng độ dài. */
const PLACEHOLDER: CardCode = 'cool';
const masked = (cards: readonly CardCode[]) => cards.map(() => PLACEHOLDER);
const unseenSide = (side: CardSide): CardSide => ({ ...side, hand: masked(side.hand), queue: masked(side.queue), deck: masked(side.deck) });

/**
 * Phần bài side được biết: danh sách 20 lá gốc, sương và trạng thái pha đi giả là công khai;
 * RNG bài, vị trí thật của bóng giả, định danh và thời gian chờ thật của Trợ Quân đối thủ phải ẩn.
 * Bộ của chính side: biết lá nào còn nhưng không biết thứ tự (bộ đã xáo) nên xếp lại theo tên.
 */
function cardsView(cards: Cards, side: Color): Cards {
  const enemy = other(side);
  const phase = cards.ghost;
  const ghost = phase?.color === enemy
    ? {
      color: phase.color,
      // Giữ pha đang chờ trong mô phỏng, nhưng không để bộ đếm bí mật tự hết trong góc nhìn.
      // Infinity qua được structured clone; 0 chỉ báo pha đã hiện quân và sắp thu bóng.
      turns: phase.turns === 0 ? 0 : Infinity,
      at: {},
      pieceId: '',
      ...(phase.paused && { paused: phase.paused }),
    }
    : phase;
  const own = { ...cards[side], deck: [...cards[side].deck].sort() };
  const pendingRevive = cards.pendingRevive?.color === enemy ? { ...cards.pendingRevive, squares: [] } : cards.pendingRevive;
  return { ...cards, [side]: own, [enemy]: unseenSide(cards[enemy]), rng: 0, ghost, pendingRevive };
}

/** Quân của đối thủ chỉ còn kỹ năng đã lộ; Con Bạc chưa lộ thì bộ đếm và hàng chờ cũng ẩn, không thì lộ quân mang. */
function unshown(piece: Piece): Piece {
  const seen = { ...piece, abilities: piece.abilities.filter((code) => piece.shown.includes(code)) };
  if (!piece.shown.includes('gambler')) {
    delete seen.gamble;
    delete seen.gambleTurns;
  }
  return seen;
}

/**
 * Góc nhìn của side: ability chưa lộ của đối thủ coi như không có; quân Trợ Quân giả dạng của đối thủ là Tốt
 * (trừ khi đã bị Lộ Diện); quân ẩn với side (hiddenFrom: trong sương, vị trí thật của quân Lượt Ma) bỏ khỏi bàn;
 * quân Lượt Ma đã đi giả hiện ở ô giả như quân thật; bài của đối thủ chỉ còn số lượng.
 * Ô thời tiết luôn hiện. Các bộ đếm khác giữ nguyên.
 */
export function weirdView(state: WeirdState, side: Color): WeirdState {
  const enemy = other(side);
  const hidden = hiddenFrom(state, side);
  const modern = state.cards?.rules !== 2;
  const ghost = state.cards?.ghost;
  const uncertainKing = modern && ghost?.color === enemy && !ghost.paused;
  const seenAs = (piece: Piece, square: number): Piece => {
    const seen = unshown(piece);
    // Never mark only a king which actually moved in secret: that would tell
    // the opponent the apparent king is a decoy. Its real attacks remain
    // authoritative when resolving a move.
    if (uncertainKing && seen.type === 'k') return { ...seen, decoyKing: true };
    return seen.masked && !seen.known ? disguised(seen, square) : seen;
  };
  const board = state.board.map((piece, square) => {
    if (piece?.color !== enemy) return piece;
    return hidden.has(square) ? null : seenAs(piece, square);
  });
  for (const { piece, fake } of ghostPieces(state, side)) {
    const shown = seenAs(piece, fake);
    const recruit = modern && piece.id === ghost?.pieceId && piece.masked && piece.wait > 0;
    board[fake] = recruit ? { ...disguised(shown, fake), known: undefined } : shown;
  }
  // Tốt vừa đi 2 ô đang bị ẩn: không lộ ô qua đường.
  const ep = state.ep !== null && hidden.has(state.ep + (enemy === 'w' ? 8 : -8)) ? null : state.ep;
  return {
    ...state,
    board,
    ep,
    weather: state.weather ? { ...state.weather, rng: 0 } : null,
    // Như thời tiết: kết quả xúc xắc Con Bạc sắp tới là bí mật với cả hai bên.
    ...(state.gambleRng !== undefined && { gambleRng: 0 }),
    // Quân đang nghỉ (Nghỉ Cái Đã) của đối thủ: như quân trên bàn, chỉ thấy kỹ năng đã lộ.
    ...(state.resting && { resting: state.resting.map((r) => (r.piece.color === enemy ? { ...r, piece: unshown(r.piece) } : r)) }),
    cards: state.cards ? cardsView(state.cards, side) : null,
  };
}

type HintWeather = Omit<NonNullable<WeirdState['weather']>, 'rng'>;
export type WeirdHintSnapshot = Omit<WeirdState, 'seen' | 'weather'> & { weather: HintWeather | null };

/** Dữ liệu chuyển cho worker gợi ý trong ván. */
export function weirdHintSnapshot(state: WeirdState): WeirdHintSnapshot {
  const { seen: _seen, weather, ...visible } = weirdView(state, state.turn);
  if (!weather) return { ...visible, weather: null };

  // Kỹ năng sắp tới và ô của nó là công khai (cảnh báo theo ô); `plan` chỉ có từ 8 nước trước đợt.
  const { rng: _rng, next, ...publicWeather } = weather;
  return {
    ...visible,
    weather: { ...publicWeather, next: next !== null && next - weather.ply <= weather.warn ? next : null },
  };
}

export function stateFromHintSnapshot(snapshot: WeirdHintSnapshot): WeirdState {
  return {
    ...snapshot,
    seen: [],
    weather: snapshot.weather ? { ...snapshot.weather, rng: 0 } : null,
  };
}
