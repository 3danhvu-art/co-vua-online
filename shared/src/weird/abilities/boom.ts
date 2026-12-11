import { nameOf, spend, step } from '../board';
import { shieldAbsorbs } from './shield';
import type { AbilityModule } from './types';

/** Khi bị ăn: loại quân bên ăn (trừ Vua) ở 2 ô chéo phía trước của chủ quân, tâm là ô quân bị ăn. */
export const boom: AbilityModule = {
  code: 'boom',
  onCaptured(draft, victim, square) {
    const dr = victim.color === 'w' ? 1 : -1;
    const index = draft.removed.findIndex((p) => p.id === victim.id);
    if (index >= 0) draft.removed[index] = spend(victim, 'boom');
    draft.events.push({ type: 'ability', ability: 'boom', piece: victim.id, square: nameOf(square) });
    const removed: string[] = [];
    for (const df of [-1, 1]) {
      const t = step(square, df, dr);
      const hit = t >= 0 ? draft.board[t] : null;
      if (!hit || draft.walls.has(t) || hit.color !== draft.mover || hit.type === 'k') continue;
      if (shieldAbsorbs(draft, t, victim.id, 'boom')) continue;
      // Quân bị loại không kích hoạt và không lộ ability.
      draft.board[t] = null;
      draft.removed.push(hit);
      removed.push(hit.id);
    }
    draft.events.push({ type: 'boom', piece: victim.id, removed });
  },
};
