import { step } from '../board';
import type { WeirdMove } from '../moves';
import type { AbilityModule } from './types';

/** Đi hoặc ăn sang 1 trong 8 ô xung quanh (không ăn Vua). */
export const quick: AbilityModule = {
  code: 'quick',
  moves(state, from) {
    const { board } = state;
    const piece = board[from]!;
    const out: WeirdMove[] = [];
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        const t = step(from, df, dr);
        if (t < 0 || (df === 0 && dr === 0)) continue;
        const there = board[t];
        if (!there || (there.color !== piece.color && there.type !== 'k')) out.push({ from, to: t, kind: 'quick' });
      }
    }
    return out;
  },
};
