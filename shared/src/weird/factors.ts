import type { Color } from '../rules';
import { other } from './board';

/** Tất cả tính bằng 1/100 Tốt. Mỗi khoản chỉ ghi vào một nhóm. */
export function emptyFactors() {
  return {
    material: 0, position: 0, control: 0, king: 0,
    tempo: 0, extra: 0, mobility: 0, restriction: 0,
    risk: 0, initiative: 0, reserve: 0, cost: 0, weather: 0,
  };
}

export type WeirdFactors = ReturnType<typeof emptyFactors>;
export type Factor = keyof WeirdFactors;
export type SideFactors = Record<Color, WeirdFactors>;
const keys = Object.keys(emptyFactors()) as Factor[];

export function total(factors: WeirdFactors) {
  let score = 0;
  for (const key of keys) score += factors[key];
  return score;
}

export function difference(left: WeirdFactors, right: WeirdFactors) {
  const result = emptyFactors();
  for (const key of keys) result[key] = left[key] - right[key];
  return result;
}

export function balance(scores: SideFactors, side: Color) {
  return difference(scores[side], scores[other(side)]);
}
