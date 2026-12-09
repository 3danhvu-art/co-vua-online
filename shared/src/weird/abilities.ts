import type { AbilityCode, PieceType } from './board';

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

/** Kiểu đi thêm của Range theo loại quân (mô tả cho giao diện). */
export const RANGE_TEXT: Record<PieceType, string> = {
  p: 'Ăn thẳng 1 ô phía trước',
  n: 'Đi hoặc ăn 1 ô thẳng',
  b: 'Đi hoặc ăn 1 ô thẳng',
  r: 'Đi hoặc ăn 1 ô chéo',
  q: 'Nhảy kiểu Mã (chỉ đi)',
  k: 'Đi thẳng 2 ô (chỉ đi)',
};
