import type { Color } from '../rules';
import { other, type WeirdState } from './board';

/** Góc nhìn của side: ability chưa lộ của đối thủ coi như không có. Các bộ đếm giữ nguyên. */
export function weirdView(state: WeirdState, side: Color): WeirdState {
  const enemy = other(side);
  const board = state.board.map((piece) =>
    piece?.color === enemy ? { ...piece, abilities: piece.abilities.filter((code) => piece.shown.includes(code)) } : piece,
  );
  return { ...state, board, weather: state.weather ? { ...state.weather, rng: 0 } : null };
}
