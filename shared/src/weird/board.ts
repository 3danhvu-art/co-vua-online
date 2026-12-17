import type { Color } from '../rules';
import type { Cards } from './cards/types';
import type { Weather } from './weather/types';

/** 'z' là Zombie: quân sinh ra từ ability Zombie, vẽ như Tốt. */
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k' | 'z';
export type AbilityCode =
  | 'shield'
  | 'bless'
  | 'recoil'
  | 'break'
  | 'jump'
  | 'boom'
  | 'confident'
  | 'zombie'
  | 'castle'
  | 'struggle'
  | 'quick'
  | 'fear'
  | 'bash';

export type Piece = {
  /** Ô xuất phát (e2, g8…): định danh cố định của quân, kể cả khi phong cấp. */
  id: string;
  color: Color;
  type: PieceType;
  /** Ability được lắp. */
  abilities: readonly AbilityCode[];
  /** Ability đã kích hoạt (mỗi ability một lần mỗi trận). */
  spent: readonly AbilityCode[];
  /** Ability đã lộ cho cả hai bên. */
  shown: readonly AbilityCode[];
  /** Đã đi hoặc bị đẩy (Tốt chỉ đi 2 ô khi chưa). */
  moved: boolean;
  /** Pushing Confident: số lượt buff còn lại, 0 là không có. */
  boost: number;
  /** Fear: số nước còn bị giảm tầm, 0 là không có. */
  fear: number;
  /** Zombie: số nước của chủ phải đứng yên. */
  wait: number;
  /** Lava: số nước đã cháy. */
  burn: number;
  /** Số nước bị choáng. */
  stun: number;
  /** Guard v2: giữ kiểu bước hợp lệ, không ăn, không chiếu, tối đa 1 ô. */
  shieldLimited?: true;
  /** Dấu Ban Phước: đỡ một lần áp một bất lợi, không phải Thanh Tẩy. */
  blessWard?: true;
  /** Phản Chấn khóa đi ở lượt kế của chủ; không sửa bản đồ tấn công của Choáng cũ. */
  recoilStun?: true;
  /** Số nước bị yếu. */
  weak: number;
  /** Băng Lạnh từ lá Hạ Nhiệt: tầm đi tối đa 2 ô. */
  chill: number;
  /** Dấu Phục Sinh còn hiệu lực (số lượt của chủ). */
  revive: number;
  /** Quân Trợ Quân chưa hiện (đang chờ `wait` lượt): đối thủ thấy là Tốt, không chiếu. */
  masked?: true;
  /** Quân giả dạng đã bị Lộ Diện: đối thủ thấy loại thật và số chờ (vẫn đứng chờ). */
  known?: true;
  /** Chỉ trong góc nhìn đối thủ: Vua chưa rõ thật/giả, không dùng để xét ô bị khống chế. */
  decoyKing?: true;
};

export type Castling = { wk: boolean; wq: boolean; bk: boolean; bq: boolean };

export type WeirdState = {
  /** V1 chỉ bật trong ca thử Ban Phước; vắng mặt giữ luật phát hành. */
  blessRules?: 1;
  /** Vắng mặt giữ đúng logic và replay cũ. V2 chỉ bật rõ ràng trong bản thử. */
  guardRules?: 2;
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
  /** Ô của Xe đang nợ một nước đi thêm sau Force Castle. */
  extra: number | null;
  /** Thời tiết bàn cờ; null khi không có. */
  weather: Weather | null;
  /** Thẻ bài; null khi ván không có bộ bài. */
  cards: Cards | null;
};

/** Ability được lắp và chưa kích hoạt. */
export const live = (piece: Piece, code: AbilityCode): boolean =>
  piece.abilities.includes(code) && !piece.spent.includes(code);

/** Đánh dấu đã kích hoạt (và đã lộ). */
export function spend(piece: Piece, code: AbilityCode): Piece {
  return {
    ...piece,
    spent: piece.spent.includes(code) ? piece.spent : [...piece.spent, code],
    shown: piece.shown.includes(code) ? piece.shown : [...piece.shown, code],
  };
}

/** Lộ ability cho cả hai bên mà không tiêu nó. */
export function reveal(piece: Piece, codes: readonly AbilityCode[]): Piece {
  const add = codes.filter((code) => !piece.shown.includes(code));
  return add.length ? { ...piece, shown: [...piece.shown, ...add] } : piece;
}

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
  return { id, color, type, abilities, spent: [], shown: [], moved: false, boost: 0, fear: 0, wait: 0, burn: 0, stun: 0, weak: 0, chill: 0, revive: 0 };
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
      const type = char.toLowerCase() as PieceType;
      const piece = makePiece(nameOf(square), color, type);
      // Chỉ Tốt còn ở hàng xuất phát là chưa đi.
      board[square] = { ...piece, moved: !(type === 'p' && rank === (color === 'w' ? 1 : 6)) };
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
    extra: null,
    weather: null,
    cards: null,
  };
}
