import { nameOf, spend, step } from '../board';
import { shieldAbsorbs } from './shield';
import { blockAffliction } from './bless';
import type { AbilityModule } from './types';

/** Khi bị ăn: mọi quân bên ăn trong 8 ô quanh (và quân ăn ở chính ô đó) bị giảm tầm 2 nước. Bỏ qua Vua và Zombie. */
export const fear: AbilityModule = {
  code: 'fear',
  onCaptured(draft, victim, square) {
    const index = draft.removed.findIndex((p) => p.id === victim.id);
    if (index >= 0) draft.removed[index] = spend(draft.removed[index], 'fear');
    draft.events.push({ type: 'ability', ability: 'fear', piece: victim.id, square: nameOf(square) });
    const affected: string[] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let df = -1; df <= 1; df++) {
        const t = step(square, df, dr);
        const hit = t >= 0 ? draft.board[t] : null;
        if (!hit || draft.walls.has(t) || hit.color !== draft.mover || hit.type === 'k' || hit.type === 'z') continue;
        if (shieldAbsorbs(draft, t, victim.id, 'fear')) continue;
        if (blockAffliction(draft.board, t, 'fear', draft.events)) continue;
        draft.board[t] = { ...draft.board[t]!, fear: 2 };
        affected.push(hit.id);
      }
    }
    draft.events.push({ type: 'fear', piece: victim.id, affected });
  },
};
