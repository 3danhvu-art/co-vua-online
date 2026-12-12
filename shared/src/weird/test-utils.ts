import { type AbilityCode, parseSquare, type Piece, nameOf, type WeirdState } from './board';
import { weirdFromFen, withSeen } from './game';
import type { Weather, WeatherKind } from './weather/types';

/**
 * Dựng thế cờ test từ FEN. abilities: tên ô → ability; patch: tên ô → trường ghi đè.
 * Định danh quân là ô nó đứng trong FEN.
 */
export function setup(
  fen: string,
  abilities: Record<string, AbilityCode[]> = {},
  patch: Record<string, Partial<Piece>> = {},
): WeirdState {
  const state = weirdFromFen(fen);
  const board = state.board.map((piece, square) => {
    if (!piece) return null;
    const name = nameOf(square);
    return { ...piece, abilities: abilities[name] ?? piece.abilities, ...patch[name] };
  });
  return { ...state, board };
}

export function at(state: WeirdState, square: string | number): Piece | null {
  return state.board[typeof square === 'string' ? parseSquare(square)! : square];
}

export const names = (squares: number[]): string[] => squares.map(nameOf).sort();

/** Gắn thời tiết vào thế cờ test (điền mặc định) rồi tính lại khoá thế cờ. */
export function withWeather(state: WeirdState, patch: Partial<Weather> & { kind: WeatherKind }): WeirdState {
  const weather: Weather = { rng: 1, ply: 0, next: null, warn: 8, plan: null, pending: null, tiles: [], burned: 0, fallen: 0, lost: null, ...patch };
  const { seen: _seen, ...rest } = state;
  return withSeen({ ...rest, weather });
}
