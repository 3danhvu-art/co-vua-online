import type { Color } from '../rules';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type AbilityCode = 'range' | 'block' | 'slow' | 'drag';

export type Piece = {
  /** Ô xuất phát (e2, g8…): định danh cố định của quân, kể cả khi phong cấp. */
  id: string;
  color: Color;
  type: PieceType;
  abilities: readonly AbilityCode[];
  blockUsed: boolean;
  /** Số lần đi còn lại bị Làm chậm. */
  slowed: number;
};

export type Castling = { wk: boolean; wq: boolean; bk: boolean; bq: boolean };

export type WeirdState = {
  /** 64 ô, chỉ số = hàng × 8 + cột, a1 = 0, h8 = 63. */
  board: readonly (Piece | null)[];
  turn: Color;
  castling: Castling;
  /** Ô có thể ăn tốt qua đường. */
  ep: number | null;
  halfmove: number;
  fullmove: number;
  /** Khoá thế cờ đã gặp, để xét lặp 3 lần. */
  seen: readonly string[];
};

export const other = (color: Color): Color => (color === 'w' ? 'b' : 'w');
export const fileOf = (square: number) => square % 8;
export const rankOf = (square: number) => square >> 3;
export const nameOf = (square: number) => String.fromCharCode(97 + fileOf(square)) + (rankOf(square) + 1);

export function parseSquare(name: string): number | null {
  return /^[a-h][1-8]$/.test(name) ? name.charCodeAt(0) - 97 + (Number(name[1]) - 1) * 8 : null;
}

/** Ô cách square một khoảng (cột, hàng); -1 nếu ra ngoài bàn. */
export function step(square: number, df: number, dr: number): number {
  const file = fileOf(square) + df;
  const rank = rankOf(square) + dr;
  return file < 0 || file > 7 || rank < 0 || rank > 7 ? -1 : rank * 8 + file;
}

export function makePiece(id: string, color: Color, type: PieceType, abilities: readonly AbilityCode[] = []): Piece {
  return { id, color, type, abilities, blockUsed: false, slowed: 0 };
}

const BACK: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

export function initialBoard(abilities: (id: string) => readonly AbilityCode[] = () => []): (Piece | null)[] {
  const board: (Piece | null)[] = Array(64).fill(null);
  for (let file = 0; file < 8; file++) {
    for (const [rank, color, type] of [
      [0, 'w', BACK[file]],
      [1, 'w', 'p'],
      [6, 'b', 'p'],
      [7, 'b', BACK[file]],
    ] as const) {
      const square = rank * 8 + file;
      const id = nameOf(square);
      board[square] = makePiece(id, color, type, abilities(id));
    }
  }
  return board;
}

/** Đọc FEN (dùng cho test); định danh quân là ô nó đứng. */
export function boardFromFen(fen: string): Omit<WeirdState, 'seen'> {
  const [placement, turn, castling, ep, half, full] = fen.trim().split(/\s+/);
  const board: (Piece | null)[] = Array(64).fill(null);
  placement.split('/').forEach((row, index) => {
    const rank = 7 - index;
    let file = 0;
    for (const char of row) {
      if (/\d/.test(char)) {
        file += Number(char);
        continue;
      }
      const square = rank * 8 + file;
      const color: Color = char === char.toUpperCase() ? 'w' : 'b';
      board[square] = makePiece(nameOf(square), color, char.toLowerCase() as PieceType);
      file++;
    }
  });
  return {
    board,
    turn: turn as Color,
    castling: { wk: castling.includes('K'), wq: castling.includes('Q'), bk: castling.includes('k'), bq: castling.includes('q') },
    ep: ep === '-' ? null : parseSquare(ep),
    halfmove: Number(half ?? 0),
    fullmove: Number(full ?? 1),
  };
}
