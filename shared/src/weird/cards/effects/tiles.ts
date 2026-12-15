import type { WeirdState } from '../../board';
import type { Tile } from '../../weather/types';

/** Vị trí tile (đầu tiên) chứa ô square; skip: bỏ qua các kỹ năng này. */
export function tileIndexAt(state: WeirdState, square: number, skip: readonly Tile['skill'][] = []): number {
  return state.weather?.tiles.findIndex((t) => !skip.includes(t.skill) && t.squares.includes(square)) ?? -1;
}

/** Mọi ô nằm trong một tile không bị bỏ qua, theo thứ tự tăng dần. */
export function tileSquares(state: WeirdState, skip: readonly Tile['skill'][] = []): number[] {
  const all = (state.weather?.tiles ?? []).filter((t) => !skip.includes(t.skill)).flatMap((t) => t.squares);
  return [...new Set(all)].sort((a, b) => a - b);
}

/** Mọi ô nằm trong một tile đang chạy hoặc ô sắp phát động của thời tiết. */
export function weatherSquares(state: WeirdState): Set<number> {
  const weather = state.weather;
  return new Set([...tileSquares(state), ...(weather?.plan?.squares ?? []), ...(weather?.pending?.squares ?? [])]);
}

/** Thay danh sách tile; tile hết ô hoặc hết hạn thì gỡ. */
export function withTiles(state: WeirdState, tiles: readonly Tile[]): WeirdState {
  return { ...state, weather: { ...state.weather!, tiles: tiles.filter((t) => t.left > 0 && t.squares.length > 0) } };
}
