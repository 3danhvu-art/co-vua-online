import { nameOf, other, type WeirdState } from '../../board';
import { inCheck, legalMoves, type WeirdEvent } from '../../moves';
import { weirdView } from '../../view';
import { envOf } from '../../weather/env';
import { ghostPieces } from '../hidden';
import type { CardEffect } from '../play';
import { hiddenActive } from './fog';

/** Số lượt thật bị mất; lượt đánh lá là lượt thứ nhất. */
export const GHOST_TURNS = 3;

/**
 * Lượt Ma: tính nước nhưng không kết thúc lượt ngay (lượt kết thúc bằng một nước giả).
 * Không đánh được khi đang bị chiếu (không giải chiếu) hoặc khi đang có hiệu ứng ẩn lớn (spec 3.6).
 */
export const ghost: CardEffect = {
  costsMove: true,
  keepsTurn: true,
  blocked: (state, color) => (inCheck(state.board, color, envOf(state)) ? 'inCheck' : hiddenActive(state, color, false)),
  targets: () => [[]],
  apply(state) {
    return { state: { ...state, cards: { ...state.cards!, ghost: { color: state.turn, turns: GHOST_TURNS, at: {} } } }, events: [] };
  },
};

/**
 * Nước giả hợp lệ của chủ Lượt Ma (đang đến lượt), trên bàn góc nhìn của đối thủ (quân đã đi giả ở ô giả):
 * cách đi thường (không ability, không buff, không nhập thành, không phong cấp), không ăn (ô đích trông trống với đối thủ),
 * Vua không đi giả (Claude: vị trí Vua giả làm sai mọi phép xét chiếu của đối thủ),
 * và sau nước giả Vua đối thủ không bị chiếu trong góc nhìn của đối thủ.
 */
export function ghostMoves(state: WeirdState): { from: string; to: string }[] {
  const ghostOf = state.cards?.ghost;
  if (!ghostOf || ghostOf.color !== state.turn) return [];
  const owner = ghostOf.color;
  const enemy = other(owner);
  const view = weirdView(state, enemy);
  // Quân đã đi giả coi như đã đi (Tốt không đi 2 ô từ vị trí giả).
  const board = view.board.map((p) =>
    p?.color === owner ? { ...p, abilities: [], boost: 0, moved: p.moved || ghostOf.at[p.id] !== undefined } : p,
  );
  const plain: WeirdState = {
    ...view,
    board,
    turn: owner,
    castling: { wk: false, wq: false, bk: false, bq: false },
    ep: null,
    extra: null,
  };
  const env = envOf(plain);
  return legalMoves(plain)
    .filter((m) => (m.kind === 'normal' || m.kind === 'double') && !m.promotion && !board[m.to] && board[m.from]!.type !== 'k')
    .filter((m) => {
      const after = [...board];
      after[m.to] = after[m.from];
      after[m.from] = null;
      return !inCheck(after, enemy, env);
    })
    .map((m) => ({ from: nameOf(m.from), to: nameOf(m.to) }));
}

/** Kết thúc Lượt Ma: ghost = null, sự kiện ghostEnd (ô giả → ô thật của các quân còn trên bàn). */
export function endGhost<S extends Pick<WeirdState, 'board' | 'cards'>>(state: S): { state: S; event: WeirdEvent } {
  const color = state.cards!.ghost!.color;
  const pieces = ghostPieces(state, other(color)).map(({ piece, real, fake }) => ({ id: piece.id, from: nameOf(fake), to: nameOf(real) }));
  return { state: { ...state, cards: { ...state.cards!, ghost: null } }, event: { type: 'ghostEnd', color, pieces } };
}
