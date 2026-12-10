import type { AbilityCode } from './board';

export const ABILITY_CODES: readonly AbilityCode[] = ['range', 'block', 'slow', 'drag'];

export const ABILITY_GROUP: Record<AbilityCode, 'buff' | 'debuff' | 'interact' | 'turn'> = {
  range: 'buff',
  block: 'turn',
  slow: 'debuff',
  drag: 'interact',
};

/** Làm chậm: số lần đi bị ảnh hưởng, và tầm trượt tối đa khi bị chậm. */
export const SLOW_TURNS = 4;
export const SLOW_SLIDE = 5;
