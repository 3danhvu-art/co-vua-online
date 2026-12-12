import type { PieceType } from '../board';
import type { CardCode, CardGroup, Deck } from './types';

export const CARD_CODES: readonly CardCode[] = [
  'cool', 'shorten', 'weaken', 'cleanse', 'breakTile', 'shiftTile',
  'stun', 'expose', 'supply', 'reinforce', 'ghost', 'fog',
];

/** `costsMove`: đánh lá này thì tính là nước đi của lượt. */
export const CARD_INFO: Record<CardCode, { group: CardGroup; costsMove: boolean }> = {
  cool: { group: 'reduce', costsMove: false },
  shorten: { group: 'reduce', costsMove: false },
  weaken: { group: 'remove', costsMove: true },
  cleanse: { group: 'remove', costsMove: false },
  breakTile: { group: 'convert', costsMove: true },
  shiftTile: { group: 'convert', costsMove: true },
  stun: { group: 'control', costsMove: true },
  expose: { group: 'control', costsMove: false },
  supply: { group: 'draw', costsMove: false },
  reinforce: { group: 'boost', costsMove: true },
  ghost: { group: 'control', costsMove: true },
  fog: { group: 'control', costsMove: true },
};

export const DECK_SIZE = 20;
export const MAX_COPIES = 3;
export const START_HAND = 3;
export const HAND_LIMIT = 5;
export const MAX_PLAYED = 10;
/** Số nửa điểm năng lượng đổi được một lá (3 điểm = 6 nửa điểm). */
export const ENERGY_PER_CARD = 6;
/** Từ nước (ply) này, mỗi bên được thêm 1 lá, rồi cứ mỗi BONUS_EVERY nước. */
export const BONUS_FROM_PLY = 100;
export const BONUS_EVERY = 20;

/** Năng lượng khi ăn quân, tính bằng nửa điểm (số nguyên). */
export const ENERGY_HALF: Record<PieceType, number> = { p: 2, n: 3, b: 3, r: 12, q: 18, k: 0, z: 0 };

const mk = (counts: Partial<Record<CardCode, number>>): Deck =>
  CARD_CODES.flatMap((code) => Array<CardCode>(counts[code] ?? 0).fill(code));

export const DECK_PRESETS: readonly { id: string; name: string; deck: Deck }[] = [
  {
    id: 'balanced',
    name: 'Cân bằng',
    deck: mk({ cool: 2, shorten: 2, weaken: 2, cleanse: 2, breakTile: 2, shiftTile: 1, stun: 2, expose: 2, supply: 2, reinforce: 2, ghost: 1, fog: 0 }),
  },
  {
    id: 'trick',
    name: 'Mưu mẹo',
    deck: mk({ cool: 1, shorten: 1, weaken: 1, cleanse: 1, breakTile: 1, shiftTile: 2, stun: 3, expose: 3, supply: 2, reinforce: 1, ghost: 2, fog: 2 }),
  },
];
