import { nameOf, spend, step } from '../board';
import type { AbilityModule } from './types';

/** Khi ăn: Tốt, Mã, Vua của mình trong 8 ô quanh ô vừa đến (trừ chính nó) được buff 3 lượt. */
export const confident: AbilityModule = {
  code: 'confident',
  onCapture(draft, capturer, square) {
    draft.board[square] = spend(capturer, 'confident');
    draft.events.push({ type: 'ability', ability: 'confident', piece: capturer.id, square: nameOf(square) });
    const affected: string[] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let df = -1; df <= 1; df++) {
        const t = step(square, df, dr);
        const own = t >= 0 && t !== square ? draft.board[t] : null;
        if (!own || draft.walls.has(t) || own.color !== capturer.color || !['p', 'n', 'k'].includes(own.type)) continue;
        draft.board[t] = { ...own, boost: 3 };
        affected.push(own.id);
      }
    }
    draft.events.push({ type: 'boost', piece: capturer.id, affected });
  },
};
