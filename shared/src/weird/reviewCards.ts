import { nameOf, type WeirdState } from './board';
import { MAX_PLAYED } from './cards/catalog';
import { tileIndexAt } from './cards/effects/tiles';
import type { CardCode, CardInput } from './cards/types';
import { PIECE_VALUE } from './tactics';
import { envOf } from './weather/env';

// Only Review sees both real hands. Select a small number of replies at
// nodes with legal board moves. playAction still validates each candidate.
// This is move ordering and selection, never a proof or a static bonus.
export function tacticalCards(state: WeirdState, inCheck: boolean, firstReply: boolean): CardInput[] {
  const { cards, turn, weather, board } = state;
  if (!cards || cards.turnCard || cards[turn].played >= MAX_PLAYED || state.extra !== null
    || cards.ghost || cards.fog || cards.pendingRevive) return [];
  const { hand } = cards[turn];
  const choices: { action: CardInput; priority: number }[] = [];
  const add = (card: CardCode, square: number, priority: number) => {
    const slot = hand.indexOf(card);
    if (slot >= 0) choices.push({ action: { card, hand: slot, targets: [nameOf(square)] }, priority });
  };
  if (hand.includes('shorten')) {
    // All target squares of the same tile have the same effect.
    weather?.tiles.forEach((tile, index) => {
      if (tile.skill === 'rock' || tile.left > 4) return;
      const square = tile.squares.find(s => tileIndexAt(state,s,['rock']) === index);
      if (square !== undefined) add('shorten', square, 1800);
    });
  }
  // Reserve wide positions for direct threats. At the second reply
  // avoid spending a turn on a speculative stun at the search horizon.
  const attack = firstReply && board.filter(Boolean).length <= 12;
  if (hand.includes('cleanse') || hand.includes('cool') || hand.includes('stun')) {
    const { walls, chill } = envOf(state);
    board.forEach((p, square) => {
      if (!p || walls.has(square)) return;
      const value = p.type === 'k' ? 1500 : PIECE_VALUE[p.type];
      if (p.color === turn) {
        if (p.stun || p.weak || p.fear || p.burn >= 3 || p.chill) {
          add('cleanse', square, (p.burn >= 4 ? 2000 : 1000) + value);
          if (p.burn >= 3 && !hand.includes('cleanse')) add('cool', square, 2000 + value);
        }
      } else if (!p.stun && !p.wait && p.type !== 'k') {
        // Suppress a long-range attack, or stop an active skill or heavy piece.
        if ((attack || inCheck) && !p.burn && !p.weak && !p.chill && !chill.has(square) && ['r','q','b'].includes(p.type))
          add('cool', square, value + 50);
        if (attack && (value >= PIECE_VALUE.r || p.boost || p.abilities.some(a => !p.spent.includes(a))))
          add('stun', square, value);
      }
    });
  }
  return choices.sort((a,b) => b.priority - a.priority).slice(0, firstReply ? 2 : 1).map(c => c.action);
}
