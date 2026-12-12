import type { Color } from '../rules';
import { other, type Piece, rankOf, type WeirdState } from './board';

/**
 * Quân Trợ Quân đang giả dạng của đối thủ: thấy là Tốt đang chờ (giữ masked nên không chiếu, không đi),
 * số chờ cố định 1 để không lộ số thật; quyền đi 2 ô theo hàng như Tốt thường.
 */
function disguised(piece: Piece, square: number): Piece {
  return { ...piece, type: 'p', wait: 1, moved: rankOf(square) !== (piece.color === 'w' ? 1 : 6) };
}

/**
 * Góc nhìn của side: ability chưa lộ của đối thủ coi như không có; quân Trợ Quân giả dạng của đối thủ là Tốt.
 * Các bộ đếm khác giữ nguyên.
 */
export function weirdView(state: WeirdState, side: Color): WeirdState {
  const enemy = other(side);
  const board = state.board.map((piece, square) => {
    if (piece?.color !== enemy) return piece;
    const seen = { ...piece, abilities: piece.abilities.filter((code) => piece.shown.includes(code)) };
    return seen.masked ? disguised(seen, square) : seen;
  });
  return { ...state, board, weather: state.weather ? { ...state.weather, rng: 0 } : null };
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
