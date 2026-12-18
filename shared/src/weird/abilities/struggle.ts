import { live, nameOf, other, type Piece, spend, type WeirdState } from '../board';
import { ABILITY_INFO, KING_CATEGORIES, NOT_ON_KING } from '../catalog';
import { isV4 } from '../ruleset';
import { inCheck, isAttacked, type WeirdEvent } from '../moves';
import { envOf } from '../weather/env';

/**
 * Struggle Round: bên đến lượt bị chiếu hết. Quân mang struggle chưa dùng và không bị tấn công
 * (tầm với thường) lên làm Vua mới: Vua cũ bị bỏ, mất quyền nhập thành, lượt về đối thủ.
 * Ability Vua không được mang bị bỏ. null nếu không có quân như vậy hoặc Vua mới đang bị chiếu.
 */
export function crown(state: WeirdState): { state: WeirdState; events: WeirdEvent[] } | null {
  const { board: before, turn } = state;
  const env = envOf(state);
  const square = before.findIndex(
    (p, i) => p?.color === turn && p.type !== 'k' && live(p, 'struggle') && !isAttacked(before, i, other(turn), env),
  );
  if (square < 0) return null;
  const board = before.map((p) => (p?.color === turn && p.type === 'k' ? null : p));
  const piece = spend(board[square]!, 'struggle');
  // Ruleset 4: Vua không mang Trinh Thám, Con Bạc, Dịch Chuyển (R1, R4), kể cả Vua lên ngôi.
  const keep = piece.abilities.filter((code) => code === 'struggle'
    || (KING_CATEGORIES.includes(ABILITY_INFO[code].category) && !(isV4(state) && NOT_ON_KING.includes(code))));
  const crowned: Piece = {
    ...piece,
    type: 'k',
    moved: true,
    abilities: keep,
    spent: piece.spent.filter((code) => keep.includes(code)),
    shown: piece.shown.filter((code) => keep.includes(code)),
  };
  // Mất Con Bạc thì bỏ luôn bộ đếm và hàng chờ của nó.
  if (!keep.includes('gambler')) {
    delete crowned.gamble;
    delete crowned.gambleTurns;
  }
  board[square] = crowned;
  if (inCheck(board, turn, env)) return null;
  const events: WeirdEvent[] = [
    { type: 'ability', ability: 'struggle', piece: piece.id, square: nameOf(square) },
    { type: 'crown', piece: piece.id, square: nameOf(square) },
  ];
  return {
    state: {
      ...state,
      board,
      turn: other(turn),
      castling: { ...state.castling, [`${turn}k`]: false, [`${turn}q`]: false },
      ep: null,
      fullmove: state.fullmove + (turn === 'b' ? 1 : 0),
      extra: null,
    },
    events,
  };
}
