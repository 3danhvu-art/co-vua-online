import { nameOf, other, rankOf, type WeirdState } from '../../board';
import { inCheck, legalMoves, type WeirdEvent } from '../../moves';
import { weirdView } from '../../view';
import { envOf } from '../../weather/env';
import { ghostPieces } from '../hidden';

/**
 * Nước giả hợp lệ của chủ pha đi giả (đang đến lượt và không bị ngắt vì chiếu),
 * trên bàn góc nhìn của đối thủ (quân đã đi giả ở ô giả):
 * cách đi thường (không ability, không buff, không nhập thành, không phong cấp), không ăn (ô đích trông trống với đối thủ),
 * Luật 3: Vua được đi giả khi Vua thật an toàn; quân chờ Trợ Quân đi giả theo Tốt không ăn.
 * và sau nước giả Vua đối thủ không bị chiếu trong góc nhìn của đối thủ.
 */
export function ghostMoves(state: WeirdState): { from: string; to: string }[] {
  const ghostOf = state.cards?.ghost;
  if (!ghostOf || ghostOf.color !== state.turn || ghostOf.turns <= 0 || ghostOf.paused) return [];
  const owner = ghostOf.color;
  const legacy = state.cards?.rules === 2;
  if (!legacy && inCheck(state.board, owner, envOf(state))) return [];
  const enemy = other(owner);
  const view = weirdView(state, enemy);
  // Quân đã đi giả coi như đã đi (Tốt không đi 2 ô từ vị trí giả).
  const board = view.board.map((p, from) => {
    if (p?.color !== owner) return p;
    const ghostPiece = { ...p, abilities: [], boost: 0, moved: p.moved || ghostOf.at[p.id] !== undefined };
    if (legacy) return ghostPiece;
    if (p.id === ghostOf.pieceId && p.masked && p.wait > 0) {
      // Keep the mask (no attacking). A first phantom step from the pawn home
      // rank can be a double, exactly like an ordinary pawn's first fake.
      const moved = ghostOf.at[p.id] !== undefined || rankOf(from) !== (owner === 'w' ? 1 : 6);
      return { ...ghostPiece, type: 'p' as const, wait: 0, moved };

    }
    return p.type === 'k' ? { ...ghostPiece, decoyKing: undefined } : ghostPiece;
  });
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
    .filter((m) => (m.kind === 'normal' || m.kind === 'double') && !m.promotion && !board[m.to] && (!legacy || board[m.from]!.type !== 'k'))
    .filter((m) => {
      const after = [...board];
      after[m.to] = after[m.from];
      after[m.from] = null;
      return !inCheck(after, enemy, env);
    })
    .map((m) => ({ from: nameOf(m.from), to: nameOf(m.to) }));
}

/** Kết thúc pha đi giả: ghost = null, sự kiện ghostEnd (ô giả → ô thật của các quân còn trên bàn). */
export function endGhost<S extends Pick<WeirdState, 'board' | 'cards'>>(state: S): { state: S; event: WeirdEvent } {
  const color = state.cards!.ghost!.color;
  const pieces = ghostPieces(state, other(color)).map(({ piece, real, fake }) => ({ id: piece.id, from: nameOf(fake), to: nameOf(real) }));
  return { state: { ...state, cards: { ...state.cards!, ghost: null } }, event: { type: 'ghostEnd', color, pieces } };
}

/** Tạm ngắt pha đi giả để chủ giải chiếu: thu mọi bóng giả về ô thật, đặt paused = true; hết chiếu sẽ quay lại. */
export function pauseGhost<S extends Pick<WeirdState, 'board' | 'cards'>>(state: S): { state: S; events: WeirdEvent[] } {
  const ghost = state.cards!.ghost!;
  const pieces = ghostPieces(state, other(ghost.color)).map(({ piece, real, fake }) => ({ id: piece.id, from: nameOf(fake), to: nameOf(real) }));
  return {
    state: { ...state, cards: { ...state.cards!, ghost: { ...ghost, at: {}, paused: true } } },
    events: pieces.length ? [{ type: 'ghostEnd', color: ghost.color, pieces }] : [],
  };
}
