import { nameOf, parseSquare } from '../../board';
import type { CardEffect } from '../play';
import { tileIndexAt, tileSquares, withTiles } from './tiles';

/** Rút Ngắn: không tính nước; 1 ô thuộc tile đang hoạt động (không phải Đá), tile đó mất 4 nước; hết hạn thì gỡ. */
export const shorten: CardEffect = {
  costsMove: false,
  targets: (state) => tileSquares(state, ['rock']).map((s) => [nameOf(s)]),
  apply(state, input) {
    const index = tileIndexAt(state, parseSquare(input.targets![0])!, ['rock']);
    const tiles = state.weather!.tiles.map((t, i) => (i === index ? { ...t, left: t.left - 4 } : t));
    return { state: withTiles(state, tiles), events: [] };
  },
};
