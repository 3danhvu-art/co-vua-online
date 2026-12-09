import { step } from '../board';
import type { WeirdMove } from '../moves';
import type { AbilityModule } from './types';

const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Xe, Tượng, Hậu: trượt qua đúng 1 quân (không phải Vua) rồi đi tiếp, ăn quân địch đầu tiên. */
export const jump: AbilityModule = {
  code: 'jump',
  moves(state, from) {
    const { board } = state;
    const piece = board[from]!;
    const dirs = piece.type === 'r' ? ORTHO : piece.type === 'b' ? DIAG : piece.type === 'q' ? [...ORTHO, ...DIAG] : [];
    const out: WeirdMove[] = [];
    for (const [df, dr] of dirs) {
      let t = step(from, df, dr);
      while (t >= 0 && !board[t]) t = step(t, df, dr);
      if (t < 0 || board[t]!.type === 'k') continue;
      for (t = step(t, df, dr); t >= 0; t = step(t, df, dr)) {
        const there = board[t];
        if (!there) {
          out.push({ from, to: t, kind: 'jump' });
          continue;
        }
        if (there.color !== piece.color && there.type !== 'k') out.push({ from, to: t, kind: 'jump' });
        break;
      }
    }
    return out;
  },
};
