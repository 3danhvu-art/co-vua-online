import { nameOf, parseSquare } from '../../board';
import { appliedCold, coldEvent } from '../../weather/snow';
import { envOf } from '../../weather/env';
import { decoyAt, dropDecoy } from '../hidden';
import { blessGuard } from '../../abilities/bless';
import type { CardEffect } from '../play';

/**
 * Hạ Nhiệt: không tính nước; nhắm 1 quân bất kỳ hai phe kể cả Vua (không đứng trên Tường Băng).
 * Đang cháy: giảm 2 cháy bỏng; không cháy: dính Băng Lạnh 3 lượt (tầm đi tối đa 2 ô).
 */
export const cool: CardEffect = {
  costsMove: false,
  targets(state) {
    const walls = envOf(state).walls;
    return state.board.flatMap((p, i) => (p && !walls.has(i) ? [[nameOf(i)]] : []));
  },
  apply(state, input) {
    const square = parseSquare(input.targets![0])!;
    const decoy = decoyAt(state, square);
    if (decoy) return { state: dropDecoy(state, decoy), events: [{ type: 'ghostHit', piece: decoy, square: input.targets![0] }] };
    const piece = state.board[square]!;
    const board = [...state.board];
    if (piece.burn > 0) {
      board[square] = { ...piece, burn: Math.max(0, piece.burn - 2) };
      return { state: { ...state, board }, events: [] };
    }
    const chill = Math.max(piece.chill, 3);
    const cooled={...piece,chill};
    // Ban Phước (ruleset 4) chặn Băng Lạnh, kể cả phần cộng stack lạnh.
    const saved=blessGuard(piece,cooled);
    if(saved!==cooled) {
      board[square]=saved;
      return { state: { ...state, board }, events: [] };
    }
    // No credit for a deflected card, extinguishing burn, or an unchanged 3-turn effect.
    const after=chill>piece.chill && state.weather ? appliedCold(cooled,'card',state.weather.ply) : cooled;
    board[square]=after;
    return { state: { ...state, board }, events: [{ type:'chilled',piece:piece.id,turns:chill },
      ...(after!==cooled?[coldEvent(after,square,'card')]:[])] };
  },
};
