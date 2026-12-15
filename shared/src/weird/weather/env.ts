import { fileOf, type Piece, rankOf } from '../board';
import { type Env, NO_ENV, type Planned, type Weather } from './types';

/** Môi trường ảnh hưởng nước đi: ô tường (đóng băng) và ô lạnh (tầm 2). */
export function envOf(state: { weather: Weather | null }): Env {
  const { weather } = state;
  if (!weather) return NO_ENV;
  const pick = (skill: string) => new Set(weather.tiles.filter((t) => t.skill === skill).flatMap((t) => t.squares));
  return { walls: pick('wall'), chill: pick('chill') };
}

/** Tầm đi tối đa (khoảng cách vua) của quân ở square. */
export function limitOf(piece: Piece, square: number, env: Env): number {
  return Math.min(piece.fear > 0 ? 5 : 7, env.chill.has(square) || piece.chill > 0 ? 2 : 7, piece.weak > 0 ? 1 : 7);
}

/** Khoảng cách vua giữa hai ô. */
export const distance = (a: number, b: number) => Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));

/** Các ô nằm giữa from và to nếu hai ô thẳng hàng (ngang, dọc, chéo); không thẳng hàng → null. */
export function between(from: number, to: number): number[] | null {
  const df = fileOf(to) - fileOf(from);
  const dr = rankOf(to) - rankOf(from);
  if (df !== 0 && dr !== 0 && Math.abs(df) !== Math.abs(dr)) return null;
  const n = Math.max(Math.abs(df), Math.abs(dr));
  const out: number[] = [];
  for (let i = 1; i < n; i++) out.push(from + (Math.sign(df) + 8 * Math.sign(dr)) * i);
  return out;
}

export function warnings(weather: Weather): Planned[] {
  const { plan, pending, ply, next, warn } = weather;
  const plans: Planned[] = [];
  if (plan && plan.at === next && next > ply && next - ply <= warn) plans.push(plan);
  if (pending && pending.at > ply) plans.push(pending);
  return plans;
}
