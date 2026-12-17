import type { Color } from '../../rules';
import { live, nameOf, rankOf, spend, type Piece, type PieceType, type RestReserve, type WeirdState } from '../board';
import { inCheck, type WeirdEvent } from '../moves';
import { envOf } from '../weather/env';

const REST_TURNS: Partial<Record<PieceType, number>> = { p: 3, n: 5, r: 10, q: 20 };

export function reserveOnCapture(piece: Piece): RestReserve | null {
  const left = REST_TURNS[piece.type];
  // Prototype deliberately uses ordinary captures of real, unmasked, non-revived pieces.
  if (!left || !live(piece, 'rest') || piece.abilities.includes('zombie') || piece.masked || piece.revive > 0 || piece.id.startsWith('V')) return null;
  return { piece: spend(piece, 'rest'), left };
}

export function ageRest(
  state: Omit<WeirdState, 'seen'>, side: Color,
): { state: Omit<WeirdState, 'seen'>; events: WeirdEvent[] } {
  if (state.restRules !== 1 || !state.restReserves?.some((item) => item.left > 0 && item.piece.color === side)) {
    return { state, events: [] };
  }
  const events: WeirdEvent[] = [];
  const restReserves = state.restReserves.map((item) => {
    if (item.piece.color !== side || item.left <= 0) return item;
    const left = item.left - 1;
    if (left === 0) events.push({ type: 'restReady', piece: item.piece.id, color: side });
    return { ...item, left };
  });
  return { state: { ...state, restReserves }, events };
}

/** Một ô trống trong hai hàng sân nhà, không có tường, Vua mình vẫn an toàn. */
export function restSquares(state: WeirdState, id: string): number[] {
  if (state.restRules !== 1 || state.extra !== null || state.cards?.pendingRevive || state.board.some((p) => p?.id === id)) return [];
  const ready = state.restReserves?.find(({ piece, left }) => piece.id === id && piece.color === state.turn && left === 0);
  if (!ready) return [];
  const env = envOf(state);
  const out: number[] = [];
  for (let at = 0; at < 64; at++) {
    const home = state.turn === 'w' ? rankOf(at) <= 1 : rankOf(at) >= 6;
    if (!home || state.board[at] || env.walls.has(at)) continue;
    const board = [...state.board];
    board[at] = { ...ready.piece, moved: true };
    if (!inCheck(board, state.turn, env)) out.push(at);
  }
  return out;
}

export const restTargetNames = (state: WeirdState, id: string): string[] => restSquares(state, id).map(nameOf);
