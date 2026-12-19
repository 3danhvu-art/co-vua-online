import { other, type Piece } from '../../board';
import { blessGuard } from '../../abilities/bless';
import type { CardEffect } from '../play';

const hasEffect = (p: Piece) =>
  p.boost > 0 || p.revive > 0 || p.stun > 0 || p.weak > 0 || p.fear > 0 || p.burn > 0 || p.chill > 0;

/** Suy Giảm: tính nước, không mục tiêu; buff của quân địch giảm 1, debuff tăng 1 (cháy tối đa 4, không thiêu). */
export const weaken: CardEffect = {
  costsMove: true,
  targets: (state, color) => (state.board.some((p) => p && p.color === other(color) && hasEffect(p)) ? [[]] : []),
  apply(state) {
    const enemy = other(state.turn);
    const board = state.board.map((p) => {
      if (!p || p.color !== enemy || !hasEffect(p)) return p;
      return blessGuard(p, {
        ...p,
        boost: Math.max(0, p.boost - 1),
        revive: Math.max(0, p.revive - 1),
        stun: p.stun > 0 ? p.stun + 1 : 0,
        weak: p.weak > 0 ? p.weak + 1 : 0,
        fear: p.fear > 0 ? p.fear + 1 : 0,
        chill: p.chill > 0 ? p.chill + 1 : 0,
        burn: p.burn > 0 ? Math.min(4, p.burn + 1) : 0,
      });
    });
    return { state: { ...state, board }, events: [] };
  },
};
