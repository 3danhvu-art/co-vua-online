import type { Color } from '../rules';
import { other, type Piece, rankOf, type WeirdState } from './board';
import { ghostPieces, hiddenFrom } from './cards/hidden';
import { initCards } from './cards/state';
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

/**
 * Góc nhìn của side: ability chưa lộ của đối thủ coi như không có; quân Trợ Quân giả dạng của đối thủ là Tốt
 * (trừ khi đã bị Lộ Diện); quân ẩn với side (hiddenFrom: trong sương, vị trí thật của quân Lượt Ma) bỏ khỏi bàn;
 * quân Lượt Ma đã đi giả hiện ở ô giả như quân thật; bài của đối thủ chỉ còn số lượng.
 * Ô thời tiết luôn hiện. Các bộ đếm khác giữ nguyên.
 */
export function weirdView(state: WeirdState, side: Color): WeirdState {
  const enemy = other(side);
  const hidden = hiddenFrom(state, side);
  const seenAs = (piece: Piece, square: number): Piece => {
    const seen = { ...piece, abilities: piece.abilities.filter((code) => piece.shown.includes(code)) };
    return seen.masked && !seen.known ? disguised(seen, square) : seen;
  };
  const board = state.board.map((piece, square) => {
    if (piece?.color !== enemy) return piece;
    return hidden.has(square) ? null : seenAs(piece, square);
  });
  for (const { piece, fake } of ghostPieces(state, side)) board[fake] = seenAs(piece, fake);
  // Tốt vừa đi 2 ô đang bị ẩn: không lộ ô qua đường.
  const ep = state.ep !== null && hidden.has(state.ep + (enemy === 'w' ? 8 : -8)) ? null : state.ep;
  return {
    ...state,
    board,
    ep,
    weather: state.weather ? { ...state.weather, rng: 0 } : null,
    cards: state.cards ? cardsView(state.cards, side) : null,
  };
}

type HintWeather = Omit<NonNullable<WeirdState['weather']>, 'rng'>;
export type WeirdHintSnapshot = Omit<WeirdState, 'seen' | 'weather'> & { weather: HintWeather | null };

/** Dữ liệu chuyển cho worker trong ván. Khi không có chủ góc nhìn, chỉ dùng kỹ năng đã lộ của cả hai bên. */
function analysisSnapshot(state: WeirdState, side?: WeirdState['turn']): WeirdHintSnapshot {
  // Bảng công khai chỉ dùng quân cả hai bên đều thấy. Không gửi tay bài, bộ bài hay RNG.
  const view = side ? weirdView(state, side) : { ...weirdView(weirdView(state, 'w'), 'b'), cards: null };
  if (!side && state.cards) view.publicCardGame = true;
  // Sau Phục Sinh, lượt phải bỏ là công khai. Dùng hai bộ trống để luật tự kiểm tra
  // ngoại lệ giải chiếu và giảm bộ đếm dấu, không mang theo bài hay hạt giống thật.
  if (!side && state.cards && !state.cards.fog && !state.cards.ghost && !state.cards.pendingRevive) {
    const { w, b } = state.cards.skipTurns;
    if (w || b || view.board.some(p => p?.revive)) {
      view.cards = { ...initCards({ w: [], b: [] }, 0, state.cards.legacyTiming ? 2 : 3), rng: 0, skipTurns: { w, b } };
    }
  }
  const { seen: _seen, weather, ...visible } = view;
  if (!weather) return { ...visible, weather: null };

  // Kỹ năng sắp tới và ô của nó là công khai (cảnh báo theo ô); `plan` chỉ có từ 8 nước trước đợt.
  const { rng: _rng, next, ...publicWeather } = weather;
  const announced = next !== null && next - weather.ply <= weather.warn;
  return {
    ...visible,
    weather: { ...publicWeather, next: announced ? next : null, plan: announced ? weather.plan : null, warn: announced ? weather.warn : 0 },
  };
}

export const weirdHintSnapshot = (state: WeirdState) => analysisSnapshot(state, state.turn);
/** Kiểm tra trên bàn thật trước khi bỏ thông tin riêng để gửi sang worker. */
export function canShowWeirdPublicScore(state: WeirdState) {
  return !(state.cards?.fog || state.cards?.ghost || state.cards?.pendingRevive
    || state.board.some(piece => piece?.masked && !piece.known));
}

export const weirdPublicSnapshot = (state: WeirdState) => analysisSnapshot(state);

export function stateFromHintSnapshot(snapshot: WeirdHintSnapshot): WeirdState {
  return {
    ...snapshot,
    seen: [],
    weather: snapshot.weather ? { ...snapshot.weather, rng: 0 } : null,
  };
}
