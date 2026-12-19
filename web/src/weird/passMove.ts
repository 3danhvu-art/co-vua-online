import { type MoveInput, nameOf, type WeirdState } from 'shared';

/** Nước bỏ lượt: nước thêm của Xe gửi ô Xe; bị thời tiết khống chế gửi ô Vua. */
export function passMove(state: WeirdState): MoveInput | null {
  const at = state.extra ?? state.board.findIndex((p) => p?.type === 'k' && p.color === state.turn);
  return at >= 0 ? { from: nameOf(at), to: nameOf(at) } : null;
}
