import { other, type Piece, rankOf, spend, type WeirdState } from '../board';
import { inCheck, type WeirdEvent } from '../moves';
import { envOf } from '../weather/env';
import { kill, type Tick } from '../weather/skills';

/** Quân Nghỉ Cái Đã đang ở ngoài bàn: left = số lượt phe của chủ còn phải chờ (0 = đặt về được). */
export type Resting = { piece: Piece; left: number };

/** Số lượt phe chờ theo loại quân (Global Constraints). */
export const REST_TURNS: Record<'p' | 'n' | 'b' | 'r' | 'q', number> = { p: 2, n: 5, b: 5, r: 10, q: 20 };

/** Đặt quân đang nghỉ (định danh returnId) về ô `to`: hành động không tốn lượt của chủ (R3). */
export type ReturnInput = { returnId: string; to: string };

/** Quân mang Nghỉ Cái Đã bị ăn (ruleset 4, Break không bỏ qua): rời bàn, tiêu kỹ năng, chờ theo loại quân. */
export function toRest(piece: Piece): Resting {
  return { piece: spend(piece, 'rest'), left: REST_TURNS[piece.type as keyof typeof REST_TURNS] ?? 0 };
}

/** Quân đặt về ô square: Tốt ở hàng xuất phát được đi 2 ô lại, quân khác coi như đã đi. */
export function returned(piece: Piece, square: number): Piece {
  return { ...piece, moved: piece.type !== 'p' || rankOf(square) !== (piece.color === 'w' ? 1 : 6) };
}

/**
 * Đặt quân về ô square như một nước đi tới đó: ô Hố Sụt thì rơi ngay (Khiên đỡ được, Ban Phước tự kích hoạt khi chết),
 * nhưng không kết thúc lượt. Các ô thời tiết khác chờ nhịp cuối lượt như nước thường.
 */
export function landReturned(state: WeirdState, piece: Piece, square: number) {
  const board = [...state.board];
  board[square] = returned(piece, square);
  const events: WeirdEvent[] = [];
  const hole = state.weather?.tiles.some((t) => t.skill === 'collapse' && t.squares.includes(square));
  if (!hole || piece.snowFrozen) return { board, weather: state.weather, events, died: false };
  const tick: Tick = { board, weather: state.weather!, events, died: false, ruleset: 4 };
  kill(tick, square, 'fell');
  return { board: tick.board, weather: tick.weather, events, died: tick.died };
}

/**
 * Ô đặt về được của quân đang nghỉ `id`: ô trống, không phải ô tường, trong 2 hàng sân nhà của chủ, đặt vào mà Vua mình không bị chiếu.
 * Như lá không tốn lượt, việc đặt về cũng không được tạo chiếu Vua địch (bên đặt còn nguyên nước đi, có thể ăn Vua).
 * Không xét left (playAction xét); không có quân đó thì rỗng.
 */
export function returnSquares(state: WeirdState, id: string): number[] {
  const entry = state.resting?.find((r) => r.piece.id === id);
  if (!entry) return [];
  const color = entry.piece.color;
  const out: number[] = [];
  // Ô tường: nước thường không vào được thì quân về cũng không. Ô thời tiết khác vẫn đặt được.
  const walls = envOf(state).walls;
  for (const rank of color === 'w' ? [0, 1] : [7, 6]) {
    for (let file = 0; file < 8; file++) {
      const square = rank * 8 + file;
      if (state.board[square] || walls.has(square)) continue;
      const { board, weather } = landReturned(state, entry.piece, square);
      const env = envOf({ ...state, board, weather });
      if (inCheck(board, color, env) || inCheck(board, other(color), env)) continue;
      out.push(square);
    }
  }
  return out;
}

/**
 * Một lượt phe của chủ vừa qua (mover = bên vừa đi xong): left của quân nghỉ của mover giảm 1, không âm.
 * Đếm ở cuối lượt chủ nên lúc vừa bị ăn left còn nguyên; Tốt (2) đặt về được từ đầu lượt thứ 3 của chủ sau khi bị ăn.
 */
export function tickResting(resting: readonly Resting[], mover: Piece['color']): readonly Resting[] {
  if (!resting.some((r) => r.piece.color === mover && r.left > 0)) return resting;
  return resting.map((r) => (r.piece.color === mover && r.left > 0 ? { ...r, left: r.left - 1 } : r));
}
