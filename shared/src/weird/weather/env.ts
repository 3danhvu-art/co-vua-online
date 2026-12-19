import { fileOf, type Piece, rankOf } from '../board';
import { type Env, NO_ENV, NO_ENV_V4, type Weather } from './types';

/** Môi trường ảnh hưởng nước đi: ô tường (đóng băng) và ô lạnh (tầm 2). */
export function envOf(state: { weather: Weather | null; board?: readonly (Piece | null)[]; ruleset?: 4 }): Env {
  const { weather } = state;
  if (!weather) return state.ruleset === 4 ? NO_ENV_V4 : NO_ENV;
  const pick = (skill: string) => new Set(weather.tiles.filter((t) => t.skill === skill).flatMap((t) => t.squares));
  const walls=pick('wall'), chill=pick('chill');
  for (const sq of pick('snow')) chill.add(sq);
  state.board?.forEach((p,i)=>{ if(p?.snowFrozen && p.type!=='k') walls.add(i); });
  return state.ruleset === 4 ? { walls, chill, v4: true } : { walls, chill };
}

/** Tầm đi tối đa (khoảng cách vua) của quân ở square. */
export function limitOf(piece: Piece, square: number, env: Env): number {
  const basic = Math.min(piece.fear > 0 ? 5 : 7, env.chill.has(square) || piece.chill > 0 ? 2 : 7, piece.weak > 0 ? 1 : 7);
  return piece.type === 'r' || piece.type === 'b' || piece.type === 'q'
    ? Math.min(basic, Math.max(1, 7 - (piece.labAcid ?? 0)))
    : basic;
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
