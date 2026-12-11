import { nameOf, spend, step } from '../board';
import type { AbilityModule } from './types';

/**
 * Khi bị ăn: hiện lại thành Zombie ở ô trống kề đầu tiên, theo hướng tiến của chủ quân:
 * trước, chéo trước trái, chéo trước phải, trái, phải, chéo sau trái, chéo sau phải, sau.
 * Bỏ qua ô mà từ đó Zombie với tới Vua địch. Không còn ô thì không hiện.
 */
export const zombie: AbilityModule = {
  code: 'zombie',
  onCaptured(draft, victim, square) {
    const dr = victim.color === 'w' ? 1 : -1;
    // Bên trái của người đi về phía dr.
    const left = -dr;
    const order = [[0, dr], [left, dr], [-left, dr], [left, 0], [-left, 0], [left, -dr], [-left, -dr], [0, -dr]];
    const hitsKing = (t: number) =>
      [step(t, 0, dr), step(t, -1, 0), step(t, 1, 0)].some((s) => {
        const p = s >= 0 ? draft.board[s] : null;
        return p?.color === draft.mover && p.type === 'k';
      });
    const spot = order.map(([df, r]) => step(square, df, r)).find((t) => t >= 0 && !draft.walls.has(t) && !draft.board[t] && !hitsKing(t));
    if (spot === undefined) return;
    const index = draft.removed.findIndex((p) => p.id === victim.id);
    if (index >= 0) draft.removed[index] = spend(draft.removed[index], 'zombie');
    draft.board[spot] = { ...victim, type: 'z', abilities: [], spent: [], shown: [], boost: 0, fear: 0, wait: 1 };
    draft.events.push(
      { type: 'ability', ability: 'zombie', piece: victim.id, square: nameOf(square) },
      { type: 'zombie', piece: victim.id, square: nameOf(spot) },
    );
  },
};
