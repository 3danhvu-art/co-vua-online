import { type Color, nameOf, type WeirdState } from 'shared';
import type { Translate } from '../i18n/locale';
import type { PieceCounter, PieceCounterMap, PieceCounterKind } from '../ui/PieceCounters';
import { canShowWait } from './ghostPresentation';

/** Consume only the board already projected for this viewer. These are existing
 * engine values, not a timer of our own. Burn remains a separate stack metric; the
 * ice wall, weather warnings and team-wide counters are not attached to a unit. */
export function pieceCountersOf(shown: WeirdState, viewer: Color | null, t: Translate): PieceCounterMap {
  const result: Record<string, PieceCounter[]> = {};
  const watches = new Map<string, number[]>();
  for (const watch of shown.cards?.reviveWatches ?? []) {
    if (watch.turns > 0) {
      const values = watches.get(watch.killerId) ?? [];
      values.push(watch.turns);
      watches.set(watch.killerId, values);
    }
  }
  shown.board.forEach((piece, i) => {
    if (!piece) return;
    const counters: PieceCounter[] = [];
    const add = (kind: PieceCounterKind, value: number, label: string, metric: PieceCounter['metric'] = 'turn') => {
      if (Number.isSafeInteger(value) && value > 0) counters.push({ kind, value, label, metric });
    };
    if (canShowWait(piece, viewer)) {
      if (piece.masked) add('reinforce', piece.wait, t('cards.tag.waiting', piece.wait));
      else if (piece.type === 'z') add('zombie', piece.wait, t('weirdBoard.zombieWaiting', piece.wait));
      else add('shield', piece.wait, t('weirdBoard.restTag', piece.wait));
    }
    add('stun', piece.stun, t('weather.tag.stun', piece.stun));
    add('chill', piece.chill, t('weather.tag.chill', piece.chill));
    add('weak', piece.weak, t('weather.tag.weak', piece.weak));
    add('fear', piece.fear, t('weirdBoard.fearTag', piece.fear));
    add('boost', piece.boost, t('weirdBoard.boostTag', piece.boost));
    add('revive', piece.revive, t('cards.tag.revive', piece.revive));
    for (const left of watches.get(piece.id) ?? []) add('revive-target', left, t('cards.tag.reviveKiller', left));
    add('burn', piece.burn, t('weather.tag.burn', piece.burn), 'stack');
    if (counters.length) result[nameOf(i)] = counters;
  });
  return result;
}
