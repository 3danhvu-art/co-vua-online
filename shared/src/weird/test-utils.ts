import { type AbilityCode, parseSquare, type Piece, nameOf, type WeirdState } from './board';
import { weirdFromFen } from './game';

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
