import { step } from '../board';
import type { WeirdMove } from '../moves';
import type { AbilityModule } from './types';

/** Bước lên 1 trong 3 ô phía trước; ô có quân địch (không phải Vua) thì đẩy lùi nếu ô sau trống. */
export const bash: AbilityModule = {
  code: 'bash',
  moves(state, from) {
    const { board } = state;
    const piece = board[from]!;
    const dr = piece.color === 'w' ? 1 : -1;
    const out: WeirdMove[] = [];
    for (const df of [0, -1, 1]) {
      const t = step(from, df, dr);
      if (t < 0) continue;
      const there = board[t];
      if (!there) out.push({ from, to: t, kind: 'bash' });
      else if (there.color !== piece.color && there.type !== 'k') {
        const back = step(t, df, dr);
        if (back >= 0 && !board[back]) out.push({ from, to: t, kind: 'bash' });
      }
    }
    return out;
  },
};
