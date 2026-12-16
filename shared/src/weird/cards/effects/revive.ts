import type { Color } from '../../../rules';
import { makePiece, nameOf, other, parseSquare, type PieceType, rankOf, step, type WeirdState } from '../../board';
import { attacks } from '../../moves';
import { envOf } from '../../weather/env';
import type { CardEffect } from '../play';
import { weatherSquares } from './tiles';

/** Dấu Phục Sinh trên quân tồn tại 2 lượt của phe mình. */
export const REVIVE_MARK_TURNS = 2;
/** Thời hạn ăn lại đúng quân địch vừa giết quân mang dấu: 3 lượt tiếp của phe ta. */
export const REVIVE_WINDOW_TURNS = 3;

/**
 * Phục Sinh: không tính nước; gắn dấu lên 1 quân mình (không phải Vua, không đóng băng) trong 2 lượt.
 * Nếu quân đó bị ăn trong thời gian hiệu lực, trong 3 lượt kế của phe ta nếu ăn lại đúng quân địch đã giết nó,
 * được chọn 1 ô trống kề ô chết trong 1 ô để hồi sinh (mất ability, sau đó mất 1 lượt kế trừ khi bị chiếu).
 */
export const revive: CardEffect = {
  costsMove: false,
  targets(state, color) {
    const walls = envOf(state).walls;
    return state.board.flatMap((p, i) => (p && p.color === color && p.type !== 'k' && !walls.has(i) ? [[nameOf(i)]] : []));
  },
  apply(state, input) {
    const square = parseSquare(input.targets![0])!;
    const piece = state.board[square]!;
    const board = [...state.board];
    board[square] = { ...piece, revive: REVIVE_MARK_TURNS, ...(!state.cards?.legacyTiming && { fresh: 'revive' as const }) };
    return { state: { ...state, board }, events: [] };
  },
};

/**
 * Các ô trống quanh `origin` 1 ô (8 hướng) hợp lệ để phục sinh quân `type` cho `color`:
 * không trùng quân khác, không nằm trên ô thời tiết hay ô báo trước, Tốt không đặt ở hàng 1/8,
 * và bản thân quân mới đặt không được chiếu Vua đối thủ. Dùng bàn theo góc nhìn để
 * gợi ý ô, dùng bàn thật để xác thực khi người chơi chốt một ô.
 */
export function reviveSquares(state: WeirdState, origin: number, color: Color, type: PieceType): number[] {
  const blocked = weatherSquares(state);
  const env = envOf(state);
  const enemyKing = state.board.findIndex((p) => p?.color === other(color) && p.type === 'k');
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let df = -1; df <= 1; df++) {
      if (df === 0 && dr === 0) continue;
      const sq = step(origin, df, dr);
      if (sq < 0 || state.board[sq] || blocked.has(sq)) continue;
      if (type === 'p' && (rankOf(sq) === 0 || rankOf(sq) === 7)) continue;
      if (enemyKing >= 0) {
        const testBoard = [...state.board];
        testBoard[sq] = makePiece('revive-check', color, type);
        if (attacks(testBoard, sq, env).includes(enemyKing)) continue;
      }
      out.push(sq);
    }
  }
  return out.sort((a, b) => a - b);
}
