import type { CardRulesVersion, Deck, Loadout, WeirdAction } from 'shared';

type SavedGame = {
  seed: number;
  white: Loadout;
  black: Loadout;
  decks: Record<'w' | 'b', Deck>;
  cardRules: CardRulesVersion;
  moves: readonly WeirdAction[];
};

// Synthetic save records, pinned to the released v2 and v3 behavior. Do not
// regenerate inputs from current presets/hand selection or derive expectations
// from the replay under test: v2 must still have its third phantom turn.
const common = {
  seed: 2,
  white: { c2: ['boom'], d2: ['zombie'], e2: ['bash'], f2: ['break'], e1: ['quick'], d1: ['shield'], a1: ['castle'], b1: ['jump'] },
  black: { c7: ['boom'], d7: ['zombie'], e7: ['bash'], f7: ['break'], e8: ['quick'], d8: ['shield'], a8: ['castle'], b8: ['jump'] },
  decks: {
    w: ['cool', 'cool', 'shorten', 'shorten', 'weaken', 'weaken', 'cleanse', 'cleanse', 'breakTile', 'breakTile', 'shiftTile', 'stun', 'stun', 'expose', 'expose', 'reinforce', 'reinforce', 'fog', 'revive', 'revive'],
    b: ['cool', 'cool', 'shorten', 'weaken', 'cleanse', 'breakTile', 'shiftTile', 'shiftTile', 'stun', 'stun', 'stun', 'expose', 'expose', 'expose', 'reinforce', 'reinforce', 'fog', 'fog', 'revive', 'revive'],
  },
} as const;

const recruit = { card: 'reinforce', hand: 1, piece: 'n', targets: ['c3'] } as const;
const mate = [
  { from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' },
  { from: 'g2', to: 'g4' }, { from: 'd8', to: 'h4' },
] as const;

export const weirdSavedGames = [
  {
    save: {
      ...common, cardRules: 2, moves: [
        recruit, { ghost: { from: 'h2', to: 'h3' } },
        { from: 'a7', to: 'a6' }, { ghost: null }, { from: 'a6', to: 'a5' },
        { ghost: null }, { from: 'a5', to: 'a4' }, ...mate,
      ],
    },
    expected: {
      castWait: 3, firstGhostWait: 2, firstGhostId: 'h2', firstGhostReal: 'h2', firstGhostSquare: 'h3',
      alternateAdvance: 'a4', actions: 11,
    },
  },
  {
    save: {
      ...common, cardRules: 3, moves: [
        recruit, { ghost: { from: 'c3', to: 'c4' } },
        { from: 'a7', to: 'a6' }, { ghost: null }, { from: 'a6', to: 'a5' }, ...mate,
      ],
    },
    expected: {
      castWait: 2, firstGhostWait: 1, firstGhostId: 'Rw1', firstGhostReal: 'c3', firstGhostSquare: 'c4',
      alternateAdvance: 'a5', actions: 9,
    },
  },
] as const satisfies readonly {
  save: SavedGame;
  expected: {
    castWait: number;
    firstGhostWait: number;
    firstGhostId: string;
    firstGhostReal: string;
    firstGhostSquare: string;
    alternateAdvance: string;
    actions: number;
  };
}[];
